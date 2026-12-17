import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const root=process.cwd(),shots=path.join(root,'docs','screenshots');
const server=spawn('npm',['run','preview','--','--port','4179','--strictPort'],{cwd:root,stdio:['ignore','pipe','pipe'],detached:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let browser;const errors=[];
const VIEWS={1:{pos:[-11,2.6,-8],yaw:-2.51,pitch:-0.04,partner:[-4,0,-2]},2:{pos:[-13,3,2],yaw:-0.61,pitch:-0.06,partner:[-6,0,-1]},3:{pos:[-11,2.7,-8.5],yaw:-2.27,pitch:-0.05,partner:[-4.5,0,-3]},4:{pos:[4,2.8,9],yaw:0.55,pitch:-0.02,partner:[0,0,3]},5:{pos:[-11,2.7,-8],yaw:-2.32,pitch:-0.03,partner:[-4.5,0,-2.5]},6:{pos:[6,2.6,-7],yaw:Math.PI-0.35,pitch:0.05,partner:[2.5,0,1]}};
try{
 for(let i=0;i<60;i++){try{const r=await fetch('http://127.0.0.1:4179/');if(r.ok)break}catch{}await sleep(250)}
 browser=await chromium.launch({executablePath:'/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome',headless:true,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']});
 const ctx=await browser.newContext({viewport:{width:1152,height:648}});
 await ctx.addInitScript(()=>localStorage.setItem('tff.save.v1',JSON.stringify({settings:{lang:'vi',quality:'high',fov:74,sensitivity:1,invertY:false,headBob:true,cameraShake:true,subtitles:true,master:.8,music:.5,sfx:.8,ambience:.6,voice:.9},profile:{name:'NOVA',avatar:'◈',color:'#6ee7ff'},unlockedChapter:6,checkpoint:null,achievements:[],endings:[],completions:0})));
 const page=await ctx.newPage();page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4179/?test=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#menu')?.classList.contains('active'),null,{timeout:60000});await sleep(3000);
 await page.screenshot({path:path.join(shots,'rebuild4-menu.png')});console.log('SHOT rebuild4-menu.png');
 await page.evaluate(()=>{const app=window.__TFF_TEST__.app;app.roomCode='NOVA7KAI';app.remoteProfile={name:'KAI',avatar:'⬟',color:'#ffb454'};app.localReady=true;app.remoteReady=true;app.showLobby()});
 await sleep(1200);await page.screenshot({path:path.join(shots,'rebuild4-lobby.png')});console.log('SHOT rebuild4-lobby.png');
 const names={1:'rebuild4-chapter1-awakening.png',2:'rebuild4-chapter2-blackout.png',3:'rebuild4-chapter3-eden.png',4:'rebuild4-chapter4-abyss.png',5:'rebuild4-chapter5-architect.png',6:'rebuild4-chapter6-freedom.png'};
 for(let ch=1;ch<=6;ch++){if(process.argv[2]&&!process.argv[2].split(',').includes(String(ch)))continue;
   const v=VIEWS[ch];
   const place=()=>page.evaluate(([c,vv])=>{const app=window.__TFF_TEST__.app;app.playerPos.set(...vv.pos);app.yaw=vv.yaw;app.pitch=vv.pitch;app.cutsceneShownAt=Date.now()-20000;app.partnerTarget.set(...vv.partner);app.partnerBuffer=[];if(app.partner){app.partner.group.position.set(...vv.partner);app.partner.group.rotation.y=vv.yaw+Math.PI}app.partnerYaw=vv.yaw+Math.PI;app.partnerAnim='idle';if(app.state.cutscene)app.state.cutscene.active=false;document.querySelector('#cutscene-ui')?.classList.add('hidden');document.body.classList.remove('cinematic')},[ch,v]);
   await page.evaluate(c=>window.__TFF_TEST__.setChapter(c),ch);await sleep(2600);await place();await sleep(1200);await place();await sleep(700);
   await page.screenshot({path:path.join(shots,names[ch]),timeout:120000});console.log('SHOT',names[ch],JSON.stringify(await page.evaluate(()=>window.__TFF_TEST__.metrics())));
 }
 // Character close-ups in bright Eden, full body in frame
 await page.evaluate(()=>window.__TFF_TEST__.setChapter(3));await sleep(2600);
 const charPlace=(yaw,anim)=>page.evaluate(([y,a])=>{const app=window.__TFF_TEST__.app;app.playerPos.set(-3.2,1.55,2.2);app.yaw=-0.79;app.pitch=-0.06;app.cutsceneShownAt=Date.now()-20000;app.partnerTarget.set(-1,0,0);app.partnerBuffer=[];if(app.partner)app.partner.group.position.set(-1,0,0);app.partnerYaw=y;app.partnerAnim=a;if(app.state.cutscene)app.state.cutscene.active=false;document.querySelector('#cutscene-ui')?.classList.add('hidden');document.body.classList.remove('cinematic')},[yaw,anim]);
 for(const [name,yaw,anim] of [['rebuild4-character-closeup.png',-0.79+Math.PI,'idle'],['rebuild4-character-back.png',-0.79,'idle'],['rebuild4-character-side.png',-0.79+Math.PI/2,'idle'],['rebuild4-character-walk.png',-0.79+Math.PI,'walk'],['rebuild4-character-crouch.png',-0.79+Math.PI,'crouch'],['rebuild4-character-interact.png',-0.79+Math.PI,'interact']]){
   await charPlace(yaw,anim);await sleep(1300);await charPlace(yaw,anim);await sleep(500);
   await page.screenshot({path:path.join(shots,name),timeout:120000});console.log('SHOT',name);
 }
 console.log('CONSOLE_ERRORS',JSON.stringify(errors));if(errors.length)throw new Error(errors.join('|'));
 console.log('SCREENSHOTS_REBUILD4_PASS');
}catch(e){console.error('SCREENSHOTS_REBUILD4_FAIL',e);process.exitCode=1}
finally{await Promise.race([browser?.close().catch(()=>{}),sleep(5000)]);try{process.kill(-server.pid,'SIGKILL')}catch{}setTimeout(()=>process.exit(process.exitCode||0),300)}
