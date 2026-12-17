import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(); const shots=path.join(root,'docs','screenshots'); fs.mkdirSync(shots,{recursive:true});
const exe=process.env.CHROMIUM_PATH||'/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome';
const port=4173; const base=`http://127.0.0.1:${port}/?test=1`;
const server=spawn('npm',['run','preview','--','--port',String(port),'--strictPort'],{cwd:root,stdio:['ignore','pipe','pipe'],detached:true});
const turnServer=spawn('node',['-e',"import('turn-server').then(async({createServer})=>{const s=createServer({auth:{mechanism:'long-term',realm:'tff.local',credentials:{tff:'testpass'}},relay:{ip:'127.0.0.1',externalIp:'127.0.0.1'}});await s.listen({port:3478,transport:'tcp'});console.log('turn ready')})"],{cwd:root,stdio:['ignore','pipe','pipe'],detached:true});
const peerServer=spawn('node',['-e',"import('peer').then(({PeerServer})=>{PeerServer({port:9000,path:'/tff'});console.log('peer ready')})"],{cwd:root,stdio:['ignore','pipe','pipe'],detached:true});
let serverLog='';server.stdout.on('data',d=>serverLog+=d);server.stderr.on('data',d=>serverLog+=d);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitServer(){for(let i=0;i<80;i++){try{const r=await fetch(base);if(r.ok)return}catch{}await sleep(250)}throw new Error('preview server did not start: '+serverLog)}
const errors=[];const domClick=async(page,sel)=>page.evaluate(s=>document.querySelector(s).click(),sel);function watch(page,name){page.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});page.on('pageerror',e=>errors.push(name+': '+e.message))}
let browser;let hostPage,guestPage,thirdPage;
try{
 await waitServer();
 const proxyUrl=process.env.https_proxy||process.env.HTTPS_PROXY;let proxy;if(proxyUrl){const u=new URL(proxyUrl);proxy={server:`${u.protocol}//${u.host}`,username:decodeURIComponent(u.username),password:decodeURIComponent(u.password),bypass:'127.0.0.1,localhost'}}
 browser=await chromium.launch({executablePath:exe,headless:true,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection','--webrtc-max-cpu-consumption-percentage=100','--no-proxy-server']});
 const ctxA=await browser.newContext({viewport:{width:480,height:270}});const ctxB=await browser.newContext({viewport:{width:480,height:270}});
 for(const ctx of [ctxA,ctxB])await ctx.addInitScript(()=>{window.__TFF_CONFIG__={iceServers:[{urls:'turn:127.0.0.1:3478?transport=tcp',username:'tff',credential:'testpass'}],iceTransportPolicy:'relay',signaling:{host:'127.0.0.1',port:9000,path:'/tff',secure:false}};localStorage.setItem('tff.save.v1',JSON.stringify({settings:{lang:'vi',quality:'low',fov:74,sensitivity:1,invertY:false,headBob:true,cameraShake:true,subtitles:true,master:.8,music:.5,sfx:.8,ambience:.6,voice:.9},profile:{name:'NOVA',avatar:'◈',color:'#6ee7ff'},unlockedChapter:1,checkpoint:null,achievements:[],endings:[],completions:0}))});
 const host=await ctxA.newPage(),guest=await ctxB.newPage();hostPage=host;guestPage=guest;watch(host,'host');watch(guest,'guest');
 await host.goto(base,{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>document.querySelector('#menu')?.classList.contains('active'),null,{timeout:180000});await sleep(500);
 
 await host.mouse.click(80,80);await sleep(1800);
 const menuAudio=await host.evaluate(()=>window.__TFF_TEST__.metrics());
 console.log('MENU_AUDIO',JSON.stringify(menuAudio.audio),menuAudio.audioLevel);
 if(menuAudio.audio.running!=='running'||menuAudio.audio.chapter!==0||menuAudio.audio.musicNodes<3||menuAudio.audioLevel<.002)throw new Error('menu music did not start audibly');
 await host.fill('#player-name','NOVA',{timeout:180000});await domClick(host,'#create-btn');
 await host.waitForFunction(()=>document.querySelector('#lobby')?.classList.contains('active'),null,{timeout:180000});
 const code=(await host.textContent('#room-code')).trim();console.log('ROOM_CODE',code);
 if(!/^[A-Z0-9]{8}$/.test(code))throw new Error('invalid room code '+code);
 await guest.goto(`${base}&room=${code}`,{waitUntil:'domcontentloaded',timeout:120000});await guest.waitForFunction(()=>document.querySelector('#menu')?.classList.contains('active'),null,{timeout:180000});
 await guest.fill('#player-name','KAI',{timeout:180000});await domClick(guest,'#join-btn');
 await guest.waitForFunction(()=>document.querySelector('#lobby')?.classList.contains('active'),null,{timeout:180000});
 await host.waitForFunction(()=>document.querySelector('#lobby-players')?.textContent?.includes('KAI'),null,{timeout:180000});
 
 await ctxA.grantPermissions(['clipboard-read','clipboard-write','microphone'],{origin:new URL(base).origin});await ctxB.grantPermissions(['microphone'],{origin:new URL(base).origin});
 await domClick(host,'#copy-code');await sleep(400);const copiedCode=await host.evaluate(()=>navigator.clipboard.readText());console.log('COPY_CODE',copiedCode);if(copiedCode!==code)throw new Error('copy code mismatch');
 await domClick(host,'#copy-link');await sleep(400);const copiedLink=await host.evaluate(()=>navigator.clipboard.readText());console.log('COPY_LINK',copiedLink);if(!copiedLink.includes('room='+code))throw new Error('copy link mismatch');

 await domClick(host,'#ready-btn');await domClick(guest,'#ready-btn');
 await host.waitForFunction(()=>!document.querySelector('#start-btn').disabled,null,{timeout:180000});
 await domClick(host,'#start-btn');
 await host.waitForFunction(()=>window.__TFF_TEST__?.isInGame(),null,{timeout:180000});
 await guest.waitForFunction(()=>window.__TFF_TEST__?.isInGame(),null,{timeout:180000});
 await sleep(600);
 const lookBefore=await host.evaluate(()=>window.__TFF_TEST__.getPlayer());
 const promptVisible=await host.evaluate(()=>!document.querySelector('#look-prompt').classList.contains('hidden'));
 console.log('LOOK_PROMPT',promptVisible,lookBefore);if(!promptVisible)throw new Error('look prompt not visible after entering game');
 await host.mouse.move(90,90);await host.mouse.down();await host.mouse.move(190,55,{steps:8});await host.mouse.up();await sleep(250);
 const lookAfterDrag=await host.evaluate(()=>window.__TFF_TEST__.getPlayer());
 console.log('DRAG_LOOK',lookBefore,lookAfterDrag);
 if(Math.abs(lookAfterDrag.yaw-lookBefore.yaw)<.1||Math.abs(lookAfterDrag.pitch-lookBefore.pitch)<.03)throw new Error('drag look did not change yaw/pitch');
 if(!lookAfterDrag.pointerLocked)await host.click('#look-prompt');await sleep(500);
 const lockState=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),player:window.__TFF_TEST__.getPlayer(),metrics:window.__TFF_TEST__.metrics()}));
 console.log('POINTER_LOCK',JSON.stringify(lockState));
 if(lockState.locked){const yaw0=lockState.player.yaw;await host.mouse.move(240,135);await host.mouse.move(340,105,{steps:8});await sleep(250);const yaw1=(await host.evaluate(()=>window.__TFF_TEST__.getPlayer())).yaw;console.log('POINTER_LOCK_LOOK',yaw0,yaw1);if(Math.abs(yaw1-yaw0)<.03)throw new Error('pointer lock mouse look did not change yaw')}
 if(lockState.locked){
   await host.mouse.click(240,135,{button:'right'});await sleep(500);
   let ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden'),prompt:!document.querySelector('#look-prompt').classList.contains('hidden')}));
   console.log('RIGHT_CLICK_SHOW_CURSOR',JSON.stringify(ui));if(ui.locked||ui.pause||!ui.prompt)throw new Error('right-click did not show cursor without pause');
   await host.mouse.click(240,135,{button:'right'});await host.waitForFunction(()=>Boolean(document.pointerLockElement),null,{timeout:6000}).catch(()=>{});await sleep(300);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden')}));
   console.log('RIGHT_CLICK_HIDE_CURSOR',JSON.stringify(ui));if(!ui.locked||ui.pause)throw new Error('right-click did not re-lock pointer');
   await host.evaluate(()=>document.exitPointerLock());await sleep(250);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden'),prompt:!document.querySelector('#look-prompt').classList.contains('hidden'),resumeFocused:document.activeElement?.id==='resume-btn'}));
   console.log('BROWSER_ESC_UNLOCK_PAUSE',JSON.stringify(ui));await host.screenshot({path:path.join(shots,'esc-pause-visible.png')});if(ui.locked||!ui.pause||ui.prompt)throw new Error('browser Esc pointer unlock did not show Pause');
   await host.click('#pause-settings');await host.evaluate(()=>document.querySelector('[data-setting="quality"]')?.focus());await sleep(400);
   ui=await host.evaluate(()=>({pause:!document.querySelector('#pause').classList.contains('hidden'),modal:!document.querySelector('#modal').classList.contains('hidden'),settings:document.querySelector('#modal-content')?.textContent?.includes('Chất lượng đồ họa')}));
   console.log('PAUSE_SETTINGS_STACK',JSON.stringify(ui));if(ui.pause||!ui.modal||!ui.settings)throw new Error('settings did not replace pause cleanly');
   await host.screenshot({path:path.join(shots,'pause-settings-stack.png')});
   await host.selectOption('[data-setting="quality"]','low');
   await host.evaluate(()=>{const el=document.querySelector('[data-setting="sensitivity"]');el.value='1.25';el.dispatchEvent(new Event('input',{bubbles:true}));el.focus()});await sleep(300);
   await host.click('#modal-close',{force:true});await host.waitForFunction(()=>Boolean(document.pointerLockElement),null,{timeout:6000}).catch(()=>{});await sleep(300);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden'),modal:!document.querySelector('#modal').classList.contains('hidden'),prompt:!document.querySelector('#look-prompt').classList.contains('hidden')}));
   console.log('SETTINGS_CLOSE_X_RELOCK',JSON.stringify(ui));if(!ui.locked||ui.pause||ui.modal||ui.prompt)throw new Error('settings close X after select/slider did not re-lock pointer/hide cursor');
   await host.keyboard.press('Escape');await sleep(250);await host.click('#pause-settings');await sleep(250);
   await host.evaluate(()=>document.querySelector('[data-setting="fov"]')?.focus());await host.keyboard.press('Escape');
   await host.waitForFunction(()=>Boolean(document.pointerLockElement),null,{timeout:6000}).catch(()=>{});await sleep(300);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden'),modal:!document.querySelector('#modal').classList.contains('hidden'),prompt:!document.querySelector('#look-prompt').classList.contains('hidden')}));
   console.log('SETTINGS_ESC_RELOCK',JSON.stringify(ui));if(!ui.locked||ui.pause||ui.modal||ui.prompt)throw new Error('settings Esc did not re-lock pointer/hide cursor');
   await host.keyboard.press('Escape');await sleep(250);await host.click('#pause-settings');await sleep(250);await host.mouse.click(8,8);
   await host.waitForFunction(()=>Boolean(document.pointerLockElement),null,{timeout:6000}).catch(()=>{});await sleep(300);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden'),modal:!document.querySelector('#modal').classList.contains('hidden'),prompt:!document.querySelector('#look-prompt').classList.contains('hidden')}));
   console.log('SETTINGS_BACKDROP_RELOCK',JSON.stringify(ui));if(!ui.locked||ui.pause||ui.modal||ui.prompt)throw new Error('settings backdrop click did not re-lock pointer/hide cursor');
   await host.keyboard.press('Escape');await sleep(250);await host.click('#pause-settings');await sleep(250);await host.click('#settings-back-pause',{force:true});await sleep(250);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden'),modal:!document.querySelector('#modal').classList.contains('hidden')}));
   console.log('SETTINGS_BACK_TO_PAUSE',JSON.stringify(ui));if(ui.locked||!ui.pause||ui.modal)throw new Error('settings back-to-pause did not show Pause with cursor');
   await host.click('#resume-btn');await host.waitForFunction(()=>Boolean(document.pointerLockElement),null,{timeout:6000}).catch(()=>{});await sleep(300);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden'),modal:!document.querySelector('#modal').classList.contains('hidden'),prompt:!document.querySelector('#look-prompt').classList.contains('hidden')}));
   console.log('SETTINGS_RESUME_RELOCK',JSON.stringify(ui));if(!ui.locked||ui.pause||ui.modal||ui.prompt)throw new Error('settings resume did not re-lock pointer/hide cursor');
   await host.keyboard.press('Escape');await sleep(120);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden')}));
   console.log('ESC_PAUSE_AGAIN',JSON.stringify(ui));if(ui.locked||!ui.pause)throw new Error('second Esc did not pause/release cursor');
   await host.click('#resume-btn');await host.waitForFunction(()=>Boolean(document.pointerLockElement),null,{timeout:6000}).catch(()=>{});await sleep(300);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),pause:!document.querySelector('#pause').classList.contains('hidden'),prompt:!document.querySelector('#look-prompt').classList.contains('hidden')}));
   console.log('RESUME_RELOCK',JSON.stringify(ui));if(!ui.locked||ui.pause||ui.prompt)throw new Error('resume did not re-lock pointer/hide cursor');
   const yawBeforeResumeLook=(await host.evaluate(()=>window.__TFF_TEST__.getPlayer())).yaw;await host.mouse.move(240,135);await host.mouse.move(330,110,{steps:8});await sleep(250);const yawAfterResumeLook=(await host.evaluate(()=>window.__TFF_TEST__.getPlayer())).yaw;console.log('RESUME_MOUSE_LOOK',yawBeforeResumeLook,yawAfterResumeLook);if(Math.abs(yawAfterResumeLook-yawBeforeResumeLook)<.03)throw new Error('mouse look did not work after Resume');
   const autoSim=await host.evaluate(()=>{const app=window.__TFF_TEST__.app;app.settings.quality='auto';app.autoScale=1.15;app.autoTier=0;const r=window.__TFF_TEST__.simulateFrameMs(250);app.settings.quality='low';app.resize();return r});
   console.log('AUTO_LOW_FPS_SIM',JSON.stringify(autoSim));if(autoSim.autoTier<2||autoSim.renderScale>.9)throw new Error('auto quality did not drop fast on low FPS simulation');
   await host.evaluate(()=>window.__TFF_TEST__.app.openTerminal('ch1-host-keypad'));await sleep(400);
   await host.evaluate(()=>{const btns=[...document.querySelectorAll('#terminal-actions button')];btns[btns.length-1].click()});
   await host.waitForFunction(()=>document.querySelector('#terminal').classList.contains('hidden'),null,{timeout:6000});
   await host.waitForFunction(()=>Boolean(document.pointerLockElement),null,{timeout:6000}).catch(()=>{});await sleep(300);
   ui=await host.evaluate(()=>({locked:Boolean(document.pointerLockElement),terminal:!document.querySelector('#terminal').classList.contains('hidden'),prompt:!document.querySelector('#look-prompt').classList.contains('hidden')}));
   console.log('KEYPAD_CLOSE_RELOCK',JSON.stringify(ui));await host.screenshot({path:path.join(shots,'resume-pointer-locked.png')});if(!ui.locked||ui.terminal||ui.prompt)throw new Error('keypad close did not re-lock pointer');
 }
 const before=await host.evaluate(()=>window.__TFF_TEST__.getPlayer());
 await host.keyboard.down('w');
 let after=before;
 for(let i=0;i<40;i++){await sleep(500);after=await host.evaluate(()=>window.__TFF_TEST__.getPlayer());if(Math.hypot(after.x-before.x,after.z-before.z)>=.5)break}
 await host.keyboard.up('w');
 console.log('HOST_MOVE',before,after);
 if(Math.hypot(after.x-before.x,after.z-before.z)<.5)throw new Error('host movement did not change position');
 
 
 // Stage 2: asymmetric puzzle synchronization through real data channels
 const codes=await host.evaluate(()=>{const s=window.__TFF_TEST__.getState();return{host:s.data.hostCode,guest:s.data.guestCode}});
 await host.evaluate(c=>window.__TFF_TEST__.terminal('ch1-host-keypad',c),codes.host);
 await guest.evaluate(c=>window.__TFF_TEST__.terminal('ch1-guest-keypad',c),codes.guest);
 await host.waitForFunction(()=>window.__TFF_TEST__.getState().step===1,null,{timeout:180000});
 await guest.waitForFunction(()=>window.__TFF_TEST__.getState().step===1,null,{timeout:180000});
 await host.evaluate(()=>window.__TFF_TEST__.interact('ch1-host-switch'));
 await guest.evaluate(()=>window.__TFF_TEST__.interact('ch1-guest-switch'));
 await guest.waitForFunction(()=>window.__TFF_TEST__.getState().flags.doorOpen===true,null,{timeout:180000});
 console.log('PUZZLE_SYNC_PASS');
 await host.evaluate(()=>window.__TFF_TEST__.ping());
 await guest.waitForFunction(()=>document.querySelector('#toast-stack')?.textContent?.includes('Ping'),null,{timeout:180000});
 await guest.evaluate(()=>window.__TFF_TEST__.quickChat('Bấm cùng lúc nhé.'));
 await host.waitForFunction(()=>document.querySelector('#toast-stack')?.textContent?.includes('Bấm cùng lúc'),null,{timeout:180000});
 console.log('PING_QUICKCHAT_PASS');
 await domClick(host,'#voice-btn');await domClick(guest,'#voice-btn');await host.waitForFunction(()=>window.__TFF_TEST__.voiceState().on,null,{timeout:180000});await guest.waitForFunction(()=>window.__TFF_TEST__.voiceState().on,null,{timeout:180000});await sleep(600);
 const voice=await Promise.all([host.evaluate(()=>window.__TFF_TEST__.voiceState()),guest.evaluate(()=>window.__TFF_TEST__.voiceState())]);
 console.log('VOICE_STATE',JSON.stringify(voice));if(!voice.every(v=>v.on))throw new Error('voice did not enable with fake media');
 await host.evaluate(()=>window.__TFF_TEST__.teleport(-5,9.4,-1.12));await guest.evaluate(()=>window.__TFF_TEST__.teleport(2.5,7,0.6));await sleep(700);
 

 // Full room / version mismatch / wrong code in a third context.
 // Generous waits: with three SwiftShader pages sharing the CPU, one WebRTC
 // negotiation alone was measured at ~30-50s; 90s made this flake.
 const ctxC=await browser.newContext({viewport:{width:480,height:270}});
 await ctxC.addInitScript(()=>{window.__TFF_CONFIG__={iceServers:[{urls:'turn:127.0.0.1:3478?transport=tcp',username:'tff',credential:'testpass'}],iceTransportPolicy:'relay',signaling:{host:'127.0.0.1',port:9000,path:'/tff',secure:false}};localStorage.setItem('tff.save.v1',JSON.stringify({settings:{lang:'vi',quality:'low',fov:74,sensitivity:1,invertY:false,headBob:true,cameraShake:true,subtitles:true,master:.8,music:.5,sfx:.8,ambience:.6,voice:.9},profile:{name:'Người thứ ba',avatar:'✦',color:'#62ffb5'},unlockedChapter:1,checkpoint:null,achievements:[],endings:[],completions:0}))});
 const third=await ctxC.newPage();thirdPage=third;watch(third,'third');
 await third.goto(`${base}&room=${code}`,{waitUntil:'domcontentloaded',timeout:300000});
 await third.waitForFunction(()=>document.querySelector('#menu')?.classList.contains('active')&&window.__TFF_TEST__,null,{timeout:240000});
 await domClick(third,'#join-btn');
 await third.waitForFunction(()=>document.querySelector('#menu-status')?.textContent?.includes('đủ 2'),null,{timeout:240000});
 console.log('FULL_ROOM_PASS');
 await third.evaluate(()=>{window.__TFF_CONFIG__.protocolVersion=999;window.__TFF_TEST__.joinRoom(document.querySelector('#join-code').value)});
 await third.waitForFunction(()=>document.querySelector('#menu-status')?.textContent?.includes('không tương thích'),null,{timeout:240000});
 console.log('VERSION_MISMATCH_PASS');
 await third.evaluate(()=>{delete window.__TFF_CONFIG__.protocolVersion;window.__TFF_TEST__.joinRoom('ZZZZZZZZ')});
 await third.waitForFunction(()=>document.querySelector('#menu-status')?.textContent?.includes('Không tìm thấy phòng'),null,{timeout:240000});
 console.log('WRONG_CODE_PASS');
 await ctxC.close();
 // Disconnect + reconnect with same session token, state resync from host
 await guest.evaluate(()=>window.__TFF_TEST__.forceDisconnect());
 await host.waitForFunction(()=>!document.querySelector('#disconnect')?.classList.contains('hidden'),null,{timeout:180000});
 await guest.waitForFunction(()=>!document.querySelector('#disconnect')?.classList.contains('hidden'),null,{timeout:180000});
 console.log('DISCONNECT_DETECTED_PASS');
 await domClick(guest,'#reconnect-btn');
 await guest.waitForFunction(()=>window.__TFF_TEST__.isInGame()&&window.__TFF_TEST__.getState().step===2,null,{timeout:180000});
 await host.waitForFunction(()=>document.querySelector('#disconnect')?.classList.contains('hidden'),null,{timeout:180000});
 console.log('RECONNECT_RESYNC_PASS');
 await guest.evaluate(()=>window.__TFF_TEST__.leave());
 await host.waitForFunction(()=>!document.querySelector('#disconnect')?.classList.contains('hidden'),null,{timeout:180000});
 console.log('LEAVE_PASS');
 const metrics=await host.evaluate(()=>window.__TFF_TEST__.metrics());console.log('METRICS',JSON.stringify(metrics));
 console.log('CONSOLE_ERRORS',JSON.stringify(errors));
 if(errors.length)throw new Error('console errors: '+errors.join(' | '));
 console.log('E2E_STAGE1_PASS');console.log('E2E_STAGE2_PASS');
}catch(e){console.error('E2E_FAIL',e);console.error('CONSOLE_ERRORS',JSON.stringify(errors));for(const [n,pg] of [['host',hostPage],['guest',guestPage],['third',thirdPage]]){try{console.error(n.toUpperCase()+'_DOM',await pg.evaluate(()=>({menu:document.querySelector('#menu')?.className,lobby:document.querySelector('#lobby')?.className,status:document.querySelector('#menu-status')?.textContent,lobbyStatus:document.querySelector('#lobby-status')?.textContent,players:document.querySelector('#lobby-players')?.textContent,code:document.querySelector('#join-code')?.value,role:window.__TFF_TEST__?.getRole(),room:window.__TFF_TEST__?.getRoomCode(),net:window.__TFF_TEST__?.getNet()})))}catch(e){console.error(n,'diag fail',e.message)}}console.error('SERVER_LOG',serverLog);process.exitCode=1}
finally{await Promise.race([browser?.close().catch(()=>{}),sleep(5000)]);try{process.kill(-server.pid,'SIGKILL')}catch{}try{process.kill(-peerServer.pid,'SIGKILL')}catch{}try{process.kill(-turnServer.pid,'SIGKILL')}catch{}setTimeout(()=>process.exit(process.exitCode||0),300)}
