import type { Settings } from '../core/types';
export class AudioEngine {
  ctx: AudioContext|null=null; master!:GainNode; music!:GainNode; sfx!:GainNode; ambience!:GainNode; voice!:GainNode; analyser!:AnalyserNode;
  private musicNodes:OscillatorNode[]=[]; private ambNodes:AudioNode[]=[]; private noiseBuffer:AudioBuffer|null=null; enabled=true; chapter=-1; intensity=0; private reverb:ConvolverNode|null=null; private musicTimer=0; private stepCount=0;
  async unlock(){ if(!this.ctx)this.init(); if(this.ctx?.state==='suspended')await this.ctx.resume(); }
  private init(){
    const AC=window.AudioContext||(window as any).webkitAudioContext; this.ctx=new AC();
    this.master=this.ctx.createGain(); this.analyser=this.ctx.createAnalyser(); this.analyser.fftSize=256;
    const comp=this.ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.knee.value=18;comp.ratio.value=6;comp.attack.value=.01;comp.release.value=.25;this.master.connect(comp);comp.connect(this.analyser);this.analyser.connect(this.ctx.destination);
    const mk=()=>{const g=this.ctx!.createGain();g.connect(this.master);return g};
    this.music=mk();this.sfx=mk();this.ambience=mk();this.voice=mk();
    const len=this.ctx.sampleRate*2; this.noiseBuffer=this.ctx.createBuffer(1,len,this.ctx.sampleRate);
    const ir=this.ctx.createBuffer(2,this.ctx.sampleRate*2.2,this.ctx.sampleRate);
    for(let ch=0;ch<2;ch++){const dd=ir.getChannelData(ch);for(let i=0;i<dd.length;i++)dd[i]=(Math.random()*2-1)*Math.pow(1-i/dd.length,2.6)}
    this.reverb=this.ctx.createConvolver();this.reverb.buffer=ir;const rg=this.ctx.createGain();rg.gain.value=.3;this.reverb.connect(rg);rg.connect(this.master);
    const d=this.noiseBuffer.getChannelData(0); let last=0; for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.2}
  }
  applySettings(s:Settings){ if(!this.ctx)return; const t=this.ctx.currentTime; this.master.gain.setTargetAtTime(this.enabled?s.master:0,t,.05); this.music.gain.setTargetAtTime(s.music*.95,t,.05); this.sfx.gain.setTargetAtTime(s.sfx,t,.05); this.ambience.gain.setTargetAtTime(s.ambience*.9,t,.05); this.voice.gain.setTargetAtTime(s.voice,t,.05); }
  setEnabled(v:boolean,s:Settings){this.enabled=v;this.applySettings(s)}
  private tone(freq:number,dur=.25,type:OscillatorType='sine',gain=.12,dest?:AudioNode,slide=0){ if(!this.ctx)return; const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,freq+slide),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest||this.sfx);if(this.reverb&&!dest){const send=this.ctx.createGain();send.gain.value=.3;g.connect(send);send.connect(this.reverb)}o.start(t);o.stop(t+dur+.05); }
  private noise(dur=.3,gain=.12,filterFreq=900,dest?:AudioNode){ if(!this.ctx||!this.noiseBuffer)return; const t=this.ctx.currentTime,src=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();src.buffer=this.noiseBuffer;src.loop=true;f.type='lowpass';f.frequency.value=filterFreq;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);src.connect(f);f.connect(g);g.connect(dest||this.sfx);if(this.reverb&&!dest){const send=this.ctx.createGain();send.gain.value=.22;g.connect(send);send.connect(this.reverb)}src.start(t);src.stop(t+dur+.05); }
  ui(){this.tone(740,.09,'sine',.05);this.tone(1108,.12,'sine',.035)}
  play(name:string){ if(!this.ctx)return; switch(name){
    case 'success':[523,659,784].forEach((f,i)=>setTimeout(()=>this.tone(f,.35,'sine',.09),i*85));break;
    case 'error':this.tone(150,.28,'sawtooth',.07,undefined,-60);break;
    case 'door':this.noise(.9,.16,420);this.tone(62,.9,'sine',.12,undefined,24);setTimeout(()=>this.tone(880,.18,'sine',.05),650);break;
    case 'power':this.tone(55,1.1,'sawtooth',.05,undefined,110);this.noise(1,.05,2400);break;
    case 'switch':this.tone(220,.12,'square',.06);setTimeout(()=>this.tone(440,.18,'sine',.07),90);break;
    case 'item':this.tone(988,.16,'triangle',.09);setTimeout(()=>this.tone(1319,.24,'triangle',.08),90);break;
    case 'terminal':this.tone(1046,.08,'sine',.045);setTimeout(()=>this.tone(1568,.1,'sine',.035),70);break;
    case 'secret':[392,523,659,1046].forEach((f,i)=>setTimeout(()=>this.tone(f,.4,'triangle',.07),i*110));break;
    case 'achievement':[659,784,988,1319].forEach((f,i)=>setTimeout(()=>this.tone(f,.45,'triangle',.08),i*120));break;
    case 'transition':this.noise(1.4,.1,700);this.tone(98,1.4,'sine',.1,undefined,98);break;
    case 'ping':this.tone(1568,.35,'sine',.09);break;
    case 'reset':this.tone(392,.2,'triangle',.07,undefined,-180);break;
    default:this.tone(620,.12,'triangle',.06);
  }}
  startAmbience(chapter:number){ if(!this.ctx||this.chapter===chapter)return; this.stopAmbience(); this.chapter=chapter;
    const roots=[0,55,49,65.4,43.65,58.27,73.42]; const root=roots[chapter]||55;
    [1,1.5,2.02].forEach((m,i)=>{const o=this.ctx!.createOscillator(),g=this.ctx!.createGain(),f=this.ctx!.createBiquadFilter();o.type=i?'triangle':'sine';o.frequency.value=root*m;f.type='lowpass';f.frequency.value=420;g.gain.value=i?.042:.095;o.connect(f);f.connect(g);g.connect(this.music);o.start();this.musicNodes.push(o)});
    const src=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();src.buffer=this.noiseBuffer;src.loop=true;f.type='bandpass';f.frequency.value=chapter===3?620:chapter===4?340:180;f.Q.value=.7;g.gain.value=chapter===2?.045:.075;src.connect(f);f.connect(g);g.connect(this.ambience);src.start();this.ambNodes.push(src);
    window.clearInterval(this.musicTimer);
    const patterns=[[0,7,12,10,7,3],[0,3,7,12,10,7],[0,5,7,12,14,12],[0,7,9,12,9,7],[0,3,6,10,12,10],[0,5,9,12,14,16],[0,7,12,16,19,16]];
    const pattern=patterns[chapter]||patterns[0];
    this.musicTimer=window.setInterval(()=>{if(!this.ctx||!this.enabled)return;this.stepCount++;
      const note=pattern[this.stepCount%pattern.length];
      this.tone(root*4*Math.pow(2,note/12),.85,chapter===3?'triangle':'sine',.038+this.intensity*.035,this.music);
      if(this.stepCount%2===0)this.tone(root*2*Math.pow(2,pattern[(this.stepCount+2)%pattern.length]/12),1.1,'triangle',.035+this.intensity*.03,this.music);
      if(this.intensity>.35&&this.stepCount%4===0)this.tone(root,.9,'sawtooth',.035,this.music);
      if(this.chapter===3&&this.stepCount%5===0)this.tone(1800+Math.random()*900,.18,'sine',.012,this.ambience,600);
      if(this.chapter===2&&this.stepCount%7===0)this.noise(.08,.03,3200,this.ambience);
      if(this.chapter===4&&this.stepCount%6===0)this.noise(.5,.035,700,this.ambience)},chapter===0?720:chapter===3?560:chapter===5?470:620);
  }
  stopAmbience(){window.clearInterval(this.musicTimer);this.musicNodes.forEach(o=>{try{o.stop()}catch{}});this.musicNodes=[];this.ambNodes.forEach(o=>{try{(o as AudioBufferSourceNode).stop()}catch{}});this.ambNodes=[];this.chapter=-1}
  setIntensity(v:number){this.intensity=Math.max(0,Math.min(1,v))}
  setListener(x:number,y:number,z:number,fx:number,fy:number,fz:number){if(!this.ctx)return;const l=this.ctx.listener;const t=this.ctx.currentTime;
    if(l.positionX){l.positionX.setValueAtTime(x,t);l.positionY.setValueAtTime(y,t);l.positionZ.setValueAtTime(z,t);l.forwardX.setValueAtTime(fx,t);l.forwardY.setValueAtTime(fy,t);l.forwardZ.setValueAtTime(fz,t);l.upX.setValueAtTime(0,t);l.upY.setValueAtTime(1,t);l.upZ.setValueAtTime(0,t)}
    else{(l as any).setPosition?.(x,y,z);(l as any).setOrientation?.(fx,fy,fz,0,1,0)}}
  spatial(kind:'door'|'success'|'fail'|'ping'|'pickup'|'elevator'|'vote'|'power',x:number,y:number,z:number){
    if(!this.ctx||!this.sfx||!this.enabled)return;const ctx=this.ctx;const out=ctx.createGain();out.gain.value=.9;
    const pan=ctx.createPanner();pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=2.2;pan.maxDistance=42;pan.rolloffFactor=1.1;
    pan.positionX.value=x;pan.positionY.value=y;pan.positionZ.value=z;out.connect(pan);pan.connect(this.sfx);
    if(this.reverb){const send=ctx.createGain();send.gain.value=.3;out.connect(send);send.connect(this.reverb)}
    const tone=(freq:number,dur:number,type:OscillatorType,vol:number,delay=0,slide=0)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,ctx.currentTime+delay);
      if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,freq+slide),ctx.currentTime+delay+dur);
      g.gain.setValueAtTime(0,ctx.currentTime+delay);g.gain.linearRampToValueAtTime(vol,ctx.currentTime+delay+.015);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+delay+dur);
      o.connect(g);g.connect(out);o.start(ctx.currentTime+delay);o.stop(ctx.currentTime+delay+dur+.05)};
    const noiseBurst=(dur:number,vol:number,freq:number,delay=0)=>{const len=Math.floor(ctx.sampleRate*dur),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
      for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const src=ctx.createBufferSource();src.buffer=buf;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=.8;
      const g=ctx.createGain();g.gain.value=vol;src.connect(f);f.connect(g);g.connect(out);src.start(ctx.currentTime+delay)};
    if(kind==='door'){noiseBurst(.9,.16,420);tone(72,.9,'sine',.12,0,36);tone(880,.16,'sine',.05,.55)}
    if(kind==='elevator'){tone(98,1.6,'triangle',.1,0,65);noiseBurst(1.4,.07,240);tone(660,.35,'sine',.06,1.35)}
    if(kind==='success'){[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,.55,'triangle',.09,i*.09))}
    if(kind==='fail'){tone(164,.32,'sawtooth',.07);tone(138,.4,'sawtooth',.06,.08)}
    if(kind==='ping'){tone(1568,.5,'sine',.1);tone(2093,.4,'sine',.05,.07)}
    if(kind==='pickup'){tone(740,.18,'triangle',.08);tone(1108,.28,'triangle',.07,.08)}
    if(kind==='vote'){tone(440,.3,'triangle',.07);tone(587,.4,'triangle',.07,.12)}
    if(kind==='power'){tone(55,1.1,'sawtooth',.08,0,110);noiseBurst(.7,.1,1800,.15);tone(220,.8,'triangle',.08,.3,220)}}
  footstep(chapter:number,running:boolean,spatialPos?:[number,number,number]){
    if(!this.ctx||!this.enabled)return;const wet=chapter===4,organic=chapter===3;
    if(spatialPos)this.spatial('pickup',...spatialPos);
    this.noise(organic?.16:wet?.22:.11,running?.11:.07,organic?520:wet?900:1500)}
  ending(){[261.6,329.6,392,523.3,659.3].forEach((f,i)=>setTimeout(()=>this.tone(f,2.4,'triangle',.07),i*280))}
  state(){return{running:this.ctx?.state||'none',chapter:this.chapter,intensity:this.intensity,level:this.level(),reverb:!!this.reverb,enabled:this.enabled,masterGain:this.master?.gain.value||0,musicGain:this.music?.gain.value||0,ambienceGain:this.ambience?.gain.value||0,musicNodes:this.musicNodes.length}}
  level(){ if(!this.analyser)return 0; const a=new Uint8Array(this.analyser.frequencyBinCount);this.analyser.getByteTimeDomainData(a);let s=0;for(const v of a)s+=(v-128)*(v-128);return Math.sqrt(s/a.length)/128; }
}
