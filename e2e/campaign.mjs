import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const root=process.cwd(),shots=path.join(root,'docs','screenshots');fs.mkdirSync(shots,{recursive:true});
const exe='/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome';const base='http://127.0.0.1:4173/?test=1';
const spawnDetached=(cmd,args)=>spawn(cmd,args,{cwd:root,stdio:['ignore','pipe','pipe'],detached:true});
const server=spawnDetached('npm',['run','preview','--','--port','4173','--strictPort']);
const peerServer=spawnDetached('node',['-e',"import('peer').then(({PeerServer})=>PeerServer({port:9000,path:'/tff'}))"]);
const turnServer=spawnDetached('node',['-e',"import('turn-server').then(async({createServer})=>{const s=createServer({auth:{mechanism:'long-term',realm:'tff.local',credentials:{tff:'testpass'}},relay:{ip:'127.0.0.1',externalIp:'127.0.0.1'}});await s.listen({port:3478,transport:'tcp'})})"]);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const errors=[];
async function waitServer(){for(let i=0;i<80;i++){try{const r=await fetch(base);if(r.ok)return}catch{}await sleep(250)}throw new Error('no server')}
const domClick=async(page,sel)=>page.evaluate(s=>document.querySelector(s).click(),sel);
let browser;
try{
 await waitServer();await sleep(500);
 browser=await chromium.launch({executablePath:exe,headless:true,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 const ctxA=await browser.newContext({viewport:{width:480,height:270}}),ctxB=await browser.newContext({viewport:{width:480,height:270}});
 for(const ctx of[ctxA,ctxB])await ctx.addInitScript(()=>{window.__TFF_CONFIG__={iceServers:[{urls:'turn:127.0.0.1:3478?transport=tcp',username:'tff',credential:'testpass'}],iceTransportPolicy:'relay',signaling:{host:'127.0.0.1',port:9000,path:'/tff',secure:false}};localStorage.setItem('tff.save.v1',JSON.stringify({settings:{lang:'vi',quality:'low',fov:74,sensitivity:1,invertY:false,headBob:true,cameraShake:true,subtitles:true,master:.8,music:.5,sfx:.8,ambience:.6,voice:.9},profile:{name:'NOVA',avatar:'◈',color:'#6ee7ff'},unlockedChapter:6,checkpoint:null,achievements:[],endings:[],completions:0}))});
 const host=await ctxA.newPage(),guest=await ctxB.newPage();
 for(const [n,p] of [['host',host],['guest',guest]]){p.on('console',m=>{if(m.type()==='error')errors.push(n+': '+m.text())});p.on('pageerror',e=>errors.push(n+': '+e.message))}
 await host.goto(base,{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>document.querySelector('#menu')?.classList.contains('active'),null,{timeout:120000});
 await host.fill('#player-name','NOVA');await domClick(host,'#create-btn');
 await host.waitForFunction(()=>document.querySelector('#lobby')?.classList.contains('active'),null,{timeout:120000});
 const code=(await host.textContent('#room-code')).trim();console.log('ROOM',code);
 await guest.goto(`${base}&room=${code}`,{waitUntil:'domcontentloaded',timeout:120000});await guest.waitForFunction(()=>document.querySelector('#menu')?.classList.contains('active'),null,{timeout:120000});
 await guest.fill('#player-name','KAI');await domClick(guest,'#join-btn');
 await guest.waitForFunction(()=>document.querySelector('#lobby')?.classList.contains('active'),null,{timeout:120000});
 await domClick(host,'#ready-btn');await domClick(guest,'#ready-btn');
 await host.waitForFunction(()=>!document.querySelector('#start-btn').disabled,null,{timeout:180000});await domClick(host,'#start-btn');
 await guest.waitForFunction(()=>window.__TFF_TEST__?.isInGame(),null,{timeout:180000});
 const shot=async(name)=>{await host.evaluate(()=>window.__TFF_TEST__.teleport(-8,-8.5,-2.65));await guest.evaluate(()=>window.__TFF_TEST__.teleport(8,-8.5,2.65));await sleep(900);console.log('SHOT',name)};
 await shot('rebuild2-campaign-chapter1-awakening.png');
 // Complete chapter I through synchronized actions -> real transition to II
 const codes=await host.evaluate(()=>{const s=window.__TFF_TEST__.getState();return{host:s.data.hostCode,guest:s.data.guestCode}});
 await host.evaluate(c=>window.__TFF_TEST__.terminal('ch1-host-keypad',c),codes.host);
 await guest.evaluate(c=>window.__TFF_TEST__.terminal('ch1-guest-keypad',c),codes.guest);
 for(let i=0;i<6;i++){await Promise.all([host.evaluate(()=>window.__TFF_TEST__.interact('ch1-host-switch')),guest.evaluate(()=>window.__TFF_TEST__.interact('ch1-guest-switch'))]);try{await guest.waitForFunction(()=>window.__TFF_TEST__.getState().flags.doorOpen===true,null,{timeout:30000});break}catch(e){if(i===5)throw e;console.log('RETRY_CH1_SWITCH',i)}}
 await guest.evaluate(()=>window.__TFF_TEST__.interact('ch1-keycard'));await sleep(1000);console.log('AFTER_KEYCARD',JSON.stringify(await host.evaluate(()=>{const s=window.__TFF_TEST__.getState();return{step:s.step,inv:s.inventory,flags:s.flags}})));await host.evaluate(()=>window.__TFF_TEST__.interact('ch1-elevator'));await sleep(1000);console.log('AFTER_ELEVATOR',JSON.stringify(await host.evaluate(()=>{const s=window.__TFF_TEST__.getState();return{chapter:s.chapter,step:s.step}})),JSON.stringify(await guest.evaluate(()=>window.__TFF_TEST__.getState().chapter)));
 await guest.waitForFunction(()=>window.__TFF_TEST__.getState().chapter===2,null,{timeout:180000});console.log('TRANSITION_CH2_PASS');
 await shot('rebuild2-campaign-chapter2-blackout.png');
 for(const [ch,name] of [[3,'rebuild2-campaign-chapter3-eden.png'],[4,'rebuild2-campaign-chapter4-abyss.png'],[5,'rebuild2-campaign-chapter5-architect.png'],[6,'rebuild2-campaign-chapter6-freedom.png']]){
   for(let attempt=0;attempt<3;attempt++){await host.evaluate(c=>window.__TFF_TEST__.setChapter(c),ch);try{await guest.waitForFunction(c=>window.__TFF_TEST__.getState().chapter===c,ch,{timeout:240000});break}catch(e){if(attempt===2)throw e;console.log('RETRY_SET_CHAPTER',ch,await guest.evaluate(()=>({chapter:window.__TFF_TEST__.getState().chapter,inGame:window.__TFF_TEST__.isInGame(),net:window.__TFF_TEST__.getNet()})).catch(e=>'guest-eval-fail:'+e.message))}}
   await shot(name);
 }
 const codes6=await host.evaluate(()=>{const s=window.__TFF_TEST__.getState();return{host:s.data.hostCode,guest:s.data.guestCode}});
 await host.evaluate(c=>window.__TFF_TEST__.terminal('ch6-host-keypad',c),codes6.host);
 await guest.evaluate(c=>window.__TFF_TEST__.terminal('ch6-guest-keypad',c),codes6.guest);
 for(let i=0;i<14;i++){await Promise.all([host.evaluate(()=>window.__TFF_TEST__.interact('ch6-host-switch')),guest.evaluate(()=>window.__TFF_TEST__.interact('ch6-guest-switch'))]);try{await guest.waitForFunction(()=>window.__TFF_TEST__.getState().step>=2,null,{timeout:15000});break}catch(e){if(i===13)throw e;console.log('RETRY_CH6_SWITCH',i,JSON.stringify(await host.evaluate(()=>{const s=window.__TFF_TEST__.getState();return{step:s.step,flags:s.flags}}).catch(()=>null)))}}
 await host.evaluate(()=>window.__TFF_TEST__.interact('ch6-host-core'));await guest.evaluate(()=>window.__TFF_TEST__.interact('ch6-guest-core'));
 await host.evaluate(()=>window.__TFF_TEST__.interact('ch6-echo-heart'));
 await host.evaluate(()=>window.__TFF_TEST__.action({type:'choice',id:'ch6-host-ending',value:'escape'}));
 await guest.evaluate(()=>window.__TFF_TEST__.action({type:'choice',id:'ch6-guest-ending',value:'escape'}));
 await guest.waitForFunction(()=>window.__TFF_TEST__.getState().ending==='escape',null,{timeout:180000});
 await sleep(700);console.log('ENDING_PASS');
 console.log('CONSOLE_ERRORS',JSON.stringify(errors));if(errors.length)throw new Error(errors.join('|'));
 console.log('E2E_CAMPAIGN_PASS');
}catch(e){console.error('CAMPAIGN_E2E_FAIL',e);console.error('CONSOLE_ERRORS',JSON.stringify(errors));process.exitCode=1}
finally{await Promise.race([browser?.close().catch(()=>{}),sleep(5000)]);for(const p of[server,peerServer,turnServer])try{process.kill(-p.pid,'SIGKILL')}catch{}setTimeout(()=>process.exit(process.exitCode||0),300)}
