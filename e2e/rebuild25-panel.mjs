// Rebuild 23 screenshot harness: menu/lobby, 6 chapter hero angles,
// character close-ups in bright neutral Chapter I at 3.0 m with a narrow
// 40° FOV (character fills ~85% of frame height; rebuild 9's 1.9 m at
// FOV 74 left it at ~55%), HUD hidden, neutral fill lights added for the
// character shots only. Fails on console errors. Also logs METRICS
// drawCalls/triangles per chapter + character (no separate perf pass).
// Usage: node e2e/screenshots-rebuild24.mjs [1,4,6,char] [--prefix=rebuild24]
//   Filter tokens: menu,lobby,1..6,panel,char,front,back,side,walk,run,crouch,interact
//   (default: everything). Prefix also via TFF_SHOT_PREFIX; default rebuild24.
// Requires a production build in dist/ (npm run build). Port 4207 by default
// (override with TFF_PORT; dist override with TFF_DIST).
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const shots = path.join(root, 'docs', 'screenshots');
const port = process.env.TFF_PORT || '4231';
const prefixArg = process.argv.slice(2).find((a) => a.startsWith('--prefix='));
const prefix = (prefixArg ? prefixArg.slice('--prefix='.length) : process.env.TFF_SHOT_PREFIX) || 'rebuild25';
if (!/^[a-z0-9][a-z0-9-]*$/i.test(prefix)) throw new Error(`invalid screenshot prefix: ${prefix}`);
const TAG = `SCREENSHOTS_${prefix.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;
const filterArg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const only = filterArg ? filterArg.split(',') : null;
const want = (key) => !only || only.includes(String(key));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Hero views: camera pos -> look target, partner placed in frame.
// 4 Abyss: straight at the east ocean-glass wall (whale tank, z=3.42) from
//   far enough south that the whole glass/sea panel fits uncropped.
// 6 Freedom: inside the north chamber on a diagonal so the full dawn gate
//   arch (z=10, ±5 m) and twin stairs fit in frame.
const VIEWS = {
  1: { pos: [-12.6, 2.7, -7], target: [-2, 1.7, 3.5], partner: [-5.5, 0, -0.5] },
  2: { pos: [-13.5, 3.1, 3.5], target: [-7.5, 1.6, -3.5], partner: [-5, 0, -1.5] },
  3: { pos: [-11, 2.7, -8.5], target: [-1, 1.8, 2], partner: [-4.5, 0, -2] },
  4: { pos: [7.2, 2.3, -7.4], target: [8.4, 2.9, 3.6], partner: [5.2, 0, -2.2] },
  5: { pos: [-5.2, 2.7, 4.6], target: [0, 3.4, 7.7], partner: [-2, 0, 6] },
  6: { pos: [0, 2.25, 4.55], target: [0, 3.35, 10.1], partner: [1.7, 0, 6.6] },
};
const NAMES = {
  1: `${prefix}-chapter1-awakening.png`, 2: `${prefix}-chapter2-blackout.png`,
  3: `${prefix}-chapter3-eden.png`, 4: `${prefix}-chapter4-abyss.png`,
  5: `${prefix}-chapter5-architect.png`, 6: `${prefix}-chapter6-freedom.png`,
};
// yaw/pitch for the app camera convention (rotation YXZ, forward -Z at yaw 0)
const look = (pos, target) => ({
  yaw: Math.atan2(-(target[0] - pos[0]), -(target[2] - pos[2])),
  pitch: Math.atan2(target[1] - pos[1], Math.hypot(target[0] - pos[0], target[2] - pos[2])),
});

const distDir = process.env.TFF_DIST || path.join(root, 'dist');
if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error(`${TAG}_FAIL dist/ missing — run npm run build first`);
  process.exit(1);
}
fs.mkdirSync(shots, { recursive: true });
const server = spawn('npm', ['run', 'preview', '--', '--port', port, '--strictPort', '--outDir', distDir],
  { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
let browser;
const errors = [];
try {
  let up = false;
  for (let i = 0; i < 80 && !up; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/`); up = r.ok; } catch { /* retry */ }
    if (!up) await sleep(250);
  }
  if (!up) throw new Error(`preview server did not start on port ${port}`);
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome',
    headless: true,
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1152, height: 648 } });
  await ctx.addInitScript(() => localStorage.setItem('tff.save.v1', JSON.stringify({
    settings: { lang: 'vi', quality: 'high', fov: 74, sensitivity: 1, invertY: false, headBob: true, cameraShake: true, subtitles: true, master: .8, music: .5, sfx: .8, ambience: .6, voice: .9 },
    profile: { name: 'NOVA', avatar: '◈', color: '#6ee7ff' },
    unlockedChapter: 6, checkpoint: null, achievements: [], endings: [], completions: 0,
  })));
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?test=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#menu')?.classList.contains('active'), null, { timeout: 600000 });
  await sleep(3000);

  // Place camera + partner, then keep re-placing until the partner group has
  // actually lerped to the target (SwiftShader runs at ~1 FPS, so a single
  // placement leaves the character metres away from where it should be).
  const place = (view, anim = 'idle', partnerYaw = null) => page.evaluate(([v, a, py]) => {
    const app = window.__TFF_TEST__.app;
    app.playerPos.set(...v.pos); app.yaw = v.yaw; app.pitch = v.pitch;
    app.cutsceneShownAt = Date.now() - 20000;
    app.partnerTarget.set(...v.partner); app.partnerBuffer = [];
    if (app.partner) {
      app.partner.group.position.set(...v.partner);
      app.partner.group.rotation.y = (py ?? v.yaw) + Math.PI;
    }
    app.partnerYaw = py ?? v.yaw;
    app.partnerAnim = a; app.partnerFlash = false;
    if (app.state.cutscene) app.state.cutscene.active = false;
    document.querySelector('#cutscene-ui')?.classList.add('hidden');
    document.body.classList.remove('cinematic');
  }, [view, anim, partnerYaw]);
  const settle = async (view, anim = 'idle', partnerYaw = null, holdMs = 1600) => {
    const t0 = Date.now();
    for (;;) {
      await place(view, anim, partnerYaw);
      const d = await page.evaluate((p) => {
        const g = window.__TFF_TEST__.app.partner?.group.position;
        return g ? Math.hypot(g.x - p[0], g.y - p[1], g.z - p[2]) : 99;
      }, view.partner);
      if (d < 0.05 && Date.now() - t0 >= holdMs) return d;
      if (Date.now() - t0 > 90000) throw new Error(`partner did not settle (dist ${d})`);
      await sleep(400);
    }
  };
  const shot = async (name) => {
    await page.screenshot({ path: path.join(shots, name), timeout: 300000 });
    console.log('SHOT', name);
  };

  if (want('menu')) await shot(`${prefix}-menu.png`);
  await page.evaluate(() => {
    const app = window.__TFF_TEST__.app;
    app.roomCode = 'NOVA7KAI';
    app.remoteProfile = { name: 'KAI', avatar: '⬟', color: '#ffb454' };
    app.localReady = true; app.remoteReady = true; app.showLobby();
  });
  await sleep(1200);
  if (want('lobby')) await shot(`${prefix}-lobby.png`);

  for (let ch = 1; ch <= 6; ch++) {
    if (!want(ch)) continue;
    const view = { ...VIEWS[ch], ...look(VIEWS[ch].pos, VIEWS[ch].target) };
    await page.evaluate((c) => window.__TFF_TEST__.setChapter(c), ch);
    await sleep(2600);
    await settle(view);
    await shot(NAMES[ch]);
    const m = await page.evaluate(() => window.__TFF_TEST__.metrics());
    console.log(`METRICS chapter=${ch} drawCalls=${m.drawCalls} triangles=${m.triangles} geometries=${m.geometries} textures=${m.textures}`);
    if (!(m.drawCalls > 0 && m.triangles > 0)) throw new Error(`chapter ${ch} metrics empty: ${JSON.stringify(m)}`);
  }

  if (want('panel')) {
    // Panel close-up (rebuild 23): south wall service bay + framed
    // registers in Chapter I, HUD off, narrow FOV.
    await page.evaluate(() => window.__TFF_TEST__.setChapter(1));
    await sleep(2600);
    const pos = [5.6, 2.9, -1.4];
    const view = { pos, partner: [-6, 0, -6], ...look(pos, [5.1, 3.15, 3.72]) };
    await page.evaluate(() => {
      const app = window.__TFF_TEST__.app;
      document.getElementById('hud').style.display = 'none';
      app.camera.fov = 46; app.camera.updateProjectionMatrix(); app.flashlight.intensity = 0;
    });
    await settle(view);
    await shot(`${prefix}-panel-closeup.png`);
    await page.evaluate(() => {
      const app = window.__TFF_TEST__.app;
      document.getElementById('hud').style.display = '';
      app.camera.fov = app.settings.fov; app.camera.updateProjectionMatrix();
    });
  }

  for (const [key, pos, target] of [
    ['console', [12.8, 1.95, -4.7], [11, 1.45, -2]],
    ['framed', [13.7, 4.55, -5.6], [17, 4.66, -6.5]],
    ['interact', null, null],
  ]) {
    if (!want(key) || !pos) continue;
    await page.evaluate(() => window.__TFF_TEST__.setChapter(1));
    await sleep(2600);
    const view = { pos, partner: [-6, 0, -6], ...look(pos, target) };
    await page.evaluate(() => {
      const app = window.__TFF_TEST__.app;
      document.getElementById('hud').style.display = 'none';
      app.camera.fov = 46; app.camera.updateProjectionMatrix(); app.flashlight.intensity = 0;
    });
    await settle(view);
    await shot(`${prefix}-${key}-closeup.png`);
    await page.evaluate(() => {
      const app = window.__TFF_TEST__.app;
      document.getElementById('hud').style.display = '';
      app.camera.fov = app.settings.fov; app.camera.updateProjectionMatrix();
    });
  }

  if (want('char') || ['front','back','side','walk','run','crouch','interact'].some(want)) {
    // Character close-ups in Chapter I (neutral pale facility, not green
    // Eden): 3.0 m, FOV 40, HUD off, neutral key/fill spots cloned from the
    // player flashlight so charcoal/orange/cyan read true. Partner stands
    // on the open central floor.
    await page.evaluate(() => window.__TFF_TEST__.setChapter(1));
    await sleep(2600);
    const partner = [-2, 0, -2];
    const camDir = [-Math.SQRT1_2, Math.SQRT1_2]; // camera south-west of partner
    const CHAR_DIST = 3.0;
    const CHAR_FOV = 40;
    const pos = [partner[0] + camDir[0] * CHAR_DIST, 1.38, partner[2] + camDir[1] * CHAR_DIST];
    const view = { pos, partner, ...look(pos, [partner[0], 0.94, partner[2]]) };
    await page.evaluate(([partnerPos, camPos, fov]) => {
      const app = window.__TFF_TEST__.app;
      document.getElementById('hud').style.display = 'none';
      app.camera.fov = fov;
      app.camera.updateProjectionMatrix();
      // neutral studio fill for character evaluation only (removed after)
      const key = app.flashlight.clone();
      key.color.set(0xffffff); key.intensity = 26; key.angle = 0.7; key.penumbra = 0.9;
      key.position.set(camPos[0] + 1.2, 2.6, camPos[2] + 0.6);
      key.target.position.set(partnerPos[0], 1.0, partnerPos[2]);
      const rim = app.flashlight.clone();
      rim.color.set(0xbfe9f5); rim.intensity = 18; rim.angle = 0.8; rim.penumbra = 1;
      rim.position.set(partnerPos[0] + 2.4, 2.4, partnerPos[2] - 2.4);
      rim.target.position.set(partnerPos[0], 1.2, partnerPos[2]);
      app.__charFill = [key, rim];
      app.scene.add(key, key.target, rim, rim.target);
      app.flashlight.intensity = 6;
    }, [partner, pos, CHAR_FOV]);
    // partnerYaw so the character faces direction f: group.rotation.y =
    // partnerYaw + PI and the model faces +Z, so partnerYaw = atan2(fx,fz)-PI.
    const facing = (f) => Math.atan2(f[0], f[1]) - Math.PI;
    const front = camDir;                                   // faces the camera
    const back = [-camDir[0], -camDir[1]];                  // faces away
    const side = [camDir[1], -camDir[0]];                   // profile
    const threeQuarter = [                                  // front, turned 35°
      front[0] * Math.cos(0.61) - front[1] * Math.sin(0.61),
      front[0] * Math.sin(0.61) + front[1] * Math.cos(0.61),
    ];
    const dist = Math.hypot(pos[0] - partner[0], pos[2] - partner[2]);
    console.log(`CHARACTER chapter=1 distance=${dist.toFixed(2)}m fov=${CHAR_FOV} hud=off fill=key+rim`);
    for (const [name, anim, f, hold] of [
      // filtered below by short name (front/back/...) unless 'char' given
      [`${prefix}-character-front.png`, 'idle', front, 1600],
      [`${prefix}-character-back.png`, 'idle', back, 1600],
      [`${prefix}-character-side.png`, 'idle', side, 1600],
      [`${prefix}-character-walk.png`, 'walk', threeQuarter, 3200],
      [`${prefix}-character-run.png`, 'run', threeQuarter, 3200],
      [`${prefix}-character-crouch.png`, 'crouch', threeQuarter, 2400],
      [`${prefix}-character-interact.png`, 'interact', threeQuarter, 2400],
    ].filter(([name]) => want('char') || want(name.replace(`${prefix}-character-`, '').replace('.png', '')))) {
      await settle(view, anim, facing(f), hold);
      await shot(name);
    }
    const cm = await page.evaluate(() => window.__TFF_TEST__.metrics());
    console.log(`METRICS character drawCalls=${cm.drawCalls} triangles=${cm.triangles} geometries=${cm.geometries} textures=${cm.textures}`);
    if (!(cm.drawCalls > 0 && cm.triangles > 0)) throw new Error(`character metrics empty: ${JSON.stringify(cm)}`);
    await page.evaluate(() => {
      const app = window.__TFF_TEST__.app;
      document.getElementById('hud').style.display = '';
      app.flashlight.intensity = 0;
      for (const l of app.__charFill || []) { app.scene.remove(l, l.target); }
      app.__charFill = [];
      app.camera.fov = app.settings.fov;
      app.camera.updateProjectionMatrix();
    });
  }

  console.log('CONSOLE_ERRORS', JSON.stringify(errors));
  if (errors.length) throw new Error(errors.join(' | '));
  console.log(`${TAG}_PASS`);
} catch (e) {
  console.error('CONSOLE_ERRORS', JSON.stringify(errors));
  console.error(`${TAG}_FAIL`, e);
  process.exitCode = 1;
} finally {
  await Promise.race([browser?.close().catch(() => {}), sleep(5000)]);
  try { process.kill(-server.pid, 'SIGKILL'); } catch { /* already gone */ }
  setTimeout(() => process.exit(process.exitCode || 0), 300);
}
