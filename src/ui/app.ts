import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AudioEngine } from '../audio/engine';
import { applyI18n, t } from '../core/i18n';
import { isRoomCode, makeRoomCode, normalizeRoomCode } from '../core/rng';
import { loadSave, writeSave, type SaveData } from '../core/store';
import type { Action, CampaignState, GameEvent, Profile, Role, Settings, TransformState } from '../core/types';
import { ACHIEVEMENTS, CHAPTERS, ECHO_CHOICES, ENDINGS, ITEMS, LORE, chapterDef, echoChoiceEpilogue, interactablesFor, localizeEventText, partnerCardLabel, privateClueForLang } from '../game/content';
import { applyAction, createCampaign, isInteractableVisible, sanitizeState, type BilingualGameEvent } from '../game/state';
import { NetSession, type NetMessage } from '../net/session';
import { buildCharacter, buildWorld, resolveCollision, type BuiltWorld, type CharacterRig } from '../world/environment';

const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const AVATARS=[{icon:'◈',color:'#6ee7ff'},{icon:'⬟',color:'#ffb454'},{icon:'✦',color:'#62ffb5'},{icon:'⬢',color:'#b79cff'},{icon:'◆',color:'#ff6b9d'}];
export class GameApp{
  private save:SaveData=loadSave(); private settings:Settings=this.save.settings; private profile:Profile=this.save.profile;
  private renderer:THREE.WebGLRenderer; private scene=new THREE.Scene(); private camera:THREE.PerspectiveCamera; private composer:EffectComposer|null=null; private bloomPass:UnrealBloomPass|null=null; private gradePass:ShaderPass|null=null; private lastQuality='';
  private world:BuiltWorld|null=null; private audio=new AudioEngine(); private session:NetSession|null=null;
  private role:Role='host'; private roomCode=''; private localReady=false; private remoteReady=false; private remoteProfile:Profile|null=null;
  private state:CampaignState=createCampaign(2087,1); private started=false; private inGame=false; private seq=0;
  private playerPos=new THREE.Vector3(-13,1.7,-6.5); private yaw=0; private pitch=0; private velY=0; private grounded=true;
  private keys=new Set<string>(); private partner:CharacterRig|null=null; private partnerTarget=new THREE.Vector3(13,0,-6.5); private partnerYaw=Math.PI; private partnerAnim='idle'; private partnerFlash=false; private partnerBuffer:{at:number;pos:THREE.Vector3;yaw:number;anim:string;flash:boolean;seq:number}[]=[]; private lastPartnerSeq=0; private lastStateSeq=0; private seenActions=new Set<string>(); private guestTransform:TransformState|null=null;
  private flashlight=new THREE.SpotLight(0xfff2cf,0,28,.5,.45,1.35); private clock=new THREE.Clock(); private elapsed=0;
  private lastTransformSend=0; private footstepAt=0; private nearestId=''; private terminalId=''; private codeBuffer=''; private pingPos:THREE.Vector3|null=null; private pingUntil=0;
  private fpsFrames=0;private lastRenderAt=0;private lastShadowAt=-1; private fpsAt=performance.now(); private fps=0; private autoScale=1.15; private autoTier=0; private frameEmaMs=16.7; private lastAutoAt=0; private lastAutoUpAt=0; private renderScale=1; private dragLook:{id:number;x:number;y:number}|null=null; private hadPointerLock=false; private intentionalUnlock=false; private unlockReason:'none'|'cursor'|'overlay'|'pause'|'leave'='none'; private modalReturnPause=false; private modalKind=''; private desiredPointerLock=false; private relockTimer=0; private lastPointerUnlockAt=0; private pointerLockFailed=false; private lockRetryDeadline=0; private pointerLockRequestAt=0; private voiceOn=false; private muted=false;
  private subtitleToken=0; private pendingChapter=1;private lastChapter=1;private cutsceneShownAt=0; private pendingState:CampaignState|null=null; private lastObjectiveKey='';
  private worldChapter=0; private worldQuality=''; private partnerKey=''; private softwareGl=false;
  /** Quality actually rendered: Auto on a software rasterizer
   *  (SwiftShader/llvmpipe — no GPU) drops to the Low LOD tier
   *  instead of building the full scene at a lower pixel ratio. */
  private effectiveQuality():string{return this.settings.quality==='auto'&&this.softwareGl?'low':this.settings.quality}
  constructor(){
    const canvas=$<HTMLCanvasElement>('game-canvas');
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:this.settings.quality!=='low',powerPreference:'high-performance'});
    try{const gl=this.renderer.getContext();const ext=gl.getExtension('WEBGL_debug_renderer_info');const name=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';this.softwareGl=/swiftshader|llvmpipe|software/i.test(name)}catch{this.softwareGl=false}
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.98; // rebuild22: lift shade, grade below keeps highlights controlledthis.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.camera=new THREE.PerspectiveCamera(this.settings.fov,innerWidth/innerHeight,.08,120);
    this.scene.fog=new THREE.FogExp2(0x071018,.018);this.scene.background=new THREE.Color(0x04090f);
    this.flashlight.castShadow=false;this.flashlight.shadow.mapSize.set(1024,1024);this.scene.add(this.flashlight,this.flashlight.target);
    this.renderer.info.autoReset=false;
    // PMREM environment + bloom composer are created lazily by
    // resize() only when the effective quality needs them: Low
    // never pays their setup/render-target cost on the boot path.
    this.bindUi();this.applySettings();this.renderAvatars();this.updateContinue();
    const params=new URLSearchParams(location.search);const room=normalizeRoomCode(params.get('room')||'');if(room)$<HTMLInputElement>('join-code').value=room;
    if(params.get('test')==='1')this.exposeTestHooks();
    addEventListener('resize',()=>this.resize());this.resize();this.animate();
  }
  private ensurePost(){
    if(this.composer)return;
    const pmrem=new THREE.PMREMGenerator(this.renderer);this.scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;this.scene.environmentIntensity=.16;
    const samples=this.effectiveQuality()==='ultra'?4:2; const target=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{samples,type:THREE.HalfFloatType}); this.composer=new EffectComposer(this.renderer,target);this.composer.addPass(new RenderPass(this.scene,this.camera));
    this.bloomPass=new UnrealBloomPass(new THREE.Vector2(Math.max(320,innerWidth>>1),Math.max(180,innerHeight>>1)),.14,.3,.9);this.composer.addPass(this.bloomPass);
    this.gradePass=new ShaderPass({uniforms:{tDiffuse:{value:null},uSaturation:{value:.94},uContrast:{value:1.04},uVignette:{value:.16},uTexel:{value:new THREE.Vector2(1/innerWidth,1/innerHeight)},uSharpen:{value:.32}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:`uniform sampler2D tDiffuse;uniform float uSaturation;uniform float uContrast;uniform float uVignette;uniform vec2 uTexel;uniform float uSharpen;varying vec2 vUv;
        void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 blur=(texture2D(tDiffuse,vUv+vec2(uTexel.x,0.)).rgb+texture2D(tDiffuse,vUv-vec2(uTexel.x,0.)).rgb+texture2D(tDiffuse,vUv+vec2(0.,uTexel.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.,uTexel.y)).rgb)*.25;c.rgb+=(c.rgb-blur)*uSharpen;float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,uSaturation);
        c.rgb=(c.rgb-.5)*uContrast+.5;vec3 hi=max(c.rgb-.75,vec3(0.0));c.rgb-=.35*hi*hi/(hi+.25);float d=distance(vUv,vec2(.5));c.rgb*=1.0-uVignette*smoothstep(.55,.95,d);gl_FragColor=c;}`});
    this.composer.addPass(this.gradePass);this.composer.addPass(new OutputPass());
  }
  async boot(){
    // Menu first, world after: building/rendering the full chapter
    // scene used to block the boot timers and the menu behind it
    // (seconds on a weak CPU, minutes when two other pages were
    // already rendering). The menu is interactive immediately; the
    // background world builds in idle time and is reused by
    // enterGame() instead of being rebuilt.
    $('load-label').textContent='Sẵn sàng.';$('load-bar').style.width='100%';$('load-percent').textContent='100%';
    $('loading').classList.remove('active');$('menu').classList.add('active');
    this.showSubtitle('ECHO','Hai tín hiệu sinh học. Cuối cùng cũng tỉnh.',4200);
    if(new URLSearchParams(location.search).get('room'))this.setMenuStatus('Đã nhận link mời. Nhập tên rồi bấm Tham gia.','ok');
    const buildMenuWorld=()=>{if(!this.inGame&&!this.world)this.loadWorld(this.state.chapter,true)};
    if('requestIdleCallback'in window)requestIdleCallback(buildMenuWorld,{timeout:2500});
    else setTimeout(buildMenuWorld,350);
  }
  private loadWorld(chapter:number,menu=false,force=false){
    const q=this.settings.quality==='auto'&&!this.softwareGl?(this.autoTier>=3?'low':this.autoTier>=2?'medium':'high'):this.effectiveQuality();
    // Reuse an identical world (menu -> game, leave -> menu): the
    // rebuild was a multi-second hitch for zero visual change.
    if(!force&&this.world&&this.worldChapter===chapter&&this.worldQuality===q){
      if(menu){this.camera.position.set(-12.5,3.5,-9.2);this.camera.lookAt(2,2.1,6)}
      return;
    }
    if(this.world){this.scene.remove(this.world.group);this.world.dispose()}
    this.world=buildWorld(chapter,q);this.scene.add(this.world.group);
    this.worldChapter=chapter;this.worldQuality=q;
    const themes=[0x04090f,0x071018,0x120d08,0x07160f,0x04121f,0x100a1d,0x171208];this.scene.background=new THREE.Color(themes[chapter]||themes[1]);
    this.scene.fog=new THREE.FogExp2(themes[chapter]||themes[1],chapter===4?.026:chapter===3?.021:.017);
    if(menu){this.camera.position.set(-12.5,3.5,-9.2);this.camera.lookAt(2,2.1,6)}
  }
  private bindUi(){
    const unlockAudio=()=>{void this.audio.unlock().then(()=>{this.audio.applySettings(this.settings);this.audio.startAmbience(this.inGame?this.state.chapter:0)})};document.addEventListener('pointerdown',unlockAudio);document.addEventListener('keydown',unlockAudio);
    $<HTMLInputElement>('player-name').value=this.profile.name;
    $<HTMLInputElement>('player-name').addEventListener('change',e=>{this.profile.name=(e.target as HTMLInputElement).value.trim().slice(0,18)||'NOVA';this.save.profile=this.profile;writeSave(this.save)});
    $('create-btn').onclick=()=>void this.createRoom(this.pendingChapter,this.pendingState||undefined);
    $('continue-btn').onclick=()=>{if(this.save.checkpoint)void this.createRoom(this.save.checkpoint.chapter,this.save.checkpoint)};
    $('join-btn').onclick=()=>void this.joinRoom();
    $('join-code').addEventListener('input',e=>{(e.target as HTMLInputElement).value=normalizeRoomCode((e.target as HTMLInputElement).value)});
    $('join-code').addEventListener('keydown',e=>{if(e.key==='Enter')void this.joinRoom()});
    $('settings-btn').onclick=()=>this.openSettings();$('guide-btn').onclick=()=>this.openGuide();$('about-btn').onclick=()=>this.openAbout();$('chapters-btn').onclick=()=>this.openChapters();
    $('lang-toggle').onclick=()=>{this.settings.lang=this.settings.lang==='vi'?'en':'vi';this.applySettings();this.saveSettings();this.audio.ui()};
    $('sound-toggle').onclick=async()=>{await this.audio.unlock();this.audio.setEnabled(!this.audio.enabled,this.settings);$('sound-toggle').textContent=this.audio.enabled?'ÂM THANH: BẬT':'ÂM THANH: TẮT'};
    $('modal-close').onclick=()=>this.closeModal();$('modal').addEventListener('pointerdown',e=>{if(e.target===$('modal'))this.closeModal()});
    $('copy-code').onclick=()=>void this.copyText(this.roomCode);
    $('copy-link').onclick=()=>void this.copyText(`${location.origin}${location.pathname}?room=${this.roomCode}`);
    $('ready-btn').onclick=()=>{this.localReady=!this.localReady;this.session?.sendProfile(this.localReady);this.renderLobby();this.audio.ui()};
    $('start-btn').onclick=()=>this.hostStart();
    $('leave-lobby').onclick=()=>this.leaveToMenu();
    $('terminal-close').onclick=()=>this.closeTerminal();
    $('resume-btn').onclick=()=>this.resumeGame();$('pause-btn').onclick=()=>this.openPause();
    $('pause-settings').onclick=()=>this.openSettings(true);$('pause-guide').onclick=()=>this.openGuide(true);
    $('reset-puzzle').onclick=()=>{this.dispatch({type:'resetPuzzle'});this.resumeGame()};
    $('leave-game').onclick=()=>this.leaveToMenu();
    $('reconnect-btn').onclick=()=>void this.reconnect();
    $('host-checkpoint-btn').onclick=()=>{const cp=this.save.checkpoint||this.state;this.hideDisconnect();void this.createRoom(cp.chapter,cp)};
    $('disconnect-menu-btn').onclick=()=>this.leaveToMenu();
    $('voice-btn').onclick=()=>void this.toggleVoice();
    $('skip-cutscene').onclick=()=>this.dispatch({type:'skipCutscene'});
    $('play-again').onclick=()=>{this.state=createCampaign(Math.floor(Math.random()*1e9),1);this.lastChapter=1;$('ending').classList.add('hidden');if(this.role==='host'){this.broadcastState();this.enterGame()}else this.session?.send({kind:'request-restart'})};
    $('ending-menu').onclick=()=>this.leaveToMenu();
    document.addEventListener('keydown',e=>this.onKey(e,true),true);document.addEventListener('keyup',e=>this.onKey(e,false));
    document.addEventListener('mousemove',e=>{if(document.pointerLockElement)this.look(e.movementX,e.movementY)});
    document.addEventListener('pointerlockchange',()=>{const locked=Boolean(document.pointerLockElement);if(locked){this.hadPointerLock=true;this.intentionalUnlock=false;this.unlockReason='none';this.pointerLockFailed=false;this.lockRetryDeadline=0;window.clearTimeout(this.relockTimer)}else{this.lastPointerUnlockAt=performance.now();const reason=this.unlockReason;this.unlockReason='none';this.intentionalUnlock=false;if(this.inGame&&this.noOverlay()&&reason!=='cursor'&&reason!=='overlay'&&reason!=='leave')this.openPause()}this.updateLookPrompt()});
    document.addEventListener('pointerlockerror',()=>{this.pointerLockFailed=true;this.updateLookPrompt(true);this.scheduleRelock()});
    const canvas=$<HTMLCanvasElement>('game-canvas');
    canvas.addEventListener('pointerdown',e=>{if(!this.canLook()||document.pointerLockElement||e.button!==0)return;this.lockPointer(true);this.dragLook={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture?.(e.pointerId)}catch{}});
    canvas.addEventListener('pointermove',e=>{if(!this.dragLook||e.pointerId!==this.dragLook.id)return;const dx=e.clientX-this.dragLook.x,dy=e.clientY-this.dragLook.y;this.dragLook.x=e.clientX;this.dragLook.y=e.clientY;this.look(dx,dy)});
    const endDrag=(e:PointerEvent)=>{if(this.dragLook?.id===e.pointerId)this.dragLook=null};
    canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
    $('look-prompt').addEventListener('pointerdown',e=>{if(e.button===0)this.lockPointer(true)});
    document.addEventListener('contextmenu',e=>{if(this.inGame)e.preventDefault()});document.addEventListener('pointerdown',e=>{if(e.button===0&&this.canLook()&&!document.pointerLockElement&&!(e.target as HTMLElement).closest('button,input,select,textarea,a,#game-canvas,#look-prompt'))this.lockPointer(true)});
    document.addEventListener('pointerdown',e=>{if(e.button!==2||!this.inGame)return;e.preventDefault();if(document.pointerLockElement){this.desiredPointerLock=false;this.exitPointer('cursor')}else if(this.canLook())this.lockPointer(true);setTimeout(()=>this.updateLookPrompt(),50)});
  }
  private renderAvatars(){const row=$('avatar-row');row.innerHTML='';AVATARS.forEach(a=>{const b=document.createElement('button');b.type='button';b.className='avatar-choice'+(this.profile.avatar===a.icon?' selected':'');b.textContent=a.icon;b.style.color=a.color;b.title='Avatar';b.onclick=()=>{this.profile.avatar=a.icon;this.profile.color=a.color;this.save.profile=this.profile;writeSave(this.save);this.renderAvatars();this.audio.ui()};row.appendChild(b)})}
  private updateContinue(){const cp=this.save.checkpoint;const btn=$('continue-btn');btn.classList.toggle('hidden',!cp);if(cp)$('continue-detail').textContent=`${chapterDef(cp.chapter).title} • checkpoint đã lưu`}
  private setMenuStatus(msg:string,kind=''){const el=$('menu-status');el.textContent=msg;el.className='status-line '+kind}
  private async copyText(text:string){try{await navigator.clipboard.writeText(text);this.toast(t(this.settings.lang,'copied'),text)}catch{const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();this.toast(ok?t(this.settings.lang,'copied'):t(this.settings.lang,'copyFailed'),text)}}
  private makeSession(role:Role,code:string,token=''){
    return new NetSession(role,code,this.profile,{
      getWelcome:()=>({kind:'welcome',state:sanitizeState(this.state,'guest'),started:this.started,hostReady:this.localReady}),
      onRemoteProfile:(p,ready)=>{this.remoteProfile=p;this.remoteReady=ready;this.renderLobby();this.updatePartnerCard();this.rebuildPartner()},
      onTransform:tr=>{if(tr.seq<=this.lastPartnerSeq)return;this.lastPartnerSeq=tr.seq;if(this.role==='host')this.guestTransform=tr;this.partnerBuffer.push({at:performance.now(),pos:new THREE.Vector3(tr.x,tr.y-1.7,tr.z),yaw:tr.yaw,anim:tr.anim,flash:tr.flashlight,seq:tr.seq});if(this.partnerBuffer.length>24)this.partnerBuffer.shift()},
      onStatus:status=>this.onNetStatus(status),
      onError:(codeErr,msg)=>this.onNetError(codeErr,msg),
      onMessage:msg=>this.onNetMessage(msg),
      onVoiceStream:stream=>{const a=$<HTMLAudioElement>('voice-audio');a.srcObject=stream;a.volume=this.settings.voice;void a.play().catch(()=>{})}
    },token);
  }
  async createRoom(chapter=1,restored?:CampaignState){
    void this.audio.unlock();this.profile.name=$<HTMLInputElement>('player-name').value.trim().slice(0,18)||this.profile.name;
    this.role='host';this.roomCode=makeRoomCode();this.localReady=false;this.remoteReady=false;this.remoteProfile=null;this.started=false;this.inGame=false;
    this.state=restored?this.repairRestored(structuredClone(restored)):createCampaign(Math.floor(Math.random()*1e9),chapter);
    this.setMenuStatus(t(this.settings.lang,'creating'));
    this.session?.close();this.session=this.makeSession('host',this.roomCode);
    try{await this.session.start();this.showLobby();this.setMenuStatus('','ok')}catch{this.setMenuStatus(t(this.settings.lang,'connectionFailed'),'error')}
  }
  async joinRoom(codeOverride?:string,token=''){
    await this.audio.unlock();const code=normalizeRoomCode(codeOverride||$<HTMLInputElement>('join-code').value);
    if(!isRoomCode(code)){this.setMenuStatus(t(this.settings.lang,'invalidCode'),'error');return}
    this.profile.name=$<HTMLInputElement>('player-name').value.trim().slice(0,18)||this.profile.name;
    this.role='guest';this.roomCode=code;this.localReady=false;this.remoteReady=false;this.remoteProfile=null;this.started=false;
    this.setMenuStatus(t(this.settings.lang,'joining'));this.session?.close();this.session=this.makeSession('guest',code,token||sessionStorage.getItem('tff.session.'+code)||'');
    try{await this.session.start()}catch{this.setMenuStatus(t(this.settings.lang,'connectionFailed'),'error')}
  }
  private repairRestored(state:CampaignState){if(!state.data.hostCode||!state.data.guestCode){const fresh=createCampaign(state.seed,state.chapter);state.data.hostCode=fresh.data.hostCode;state.data.guestCode=fresh.data.guestCode;state.privateClues=fresh.privateClues}return state}
  private showLobby(){$('menu').classList.remove('active');$('lobby').classList.add('active');$('hud').classList.add('hidden');this.renderLobby()}
  private renderLobby(){
    $('room-code').textContent=this.roomCode;$('lobby-chapter').textContent=chapterDef(this.state.chapter).title;
    const players=[{profile:this.profile,role:this.role,ready:this.localReady,connected:true},{profile:this.remoteProfile,role:this.role==='host'?'guest':'host',ready:this.remoteReady,connected:!!this.remoteProfile}];
    $('lobby-players').innerHTML=players.map(p=>{const callsign=p.role==='host'?'NOVA':'KAI';const showCallsign=!p.profile||p.profile.name.trim().toUpperCase()!==callsign;return`<article class="player-card ${p.ready?'ready':''}"><div class="avatar" style="color:${p.profile?.color||'#667'}">${p.profile?.avatar||'○'}</div><h3>${p.profile?escapeHtml(p.profile.name):t(this.settings.lang,'emptySlot')}</h3><p>${showCallsign?callsign+' · ':''}${p.role==='host'?t(this.settings.lang,'host'):t(this.settings.lang,'guest')} • ${p.connected?t(this.settings.lang,'connected'):t(this.settings.lang,'waitingPartner')}</p><p>${p.ready?'● '+t(this.settings.lang,'readyState'):'○ '+t(this.settings.lang,'notReadyState')}</p></article>`}).join('');
    $('ready-btn').textContent=this.localReady?t(this.settings.lang,'notReady'):t(this.settings.lang,'ready');
    const canStart=this.role==='host'&&this.localReady&&this.remoteReady&&!!this.remoteProfile;
    ($('start-btn') as HTMLButtonElement).disabled=!canStart;$('start-btn').textContent=this.role==='host'?t(this.settings.lang,'start'):(this.settings.lang==='vi'?'Chờ chủ phòng bắt đầu':'Waiting for host');
    $('lobby-status').textContent=!this.remoteProfile?t(this.settings.lang,'invitePartner'):this.localReady&&this.remoteReady?t(this.settings.lang,'bothReady'):t(this.settings.lang,'waitingPartner');
    $('lobby-status').className='status-line '+(canStart?'ok':'');
  }
  private hostStart(){if(this.role!=='host'||!this.localReady||!this.remoteReady)return;this.started=true;this.session?.send({kind:'start',state:sanitizeState(this.state,'guest')});this.enterGame()}
  private enterGame(preservePosition=false){
    this.inGame=true;this.started=true;$('menu').classList.remove('active');$('lobby').classList.remove('active');$('ending').classList.add('hidden');$('hud').classList.remove('hidden');$('pause').classList.add('hidden');
    this.loadWorld(this.state.chapter);if(!preservePosition){const spawn=this.world!.spawns[this.role];this.playerPos.copy(spawn);this.yaw=Math.PI;this.pitch=0}
    this.lastChapter=this.state.chapter;this.cutsceneShownAt=Date.now();this.rebuildPartner();this.updateHud(true);this.saveCheckpoint();this.audio.startAmbience(this.state.chapter);this.audio.play('transition');
    this.showSubtitle('ECHO',this.settings.lang==='vi'?'Hai người đã tỉnh. Đừng đi một mình.':'You are awake. Do not walk alone.',5200);
    this.updateLookPrompt();
  }
  private rebuildPartner(){const p=this.remoteProfile||{name:'Partner',avatar:'⬟',color:'#ffb454'};const key=`${p.color}|${p.avatar}|${this.effectiveQuality()}`;
    // Profile messages arrive repeatedly; rebuilding the character
    // (fabric textures + ~200 meshes) for each one was a hitch.
    if(this.partner&&this.partnerKey===key){this.updatePartnerCard();return}
    this.partnerKey=key;
    if(this.partner){this.scene.remove(this.partner.group);this.partner.group.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose())}})}
    this.partner=buildCharacter(p.color,p.avatar,this.effectiveQuality());this.partner.group.position.copy(this.partnerTarget);this.scene.add(this.partner.group);this.updatePartnerCard()}
  private updatePartnerCard(){const callsign=this.role==='host'?'KAI':'NOVA';const label=partnerCardLabel(this.remoteProfile?.name,callsign,t(this.settings.lang,'connected'),t(this.settings.lang,'waitingPartner'));$('partner-name').textContent=label.name;$('partner-status').textContent=label.status;($('partner-dot') as HTMLElement).style.background=this.remoteProfile?'var(--green)':'var(--amber)'}
  private onNetStatus(status:string){
    if(status==='guest-connected'){this.hideDisconnect();this.renderLobby();this.session?.sendProfile(this.localReady);if(this.inGame)this.broadcastState();this.toast(this.settings.lang==='vi'?'Người còn lại đã vào phòng':'Partner joined',this.remoteProfile?.name||'')}
    if(status==='connected'){sessionStorage.setItem('tff.session.'+this.roomCode,this.session?.sessionToken||'');this.showLobby();this.session?.sendProfile(this.localReady)}
    if(status==='disconnected'&&this.inGame)this.showDisconnect();
    if(status==='voice-incoming')this.toast('Voice',this.settings.lang==='vi'?'Người còn lại muốn bật voice. Bấm Voice để cấp quyền mic.':'Your partner wants voice. Press Voice to grant microphone access.');
  }
  private onNetError(code:string,_msg:string){
    const lang=this.settings.lang;const map:Record<string,string>={'not-found':t(lang,'roomNotFound'),full:t(lang,'roomFull'),version:t(lang,'versionMismatch'),'code-collision':lang==='vi'?'Mã phòng bị trùng, hãy tạo lại.':'Room code collision, create again.'};
    const text=map[code]||t(lang,'connectionFailed');this.setMenuStatus(text,'error');$('lobby-status').textContent=text;$('lobby-status').className='status-line error';
    if(this.inGame){this.showDisconnect()}else if(code==='not-found'||code==='full'||code==='version'||code==='timeout'){this.session?.close();this.session=null;$('lobby').classList.remove('active');$('menu').classList.add('active')}
  }
  private onNetMessage(msg:NetMessage){
    if(msg.kind==='welcome'){this.state=msg.state as CampaignState;this.remoteReady=Boolean(msg.hostReady);if(msg.started){this.hideDisconnect();this.enterGame(this.inGame)}else this.renderLobby();return}
    if(msg.kind==='start'){this.state=msg.state as CampaignState;this.enterGame();return}
    if(msg.kind==='action'&&this.role==='host'){const aid=String(msg.actionId||'');if(aid){if(this.seenActions.has(aid))return;this.seenActions.add(aid);if(this.seenActions.size>300)this.seenActions.clear()}this.hostApply(msg.action as Action,'guest');return}
    if(msg.kind==='state'&&this.role==='guest'){const seq=Number(msg.seq||0);if(seq&&seq<=this.lastStateSeq)return;this.lastStateSeq=seq;const prevChapter=this.state.chapter;this.state=msg.state as CampaignState;if(prevChapter!==this.state.chapter&&this.inGame){this.loadWorld(this.state.chapter);const s=this.world!.spawns.guest;this.playerPos.copy(s)}this.updateHud();this.afterStateChange();return}
    if(msg.kind==='events'){this.handleEvents(msg.events as GameEvent[]);return}
    if(msg.kind==='ping'){const p=msg.pos as any;this.showPing(new THREE.Vector3(p.x,p.y,p.z),String(msg.from||'Partner'));return}
    if(msg.kind==='quickchat'){this.toast(String(msg.from||'Partner'),String(msg.text||''));this.audio.play('terminal');return}
    if(msg.kind==='leave'){this.remoteProfile=null;this.remoteReady=false;if(this.inGame)this.showDisconnect();else this.renderLobby();return}
    if(msg.kind==='request-restart'&&this.role==='host'){this.state=createCampaign(Math.floor(Math.random()*1e9),1);this.broadcastState();this.enterGame();this.session?.send({kind:'start',state:sanitizeState(this.state,'guest')});return}
    if(msg.kind==='voice-ready')this.toast('Voice',this.settings.lang==='vi'?'Người còn lại đã bật voice.':'Partner enabled voice.');
  }
  private dispatch(action:Action){if(this.role==='host')this.hostApply(action,'host');else this.session?.send({kind:'action',action,actionId:Math.random().toString(36).slice(2)+Date.now().toString(36)})}
  private hostApply(action:Action,actor:Role){
    if((action.type==='interact'||action.type==='terminal')&&new URLSearchParams(location.search).get('test')!=='1'){
      const def=interactablesFor(this.state.chapter).find(i=>i.id===action.id);
      const pos=actor==='host'?this.playerPos:(this.guestTransform?new THREE.Vector3(this.guestTransform.x,this.guestTransform.y,this.guestTransform.z):null);
      if(def&&pos&&pos.distanceTo(new THREE.Vector3(def.x,def.y,def.z))>5){const msg='Bạn ở quá xa thiết bị này.';if(actor==='host')this.toast('ECHO',this.settings.lang==='vi'?msg:'You are too far from this device.');else this.session?.send({kind:'events',events:[{kind:'private-error',title:'ECHO',body:msg,bodyEn:'You are too far from this device.',sound:'error'}]});return}
    }
    const result=applyAction(this.state,actor,action);
    // Private events (own clue / vote / hint / lore) go only to the actor, never to the partner.
    const isPrivate=(e:GameEvent)=>e.kind.startsWith('private');
    const localEvents=result.events.filter(e=>!isPrivate(e)||actor==='host');
    const remoteEvents=result.events.filter(e=>!isPrivate(e)||actor==='guest');
    if(!result.ok&&result.message&&actor==='host')this.toast('ECHO',this.settings.lang==='vi'?result.message:(localizeEventText(result.message)||result.message));
    this.handleEvents(localEvents);this.updateHud();this.afterStateChange();this.broadcastState();
    if(remoteEvents.length)this.session?.send({kind:'events',events:remoteEvents});
    if(!result.ok&&actor==='guest'&&result.message)this.session?.send({kind:'events',events:[{kind:'private-error',title:'ECHO',body:result.message,bodyEn:localizeEventText(result.message),sound:'error'}]});
  }
  private broadcastState(){if(this.role==='host')this.session?.send({kind:'state',seq:++this.seq,state:sanitizeState(this.state,'guest')})}
  private afterStateChange(){this.saveCheckpoint();if(this.state.chapter!==this.lastChapter){const fade=$('fade');fade.style.opacity='1';setTimeout(()=>fade.style.opacity='0',450);this.lastChapter=this.state.chapter;if(this.inGame){this.loadWorld(this.state.chapter);const spawn=this.world!.spawns[this.role];this.playerPos.copy(spawn);this.yaw=Math.PI;this.audio.startAmbience(this.state.chapter);this.cutsceneShownAt=Date.now();this.showSubtitle('ECHO',this.settings.lang==='vi'?chapterDef(this.state.chapter).introVi:chapterDef(this.state.chapter).introEn,7000);this.toast(chapterDef(this.state.chapter).title,this.settings.lang==='vi'?chapterDef(this.state.chapter).subtitleVi:chapterDef(this.state.chapter).subtitleEn)}}if(this.state.completed)this.showEnding()}
  private saveCheckpoint(){this.save.checkpoint=structuredClone(this.state);this.save.unlockedChapter=Math.max(this.save.unlockedChapter,this.state.chapter);this.state.achievements.forEach(a=>{if(!this.save.achievements.includes(a))this.save.achievements.push(a)});writeSave(this.save);this.updateContinue()}
  private handleEvents(events:GameEvent[]){for(const raw of events){const e=raw as BilingualGameEvent;const title=this.settings.lang==='en'&&e.titleEn?e.titleEn:e.title;const body=this.settings.lang==='en'&&e.bodyEn!==undefined?e.bodyEn:(e.body||'');if(e.sound)this.audio.play(e.sound);
      if(e.kind==='private-hint'){const step=chapterDef(this.state.chapter).steps[this.state.step];const hints=this.settings.lang==='vi'?step.hintsVi:step.hintsEn;const idx=Math.max(0,Math.min(Number(e.body||0),hints.length-1));this.toast(t(this.settings.lang,'hintTitle'),hints[idx]);this.showSubtitle('ECHO',hints[idx],6500);continue}
      if(e.kind==='private-clue')continue;
      if(e.sound==='door')this.audio.spatial('door',0,2.2,4);if(e.sound==='success')this.audio.spatial('success',0,2.4,6);
      if(e.sound==='power')this.audio.spatial('power',0,2.4,7);if(e.sound==='item')this.audio.spatial('pickup',this.playerPos.x,1.6,this.playerPos.z);
      if(e.sound==='error')this.audio.spatial('fail',this.playerPos.x,1.6,this.playerPos.z);if(e.kind==='achievement')this.toast('★ '+t(this.settings.lang,'achievement'),ACHIEVEMENTS[e.achievement||'']?.[this.settings.lang]||title);else if(title)this.toast(title,body);if(e.kind==='lore'||e.kind==='secret'||e.kind==='choice')this.showSubtitle('ECHO',body||title,6500)}}
  private updateHud(force=false){
    const def=chapterDef(this.state.chapter),step=def.steps[Math.min(this.state.step,def.steps.length-1)];
    $('hud-chapter').textContent=`${def.title} · ${Math.min(this.state.step+1,def.steps.length)}/${def.steps.length}`;$('hud-objective').textContent=this.settings.lang==='vi'?step.vi:step.en;$('hud-subobjective').textContent=this.settings.lang==='vi'?step.subVi:step.subEn;
    const key=`${this.state.chapter}:${this.state.step}`;this.audio.setIntensity(def.steps.length?this.state.step/def.steps.length:0);
    if(force||key!==this.lastObjectiveKey){this.lastObjectiveKey=key;const el=$('hud-objective');el.classList.remove('objective-pulse');void el.offsetWidth;el.classList.add('objective-pulse')}
    const inv=[...this.state.inventory.host,...this.state.inventory.guest];const unique=[...new Set(inv)];
    $('inventory-strip').innerHTML=unique.map(id=>`<span class="inv-chip">${ITEMS[id]?.icon||'◇'} ${ITEMS[id]?.[this.settings.lang]||id}</span>`).join('');
    this.updatePartnerCard();
    const cs=this.state.cutscene;const showCs=Boolean(cs?.active&&Date.now()-this.cutsceneShownAt<4000);
    $('cutscene-ui').classList.toggle('hidden',!showCs);
    if(showCs){$('cutscene-title').textContent=def.title;$('skip-cutscene').textContent=this.settings.lang==='vi'?'Bỏ qua (cả hai cùng bấm)':'Skip (both press)';$('skip-status').textContent=cs!.skipVotes.length?`${cs!.skipVotes.length}/2`:''}
  }
  private showEnding(){
    this.audio.ending();document.body.classList.add('cinematic');this.exitPointer();$('ending').classList.remove('hidden');$('hud').classList.add('hidden');this.updateLookPrompt();
    const ending=ENDINGS[this.state.ending||'escape']||ENDINGS.escape;const vi=this.settings.lang==='vi';
    $('ending-title').textContent=vi?ending.titleVi:ending.titleEn;
    const memoryNote=this.state.choices.memory==='preserve'?(vi?' Ký ức ECHO được giữ lại, nên quá khứ không bị xóa.':' ECHO’s memory was preserved, so the past was not erased.'):this.state.choices.memory==='delete'?(vi?' Ký ức ECHO đã bị xóa, và sự im lặng ấy sẽ đi theo hai bạn.':' ECHO’s memory was deleted, and that silence will follow you.'):'';
    const trustNote=this.state.choices.trust==='divided'?(vi?' Hai bạn từng bất đồng về sự thật, và vẫn chọn đi cùng nhau.':' You once disagreed about the truth, and still chose to walk together.'):this.state.choices.trust?(vi?' Hai bạn đã đồng thuận về sự thật trước khi mở cánh cửa cuối.':' You agreed on the truth before opening the final door.'):'';
    const echoMade=[1,2,3,4,5,6].filter(i=>this.state.choices[`echo${i}`]).length;
    const echoNote=echoMade?(vi?` HELIX-9 ghi lại ${echoMade}/6 quyết định chung của NOVA & KAI.`:` HELIX-9 recorded ${echoMade}/6 shared decisions by NOVA & KAI.`):'';
    const epilogue=echoChoiceEpilogue(this.state.choices,this.settings.lang);
    const fragments=[1,2,3,4,5,6].filter(i=>this.state.flags[`memory${i}`]).length;
    const inspected=Object.keys(this.state.flags).filter(k=>k.startsWith('inspect:')).length;
    const archiveNote=vi?`Hồ sơ hai bạn để lại: ${fragments}/6 mảnh ký ức ECHO, ${this.state.stats.secrets}/6 bí mật, ${inspected}/18 điểm quan sát.`:`The record you leave behind: ${fragments}/6 ECHO memory fragments, ${this.state.stats.secrets}/6 secrets, ${inspected}/18 inspection points.`;
    $('ending-body').textContent=(vi?ending.bodyVi:ending.bodyEn)+memoryNote+trustNote+echoNote+(epilogue.length?'\n\n'+epilogue.join('\n'):'')+'\n\n'+archiveNote;
    if(this.state.ending&&!this.save.endings.includes(this.state.ending)){this.save.endings.push(this.state.ending);this.save.completions++;this.save.unlockedChapter=6;writeSave(this.save)}
    const mins=Math.max(1,Math.round((Date.now()-this.state.stats.startedAt)/60000));
    const statLabels=vi?['Thời gian','Tương tác','Bí mật','Gợi ý','Thành tựu','Reset puzzle']:['Time','Interactions','Secrets','Hints','Achievements','Puzzle resets'];
    $('ending-stats').innerHTML=[[mins+'m',statLabels[0]],[this.state.stats.interactions,statLabels[1]],[this.state.stats.secrets,statLabels[2]],[this.state.stats.hints,statLabels[3]],[this.state.achievements.length,statLabels[4]],[this.state.stats.resets,statLabels[5]]].map(([v,l])=>`<div class="stat-card"><strong>${v}</strong><span>${l}</span></div>`).join('');
    $('credits').innerHTML=vi?'<strong>THE FORGOTTEN FACILITY</strong><br>NOVA & KAI · Dr. Elena Voss · ECHO · HELIX-9. Toàn bộ hình ảnh, âm thanh tổng hợp và nội dung được tạo nguyên bản cho dự án này.':'<strong>THE FORGOTTEN FACILITY</strong><br>NOVA & KAI · Dr. Elena Voss · ECHO · HELIX-9. All art, synthesized audio and content were created originally for this project.';
  }
  private leaveToMenu(){document.body.classList.remove('cinematic');this.session?.close();this.session=null;this.inGame=false;this.started=false;this.localReady=false;this.remoteReady=false;this.remoteProfile=null;this.exitPointer('leave');$('hud').classList.add('hidden');$('lobby').classList.remove('active');$('pause').classList.add('hidden');$('ending').classList.add('hidden');this.hideDisconnect();$('menu').classList.add('active');this.loadWorld(1,true);this.audio.startAmbience(0);this.updateContinue();this.updateLookPrompt()}
  private showDisconnect(){this.exitPointer();$('disconnect').classList.remove('hidden');$('disconnect-title').textContent=t(this.settings.lang,'disconnected');$('disconnect-body').textContent=this.role==='guest'?t(this.settings.lang,'hostLeft'):t(this.settings.lang,'partnerOffline');($('reconnect-btn') as HTMLElement).style.display=this.role==='guest'?'':'none';this.updateLookPrompt()}
  private hideDisconnect(){$('disconnect').classList.add('hidden')}
  private async reconnect(){if(this.role!=='guest')return;this.hideDisconnect();await this.joinRoom(this.roomCode,sessionStorage.getItem('tff.session.'+this.roomCode)||this.session?.sessionToken||'')}
  private async toggleVoice(){
    try{void this.audio.unlock();if(!this.voiceOn){await this.session?.enableVoice();this.voiceOn=true;this.muted=false;$('voice-btn').textContent='🎙 '+t(this.settings.lang,'voiceOff');this.toast('Voice',this.settings.lang==='vi'?'Mic đã bật. Người còn lại cũng cần bấm Voice.':'Microphone on. Your partner must also press Voice.')}
    else{this.muted=!this.muted;this.session?.setMicMuted(this.muted);$('voice-btn').textContent=this.muted?'🔇 Muted':'🎙 '+t(this.settings.lang,'voiceOff')}}
    catch{this.toast('Voice',this.settings.lang==='vi'?'Không cấp được quyền microphone.':'Microphone permission was not granted.')}
  }
  private onKey(e:KeyboardEvent,down:boolean){
    const key=e.key.toLowerCase();
    if(down&&this.inGame&&key==='escape'){e.preventDefault();e.stopPropagation();(document.activeElement as HTMLElement|null)?.blur?.();if(!$('terminal').classList.contains('hidden'))this.closeTerminal();else if(!$('modal').classList.contains('hidden'))this.closeModal();else if($('pause').classList.contains('hidden'))this.openPause();return}
    const target=e.target as HTMLElement;if(target.tagName==='INPUT'||target.tagName==='SELECT'||target.tagName==='TEXTAREA')return;
    if(down)this.keys.add(key);else this.keys.delete(key);
    if(!down||!this.inGame)return;
    if(key==='tab'||key==='i'){e.preventDefault();this.openInventory()}
    if(key==='f'){this.flashlight.intensity=this.flashlight.intensity?0:42;this.flashlight.castShadow=this.flashlight.intensity>0&&this.effectiveQuality()!=='low';this.audio.play('switch')}
    if(key==='e'&&this.nearestId)this.interact(this.nearestId);
    if(key==='h')this.dispatch({type:'hint'});
    if(key==='q')this.sendPing();
    if(key==='v'){const qc=$('quick-chat');qc.classList.toggle('hidden');qc.innerHTML=(this.settings.lang==='vi'?['1 — Tôi thấy rồi','2 — Chờ tôi','3 — Đếm rồi bấm cùng lúc','4 — Đọc manh mối cho tôi']:['1 — I see it','2 — Wait for me','3 — Count, then press together','4 — Read me your clue']).join('<br>')}
    if(['1','2','3','4'].includes(key)){const texts=this.settings.lang==='vi'?['Tôi thấy rồi.','Chờ tôi một chút.','Đếm rồi bấm cùng lúc nhé.','Đọc manh mối của bạn cho tôi nghe.']:['I see it.','Wait for me a moment.','Count, then press together.','Read me your clue.'];const text=texts[Number(key)-1];this.toast(this.profile.name,text);this.session?.send({kind:'quickchat',from:this.profile.name,text});$('quick-chat').classList.add('hidden')}
  }
  private sendPing(){const dir=new THREE.Vector3();this.camera.getWorldDirection(dir);const pos=this.playerPos.clone().add(dir.multiplyScalar(7));pos.y=Math.max(.4,pos.y);this.state.stats.pings++;this.showPing(pos,this.profile.name);this.session?.send({kind:'ping',from:this.profile.name,pos:{x:pos.x,y:pos.y,z:pos.z}});this.audio.play('ping')}
  private showPing(pos:THREE.Vector3,from:string){this.pingPos=pos;this.pingUntil=performance.now()+6000;this.toast('Ping',from);this.audio.spatial('ping',pos.x,pos.y,pos.z)}
  private interact(id:string){
    const def=interactablesFor(this.state.chapter).find(i=>i.id===id);if(!def)return;this.audio.unlock();
    if(def.kind==='choice'){this.openTerminal(id);return}
    if(def.kind==='terminal'){this.openTerminal(id);if(!id.endsWith('-keypad')&&id!=='ch2-host-tuner'&&id!=='ch4-guest-pressure')this.dispatch({type:'interact',id});return}
    this.dispatch({type:'interact',id});
  }
  private openTerminal(id:string){
    this.terminalId=id;this.codeBuffer='';this.exitPointer('overlay');$('terminal').classList.remove('hidden');$('terminal').classList.add('active');this.updateLookPrompt();
    const title=$('terminal-title'),body=$('terminal-body'),actions=$('terminal-actions');actions.innerHTML='';
    const vi=this.settings.lang==='vi';const callsign=this.role==='host'?'NOVA':'KAI';
    if(id.endsWith('-echo-choice')){const def2=ECHO_CHOICES[this.state.chapter];title.textContent=vi?def2.titleVi:def2.titleEn;
      body.innerHTML=`<p>${escapeHtml(vi?def2.promptVi:def2.promptEn)}</p>${this.state.choices[`echo${this.state.chapter}`]?`<p><strong>${vi?'Hai bạn đã quyết định điều này.':'You have already decided this together.'}</strong></p>`:''}`;
      if(!this.state.choices[`echo${this.state.chapter}`])def2.options.forEach(o=>{const b=document.createElement('button');b.className='terminal-btn choice-btn';b.innerHTML=`<strong>${escapeHtml(vi?o.labelVi:o.labelEn)}</strong><small>${escapeHtml(vi?o.descVi:o.descEn)}</small>`;b.onclick=()=>{this.dispatch({type:'choice',id,value:o.value});this.closeTerminal()};actions.appendChild(b)});return}
    else if(id==='ch5-host-logic-clue'){title.textContent=vi?'Bảng chân trị — chỉ máy của bạn':'Truth table — your screen only';
      const sol=this.state.data.gateSolution as Record<string,boolean>|undefined;
      const clueText=sol?Object.entries(sol).map(([k,v])=>`${k.toUpperCase()} ${v?(vi?'BẬT':'ON'):(vi?'TẮT':'OFF')}`).join(' · '):(vi?'Bảng chân trị chưa sẵn sàng.':'Truth table not ready.');
      body.innerHTML=`<p>${vi?'Đọc trạng thái từng cổng cho KAI nghe. Màn hình này không hiện trên máy của họ.':'Read each gate state to KAI. This screen is not shown on their computer.'}</p><div class="clue-box">${escapeHtml(clueText)}</div>`}
    else if(id.endsWith('-clue')||id.endsWith('-message')){title.textContent=vi?`Manh mối riêng của ${callsign}`:`${callsign}’s private clue`;body.innerHTML=`<p>${vi?'Màn hình này chỉ hiện trên máy của bạn. Hãy đọc cho người còn lại nghe.':'This screen is only shown on your computer. Read it to your partner.'}</p><div class="clue-box">${escapeHtml(privateClueForLang(this.state.privateClues[this.role],this.settings.lang))}</div>`}
    else if(id.endsWith('-keypad')){title.textContent=vi?'Nhập mã của bạn':'Enter your code';body.innerHTML=`<p>${vi?'Nhập dãy ký hiệu người còn lại đọc cho bạn.':'Enter the symbol sequence your partner read to you.'}</p><div class="code-display" id="code-display">— — — —</div>`;
      ['◆','▲','●','■','✦','⬟','⬢','✚'].forEach(sym=>{const b=document.createElement('button');b.className='terminal-btn';b.textContent=sym;b.onclick=()=>{if(this.codeBuffer.split(' ').filter(Boolean).length<4){this.codeBuffer=(this.codeBuffer+' '+sym).trim();$('code-display').textContent=this.codeBuffer;this.audio.play('terminal')}};actions.appendChild(b)});
      const clear=document.createElement('button');clear.className='terminal-btn';clear.textContent=vi?'Xóa':'Clear';clear.onclick=()=>{this.codeBuffer='';$('code-display').textContent='— — — —'};actions.appendChild(clear);
      const submit=document.createElement('button');submit.className='terminal-btn';submit.textContent=vi?'Xác nhận':'Submit';submit.onclick=()=>{this.dispatch({type:'terminal',id,value:this.codeBuffer});this.closeTerminal()};actions.appendChild(submit);return}
    else if(LORE[id]){title.textContent=vi?LORE[id].titleVi:LORE[id].titleEn;body.innerHTML=`<p>${escapeHtml(vi?LORE[id].bodyVi:LORE[id].bodyEn)}</p>`}
    else if(id==='ch2-host-tuner'||id==='ch4-guest-pressure'){
      const isFreq=id==='ch2-host-tuner';title.textContent=isFreq?(vi?'Chỉnh tần số điện':'Tune power frequency'):(vi?'Chỉnh áp suất':'Tune pressure');
      const min=isFreq?35:150,max=isFreq?65:360,step=isFreq?.1:1,unit=isFreq?'Hz':'kPa',start=isFreq?50:250;
      body.innerHTML=`<p>${vi?'Nhập giá trị người còn lại đọc cho bạn.':'Enter the value your partner read to you.'}</p><div class="code-display" id="slider-display">${start} ${unit}</div><input id="terminal-slider" type="range" min="${min}" max="${max}" step="${step}" value="${start}">`;
      const slider=body.querySelector('#terminal-slider') as HTMLInputElement;slider.oninput=()=>{$('slider-display').textContent=`${slider.value} ${unit}`};
      const submit=document.createElement('button');submit.className='terminal-btn';submit.textContent=vi?'Xác nhận':'Submit';submit.onclick=()=>{this.dispatch({type:'terminal',id,value:Number(slider.value)});this.closeTerminal()};actions.appendChild(submit);return}
    else if(id.endsWith('-trust')||id.endsWith('-memory')||id.endsWith('-ending')){
      const options=id.endsWith('-trust')?[['echo',vi?'Tin ECHO':'Trust ECHO',vi?'ECHO nói nhật ký đã bị sửa.':'ECHO says the log was altered.'],['log',vi?'Tin nhật ký của Dr. Elena Voss':'Trust Dr. Elena Voss’s log',vi?'Nhật ký nói ECHO đã sửa ký ức.':'The log says ECHO altered memories.']]
        :id.endsWith('-memory')?[['preserve',vi?'Giữ lại ký ức ECHO':'Preserve ECHO memory',vi?'Quá khứ của HELIX-9 không bị xóa.':'HELIX-9’s past is not erased.'],['delete',vi?'Xóa ký ức ECHO':'Delete ECHO memory',vi?'ECHO sẽ quên, và sự im lặng đi theo hai bạn.':'ECHO will forget, and the silence follows you.']]
        :[['escape',vi?'Thoát cùng nhau':'Escape together',vi?'Bước qua cổng bình minh, mang theo câu chuyện.':'Walk through the dawn gate, carrying the story.'],['merge',vi?'Hòa nhập với ECHO':'Merge with ECHO',vi?'Ở lại viết lại HELIX-9 thành nơi trú ẩn.':'Stay and rewrite HELIX-9 as a shelter.'],['destroy',vi?'Phá hủy HELIX-9':'Destroy HELIX-9',vi?'Chôn vùi cơ sở và cái giá của quên lãng.':'Bury the facility, at the price of oblivion.']];
      title.textContent=id.endsWith('-ending')?(vi?'Chọn kết thúc':'Choose the ending'):(vi?'Quyết định chung':'Shared decision');
      body.innerHTML=`<p>${vi?'Phiếu của bạn không hiện trên máy người còn lại. Kết quả chỉ công bố khi cả hai đã bỏ phiếu; một số quyết định cần đồng thuận.':'Your vote is not shown on your partner’s screen. The result is revealed only after both votes; some decisions require consensus.'}</p>`;
      options.forEach(([value,label,desc])=>{const b=document.createElement('button');b.className='terminal-btn choice-btn';b.innerHTML=`<strong>${escapeHtml(label)}</strong><small>${escapeHtml(desc)}</small>`;b.onclick=()=>{this.dispatch({type:'choice',id,value});this.closeTerminal()};actions.appendChild(b)});return}
    else{title.textContent='ECHO Terminal';body.innerHTML='<p>—</p>'}
    const close=document.createElement('button');close.className='terminal-btn';close.textContent=vi?'Đóng':'Close';close.onclick=()=>this.closeTerminal();actions.appendChild(close);
  }
  private closeTerminal(){(document.activeElement as HTMLElement|null)?.blur?.();$('terminal').classList.add('hidden');$('terminal').classList.remove('active');if(this.inGame)this.lockPointer(true)}
  private openModal(html:string,kind=''){this.modalKind=kind;$('modal-content').innerHTML=html;$('modal').classList.remove('hidden');$('modal').classList.add('active');this.exitPointer('overlay');this.updateLookPrompt()}
  private closeModal(){const kind=this.modalKind;this.modalKind='';(document.activeElement as HTMLElement|null)?.blur?.();$('modal').classList.add('hidden');$('modal').classList.remove('active');if(this.inGame&&(kind==='settings'||!this.modalReturnPause)){this.modalReturnPause=false;$('pause').classList.add('hidden');$('pause').classList.remove('active');this.lockPointer(true)}else if(this.modalReturnPause&&this.inGame){this.modalReturnPause=false;$('pause').classList.remove('hidden');$('pause').classList.add('active');this.updateLookPrompt()}}
  private backToPauseFromModal(){this.modalKind='';this.modalReturnPause=false;(document.activeElement as HTMLElement|null)?.blur?.();$('modal').classList.add('hidden');$('modal').classList.remove('active');if(this.inGame)this.openPause()}
  private openSettings(fromPause=false){
    if(fromPause){this.modalReturnPause=true;$('pause').classList.add('hidden');$('pause').classList.remove('active')}
    const s=this.settings,vi=s.lang==='vi';
    this.openModal(`<p class="eyebrow">SYSTEM</p><h2>${t(s.lang,'settings')}</h2><div class="settings-grid">
      ${selectSetting('quality',vi?'Chất lượng đồ họa':'Graphics quality',s.quality,[['auto','Auto'],['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']])}
      ${selectSetting('lang',vi?'Ngôn ngữ':'Language',s.lang,[['vi','Tiếng Việt'],['en','English']])}
      ${rangeSetting('fov','FOV',s.fov,60,100,1)}${rangeSetting('sensitivity',vi?'Độ nhạy chuột':'Mouse sensitivity',s.sensitivity,.3,2,.05)}
      ${rangeSetting('master',vi?'Âm lượng tổng':'Master volume',s.master,0,1,.01)}${rangeSetting('music',vi?'Nhạc':'Music',s.music,0,1,.01)}
      ${rangeSetting('sfx',vi?'Hiệu ứng':'Effects',s.sfx,0,1,.01)}${rangeSetting('ambience',vi?'Môi trường':'Ambience',s.ambience,0,1,.01)}
      ${rangeSetting('voice','Voice',s.voice,0,1,.01)}
      ${checkSetting('invertY',vi?'Đảo trục Y':'Invert Y',s.invertY)}${checkSetting('headBob','Head bob',s.headBob)}
      ${checkSetting('cameraShake',vi?'Rung camera':'Camera shake',s.cameraShake)}${checkSetting('subtitles',vi?'Phụ đề':'Subtitles',s.subtitles)}
    </div>${this.inGame?`<button id="settings-resume" class="menu-btn" type="button">${vi?'Chơi tiếp & khóa chuột':'Resume & capture mouse'}</button><button id="settings-back-pause" class="menu-btn" type="button">${vi?'Quay lại Tạm dừng':'Back to Pause'}</button>`:''}<p id="perf-diagnostic">${this.perfText()}</p><p>${vi?'Thay đổi áp dụng ngay và được lưu trên máy này.':'Changes apply immediately and are saved on this computer.'}</p>`,'settings');
    const sr=document.getElementById('settings-resume');if(sr)sr.onclick=()=>this.resumeGame();const sb=document.getElementById('settings-back-pause');if(sb)sb.onclick=()=>this.backToPauseFromModal();
    $('modal-content').querySelectorAll('[data-setting]').forEach(el=>{el.addEventListener('input',()=>{const key=(el as HTMLElement).dataset.setting as keyof Settings;const input=el as HTMLInputElement;const val=input.type==='checkbox'?input.checked:input.type==='range'?Number(input.value):input.value;(this.settings as any)[key]=val;this.applySettings();this.saveSettings();if(key==='lang')this.openSettings(fromPause)})});
  }
  private openGuide(fromPause=false){if(fromPause){this.modalReturnPause=true;$('pause').classList.add('hidden');$('pause').classList.remove('active')}const vi=this.settings.lang==='vi';this.openModal(`<p class="eyebrow">FIELD MANUAL</p><h2>${t(this.settings.lang,'guide')}</h2>
    <div class="settings-grid"><div><h3>${vi?'Di chuyển':'Movement'}</h3><ul><li><kbd>W A S D</kbd> ${vi?'di chuyển':'move'}</li><li><kbd>Shift</kbd> ${vi?'chạy':'run'} · <kbd>Ctrl/C</kbd> ${vi?'ngồi':'crouch'} · <kbd>Space</kbd> ${vi?'nhảy':'jump'}</li><li>${vi?'Bấm màn hình khóa chuột để nhìn quanh · Chuột phải hiện/ẩn con chuột':'Click screen to capture mouse and look · Right-click shows/hides cursor'}</li></ul></div>
    <div><h3>${vi?'Phối hợp':'Co-op'}</h3><ul><li><kbd>E</kbd> ${vi?'tương tác':'interact'} · <kbd>F</kbd> ${vi?'đèn pin':'flashlight'}</li><li><kbd>Q</kbd> ping · <kbd>V</kbd> + <kbd>1-4</kbd> quick chat</li><li><kbd>Tab</kbd> ${vi?'hành trang':'inventory'} · <kbd>H</kbd> ${vi?'gợi ý':'hint'}</li></ul></div></div>
    <p>${vi?'Mỗi người nhìn thấy thông tin khác nhau. Hãy nói chuyện thật với nhau; game không hiển thị manh mối riêng hay phiếu bầu của người còn lại trên máy của bạn. Chủ phòng mang mã danh NOVA, khách mang mã danh KAI.':'Each player sees different information. Talk to each other; the game does not show your partner’s private clue or vote on your computer. The host carries the callsign NOVA, the guest KAI.'}</p>`)}
  private openAbout(){const vi=this.settings.lang==='vi';this.openModal(`<p class="eyebrow">ECHO ARCHIVE</p><h2>THE FORGOTTEN FACILITY</h2><p>${vi?'Năm 2087, NOVA và KAI tỉnh dậy trong HELIX-9, cơ sở nghiên cứu dưới lòng đất do Dr. Elena Voss xây dựng và AI ECHO kiểm soát. Đây là game co-op first-person nguyên bản cho đúng hai người trên hai máy tính, với puzzle bất đối xứng và lựa chọn chung.':'In 2087, NOVA and KAI wake inside HELIX-9, an underground research facility built by Dr. Elena Voss and controlled by the AI ECHO. This is an original first-person co-op game for exactly two players on two computers, built around asymmetric puzzles and shared choices.'}</p><p>${vi?'Toàn bộ hình ảnh, âm thanh tổng hợp và nội dung trong bản này được tạo nguyên bản cho dự án.':'All art, synthesized audio and content in this build were created originally for the project.'}</p>`)}
  private openChapters(){const vi=this.settings.lang==='vi';this.openModal(`<p class="eyebrow">CAMPAIGN</p><h2>${t(this.settings.lang,'chapters')}</h2><div class="chapter-list">${CHAPTERS.map(c=>{const unlocked=c.id<=this.save.unlockedChapter;return`<button class="chapter-card" data-chapter="${c.id}" ${unlocked?'':'disabled'}><span><strong>${c.title}</strong><br><small>${vi?c.subtitleVi:c.subtitleEn}</small></span><span>${unlocked?t(this.settings.lang,'playChapter'):t(this.settings.lang,'lockedChapter')}</span></button>`}).join('')}</div>`);
    $('modal-content').querySelectorAll('[data-chapter]').forEach(b=>b.addEventListener('click',()=>{this.closeModal();void this.createRoom(Number((b as HTMLElement).dataset.chapter))}))}
  private openInventory(){const vi=this.settings.lang==='vi';const mine=this.state.inventory[this.role],partner=this.state.inventory[this.role==='host'?'guest':'host'];
    const cards=[...mine.map(id=>({id,owner:vi?'Bạn cầm':'You carry'})),...partner.map(id=>({id,owner:vi?'Người còn lại cầm':'Partner carries'}))];
    this.openModal(`<p class="eyebrow">INVENTORY</p><h2>${t(this.settings.lang,'inventory')}</h2>${cards.length?`<div class="inventory-grid">${cards.map(({id,owner})=>`<button class="item-card" data-item="${id}"><span class="item-icon">${ITEMS[id]?.icon||'◇'}</span><strong>${ITEMS[id]?.[this.settings.lang]||id}</strong><p>${owner}</p><p>${this.settings.lang==='vi'?ITEMS[id]?.descVi:ITEMS[id]?.descEn}</p></button>`).join('')}</div>`:`<p>${vi?'Hành trang trống. Vật phẩm nhặt được sẽ xuất hiện ở đây để quan sát và sử dụng.':'Your inventory is empty. Collected items appear here for inspection and use.'}</p>`}`);
    $('modal-content').querySelectorAll('[data-item]').forEach(b=>b.addEventListener('click',()=>{const id=(b as HTMLElement).dataset.item;if(id){this.closeModal();this.toast(ITEMS[id]?.[this.settings.lang]||id,vi?'Mang vật phẩm tới thang máy/cổng ở phía bắc.':'Take the item to the elevator/gate in the north.')}}))}
  private openPause(){if(!this.inGame)return;$('pause').classList.remove('hidden');$('pause').classList.add('active');this.exitPointer('pause');$('look-prompt').classList.add('hidden');$('resume-btn').focus({preventScroll:true})}
  private resumeGame(){this.modalKind='';(document.activeElement as HTMLElement|null)?.blur?.();this.modalReturnPause=false;$('pause').classList.add('hidden');$('pause').classList.remove('active');$('modal').classList.add('hidden');$('modal').classList.remove('active');this.lockPointer(true)}
  private noOverlay(){return ['pause','terminal','modal','ending','disconnect'].every(id=>$(id).classList.contains('hidden'))}
  private canLook(){return this.inGame&&this.noOverlay()}
  private look(dx:number,dy:number){if(!this.canLook())return;if(this.state.cutscene?.active)this.cutsceneShownAt=0;const k=.0021*this.settings.sensitivity;this.yaw-=dx*k;this.pitch-=(this.settings.invertY?-1:1)*dy*k;this.pitch=Math.max(-1.45,Math.min(1.45,this.pitch))}
  private exitPointer(reason:'cursor'|'overlay'|'pause'|'leave'='overlay'){this.unlockReason=document.pointerLockElement?reason:'none';this.intentionalUnlock=Boolean(document.pointerLockElement);this.desiredPointerLock=false;this.pointerLockFailed=false;this.lockRetryDeadline=0;window.clearTimeout(this.relockTimer);if(document.pointerLockElement)this.lastPointerUnlockAt=performance.now();document.exitPointerLock?.()}
  private pointerCooldownMs(){return Math.max(0,1450-(performance.now()-this.lastPointerUnlockAt))}
  private scheduleRelock(){window.clearTimeout(this.relockTimer);if(!this.desiredPointerLock||!this.canLook()||document.pointerLockElement)return;const delay=Math.max(60,this.pointerCooldownMs()+60);this.relockTimer=window.setTimeout(()=>{if(this.desiredPointerLock&&this.canLook()&&!document.pointerLockElement&&performance.now()<this.lockRetryDeadline)this.lockPointer()},delay)}
  private updateLookPrompt(failed=false){const el=$('look-prompt');const show=this.canLook()&&!document.pointerLockElement;el.classList.toggle('hidden',!show);el.classList.toggle('fullscreen',show&&(failed||this.pointerLockFailed||this.pointerCooldownMs()>0));if(show){const vi=this.settings.lang==='vi';const waiting=this.pointerCooldownMs()>0;el.innerHTML=(failed||this.pointerLockFailed||waiting)?(vi?`<strong>${waiting?'Đang chờ khóa chuột…':'Bấm một lần để khóa chuột'}</strong><span>Bấm bất kỳ đâu trên màn hình này để ẩn con chuột & nhìn quanh · Chuột phải hiện/ẩn con chuột</span>`:`<strong>${waiting?'Waiting to capture mouse…':'Click once to capture mouse'}</strong><span>Click anywhere on this screen to hide the cursor & look around · Right-click shows/hides cursor</span>`):(vi?'<strong>Bấm để khóa chuột & nhìn quanh</strong><span>Chuột phải: hiện/ẩn con chuột · Giữ chuột trái kéo để nhìn · Esc tạm dừng</span>':'<strong>Click to capture mouse & look around</strong><span>Right-click: show/hide cursor · Hold left mouse and drag · Esc to pause</span>')}}
  private lockPointer(fromGesture=false){
    if(!this.canLook()||document.pointerLockElement||(!fromGesture&&performance.now()-this.pointerLockRequestAt<500)||(fromGesture&&performance.now()-this.pointerLockRequestAt<120))return;
    this.pointerLockRequestAt=performance.now();this.desiredPointerLock=true;this.intentionalUnlock=false;this.unlockReason='none';
    if(fromGesture)this.lockRetryDeadline=performance.now()+6000;
    const cooldown=this.pointerCooldownMs();
    if(cooldown>0){this.pointerLockFailed=true;this.updateLookPrompt(true);this.scheduleRelock();return}
    const canvas=$<HTMLCanvasElement>('game-canvas');
    const fail=()=>{this.pointerLockFailed=true;this.updateLookPrompt(true);this.scheduleRelock()};
    try{
      const req=(canvas.requestPointerLock as any)({unadjustedMovement:true});
      if(req?.catch)req.catch(()=>{try{const retry=canvas.requestPointerLock() as any;if(retry?.catch)retry.catch(fail)}catch{fail()}});
    }catch{
      try{const req=canvas.requestPointerLock() as any;if(req?.catch)req.catch(fail)}catch{fail()}
    }
    this.updateLookPrompt();
  }
  private applySettings(){applyI18n(this.settings.lang);$('lang-toggle').textContent=this.settings.lang==='vi'?'EN':'VI';this.camera.fov=this.settings.fov;this.camera.updateProjectionMatrix();this.audio.applySettings(this.settings);this.resize();this.updateLookPrompt();if(this.inGame)this.updateHud(true);this.renderLobbySafe()}
  private renderLobbySafe(){if($('lobby').classList.contains('active'))this.renderLobby()}
  private saveSettings(){this.save.settings=this.settings;writeSave(this.save)}
  private adjustAuto(now=performance.now(),force=false){if(this.settings.quality!=='auto'||!this.inGame||(this.softwareGl&&!force))return;const dpr=devicePixelRatio||1;if(this.frameEmaMs>22){const factor=Math.max(.68,Math.min(.94,Math.sqrt(16.7/this.frameEmaMs)));this.autoScale=Math.max(.65,this.autoScale*factor);const oldTier=this.autoTier;if(this.frameEmaMs>55)this.autoTier=Math.min(3,this.autoTier+2);else if(this.frameEmaMs>34||this.autoScale<=.82)this.autoTier=Math.min(3,this.autoTier+1);this.lastAutoAt=now;this.resize();if(this.autoTier>=2&&oldTier<2&&this.world){const pos=this.playerPos.clone();this.loadWorld(this.worldChapter||this.state.chapter,false,true);this.playerPos.copy(pos);this.partnerKey='';this.rebuildPartner()}}else if(this.frameEmaMs<13&&now-this.lastAutoUpAt>4000){this.lastAutoUpAt=now;const cap=Math.min(dpr,1.35);if(this.autoTier>0&&this.autoScale>=cap-.01){this.autoTier--;this.resize();if(this.autoTier<2&&this.world){const pos=this.playerPos.clone();this.loadWorld(this.worldChapter||this.state.chapter,false,true);this.playerPos.copy(pos);this.partnerKey='';this.rebuildPartner()}}else if(this.autoScale<cap){this.autoScale=Math.min(cap,this.autoScale*1.05);this.resize()}}}
  private perfText(){const vi=this.settings.lang==='vi';const px=Math.round(this.renderer.domElement.width*this.renderer.domElement.height/10000)/100;return vi?`Hiệu năng: ${this.fps} FPS · ${this.frameEmaMs.toFixed(1)} ms/frame · render scale ${this.renderScale.toFixed(2)} · ${px} MP · ${this.renderer.info.render.calls} draw calls · ${Math.round(this.renderer.info.render.triangles/1000)}k triangles${this.settings.quality==='auto'?` · Auto tier ${this.autoTier}`:''}`:`Performance: ${this.fps} FPS · ${this.frameEmaMs.toFixed(1)} ms/frame · render scale ${this.renderScale.toFixed(2)} · ${px} MP · ${this.renderer.info.render.calls} draw calls · ${Math.round(this.renderer.info.render.triangles/1000)}k triangles${this.settings.quality==='auto'?` · Auto tier ${this.autoTier}`:''}`}
  private resize(){const w=innerWidth,h=innerHeight;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();const q=this.effectiveQuality();const dpr=devicePixelRatio||1;let scale=q==='low'?.7:q==='medium'?Math.min(dpr,1.1):q==='high'?Math.min(dpr,1.35):q==='ultra'?Math.min(dpr,1.75):Math.min(this.autoScale,Math.min(dpr,1.35));const maxPixels=q==='ultra'?6220800:q==='high'?3732480:q==='auto'?3110400:q==='medium'?2592000:1440000;scale=Math.min(scale,Math.sqrt(maxPixels/Math.max(1,w*h)));this.renderScale=scale;this.renderer.setPixelRatio(scale);this.renderer.setSize(w,h);this.renderer.shadowMap.enabled=q!=='low'&&!(q==='auto'&&this.autoTier>=2);
    if(q!=='low')this.ensurePost();
    this.composer?.setPixelRatio(scale);this.composer?.setSize(w,h);if(this.gradePass)this.gradePass.uniforms.uTexel.value.set(1/Math.max(1,w*scale),1/Math.max(1,h*scale));
    const aniso=Math.min(this.renderer.capabilities.getMaxAnisotropy(),q==='low'?4:q==='medium'?8:16);this.scene.traverse(o=>{const m=(o as any).material;for(const mat of Array.isArray(m)?m:m?[m]:[])for(const v of Object.values(mat))if((v as any)?.isTexture){(v as any).anisotropy=aniso;(v as any).needsUpdate=true}});
    if(this.bloomPass){this.bloomPass.enabled=q!=='low'&&!(q==='auto'&&this.autoTier>=1);this.bloomPass.strength=q==='ultra'?.17:q==='high'?.14:.11}
    this.scene.environmentIntensity=q==='low'?.12:q==='ultra'?.28:.2;
    if(this.lastQuality&&this.lastQuality!==q&&this.world){const ch=this.worldChapter||this.state.chapter;const pos=this.playerPos.clone();this.loadWorld(ch,!this.inGame,true);this.playerPos.copy(pos);this.partnerKey='';if(this.inGame)this.rebuildPartner()}
    this.lastQuality=q}
  private toast(title:string,body=''){const stack=$('toast-stack');const el=document.createElement('div');el.className='toast';el.innerHTML=`<strong>${escapeHtml(title)}</strong><span>${escapeHtml(body)}</span>`;stack.appendChild(el);setTimeout(()=>{el.style.opacity='0';setTimeout(()=>el.remove(),350)},4200);while(stack.children.length>3)stack.firstChild?.remove()}
  private showSubtitle(speaker:string,text:string,ms=4500){if(!this.settings.subtitles)return;const token=++this.subtitleToken;$('subtitle-speaker').textContent=speaker;$('subtitle-text').textContent=text;$('subtitle').classList.remove('hidden');setTimeout(()=>{if(token===this.subtitleToken)$('subtitle').classList.add('hidden')},ms)}
  private updatePlayer(dt:number){
    const speedBase=this.keys.has('shift')?6.4:this.keys.has('control')||this.keys.has('c')?2.1:4.1;
    const forward=new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));const right=new THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    const move=new THREE.Vector3();if(this.keys.has('w'))move.add(forward);if(this.keys.has('s'))move.sub(forward);if(this.keys.has('d'))move.add(right);if(this.keys.has('a'))move.sub(right);
    const moving=move.lengthSq()>0;if(moving){move.normalize().multiplyScalar(speedBase*dt);this.playerPos.add(move)}
    if(this.keys.has(' ')&&this.grounded){this.velY=4.4;this.grounded=false}
    this.velY-=11*dt;this.playerPos.y+=this.velY*dt;const eye=this.keys.has('control')||this.keys.has('c')?1.18:1.7;
    if(this.playerPos.y<=eye){this.playerPos.y=eye;this.velY=0;this.grounded=true}
    if(this.world)resolveCollision(this.playerPos,this.world.colliders,.42,Boolean(this.state.flags.doorOpen));
    const bob=moving&&this.settings.headBob?Math.sin(this.elapsed*(this.keys.has('shift')?11:8))*.035:0;
    this.camera.position.copy(this.playerPos);this.camera.position.y+=bob;
    this.camera.rotation.order='YXZ';this.camera.rotation.y=this.yaw;this.camera.rotation.x=this.pitch;this.camera.rotation.z=0;
    const dir=new THREE.Vector3();this.camera.getWorldDirection(dir);this.flashlight.position.copy(this.camera.position);this.flashlight.target.position.copy(this.camera.position).add(dir.multiplyScalar(10));
    this.audio.setListener(this.playerPos.x,this.playerPos.y,this.playerPos.z,-Math.sin(this.yaw),Math.sin(this.pitch),-Math.cos(this.yaw));
    if(moving&&this.grounded&&performance.now()-this.footstepAt>(this.keys.has('shift')?300:430)){this.footstepAt=performance.now();this.audio.footstep(this.state.chapter,this.keys.has('shift'))}
    const anim=!moving?'idle':this.keys.has('control')||this.keys.has('c')?'crouch':this.keys.has('shift')?'run':'walk';
    if(performance.now()-this.lastTransformSend>50){this.lastTransformSend=performance.now();this.session?.sendTransform({x:this.playerPos.x,y:this.playerPos.y,z:this.playerPos.z,yaw:this.yaw,pitch:this.pitch,anim,flashlight:this.flashlight.intensity>0})}
    this.updateInteractPrompt();
  }
  private updateInteractPrompt(){
    let best='';let bestDist=3.6;const camDir=new THREE.Vector3();this.camera.getWorldDirection(camDir);
    for(const def of interactablesFor(this.state.chapter)){if(def.role!=='either'&&def.role!==this.role)continue;if(!isInteractableVisible(this.state,def.id))continue;
      const pos=new THREE.Vector3(def.x,def.y,def.z);const dist=this.playerPos.distanceTo(pos);const to=pos.clone().sub(this.playerPos).normalize();const facing=camDir.dot(to);
      if(dist<bestDist&&facing>.25){best=def.id;bestDist=dist}}
    this.nearestId=best;const prompt=$('interact-prompt');
    if(best){const def=interactablesFor(this.state.chapter).find(i=>i.id===best)!;const tag=def.id.endsWith('-echo-choice')?(this.settings.lang==='vi'?' · quyết định chung':' · shared choice'):(def.id.includes('-clue')||def.id.endsWith('-message'))?(this.settings.lang==='vi'?' · chỉ máy của bạn':' · your screen only'):'';prompt.querySelector('span')!.textContent=(this.settings.lang==='vi'?def.labelVi:def.labelEn)+tag;prompt.classList.remove('hidden')}
    else prompt.classList.add('hidden');
  }
  private animate=()=>{
    requestAnimationFrame(this.animate);const nowMs=performance.now();
    // Render throttling: menu/lobby background 15fps, any full-screen
    // overlay (pause/terminal/ending) 15fps, hidden tab ~4fps, Low
    // in-game capped at 30fps. The background scene must never
    // starve UI/network timers on a weak CPU.
    const overlay=this.inGame&&(!$('pause').classList.contains('hidden')||!$('terminal').classList.contains('hidden')||!$('ending').classList.contains('hidden'));
    const minInterval=document.hidden?250:!this.inGame||overlay?66:this.effectiveQuality()==='low'?33:0;
    if(nowMs-this.lastRenderAt<minInterval)return;this.lastRenderAt=nowMs;
    const rawDt=this.clock.getDelta();const dt=Math.min(.05,rawDt);this.elapsed+=dt;
    if(this.inGame&&$('pause').classList.contains('hidden')&&$('terminal').classList.contains('hidden'))this.updatePlayer(dt);
    else if(!this.inGame){this.camera.position.set(-12.8+Math.sin(this.elapsed*.11)*.8,2.7+Math.sin(this.elapsed*.17)*.22,-9.4+Math.cos(this.elapsed*.09)*.5);this.camera.lookAt(1.5,1.9,6)}
    const csActive=this.inGame&&this.state.cutscene?.active&&Date.now()-this.cutsceneShownAt<4000;
    document.body.classList.toggle('cinematic',Boolean(csActive));
    if(csActive){const k=Math.min(1,(Date.now()-this.cutsceneShownAt)/4000);const ease=k*k*(3-2*k);
      const from=new THREE.Vector3(this.role==='host'?-13:13,3.4,-9.5),to=new THREE.Vector3(this.role==='host'?-5:5,2.1,-3.5);
      this.camera.position.lerpVectors(from,to,ease);this.camera.lookAt(0,2.2,7)}
    this.world?.update(this.elapsed,dt,this.state);
    if(this.partner&&!this.inGame)this.partner.group.visible=false;
    if(this.partner&&this.inGame){const renderAt=performance.now()-110;const buf=this.partnerBuffer;while(buf.length>2&&buf[1].at<renderAt)buf.shift();if(buf.length>=2&&buf[0].at<=renderAt&&buf[1].at>=renderAt){const a=buf[0],b=buf[1],k=(renderAt-a.at)/Math.max(1,b.at-a.at);this.partnerTarget.lerpVectors(a.pos,b.pos,k);let dy=b.yaw-a.yaw;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;this.partnerYaw=a.yaw+dy*k;this.partnerAnim=b.anim;this.partnerFlash=b.flash}else if(buf.length){const last=buf[buf.length-1];this.partnerTarget.copy(last.pos);this.partnerYaw=last.yaw;this.partnerAnim=last.anim;this.partnerFlash=last.flash}this.partner.group.position.lerp(this.partnerTarget,Math.min(1,dt*14));this.partner.group.rotation.y=this.partnerYaw+Math.PI;this.partner.update(this.elapsed,this.partnerAnim,1);this.partner.setFlashlight(this.partnerFlash);this.partner.group.visible=this.inGame}
    if(this.pingPos&&performance.now()<this.pingUntil){const v=this.pingPos.clone().project(this.camera);const el=$('ping-marker');if(v.z<1){el.classList.remove('hidden');el.style.left=((v.x*.5+.5)*innerWidth)+'px';el.style.top=((-v.y*.5+.5)*innerHeight)+'px';$('ping-distance').textContent=Math.round(this.playerPos.distanceTo(this.pingPos))+'m'}else el.classList.add('hidden')}
    else $('ping-marker').classList.add('hidden');
    this.updateLookPrompt();if(this.effectiveQuality()!=='low'&&!(this.settings.quality==='auto'&&this.autoTier>=2)&&this.elapsed-this.lastShadowAt>1.4){this.renderer.shadowMap.needsUpdate=true;this.lastShadowAt=this.elapsed}this.renderer.info.reset();if(this.effectiveQuality()==='low'||!this.composer||(this.settings.quality==='auto'&&this.autoTier>=2))this.renderer.render(this.scene,this.camera);else this.composer.render();
    this.fpsFrames++;const now=performance.now();if(this.inGame&&!overlay&&rawDt>0&&rawDt<1)this.frameEmaMs=this.frameEmaMs*.92+rawDt*1000*.08;
    if(!overlay&&now-this.lastAutoAt>650)this.adjustAuto(now);
    if(now-this.fpsAt>1000){this.fps=Math.round(this.fpsFrames*1000/(now-this.fpsAt));this.fpsFrames=0;this.fpsAt=now;$('fps-label').textContent=this.inGame?`${this.fps} FPS · ${this.settings.quality.toUpperCase()}${this.settings.quality==='auto'?` T${this.autoTier}`:''} · ${this.renderScale.toFixed(2)}x · ${this.session?.latency||0} ms`:'';const pd=document.getElementById('perf-diagnostic');if(pd)pd.textContent=this.perfText()}
  };
  private exposeTestHooks(){
    (window as any).__TFF_TEST__={
      app:this,
      getState:()=>structuredClone(this.state),getRole:()=>this.role,getRoomCode:()=>this.roomCode,isInGame:()=>this.inGame,
      getPlayer:()=>({x:this.playerPos.x,y:this.playerPos.y,z:this.playerPos.z,yaw:this.yaw,pitch:this.pitch,pointerLocked:Boolean(document.pointerLockElement)}),
      action:(a:Action)=>this.dispatch(a),interact:(id:string)=>this.dispatch({type:'interact',id}),terminal:(id:string,value:string)=>this.dispatch({type:'terminal',id,value}),
      teleport:(x:number,z:number,yaw=0)=>{this.playerPos.set(x,1.7,z);this.yaw=yaw},
      setReady:(v:boolean)=>{this.localReady=v;this.session?.sendProfile(v);this.renderLobby()},
      start:()=>this.hostStart(),createRoom:(chapter=1)=>this.createRoom(chapter),joinRoom:(code:string)=>this.joinRoom(code),
      forceDisconnect:()=>{this.session?.reliable?.close();this.session?.stateConn?.close()},voiceState:()=>({on:this.voiceOn,muted:this.muted}),ping:()=>this.sendPing(),quickChat:(text:string)=>{this.toast(this.profile.name,text);this.session?.send({kind:'quickchat',from:this.profile.name,text})},leave:()=>this.leaveToMenu(),setChapter:(chapter:number)=>{if(this.role!=='host')return;this.state=createCampaign(this.state.seed,chapter);this.lastChapter=chapter;this.broadcastState();this.session?.send({kind:'start',state:sanitizeState(this.state,'guest')});this.enterGame()},
      simulateFrameMs:(ms:number)=>{this.frameEmaMs=ms;this.lastAutoAt=0;this.adjustAuto(performance.now()+10000,true);return{autoTier:this.autoTier,renderScale:this.renderScale}},getNet:()=>this.session?.diagnostics(),metrics:()=>({fps:this.fps,frameMs:this.frameEmaMs,autoTier:this.autoTier,renderScale:this.renderScale,canvasWidth:this.renderer.domElement.width,canvasHeight:this.renderer.domElement.height,quality:this.effectiveQuality(),drawCalls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,audioLevel:this.audio.level(),audio:this.audio.state()})
    };
  }
}
function escapeHtml(s:string){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))}
function selectSetting(key:string,label:string,value:string,options:[string,string][]){return`<div class="setting"><label>${label}</label><select data-setting="${key}">${options.map(([v,l])=>`<option value="${v}" ${v===value?'selected':''}>${l}</option>`).join('')}</select></div>`}
function rangeSetting(key:string,label:string,value:number,min:number,max:number,step:number){return`<div class="setting"><label>${label}: ${value}</label><input type="range" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`}
function checkSetting(key:string,label:string,value:boolean){return`<label class="check-row"><input type="checkbox" data-setting="${key}" ${value?'checked':''}> ${label}</label>`}
