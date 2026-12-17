import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const root=process.cwd(),shots=path.join(root,'docs','screenshots');
const server=spawn('npm',['run','preview','--','--port','4178','--strictPort'],{cwd:root,stdio:['ignore','pipe','pipe'],detached:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let browser;const errors=[];
try{
 for(let i=0;i<60;i++){try{const r=await fetch('http://127.0.0.1:4178/');if(r.ok)break}catch{}await sleep(250)}
 browser=await chromium.launch({executablePath:'/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome',headless:true,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']});
 const ctx=await browser.newContext({viewport:{width:1152,height:648}});
 await ctx.addInitScript(()=>localStorage.setItem('tff.save.v1',JSON.stringify({settings:{lang:'vi',quality:'high',fov:74,sensitivity:1,invertY:false,headBob:true,cameraShake:true,subtitles:true,master:.8,music:.5,sfx:.8,ambience:.6,voice:.9},profile:{name:'NOVA',avatar:'◈',color:'#6ee7ff'},unlockedChapter:6,checkpoint:null,achievements:[],endings:[],completions:0})));
 const page=await ctx.newPage();page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4178/?test=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#menu')?.classList.contains('active'),null,{timeout:60000});await sleep(3000);
 await page.screenshot({path:path.join(shots,'rebuild3-menu.png')});console.log('SHOT rebuild3-menu.png');
 const names={1:'rebuild3-chapter1-awakening.png',2:'rebuild3-chapter2-blackout.png',3:'rebuild3-chapter3-eden.png',4:'rebuild3-chapter4-abyss.png',5:'rebuild3-chapter5-architect.png',6:'rebuild3-chapter6-freedom.png'};
 for(let ch=1;ch<=6;ch++){
   await page.evaluate(c=>{const app=window.__TFF_TEST__.app;window.__TFF_TEST__.setChapter(c);app.playerPos.set(-14.5,3.1,-9.5);app.yaw=-2.33;app.pitch=-.1;app.cutsceneShownAt=Date.now()-20000;app.partnerTarget.set(-7.5,0,-5);app.partnerBuffer=[];if(app.partner){app.partner.group.position.set(-7.5,0,-5);app.partner.group.rotation.y=-2.33+Math.PI}app.partnerYaw=-2.33+Math.PI;if(app.state.cutscene)app.state.cutscene.active=false;document.querySelector('#cutscene-ui')?.classList.add('hidden');document.body.classList.remove('cinematic')},ch);
   await sleep(4000);await page.evaluate(()=>{const app=window.__TFF_TEST__.app;app.playerPos.set(-14.5,3.1,-9.5);app.yaw=-2.33;app.pitch=-.1;app.cutsceneShownAt=Date.now()-20000;if(app.state.cutscene)app.state.cutscene.active=false;document.querySelector('#cutscene-ui')?.classList.add('hidden');document.body.classList.remove('cinematic');app.partnerTarget.set(-7.5,0,-5);app.partnerBuffer=[];app.partnerYaw=-2.33+Math.PI});await sleep(900);await page.screenshot({path:path.join(shots,names[ch]),timeout:120000});console.log('SHOT',names[ch],await page.evaluate(()=>window.__TFF_TEST__.metrics()));
 }
 await page.evaluate(()=>{const app=window.__TFF_TEST__.app;window.__TFF_TEST__.setChapter(1);app.playerPos.set(-2.75,1.58,-3.75);app.yaw=-2.25;app.pitch=-.08;app.cutsceneShownAt=Date.now()-20000;app.partnerTarget.set(-1.6,0,-2.2);app.partnerBuffer=[];if(app.partner){app.partner.group.position.set(-1.6,0,-2.2);app.partner.group.rotation.y=-2.25+Math.PI}app.partnerYaw=-2.25+Math.PI;if(app.state.cutscene)app.state.cutscene.active=false;document.querySelector('#cutscene-ui')?.classList.add('hidden');document.body.classList.remove('cinematic')});await sleep(3000);await page.screenshot({path:path.join(shots,'rebuild3-character-closeup.png')});console.log('SHOT rebuild3-character-closeup.png');
 await page.evaluate(()=>{const app=window.__TFF_TEST__.app;app.partnerYaw=-2.25;app.partnerBuffer=[]});await sleep(1500);await page.screenshot({path:path.join(shots,'rebuild3-character-back.png'),timeout:120000});console.log('SHOT rebuild3-character-back.png');
 for(const [name,yaw,anim] of [['rebuild3-character-side.png',-2.25+Math.PI/2,'idle'],['rebuild3-character-walk.png',-2.25+Math.PI,'walk'],['rebuild3-character-crouch.png',-2.25+Math.PI,'crouch'],['rebuild3-character-interact.png',-2.25+Math.PI,'interact']]){
   await page.evaluate(([y,a])=>{const app=window.__TFF_TEST__.app;app.partnerYaw=y;app.partnerAnim=a;app.partnerBuffer=[]},[yaw,anim]);await sleep(1600);await page.screenshot({path:path.join(shots,name),timeout:120000});console.log('SHOT',name);
 }
 console.log('CONSOLE_ERRORS',JSON.stringify(errors));if(errors.length)throw new Error(errors.join('|'));
 console.log('SCREENSHOTS_PASS');
}catch(e){console.error('SCREENSHOTS_FAIL',e);process.exitCode=1}
finally{await Promise.race([browser?.close().catch(()=>{}),sleep(5000)]);try{process.kill(-server.pid,'SIGKILL')}catch{}setTimeout(()=>process.exit(process.exitCode||0),300)}
