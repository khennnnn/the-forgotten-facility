import Peer, { type DataConnection, type MediaConnection } from 'peerjs';
import { makeSessionToken } from '../core/rng';
import type { Profile, Role, TransformState } from '../core/types';
import { PROTOCOL_VERSION } from '../game/state';

export type NetMessage = { kind:string; [k:string]:unknown };
export interface NetCallbacks {
  onMessage:(msg:NetMessage)=>void;
  onTransform:(tr:TransformState)=>void;
  onRemoteProfile:(profile:Profile,ready:boolean)=>void;
  onStatus:(status:string,detail?:string)=>void;
  onError:(code:string,message:string)=>void;
  getWelcome:()=>NetMessage;
  onVoiceStream?:(stream:MediaStream)=>void;
}
function iceConfig():RTCConfiguration{
  const env=(import.meta as any).env||{}; const runtime=(window as any).__TFF_CONFIG__||{};
  const urls=String(runtime.turnUrls||env.VITE_TURN_URLS||'').split(',').map((s:string)=>s.trim()).filter(Boolean);
  if(Array.isArray(runtime.iceServers))return{iceServers:runtime.iceServers,iceTransportPolicy:runtime.iceTransportPolicy||'all'};const servers:RTCIceServer[]=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}];
  if(urls.length)servers.push({urls,username:runtime.turnUsername||env.VITE_TURN_USERNAME||undefined,credential:runtime.turnCredential||env.VITE_TURN_CREDENTIAL||undefined});
  return{iceServers:servers,iceCandidatePoolSize:4};
}
export class NetSession{
  role:Role; code:string; profile:Profile; peer:Peer|null=null; reliable:DataConnection|null=null; stateConn:DataConnection|null=null;
  remoteProfile:Profile|null=null; remoteReady=false; connected=false; sessionToken:string; latency=0;
  private cb:NetCallbacks; private transformSeq=0; private closed=false; private guestToken=''; private voiceCall:MediaConnection|null=null; localStream:MediaStream|null=null; private heartbeatTimer=0; private lastSeen=Date.now(); private guestDisconnectedAt=0; private handshakeTimer=0;
  // Join-handshake robustness: a third joiner (or a reconnecting guest) must
  // always end with welcome/reject, never a bare WebRTC failure, even when a
  // busy main thread / relay drops or delays the first hello or the reject.
  private helloTimer=0; private joinAttempts=0; private welcomed=false; private rejected=false; private peerOpen=false;
  private pendingState=new Map<string,DataConnection>(); private rejectedConns=new WeakSet<DataConnection>();
  constructor(role:Role,code:string,profile:Profile,cb:NetCallbacks,sessionToken=''){this.role=role;this.code=code;this.profile=profile;this.cb=cb;this.sessionToken=sessionToken||makeSessionToken()}
  hostPeerId(){return `tff-v${PROTOCOL_VERSION}-${this.code.toLowerCase()}`}
  async start():Promise<void>{
    this.closed=false;
    await new Promise<void>((resolve,reject)=>{
      const runtime=(window as any).__TFF_CONFIG__||{};const sig=runtime.signaling||{};
      const peerOpts={debug:0,config:iceConfig(),...(sig.host?{host:sig.host,port:Number(sig.port||443),path:sig.path||'/',secure:sig.secure!==false,key:sig.key||'peerjs'}:{})};
      const peer=this.role==='host'?new Peer(this.hostPeerId(),peerOpts):new Peer(peerOpts);
      this.peer=peer; let settled=false;
      const timer=setTimeout(()=>{if(!settled){settled=true;reject(new Error("timeout"))}},45000);
      peer.on('open',()=>{clearTimeout(timer);this.peerOpen=true;if(!settled){settled=true;resolve()} this.cb.onStatus(this.role==='host'?'room-created':'signaling-open'); this.startHeartbeat(); if(this.role==='guest')this.connectToHost()});
      peer.on('connection',conn=>this.acceptConnection(conn));
      peer.on('call',call=>{this.voiceCall=call;if(this.localStream){call.answer(this.localStream);call.on('stream',s=>this.cb.onVoiceStream?.(s))}else{this.cb.onStatus('voice-incoming')}});
      peer.on('error',err=>{const type=(err as any).type||'';
        // Transient negotiation failure before welcome: retry the join a
        // couple of times instead of surfacing a generic WebRTC failure.
        // Definitive answers (room not found / code collision) never retry.
        if(this.role==='guest'&&this.peerOpen&&type!=='peer-unavailable'&&type!=='unavailable-id'&&this.retryJoin())return;
        if(type==='peer-unavailable')this.cb.onError('not-found','Room not found'); else if(type==='unavailable-id')this.cb.onError('code-collision','Room code collision'); else this.cb.onError(type||'peer-error',err.message); if(!settled){settled=true;clearTimeout(timer);reject(err)}});
      peer.on('disconnected',()=>{this.cb.onStatus('signaling-disconnected'); if(!this.closed)peer.reconnect()});
    });
  }
  private armHandshakeTimer(){
    // Generous per-phase budget: on a busy machine WebRTC negotiation alone
    // can take tens of seconds, and retrying merely because it is slow
    // resets that progress and makes the join fail outright. The timer is
    // re-armed when the channel opens, so hello/welcome/reject get their
    // own full window after negotiation finishes.
    clearTimeout(this.handshakeTimer);
    this.handshakeTimer=window.setTimeout(()=>{if(!this.welcomed&&!this.rejected&&!this.retryJoin())this.cb.onError('timeout','Handshake timeout')},60000);
  }
  private connectToHost(){
    if(!this.peer||this.closed)return;
    this.armHandshakeTimer();
    const reliable=this.peer.connect(this.hostPeerId(),{label:'reliable',reliable:true,metadata:{protocol:PROTOCOL_VERSION}});
    this.reliable=reliable; this.wireReliable(reliable,true);
  }
  // Returns true when a fresh join attempt was scheduled. Only for a guest
  // that has not been welcomed or definitively rejected yet.
  private retryJoin():boolean{
    if(this.role!=='guest'||this.closed||this.welcomed||this.rejected||this.joinAttempts>=2)return false;
    this.joinAttempts++; clearInterval(this.helloTimer); clearTimeout(this.handshakeTimer);
    const oldReliable=this.reliable,oldState=this.stateConn; this.reliable=null; this.stateConn=null;
    try{oldReliable?.close()}catch{} try{oldState?.close()}catch{}
    window.setTimeout(()=>{if(!this.closed&&!this.welcomed&&!this.rejected)this.connectToHost()},800);
    return true;
  }
  private acceptConnection(conn:DataConnection){
    if(conn.label==='state'){
      this.wireState(conn);
      // Only the welcomed guest's state channel may carry transforms. A
      // third joiner's state channel stays pending (and is closed on
      // reject) instead of hijacking host->guest transform traffic.
      if(this.connected&&this.reliable&&conn.peer===this.reliable.peer)this.stateConn=conn;
      else this.pendingState.set(conn.peer,conn);
      return;
    }
    // Wire immediately, not on 'open': PeerJS emits 'data' with no listener
    // buffering, so deferring registration until the channel opens can lose
    // the joiner's hello (sent the moment its side opens) and leave them
    // with a handshake timeout instead of welcome/reject. The hello itself
    // still decides seat recovery vs. full-room reject.
    const extra=Boolean(this.reliable&&this.reliable.open&&this.reliable!==conn);
    if(!extra)this.reliable=conn;
    this.wireReliable(conn,false,extra);
  }
  private wireState(conn:DataConnection){
    conn.on('data',data=>{if(this.stateConn!==conn)return;const msg=data as NetMessage;this.lastSeen=Date.now();if(msg.kind==='transform')this.cb.onTransform(msg.transform as TransformState)});
    conn.on('close',()=>{if(this.stateConn===conn)this.stateConn=null;if(this.pendingState.get(conn.peer)===conn)this.pendingState.delete(conn.peer)});
    conn.on('error',()=>{});
  }
  private sendHello(conn:DataConnection){
    if(conn.open)conn.send({kind:'hello',protocol:Number((window as any).__TFF_CONFIG__?.protocolVersion||PROTOCOL_VERSION),profile:this.profile,sessionToken:this.sessionToken});
  }
  private closeAfterFlush(conn:DataConnection){
    // A reject must reach the joiner before the channel is torn down; under
    // load a fixed short delay can discard it in flight, turning an explicit
    // 'room full'/'version' answer into a generic connection failure.
    const started=Date.now();
    const tick=()=>{const dc=(conn as any).dataChannel as RTCDataChannel|undefined;
      if(!dc||dc.bufferedAmount===0||Date.now()-started>2500){try{conn.close()}catch{}}
      else window.setTimeout(tick,100)};
    window.setTimeout(tick,250);
  }
  private rejectJoin(conn:DataConnection,reason:string){
    if(this.rejectedConns.has(conn))return; this.rejectedConns.add(conn);
    const pending=this.pendingState.get(conn.peer);
    if(pending){this.pendingState.delete(conn.peer);try{pending.close()}catch{}}
    conn.send({kind:'reject',reason}); this.closeAfterFlush(conn);
  }
  private wireReliable(conn:DataConnection,isGuest:boolean,extra=false){
    conn.on('open',()=>{
      if(isGuest){
        this.armHandshakeTimer();
        this.sendHello(conn);this.cb.onStatus('handshake');
        // Resend hello until welcomed/rejected: one lost hello or welcome
        // must not strand the joiner. Host handling is idempotent.
        clearInterval(this.helloTimer);
        this.helloTimer=window.setInterval(()=>{if(this.welcomed||this.rejected||this.closed)clearInterval(this.helloTimer);else this.sendHello(conn)},5000);
        if(this.peer&&!this.stateConn){const state=this.peer.connect(this.hostPeerId(),{label:'state',reliable:false,metadata:{protocol:PROTOCOL_VERSION}});this.stateConn=state;this.wireState(state)}
      }
    });
    conn.on('data',data=>{
      const msg=data as NetMessage;if(this.role!=='host'||this.reliable===conn)this.lastSeen=Date.now();
      if(msg.kind==='heartbeat'){if(this.reliable===conn)this.connected=true;conn.send({kind:'heartbeat-ack',t:msg.t});return}
      if(msg.kind==='heartbeat-ack'){if(this.reliable===conn)this.connected=true;const rtt=Date.now()-Number(msg.t||Date.now());this.latency=this.latency?Math.round(this.latency*.7+rtt*.3):rtt;return}
      if(this.role==='host'&&msg.kind==='hello'){
        const token=String(msg.sessionToken||'');
        if(Number(msg.protocol)!==PROTOCOL_VERSION){this.rejectJoin(conn,'version');return}
        // Duplicate hello from the seated guest (its welcome was lost):
        // resend welcome without resetting ready/profile state.
        if(this.reliable===conn&&this.connected&&token&&token===this.guestToken){conn.send({...this.cb.getWelcome(),kind:'welcome',profile:this.profile});return}
        const seatReserved=this.guestToken&&token!==this.guestToken&&(this.connected||Date.now()-this.guestDisconnectedAt<120000);if(seatReserved){this.rejectJoin(conn,'full');return}
        if(extra&&this.reliable&&this.reliable!==conn){try{this.reliable.close()}catch{}}
        this.reliable=conn;this.guestToken=token;this.connected=true;this.lastSeen=Date.now();this.remoteProfile=msg.profile as Profile;this.remoteReady=false;
        if(this.stateConn&&this.stateConn.peer!==conn.peer){try{this.stateConn.close()}catch{}this.stateConn=null}
        const pending=this.pendingState.get(conn.peer);if(pending){this.pendingState.delete(conn.peer);this.stateConn=pending}
        conn.send({...this.cb.getWelcome(),kind:'welcome',profile:this.profile});
        this.cb.onRemoteProfile(this.remoteProfile,false);this.cb.onStatus('guest-connected');return;
      }
      // Anything else from a non-seated connection (e.g. a third joiner) is
      // ignored: it must not overwrite the real guest's profile/state.
      if(this.role==='host'&&this.reliable!==conn)return;
      if(this.role==='guest'&&msg.kind==='welcome'){if(this.welcomed)return;this.welcomed=true;this.connected=true;clearTimeout(this.handshakeTimer);clearInterval(this.helloTimer);this.remoteProfile=msg.profile as Profile;this.cb.onRemoteProfile(this.remoteProfile,Boolean(msg.hostReady));this.cb.onStatus('connected');this.cb.onMessage(msg);return}
      if(msg.kind==='reject'){this.rejected=true;clearTimeout(this.handshakeTimer);clearInterval(this.helloTimer);this.cb.onError(String(msg.reason||'rejected'),'Rejected');return}
      if(msg.kind==='profile'){this.remoteProfile=msg.profile as Profile;this.remoteReady=Boolean(msg.ready);this.cb.onRemoteProfile(this.remoteProfile,this.remoteReady);return}
      if(msg.kind==='transform'){this.cb.onTransform(msg.transform as TransformState);return}
      this.cb.onMessage(msg);
    });
    conn.on('close',()=>{
      if(this.role==='guest'&&this.reliable===conn&&!this.welcomed&&!this.rejected&&this.retryJoin())return;
      if(this.reliable===conn){this.connected=false;this.guestDisconnectedAt=Date.now();this.cb.onStatus('disconnected')}
    });
    conn.on('error',err=>{
      if(this.role==='guest'&&this.reliable===conn&&this.retryJoin())return;
      this.cb.onError('connection',err.message);
    });
  }
  private startHeartbeat(){clearInterval(this.heartbeatTimer);this.lastSeen=Date.now();this.heartbeatTimer=window.setInterval(()=>{if(this.closed)return;if(this.connected&&this.reliable?.open)this.reliable.send({kind:'heartbeat',t:Date.now()});if(this.connected&&Date.now()-this.lastSeen>45000){this.connected=false;this.guestDisconnectedAt=Date.now();this.cb.onStatus('disconnected')}},2000)}
  send(msg:NetMessage){if(this.reliable?.open)this.reliable.send(msg)}
  sendProfile(ready:boolean){this.send({kind:'profile',profile:this.profile,ready})}
  sendTransform(tr:Omit<TransformState,'seq'|'at'>){const transform={...tr,seq:++this.transformSeq,at:Date.now()};const msg={kind:'transform',transform};if(this.stateConn?.open)this.stateConn.send(msg);else this.send(msg)}
  async enableVoice():Promise<void>{
    if(!this.peer)throw new Error('No peer');
    if(!this.localStream)this.localStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
    if(this.role==='guest'){this.voiceCall=this.peer.call(this.hostPeerId(),this.localStream);this.voiceCall.on('stream',s=>this.cb.onVoiceStream?.(s))}
    else if(this.voiceCall){this.voiceCall.answer(this.localStream);this.voiceCall.on('stream',s=>this.cb.onVoiceStream?.(s))}
    this.send({kind:'voice-ready'});
  }
  setMicMuted(muted:boolean){this.localStream?.getAudioTracks().forEach(t=>t.enabled=!muted)}
  diagnostics(){const pc=(this.reliable as any)?.peerConnection as RTCPeerConnection|undefined;return{peerId:this.peer?.id||'',peerOpen:Boolean((this.peer as any)?.open),peerDisconnected:Boolean((this.peer as any)?.disconnected),reliableOpen:Boolean(this.reliable?.open),stateOpen:Boolean(this.stateConn?.open),connected:this.connected,welcomed:this.welcomed,rejected:this.rejected,joinAttempts:this.joinAttempts,ice:pc?.iceConnectionState||'',connection:pc?.connectionState||'',signaling:pc?.signalingState||''}}
  close(){this.closed=true;clearInterval(this.heartbeatTimer);clearTimeout(this.handshakeTimer);clearInterval(this.helloTimer);this.send({kind:'leave'});try{this.reliable?.close()}catch{}try{this.stateConn?.close()}catch{}for(const pending of this.pendingState.values()){try{pending.close()}catch{}}this.pendingState.clear();try{this.voiceCall?.close()}catch{}this.localStream?.getTracks().forEach(t=>t.stop());try{this.peer?.destroy()}catch{}this.peer=null;this.connected=false}
}
