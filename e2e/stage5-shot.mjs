import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import path from 'node:path';
const root=process.cwd();const server=spawn('npm',['run','preview','--','--port','4179','--strictPort'],{cwd:root,stdio:'pipe',detached:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let browser;const errors=[];
try{for(let i=0;i<60;i++){try{const r=await fetch('http://127.0.0.1:4179/');if(r.ok)break}catch{}await sleep(250)}
browser=await chromium.launch({executablePath:'/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome',headless:true,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>localStorage.setItem('tff.save.v1',JSON.stringify({settings:{lang:'vi',quality:'low',fov:74,sensitivity:1,invertY:false,headBob:true,cameraShake:true,subtitles:true,master:.8,music:.5,sfx:.8,ambience:.6,voice:.9},profile:{name:'NOVA',avatar:'◈',color:'#6ee7ff'},unlockedChapter:6,checkpoint:null,achievements:[],endings:[],completions:0})));
await page.goto('http://127.0.0.1:4179/?test=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.querySelector('#menu')?.classList.contains('active'),null,{timeout:60000});
await page.evaluate(()=>window.__TFF_TEST__.app.audio.unlock());await sleep(1200);
await page.evaluate(()=>{const app=window.__TFF_TEST__.app;window.__TFF_TEST__.setChapter(1);app.playerPos.set(-4,1.7,-7.5);app.yaw=Math.PI;app.pitch=-.06;app.partnerTarget.set(-4,0,-4.2);app.partnerBuffer=[];app.partnerYaw=0;if(app.partner)app.partner.group.position.set(-4,0,-4.2)});await sleep(6000);await page.evaluate(()=>{const app=window.__TFF_TEST__.app;app.playerPos.set(-4,1.7,-7.5);app.yaw=Math.PI;app.pitch=-.06;app.partnerTarget.set(-4,0,-4.2);app.partnerYaw=0;if(app.partner)app.partner.group.position.set(-4,0,-4.2)});await sleep(1200);
await page.screenshot({path:path.join(root,'docs/screenshots/stage6-character-closeup.png')});
console.log('METRICS',JSON.stringify(await page.evaluate(()=>window.__TFF_TEST__.metrics())));
console.log('CINEMATIC',await page.evaluate(()=>document.body.classList.contains('cinematic')));
console.log('ERRORS',JSON.stringify(errors));console.log('STAGE5_SHOT_PASS');
}catch(e){console.error(e);process.exitCode=1}finally{await Promise.race([browser?.close().catch(()=>{}),sleep(5000)]);try{process.kill(-server.pid,'SIGKILL')}catch{}setTimeout(()=>process.exit(process.exitCode||0),300)}
