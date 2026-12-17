import * as THREE from 'three';

/**
 * Procedural canvas textures. All generators are seeded so the facility
 * looks identical on every load (and in every screenshot) instead of
 * reshuffling its grime, bark fissures and leaf litter per session.
 */

type Rand = () => number;
function seeded(seed: number): Rand {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function canvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')!] as const;
}
function tex(c: HTMLCanvasElement, repeat = 1, repeatY?: number) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeatY ?? repeat);
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function noise(ctx: CanvasRenderingContext2D, size: number, alpha: number, count = 9000, rand: Rand = Math.random) {
  for (let i = 0; i < count; i++) {
    const v = rand();
    ctx.fillStyle = v > .5 ? `rgba(255,255,255,${alpha * rand()})` : `rgba(0,0,0,${alpha * rand()})`;
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 2, 1 + rand() * 2);
  }
}
function stains(ctx: CanvasRenderingContext2D, size: number, color: string, count = 26, rand: Rand = Math.random) {
  for (let i = 0; i < count; i++) {
    const x = rand() * size, y = rand() * size, r = 20 + rand() * 110;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
}
/** Irregular polygon blob (clod, facet, moss patch). */
function blobPath(x: CanvasRenderingContext2D, px: number, py: number, r: number, rand: Rand, squash = 1) {
  x.beginPath();
  const n = 7;
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2;
    const rr = r * (.55 + rand() * .6);
    const vx = px + Math.cos(a) * rr, vy = py + Math.sin(a) * rr * squash;
    if (j) x.lineTo(vx, vy); else x.moveTo(vx, vy);
  }
  x.closePath();
}


/**
 * PBR-ish surface sets: colour, bump (height) and roughness canvases
 * drawn in lockstep, so a seam is a real groove in the height map and
 * grime is genuinely rougher than polished wear tracks — instead of
 * the old bumpMap = colour map, which embossed every stain as relief.
 */
export interface PbrMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}
type Ctx = CanvasRenderingContext2D;
function dataTex(c: HTMLCanvasElement, rx: number, ry: number) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t; // linear data: no sRGB
}
interface Surface { c: Ctx; b: Ctx; r: Ctx; rand: Rand }
function surface(seed: number, base: string, roughBase: string): [Surface, () => PbrMaps, (rx: number, ry: number) => PbrMaps] {
  const [cc, c] = canvas(); const [bc, b] = canvas(); const [rc, r] = canvas();
  c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  b.fillStyle = '#808080'; b.fillRect(0, 0, 512, 512);
  r.fillStyle = roughBase; r.fillRect(0, 0, 512, 512);
  const surf: Surface = { c, b, r, rand: seeded(seed) };
  const finish = (rx: number, ry: number): PbrMaps => ({
    map: tex(cc, rx, ry), bumpMap: dataTex(bc, rx, ry), roughnessMap: dataTex(rc, rx, ry),
  });
  return [surf, () => finish(1, 1), finish];
}
/** Groove seam: dark colour line, sunken height, rougher fill, lit lip. */
function seamH(s: Surface, y: number, w = 5) {
  s.c.fillStyle = 'rgba(0,0,0,.66)'; s.c.fillRect(0, y - w / 2, 512, w);
  s.c.fillStyle = 'rgba(255,255,255,.10)'; s.c.fillRect(0, y + w / 2, 512, 1.6);
  s.b.fillStyle = '#2e2e2e'; s.b.fillRect(0, y - w / 2, 512, w);
  s.b.fillStyle = '#b8b8b8'; s.b.fillRect(0, y + w / 2, 512, 1.6);
  s.r.fillStyle = 'rgba(235,235,235,.8)'; s.r.fillRect(0, y - w / 2, 512, w);
}
function seamV(s: Surface, x: number, w = 5) {
  s.c.fillStyle = 'rgba(0,0,0,.66)'; s.c.fillRect(x - w / 2, 0, w, 512);
  s.c.fillStyle = 'rgba(255,255,255,.10)'; s.c.fillRect(x + w / 2, 0, 1.6, 512);
  s.b.fillStyle = '#2e2e2e'; s.b.fillRect(x - w / 2, 0, w, 512);
  s.b.fillStyle = '#b8b8b8'; s.b.fillRect(x + w / 2, 0, 1.6, 512);
  s.r.fillStyle = 'rgba(235,235,235,.8)'; s.r.fillRect(x - w / 2, 0, w, 512);
}
/** Bolt/rivet: dark socket, lit crescent, raised height, polished head. */
function bolt(s: Surface, px: number, py: number, rad = 4.5) {
  s.c.beginPath(); s.c.arc(px, py, rad, 0, 7); s.c.fillStyle = 'rgba(8,12,16,.85)'; s.c.fill();
  s.c.beginPath(); s.c.arc(px - rad * .3, py - rad * .3, rad * .45, 0, 7);
  s.c.fillStyle = 'rgba(230,240,246,.3)'; s.c.fill();
  s.c.strokeStyle = 'rgba(0,0,0,.7)'; s.c.lineWidth = 1.2;
  s.c.beginPath(); s.c.moveTo(px - rad * .7, py); s.c.lineTo(px + rad * .7, py); s.c.stroke();
  s.b.beginPath(); s.b.arc(px, py, rad, 0, 7); s.b.fillStyle = '#c9c9c9'; s.b.fill();
  s.b.beginPath(); s.b.arc(px, py, rad * .45, 0, 7); s.b.fillStyle = '#5a5a5a'; s.b.fill();
  s.r.beginPath(); s.r.arc(px, py, rad, 0, 7); s.r.fillStyle = 'rgba(70,70,70,.85)'; s.r.fill();
}
/** Weeping grime/rust streak below a seam or bolt (rough, slightly raised). */
function streak(s: Surface, px: number, py: number, len: number, wdt: number, tone = '10,14,16', alpha = .3) {
  const g = s.c.createLinearGradient(0, py, 0, py + len);
  g.addColorStop(0, `rgba(${tone},${alpha})`); g.addColorStop(1, `rgba(${tone},0)`);
  s.c.fillStyle = g; s.c.fillRect(px, py, wdt, len);
  const gr = s.r.createLinearGradient(0, py, 0, py + len);
  gr.addColorStop(0, 'rgba(240,240,240,.55)'); gr.addColorStop(1, 'rgba(240,240,240,0)');
  s.r.fillStyle = gr; s.r.fillRect(px, py, wdt, len);
}
/** Scratch through paint: bright metal line, incised, smoother (shinier). */
function scratch(s: Surface, px: number, py: number, dx: number, dy: number, alpha = .28, rough = 60, bump = .8) {
  s.c.strokeStyle = `rgba(215,228,236,${alpha})`; s.c.lineWidth = 1;
  s.c.beginPath(); s.c.moveTo(px, py); s.c.lineTo(px + dx, py + dy); s.c.stroke();
  s.b.strokeStyle = `rgba(40,40,40,${bump})`; s.b.lineWidth = 1;
  s.b.beginPath(); s.b.moveTo(px, py); s.b.lineTo(px + dx, py + dy); s.b.stroke();
  s.r.strokeStyle = `rgba(${rough},${rough},${rough},.8)`; s.r.lineWidth = 1.4;
  s.r.beginPath(); s.r.moveTo(px, py); s.r.lineTo(px + dx, py + dy); s.r.stroke();
}
/** Per-plate tonal variation + bevelled inner reveal. */
function plateFace(s: Surface, px: number, py: number, w: number, h: number, tone: number) {
  const g = s.c.createLinearGradient(px, py, px + w, py + h);
  g.addColorStop(0, `rgba(255,255,255,${.015 + tone * .03})`);
  g.addColorStop(.55, 'rgba(255,255,255,0)');
  g.addColorStop(1, `rgba(0,0,0,${.14 + tone * .12})`);
  s.c.fillStyle = g; s.c.fillRect(px, py, w, h);
  // Inner reveal: lit top/left, shadowed bottom/right (pressed panel).
  s.c.fillStyle = 'rgba(255,255,255,.05)'; s.c.fillRect(px + 10, py + 10, w - 20, 2);
  s.c.fillRect(px + 10, py + 10, 2, h - 20);
  s.c.fillStyle = 'rgba(0,0,0,.34)'; s.c.fillRect(px + 10, py + h - 12, w - 20, 2);
  s.c.fillRect(px + w - 12, py + 10, 2, h - 20);
  s.b.strokeStyle = 'rgba(190,190,190,.75)'; s.b.lineWidth = 2;
  s.b.strokeRect(px + 11, py + 11, w - 22, h - 22);
  // Grime settling along the bottom edge of every plate.
  const gg = s.c.createLinearGradient(0, py + h - 46, 0, py + h);
  gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(0,0,0,.34)');
  s.c.fillStyle = gg; s.c.fillRect(px, py + h - 46, w, 46);
  const rg = s.r.createLinearGradient(0, py + h - 46, 0, py + h);
  rg.addColorStop(0, 'rgba(245,245,245,0)'); rg.addColorStop(1, 'rgba(245,245,245,.6)');
  s.r.fillStyle = rg; s.r.fillRect(px, py + h - 46, w, 46);
}
function plateBolts(s: Surface, px: number, py: number, w: number, h: number, rad = 4.5) {
  for (const [dx, dy] of [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22],
    [w / 2, 22], [w / 2, h - 22], [22, h / 2], [w - 22, h / 2]] as const)
    bolt(s, px + dx, py + dy, rad);
}

export function panelPbr(base = '#263746', accent = '#6ee7ff'): PbrMaps {
  const [s, , finish] = surface(0x9A17, base, '#a8a8a8');
  const { c, rand } = s;
  noise(c, 512, .1, 8000, rand); stains(c, 512, 'rgba(0,0,0,.22)', 22, rand);
  stains(s.r, 512, 'rgba(235,235,235,.35)', 16, rand);
  for (let i = 0; i < 150; i++) { // brushed metal grain, vertical
    const sx = rand() * 512;
    c.strokeStyle = rand() < .5 ? `rgba(255,255,255,${.02 + rand() * .04})` : `rgba(0,0,0,${.03 + rand() * .05})`;
    c.lineWidth = 1; c.beginPath(); c.moveTo(sx, rand() * 200); c.lineTo(sx, 320 + rand() * 192); c.stroke();
  }
  // 2 x 2 plates per tile; repeat (6,2) makes a plate ~3 m x 1.5 m on
  // the long walls instead of the old 9 m ribbon slabs.
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const px = i * 256, py = j * 256, kind = i + j * 2;
    plateFace(s, px, py, 256, 256, rand());
    plateBolts(s, px, py, 256, 256);
    for (let k = 0; k < 6; k++)
      streak(s, px + 30 + rand() * 196, py + 14, 60 + rand() * 150, 2 + rand() * 5,
        rand() < .25 ? '74,52,34' : '10,14,16', .16 + rand() * .2);
    for (let k = 0; k < 5; k++)
      scratch(s, px + rand() * 220, py + rand() * 240, (rand() - .5) * 90, (rand() - .5) * 26, .12 + rand() * .18);
    if (kind === 1) { // louvred vent bank pressed into the plate
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(px + 52, py + 58, 152, 108);
      s.b.fillStyle = '#3a3a3a'; s.b.fillRect(px + 52, py + 58, 152, 108);
      for (let v = 0; v < 7; v++) {
        const vy = py + 66 + v * 15;
        const vg = c.createLinearGradient(0, vy, 0, vy + 10);
        vg.addColorStop(0, 'rgba(190,205,216,.15)'); vg.addColorStop(.5, 'rgba(70,86,98,.42)');
        vg.addColorStop(1, 'rgba(0,0,0,.78)');
        c.fillStyle = vg; c.fillRect(px + 58, vy, 140, 10);
        s.b.fillStyle = '#8c8c8c'; s.b.fillRect(px + 58, vy, 140, 4);
        s.b.fillStyle = '#242424'; s.b.fillRect(px + 58, vy + 7, 140, 3);
      }
      c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 2; c.strokeRect(px + 50, py + 56, 156, 112);
    } else if (kind === 2) { // access hatch with wheel-less latch + stencil
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 4; c.strokeRect(px + 58, py + 52, 140, 150);
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.5; c.strokeRect(px + 64, py + 58, 128, 138);
      s.b.strokeStyle = '#333'; s.b.lineWidth = 4; s.b.strokeRect(px + 58, py + 52, 140, 150);
      for (const [hx, hy] of [[66, 62], [190, 62], [66, 192], [190, 192]] as const) bolt(s, px + hx, py + hy, 3.6);
      c.fillStyle = 'rgba(10,14,18,.8)'; c.fillRect(px + 172, py + 112, 14, 34);
      c.fillStyle = 'rgba(225,238,244,.55)'; c.fillRect(px + 177, py + 118, 4, 22);
      c.font = '700 17px monospace'; c.fillStyle = 'rgba(228,240,246,.42)';
      c.fillText('HX-07 // SVC', px + 58, py + 232);
      c.fillStyle = accent; c.globalAlpha = .5; c.fillRect(px + 58, py + 240, 54, 4); c.globalAlpha = 1;
    } else if (kind === 3) { // worn hazard chevrons along the foot
      c.save(); c.beginPath(); c.rect(px + 14, py + 206, 228, 34); c.clip();
      for (let hx = -2; hx < 9; hx++) {
        c.fillStyle = hx % 2 ? 'rgba(12,14,16,.8)' : 'rgba(196,146,46,.44)';
        c.beginPath();
        c.moveTo(px + hx * 36, py + 240); c.lineTo(px + hx * 36 + 20, py + 206);
        c.lineTo(px + hx * 36 + 38, py + 206); c.lineTo(px + hx * 36 + 18, py + 240);
        c.closePath(); c.fill();
      }
      for (let k = 0; k < 46; k++) { // chipped paint over the chevrons
        c.fillStyle = `rgba(30,38,44,${.25 + rand() * .5})`;
        c.fillRect(px + 14 + rand() * 228, py + 206 + rand() * 34, 2 + rand() * 9, 1.5 + rand() * 4);
      }
      c.restore();
      s.r.fillStyle = 'rgba(240,240,240,.5)'; s.r.fillRect(px + 14, py + 206, 228, 34);
    } else { // plain plate: stencil data plate + accent datum line
      c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(px + 156, py + 44, 72, 46);
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.strokeRect(px + 156, py + 44, 72, 46);
      c.font = '700 13px monospace'; c.fillStyle = 'rgba(230,242,248,.6)';
      c.fillText('SEC-13', px + 164, py + 64);
      c.font = '11px monospace'; c.fillStyle = 'rgba(230,242,248,.4)';
      c.fillText('PWR OK', px + 164, py + 80);
      c.fillStyle = accent; c.globalAlpha = .34; c.fillRect(px + 22, py + 224, 96, 3); c.globalAlpha = 1;
      s.b.fillStyle = '#9a9a9a'; s.b.fillRect(px + 156, py + 44, 72, 46);
    }
  }
  // Rebuild 22: services drawn ACROSS plate seams — a diagonal conduit
  // with clamps and a round gauge overlapping two plates, so the tiled
  // wall never reads as a grid of identical rectangles.
  for (const [x1, y1, x2, y2] of [[-10, 392, 300, 250], [230, 522, 522, 356]] as const) {
    c.strokeStyle = 'rgba(8,12,16,.72)'; c.lineWidth = 13;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = 'rgba(196,212,222,.34)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x1, y1 - 4); c.lineTo(x2, y2 - 4); c.stroke();
    s.b.strokeStyle = '#c8c8c8'; s.b.lineWidth = 11;
    s.b.beginPath(); s.b.moveTo(x1, y1); s.b.lineTo(x2, y2); s.b.stroke();
    for (const f of [.22, .52, .82]) {
      const cx = x1 + (x2 - x1) * f, cy = y1 + (y2 - y1) * f;
      c.fillStyle = 'rgba(150,166,178,.55)'; c.fillRect(cx - 5, cy - 11, 10, 22);
      s.b.fillStyle = '#e2e2e2'; s.b.fillRect(cx - 5, cy - 11, 10, 22);
    }
  }
  for (const [gx, gy, gr] of [[256, 128, 17], [128, 384, 13]] as const) { // small gauge, not a wall clock
    c.beginPath(); c.arc(gx, gy, gr, 0, 7); c.fillStyle = 'rgba(16,24,30,.85)'; c.fill();
    c.lineWidth = 5; c.strokeStyle = 'rgba(190,206,218,.5)'; c.stroke();
    c.beginPath(); c.arc(gx, gy, gr - 9, 0, 7); c.fillStyle = 'rgba(206,218,224,.42)'; c.fill();
    c.strokeStyle = 'rgba(20,28,34,.8)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + gr * .55, gy - gr * .42); c.stroke();
    s.b.beginPath(); s.b.arc(gx, gy, gr, 0, 7); s.b.fillStyle = '#d8d8d8'; s.b.fill();
  }
  seamV(s, 0); seamV(s, 256); seamH(s, 0); seamH(s, 256);
  return finish(6, 2);
}
export function panelTexture(base = '#263746', accent = '#6ee7ff') {
  return panelPbr(base, accent).map;
}

export function floorPbr(base = '#17242f', accent = '#6ee7ff'): PbrMaps {
  const [s, , finish] = surface(0xF100, base, '#b8b8b8'); // rebuild22: matte deck, no mirror pools
  const { c, rand } = s;
  noise(c, 512, .05, 3200, rand); stains(c, 512, 'rgba(0,0,0,.18)', 18, rand);
  stains(s.r, 512, 'rgba(230,230,230,.4)', 14, rand);
  // 2 x 2 deck plates; repeat (6,4) -> ~3 m plates with real joints.
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const px = i * 256, py = j * 256;
    const g = c.createRadialGradient(px + 128, py + 128, 16, px + 128, py + 128, 210);
    g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,.2)');
    c.fillStyle = g; c.fillRect(px, py, 256, 256);
    // Polished traffic centre: smoother in roughness, so point lights
    // smear along the walking lane instead of a uniform matte slab.
    const rg = s.r.createRadialGradient(px + 128, py + 128, 10, px + 128, py + 128, 180);
    rg.addColorStop(0, 'rgba(122,122,122,.5)'); rg.addColorStop(1, 'rgba(122,122,122,0)'); // worn, not polished
    s.r.fillStyle = rg; s.r.fillRect(px, py, 256, 256);
    // Diamond tread, rebuild 14: coarser pitch (4x4 per plate), low
    // contrast, jittered and randomly worn away, so the deck reads as
    // scuffed steel plate instead of a uniform rubber mat of dots.
    // Per-plate tonal drift breaks the repeat across the room.
    const drift = rand();
    c.fillStyle = drift < .5 ? `rgba(0,0,0,${.04 + drift * .12})`
      : `rgba(190,205,216,${(drift - .5) * .07})`;
    c.fillRect(px, py, 256, 256);
    const worn = rand() < .3; // some plates have lost most of their tread
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
      if (rand() < (worn ? .45 : .14)) continue; // studs ground flat / missing
      const dx = px + 44 + tx * 56 + (ty % 2) * 26 + (rand() - .5) * 7;
      const dy = py + 44 + ty * 56 + (rand() - .5) * 7;
      if (dx > px + 236) continue;
      const fade = .45 + rand() * .55; // each stud worn to a different degree
      c.save(); c.translate(dx, dy); c.rotate(Math.PI / 4 + (rand() - .5) * .22);
      c.fillStyle = `rgba(0,0,0,${.17 * fade})`; c.fillRect(-7, -2, 15, 7);
      c.fillStyle = `rgba(215,230,240,${.065 * fade})`; c.fillRect(-7, -5, 15, 3.4);
      c.restore();
      s.b.save(); s.b.translate(dx, dy); s.b.rotate(Math.PI / 4);
      s.b.fillStyle = `rgba(168,168,168,${.55 * fade})`; s.b.fillRect(-7, -4, 15, 8); s.b.restore();
      s.r.save(); s.r.translate(dx, dy); s.r.rotate(Math.PI / 4);
      s.r.fillStyle = `rgba(118,118,118,${.35 * fade})`; s.r.fillRect(-7, -4, 15, 8); s.r.restore();
    }
    // Scuffs and grime dragged OVER the tread wear it back into the plate.
    // Audit: random bright scratches at every angle read as a spider
    // web. Few, short, faint, dragged along the plate axes, and not
    // polished in roughness — wear, not glowing filaments.
    for (let k = 0; k < 3; k++) {
      const sx = px + rand() * 256, sy = py + rand() * 256;
      const a = (rand() < .7 ? 0 : Math.PI / 2) + (rand() - .5) * .35;
      const len = 18 + rand() * 52;
      scratch(s, sx, sy, Math.cos(a) * len, Math.sin(a) * len, .015 + rand() * .025, 184, .22);
    }
    stains(c, 512, 'rgba(0,0,0,.1)', 2, rand);
    plateBolts(s, px, py, 256, 256, 3.4);
    // Edge grime + oil sheen blotches (dark colour, low roughness).
    for (let k = 0; k < 3; k++) {
      const ox = px + 40 + rand() * 176, oy = py + 40 + rand() * 176, orad = 18 + rand() * 44;
      const og = c.createRadialGradient(ox, oy, 0, ox, oy, orad);
      og.addColorStop(0, 'rgba(6,10,14,.42)'); og.addColorStop(1, 'rgba(6,10,14,0)');
      c.fillStyle = og; c.beginPath(); c.arc(ox, oy, orad, 0, 7); c.fill();
      const org = s.r.createRadialGradient(ox, oy, 0, ox, oy, orad);
      org.addColorStop(0, 'rgba(104,104,104,.55)'); org.addColorStop(1, 'rgba(104,104,104,0)');
      s.r.fillStyle = org; s.r.beginPath(); s.r.arc(ox, oy, orad, 0, 7); s.r.fill();
    }
  }
  // Worn painted guide line crossing the tile, chipped back to metal.
  c.fillStyle = accent; c.globalAlpha = .09; c.fillRect(0, 246, 512, 9); c.globalAlpha = 1;
  s.r.fillStyle = 'rgba(225,225,225,.55)'; s.r.fillRect(0, 246, 512, 9);
  for (let k = 0; k < 90; k++) {
    c.fillStyle = `rgba(18,26,32,${.35 + rand() * .55})`;
    c.fillRect(rand() * 512, 244 + rand() * 13, 2 + rand() * 14, 1.5 + rand() * 4);
  }
  for (let i = 0; i < 18; i++) { // sparse dragged-equipment scuffs, lane-aligned
    const px = rand() * 512, py = rand() * 512;
    const a = (rand() < .75 ? 0 : Math.PI / 2) + (rand() - .5) * .3, len = 16 + rand() * 58;
    scratch(s, px, py, Math.cos(a) * len, Math.sin(a) * len, .015 + rand() * .03, 184, .22);
  }
  seamV(s, 0, 7); seamV(s, 256, 7); seamH(s, 0, 7); seamH(s, 256, 7);
  return finish(6, 4);
}
export function floorTexture(base = '#17242f', accent = '#6ee7ff') {
  return floorPbr(base, accent).map;
}

/**
 * Painted pressure-hull steel: near-white blue-grey base (instance
 * tints carry the hull colour), weld beads, rivet rows, paint chips
 * down to bare metal and salt weeping from seams.
 */
export function paintedSteelPbr(): PbrMaps {
  const [s, , finish] = surface(0x57EE1, '#a7b2ba', '#9a9a9a');
  const { c, rand } = s;
  noise(c, 512, .07, 5200, rand);
  stains(c, 512, 'rgba(52,72,84,.16)', 20, rand);
  stains(s.r, 512, 'rgba(235,235,235,.4)', 14, rand);
  for (let i = 0; i < 140; i++) {
    const sx = rand() * 512, sy = rand() * 380, len = 60 + rand() * 200;
    streak(s, sx, sy, len, 1.5 + rand() * 6,
      rand() < .62 ? '44,62,72' : '240,248,250', .05 + rand() * .13);
  }
  for (let i = 0; i < 30; i++)
    scratch(s, rand() * 512, rand() * 512, (rand() - .5) * 130, (rand() - .5) * 38, .2 + rand() * .2);
  // Paint chips: dark bare-metal flecks with a lit paint lip.
  for (let i = 0; i < 70; i++) {
    const px = rand() * 512, py = rand() * 512, r = 1.5 + rand() * 5;
    const chipSeed = 0xC410 + i;
    blobPath(c, px, py, r, seeded(chipSeed), .7);
    c.fillStyle = `rgba(58,72,80,${.35 + rand() * .4})`; c.fill();
    c.strokeStyle = 'rgba(245,250,252,.4)'; c.lineWidth = .8; c.stroke();
    blobPath(s.r, px, py, r, seeded(chipSeed), .7);
    s.r.fillStyle = 'rgba(70,70,70,.7)'; s.r.fill();
    blobPath(s.b, px, py, r, seeded(chipSeed), .7);
    s.b.fillStyle = 'rgba(70,70,70,.65)'; s.b.fill();
  }
  // Weld seam with a rippled bead + rivet rows either side.
  seamH(s, 256, 4);
  for (let x = 6; x < 512; x += 13) {
    s.b.beginPath(); s.b.arc(x, 256, 5.5, 0, 7); s.b.fillStyle = '#b4b4b4'; s.b.fill();
    c.beginPath(); c.arc(x, 254, 4.5, Math.PI, 7);
    c.strokeStyle = 'rgba(240,248,250,.35)'; c.lineWidth = 1.4; c.stroke();
  }
  for (let x = 24; x < 512; x += 48) { bolt(s, x, 226, 4); bolt(s, x + 24, 286, 4); }
  seamV(s, 0, 4); seamV(s, 256, 3);
  return finish(1, 1);
}
export function paintedSteelTexture() {
  return paintedSteelPbr().map;
}

export function concretePbr(base = '#3a4147'): PbrMaps {
  const [s, , finish] = surface(0xC04C, base, '#d2d2d2');
  const { c, rand } = s;
  noise(c, 512, .08, 5200, rand);
  stains(c, 512, 'rgba(20,28,24,.18)', 22, rand);
  stains(c, 512, 'rgba(235,240,238,.07)', 12, rand); // efflorescence
  stains(s.r, 512, 'rgba(245,245,245,.35)', 12, rand);
  // Aggregate: exposed stones with a lit top and shadowed seat.
  for (let i = 0; i < 130; i++) {
    const px = rand() * 512, py = rand() * 512, r = 1.6 + rand() * 4.6;
    const tone = 96 + rand() * 70;
    c.beginPath(); c.ellipse(px, py + 1, r, r * .75, rand() * 3, 0, 7);
    c.fillStyle = 'rgba(0,0,0,.32)'; c.fill();
    c.beginPath(); c.ellipse(px, py, r, r * .75, rand() * 3, 0, 7);
    c.fillStyle = `rgba(${tone},${tone * .99},${tone * .94},.5)`; c.fill();
    s.b.beginPath(); s.b.arc(px, py, r, 0, 7); s.b.fillStyle = 'rgba(196,196,196,.8)'; s.b.fill();
  }
  // Formwork board lines with wood-grain drag marks.
  for (let y = 64; y < 512; y += 64) {
    c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(0, y, 512, 2);
    c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(0, y + 2, 512, 1);
    s.b.fillStyle = 'rgba(70,70,70,.8)'; s.b.fillRect(0, y, 512, 2);
    for (let k = 0; k < 12; k++) {
      const gx = rand() * 420, gy = y - 8 - rand() * 44;
      c.strokeStyle = `rgba(0,0,0,${.05 + rand() * .08})`; c.lineWidth = 1;
      c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + 50 + rand() * 90, gy + (rand() - .5) * 4); c.stroke();
    }
  }
  // Repair patches: trowelled rectangles, smoother and paler.
  for (let i = 0; i < 3; i++) {
    const px = rand() * 360, py = rand() * 380, w = 70 + rand() * 110, h = 50 + rand() * 90;
    c.fillStyle = 'rgba(205,212,210,.13)'; c.fillRect(px, py, w, h);
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; c.strokeRect(px, py, w, h);
    s.r.fillStyle = 'rgba(150,150,150,.55)'; s.r.fillRect(px, py, w, h);
    s.b.fillStyle = 'rgba(150,150,150,.5)'; s.b.fillRect(px, py, w, h);
  }
  seamH(s, 256, 4); seamV(s, 256, 4); seamH(s, 0, 4); seamV(s, 0, 4);
  for (const [hx, hy] of [[128, 128], [384, 128], [128, 384], [384, 384]] as const) {
    c.beginPath(); c.arc(hx, hy, 8, 0, 7); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill();
    c.beginPath(); c.arc(hx - 2, hy - 2, 3.4, 0, 7); c.fillStyle = 'rgba(255,255,255,.14)'; c.fill();
    s.b.beginPath(); s.b.arc(hx, hy, 8, 0, 7); s.b.fillStyle = '#2c2c2c'; s.b.fill();
    streak(s, hx - 3, hy + 8, 90 + rand() * 90, 6, '24,32,28', .3);
  }
  // Branching shrinkage cracks, incised in height.
  for (let i = 0; i < 12; i++) {
    let px = rand() * 512, py = rand() * 512;
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1;
    s.b.strokeStyle = 'rgba(36,36,36,.85)'; s.b.lineWidth = 1.2;
    c.beginPath(); c.moveTo(px, py); s.b.beginPath(); s.b.moveTo(px, py);
    for (let j = 0; j < 6; j++) {
      px += (rand() - .5) * 90; py += rand() * 58;
      c.lineTo(px, py); s.b.lineTo(px, py);
    }
    c.stroke(); s.b.stroke();
  }
  for (let i = 0; i < 10; i++)
    streak(s, rand() * 512, rand() * 240, 120 + rand() * 220, 3 + rand() * 9, '22,30,26', .16 + rand() * .16);
  return finish(4, 2);
}
export function concreteTexture(base = '#3a4147') {
  return concretePbr(base).map;
}

/** Vertical AO gradient (transparent top -> dark foot) for wall bases. */
export function aoGradientTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(8,12,16,0)');
  g.addColorStop(0.55, 'rgba(8,12,16,0.16)');
  g.addColorStop(1, 'rgba(8,12,16,0.52)');
  x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}
/** Soft radial contact shadow blob for under consoles/crates/pedestals. */
export function contactShadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(6,10,14,0.55)');
  g.addColorStop(0.65, 'rgba(6,10,14,0.32)');
  g.addColorStop(1, 'rgba(6,10,14,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
export function rockTexture(base = '#2e2a24') {
  const rand = seeded(0x90C4);
  const [c, x] = canvas();
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  // Sediment strata slanting through the stone.
  for (let i = -2; i < 9; i++) {
    x.fillStyle = i % 2 ? 'rgba(235,240,225,.055)' : 'rgba(0,0,0,.13)';
    x.beginPath();
    x.moveTo(0, i * 72); x.lineTo(512, i * 72 + 46); x.lineTo(512, i * 72 + 82); x.lineTo(0, i * 72 + 36);
    x.closePath(); x.fill();
  }
  // Faceted mineral plates with a lit edge and a shadowed edge.
  for (let i = 0; i < 92; i++) {
    const px = rand() * 512, py = rand() * 512, r = 10 + rand() * 44;
    const tone = 52 + rand() * 52;
    x.fillStyle = `rgba(${tone},${tone * .99},${tone * .9},.24)`;
    blobPath(x, px, py, r, rand, .78); x.fill();
    // No outline: facets must melt into the strata, not read as cobbles.
    x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(px - r * .5, py - r * .28); x.lineTo(px + r * .1, py - r * .52); x.lineTo(px + r * .55, py - r * .18); x.stroke();
  }
  // Branching cracks.
  x.strokeStyle = 'rgba(5,7,6,.62)';
  for (let i = 0; i < 9; i++) {
    let px = rand() * 512, py = rand() * 512;
    x.lineWidth = 1 + rand() * 1.4;
    x.beginPath(); x.moveTo(px, py);
    const steps = 4 + Math.floor(rand() * 4);
    for (let j = 0; j < steps; j++) { px += (rand() - .5) * 110; py += (rand() - .35) * 80; x.lineTo(px, py); }
    x.stroke();
  }
  // Wet streaks running down + moss settled in the damp crevices.
  for (let i = 0; i < 11; i++) {
    const sx = rand() * 512, sy = rand() * 300, len = 90 + rand() * 220;
    const g = x.createLinearGradient(0, sy, 0, sy + len);
    g.addColorStop(0, 'rgba(10,16,14,.3)'); g.addColorStop(1, 'rgba(10,16,14,0)');
    x.fillStyle = g; x.fillRect(sx, sy, 3 + rand() * 9, len);
  }
  for (let i = 0; i < 14; i++) {
    x.fillStyle = `rgba(${52 + rand() * 20},${76 + rand() * 26},${54 + rand() * 16},${.06 + rand() * .11})`;
    blobPath(x, rand() * 512, rand() * 512, 10 + rand() * 34, rand, .6); x.fill();
  }
  noise(x, 512, .05, 2600, rand); stains(x, 512, 'rgba(16,34,24,.3)', 16, rand); stains(x, 512, 'rgba(210,220,196,.05)', 8, rand);
  return tex(c, 2);
}
/**
 * Eden mineral surfaces (deck + terrace/path stone): damp, moss-
 * colonised, cracked and litter-strewn, with NO straight seams,
 * formwork lines, bolts or plate joints anywhere in the tile.
 * Rebuild 20: the rebuild-19 tile was too pale and too busy — light
 * green-grey with high-contrast moss/litter blotches read as mouldy
 * patchwork concrete. The base is now deep damp green-charcoal and
 * every feature (tonal drift, aggregate, cracks, moss, litter,
 * scuffs) is fewer, larger and lower-contrast, so the floor is one
 * dark wet surface with quiet variation. Features are drawn wrapped
 * at +-512 so the tile repeats without a visible cut.
 */
function edenSurface(seed: number, base: string, mossAmt: number, litterAmt: number,
  repeatX: number, repeatY: number) {
  const rand = seeded(seed);
  const [c, x] = canvas();
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  const wrapped = (draw: (ox: number, oy: number) => void) => {
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) draw(ox, oy);
  };
  // Rebuild 21: tonal drift is small and low-contrast. Rebuild 20's
  // 52-202px dark pools at .15 alpha stacked into metre-scale oil
  // stains; now max ~116px at .07, with the pale dry wear lifted so
  // the surface reads as evenly damp, never blotchy.
  for (let i = 0; i < 26; i++) {
    const px = rand() * 512, py = rand() * 512, rad = 34 + rand() * 82;
    const kind = rand();
    const col = kind < .42 ? '26,38,30' : kind < .74 ? '150,164,140' : '52,84,50';
    const alpha = kind < .42 ? .07 : kind < .74 ? .05 : .055 * mossAmt;
    wrapped((ox, oy) => {
      const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rad);
      g.addColorStop(0, `rgba(${col},${alpha})`); g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g; x.beginPath(); x.arc(px + ox, py + oy, rad, 0, 7); x.fill();
    });
  }
  // Mineral aggregate + grit, denser in worn pale areas.
  for (let i = 0; i < 170; i++) {
    const px = rand() * 512, py = rand() * 512, r = 1.2 + rand() * 4.4;
    const tone = 66 + rand() * 58;
    wrapped((ox, oy) => {
      x.fillStyle = 'rgba(14,20,16,.26)';
      x.beginPath(); x.ellipse(px + ox, py + oy + 1, r, r * .72, 0, 0, 7); x.fill();
      x.fillStyle = `rgba(${tone},${tone * 1.02},${tone * .92},.24)`;
      x.beginPath(); x.ellipse(px + ox, py + oy, r, r * .72, 0, 0, 7); x.fill();
    });
  }
  // Branching shrinkage/root cracks, moss settling inside them.
  for (let i = 0; i < 11; i++) {
    let px = rand() * 512, py = rand() * 512;
    const pts: Array<[number, number]> = [[px, py]];
    const steps = 4 + Math.floor(rand() * 5);
    for (let j = 0; j < steps; j++) {
      px += (rand() - .5) * 118; py += (rand() - .42) * 92;
      pts.push([px, py]);
    }
    const wdt = .8 + rand() * 1.7;
    wrapped((ox, oy) => {
      x.strokeStyle = 'rgba(14,22,17,.26)'; x.lineWidth = wdt + 1.8;
      x.beginPath(); pts.forEach(([qx, qy], k) => k ? x.lineTo(qx + ox, qy + oy) : x.moveTo(qx + ox, qy + oy)); x.stroke();
      x.strokeStyle = `rgba(${50 + (i % 5) * 6},${86 + (i % 4) * 8},50,${.16 * mossAmt})`; x.lineWidth = wdt;
      x.beginPath(); pts.forEach(([qx, qy], k) => k ? x.lineTo(qx + ox, qy + oy) : x.moveTo(qx + ox, qy + oy)); x.stroke();
    });
  }
  // Moss colonies: irregular stippled cushions, never a flat green wash.
  for (let i = 0; i < Math.round(20 * mossAmt); i++) {
    const px = rand() * 512, py = rand() * 512, rad = 12 + rand() * 46;
    const shapeSeed = seed + i * 131;
    wrapped((ox, oy) => {
      x.fillStyle = `rgba(${42 + (i % 6) * 5},${76 + (i % 5) * 9},46,.08)`;
      blobPath(x, px + ox, py + oy, rad, seeded(shapeSeed), .62); x.fill();
    });
    for (let k = 0; k < 18; k++) {
      const a = rand() * Math.PI * 2, d = Math.pow(rand(), .6) * rad;
      x.fillStyle = `rgba(${50 + rand() * 36},${94 + rand() * 46},${52 + rand() * 24},${.07 + rand() * .14})`;
      x.beginPath(); x.arc(px + Math.cos(a) * d, py + Math.sin(a) * d * .62, .8 + rand() * 2.6, 0, 7); x.fill();
    }
  }
  // Fallen leaves + twiglets trodden into the surface.
  for (let i = 0; i < Math.round(38 * litterAmt); i++) {
    const px = rand() * 512, py = rand() * 512, s = 5 + rand() * 11, ang = rand() * Math.PI * 2;
    const warm = rand() < .68;
    const fill = warm
      ? `rgba(${112 + rand() * 40},${80 + rand() * 28},${44 + rand() * 20},.16)`
      : `rgba(${58 + rand() * 26},${90 + rand() * 30},48,.15)`;
    wrapped((ox, oy) => {
      x.save(); x.translate(px + ox, py + oy); x.rotate(ang);
      x.fillStyle = fill;
      x.beginPath(); x.moveTo(-s, 0);
      x.quadraticCurveTo(0, -s * .6, s, 0); x.quadraticCurveTo(0, s * .48, -s, 0);
      x.fill();
      x.strokeStyle = 'rgba(24,20,14,.24)'; x.lineWidth = .8;
      x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke();
      x.restore();
    });
  }
  for (let i = 0; i < 14; i++) {
    const px = rand() * 512, py = rand() * 512, ang = rand() * Math.PI * 2, len = 14 + rand() * 42;
    x.strokeStyle = `rgba(62,50,38,${.2 + rand() * .26})`; x.lineWidth = .8 + rand() * 1.5;
    x.beginPath(); x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(ang) * len * .5, py + Math.sin(ang) * len * .5 + (rand() - .5) * 8,
      px + Math.cos(ang) * len, py + Math.sin(ang) * len);
    x.stroke();
  }
  // Scuff arcs dragged across the wear lanes.
  for (let i = 0; i < 20; i++) {
    const px = rand() * 512, py = rand() * 512, a = rand() * Math.PI, len = 26 + rand() * 110;
    x.strokeStyle = rand() < .5 ? `rgba(196,208,188,${.04 + rand() * .05})` : `rgba(16,24,20,${.04 + rand() * .05})`;
    x.lineWidth = .8 + rand() * 1.6;
    x.beginPath(); x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a) * len * .5, py + Math.sin(a) * len * .5 + (rand() - .5) * 18,
      px + Math.cos(a) * len, py + Math.sin(a) * len);
    x.stroke();
  }
  noise(x, 512, .032, 3000, rand);
  return tex(c, repeatX, repeatY);
}
/** Eden deck: one damp mineral/soil-creep surface, no tile grid. */
export function edenDeckTexture() {
  // Rebuild 21: base lifted from deep charcoal to an even damp
  // green-grey and moss/litter amounts cut, so remaining variation
  // sits close to the base value instead of pooling near-black.
  return edenSurface(0xEDE19, '#42544a', 0.75, 0.65, 5, 3.25);
}
/** Terrace/path/planter stone: weathered, moss-stained, seam-free. */
export function weatheredStoneTexture(base = '#4d5a50') {
  return edenSurface(0x5709E, base, .55, .22, 2, 1);
}
export function soilTexture() {
  const rand = seeded(0x5011);
  const [c, x] = canvas();
  x.fillStyle = '#5d5340'; x.fillRect(0, 0, 512, 512);
  // Rebuild 21: stain alpha roughly halved — this map is multiplied
  // by material colour and instance tint on every ground patch, so
  // .2-alpha stains compounded into oil-dark blotches.
  stains(x, 512, 'rgba(24,20,12,.11)', 26, rand); stains(x, 512, 'rgba(74,104,52,.13)', 26, rand); stains(x, 512, 'rgba(198,168,112,.1)', 14, rand);
  stains(x, 512, 'rgba(18,26,20,.1)', 14, rand); // wet humus pockets
  // Turned-earth clods: shaded lumps with a lit top edge.
  for (let i = 0; i < 96; i++) {
    const px = rand() * 512, py = rand() * 512, r = 9 + rand() * 26;
    const tone = 66 + rand() * 52;
    x.fillStyle = `rgba(${tone + 14},${tone + 4},${tone * .78},.19)`;
    blobPath(x, px, py, r, rand, .72); x.fill();
    x.fillStyle = 'rgba(255,238,200,.08)';
    blobPath(x, px - r * .18, py - r * .3, r * .5, rand, .6); x.fill();
  }
  // Pebbles and grit.
  for (let i = 0; i < 36; i++) {
    const px = rand() * 512, py = rand() * 512, r = 1.6 + rand() * 3.6;
    const g = 76 + rand() * 34;
    x.fillStyle = `rgba(${g},${g * .95},${g * .88},.3)`;
    x.beginPath(); x.ellipse(px, py, r, r * .72, rand() * 3, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.07)';
    x.beginPath(); x.ellipse(px - r * .3, py - r * .3, r * .4, r * .26, 0, 0, 7); x.fill();
  }
  // Leaf litter: curled brown/olive leaves half-buried in the soil.
  // Rebuild 19: dense enough that a bed top reads as lived-in humus
  // at close range, not a flat brown strip.
  for (let i = 0; i < 92; i++) {
    const px = rand() * 512, py = rand() * 512, s = 6 + rand() * 13;
    x.save(); x.translate(px, py); x.rotate(rand() * Math.PI * 2);
    const warm = rand() < .6;
    x.fillStyle = warm
      ? `rgba(${128 + rand() * 42},${92 + rand() * 30},${52 + rand() * 22},.3)`
      : `rgba(${62 + rand() * 28},${96 + rand() * 34},${52 + rand() * 20},.26)`;
    x.beginPath();
    x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * .62, s, 0); x.quadraticCurveTo(0, s * .5, -s, 0);
    x.fill();
    x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke();
    x.restore();
  }
  // Exposed rootlets threading through the bed.
  for (let i = 0; i < 22; i++) {
    x.strokeStyle = `rgba(${74 + rand() * 24},${62 + rand() * 16},${46 + rand() * 12},.18)`;
    x.lineWidth = 1 + rand() * 2.4;
    let px = rand() * 512, py = rand() * 512;
    x.beginPath(); x.moveTo(px, py);
    for (let j = 0; j < 4; j++) { px += (rand() - .5) * 90; py += (rand() - .5) * 90; x.lineTo(px, py); }
    x.stroke();
  }
  // Moss stipple in the damp patches + fine grass shoots.
  for (let i = 0; i < 360; i++) {
    x.fillStyle = `rgba(${44 + rand() * 34},${92 + rand() * 52},${48 + rand() * 26},${.09 + rand() * .2})`;
    x.beginPath(); x.arc(rand() * 512, rand() * 512, .8 + rand() * 3.4, 0, 7); x.fill();
  }
  noise(x, 512, .045, 2400, rand);
  return tex(c, 6); // finer grain: clods stop reading as floor patchwork
}
export function barkTexture() {
  const rand = seeded(0xBA94);
  const [c, x] = canvas();
  x.fillStyle = '#3d3a30'; x.fillRect(0, 0, 512, 512);
  // Vertical bark plates separated by deep fissures. Each plate is a
  // wavy column with its own tone, a lit ridge and a shadowed groove,
  // so a trunk reads as rough bark instead of a smooth brown pipe.
  let px = -14;
  while (px < 526) {
    const w = 32 + rand() * 30;
    const tone = 96 + rand() * 56;
    const drift = (rand() - .5) * 26;
    const grad = x.createLinearGradient(px, 0, px + w, 0);
    grad.addColorStop(0, `rgba(52,50,40,.88)`);
    grad.addColorStop(.24, `rgb(${tone * .92},${tone},${tone * .84})`);
    grad.addColorStop(.5, `rgb(${tone + 22},${tone + 26},${tone + 8})`);
    grad.addColorStop(.8, `rgb(${tone * .94},${tone},${tone * .86})`);
    grad.addColorStop(1, 'rgba(48,46,36,.88)');
    x.fillStyle = grad;
    x.beginPath();
    x.moveTo(px, -8);
    x.bezierCurveTo(px + drift, 150, px - drift, 340, px + drift * .6, 520);
    x.lineTo(px + w + drift * .6, 520);
    x.bezierCurveTo(px + w - drift, 340, px + w + drift, 150, px + w, -8);
    x.closePath(); x.fill();
    // Horizontal checks cracking across the plate.
    x.strokeStyle = 'rgba(40,34,26,.3)';
    for (let i = 0; i < 5; i++) {
      const cy = rand() * 512;
      x.lineWidth = 1 + rand() * 2.2;
      x.beginPath();
      x.moveTo(px + 3 + rand() * 8, cy);
      x.lineTo(px + w - 3 - rand() * 8, cy + (rand() - .5) * 14);
      x.stroke();
    }
    // Fibre strands running with the grain.
    for (let i = 0; i < 6; i++) {
      const fx = px + 4 + rand() * (w - 8);
      x.strokeStyle = rand() < .5 ? 'rgba(36,32,24,.4)' : 'rgba(232,236,210,.2)';
      x.lineWidth = 1 + rand() * 1.6;
      x.beginPath(); x.moveTo(fx, rand() * 120);
      x.bezierCurveTo(fx + (rand() - .5) * 12, 200, fx + (rand() - .5) * 12, 360, fx + (rand() - .5) * 8, 512);
      x.stroke();
    }
    px += w - 3;
  }
  // Knots: concentric rings around a dark heart.
  for (let i = 0; i < 3; i++) {
    const kx = 40 + rand() * 432, ky = 40 + rand() * 432;
    for (let ring = 5; ring > 0; ring--) {
      x.strokeStyle = ring % 2 ? 'rgba(24,21,17,.75)' : 'rgba(112,100,82,.5)';
      x.lineWidth = 2.4;
      x.beginPath(); x.ellipse(kx, ky, ring * 5.2, ring * 7.4, .12, 0, 7); x.stroke();
    }
    x.fillStyle = '#1a1712';
    x.beginPath(); x.ellipse(kx, ky, 4.6, 6.4, .12, 0, 7); x.fill();
  }
  // Moss + pale lichen colonising the shaded grooves.
  for (let i = 0; i < 18; i++) {
    x.fillStyle = `rgba(${56 + rand() * 20},${80 + rand() * 26},${56 + rand() * 18},${.07 + rand() * .12})`;
    blobPath(x, rand() * 512, rand() * 512, 8 + rand() * 30, rand, 1.5); x.fill();
  }
  for (let i = 0; i < 36; i++) {
    x.fillStyle = `rgba(158,164,146,${.05 + rand() * .11})`;
    x.beginPath(); x.arc(rand() * 512, rand() * 512, 1 + rand() * 3.4, 0, 7); x.fill();
  }
  noise(x, 512, .045, 1800, rand);
  return tex(c, 2, 1); // fewer, wider plates around the trunk
}
export function leafTexture() {
  const rand = seeded(0x1EAF);
  const [c, x] = canvas();
  x.fillStyle = '#2c4634'; x.fillRect(0, 0, 512, 512); // rebuild 21: lifted base
  // Layered canopy: shadow leaves first, then mid tones, then a sparse
  // sunlit layer. Each leaf is a pointed blade with a centre vein, so
  // canopy blobs read as foliage mass rather than green clay. Tones are
  // kept mid-bright so per-instance tints can darken them.
  const leaf = (px: number, py: number, s: number, fill: string, vein: string) => {
    x.save(); x.translate(px, py); x.rotate(rand() * Math.PI * 2);
    x.fillStyle = fill;
    x.beginPath();
    x.moveTo(-s, 0);
    x.quadraticCurveTo(-s * .25, -s * .58, s, 0);
    x.quadraticCurveTo(-s * .25, s * .52, -s, 0);
    x.fill();
    x.strokeStyle = vein; x.lineWidth = 1.1;
    x.beginPath(); x.moveTo(-s * .92, 0); x.quadraticCurveTo(0, s * .06, s * .94, 0); x.stroke();
    x.lineWidth = .7;
    for (let v = -2; v <= 2; v++) {
      if (!v) continue;
      x.beginPath();
      x.moveTo(v * s * .3, 0);
      x.lineTo(v * s * .3 + s * .24, (v > 0 ? -1 : 1) * s * .3);
      x.stroke();
    }
    x.restore();
  };
  // Rebuild 19/20: this map skins the volumetric leaf-cluster core
  // and its 3D blades, so leaves are small and dense with a wide
  // value range — deep shadow pockets under a richer mid layer and
  // a sparse warm sunlit fringe. At close range it must read as
  // deep foliage mass behind real blades, never printed card.
  // Rebuild 21: canopy read too dark overall, so every layer lifts
  // (shadow layer most), shadow-pocket stains halve, and the sunlit
  // fringe layer grows — fill + rim light baked into the map.
  for (let i = 0; i < 520; i++) {
    leaf(rand() * 512, rand() * 512, 6 + rand() * 9,
      `rgba(${48 + rand() * 24},${88 + rand() * 30},${54 + rand() * 20},.96)`, 'rgba(14,34,20,.42)');
  }
  stains(x, 512, 'rgba(10,24,15,.13)', 16, rand); // shadow pockets between clusters
  for (let i = 0; i < 540; i++) {
    leaf(rand() * 512, rand() * 512, 5.5 + rand() * 9,
      `rgba(${88 + rand() * 38},${146 + rand() * 46},${74 + rand() * 30},.96)`, 'rgba(34,70,38,.36)');
  }
  for (let i = 0; i < 230; i++) {
    leaf(rand() * 512, rand() * 512, 5.5 + rand() * 8.5,
      `rgba(${168 + rand() * 46},${208 + rand() * 38},${118 + rand() * 34},.92)`, 'rgba(96,132,64,.34)');
  }
  // A few senescent leaves turning ochre/rust for a mature canopy.
  for (let i = 0; i < 26; i++) {
    leaf(rand() * 512, rand() * 512, 8 + rand() * 10,
      `rgba(${122 + rand() * 30},${98 + rand() * 22},${58 + rand() * 18},.86)`, 'rgba(78,64,40,.45)');
  }
  stains(x, 512, 'rgba(18,34,20,.07)', 12, rand);
  noise(x, 512, .04, 2000, rand);
  return tex(c, 3);
}
/**
 * Alpha-cut pinnate fern frond for the arched frond geometry
 * (u across the blade, v base->tip): a tapered rachis carrying paired,
 * serrated leaflets that shorten toward the tip. Cutting the leaflets
 * in alpha is what stops Eden ferns reading as flat green paddles.
 */
export function fernTexture() {
  const rand = seeded(0xFE12);
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const x = c.getContext('2d')!;
  x.clearRect(0, 0, 256, 512);
  // Canvas y=512 is the frond base (v=0), y=0 the tip.
  const leaflet = (bx: number, by: number, dir: number, len: number, wid: number, tone: number) => {
    const tipX = bx + dir * len, tipY = by - len * .42;
    const grad = x.createLinearGradient(bx, by, tipX, tipY);
    grad.addColorStop(0, `rgb(${tone * .78},${tone},${tone * .8})`);
    grad.addColorStop(1, `rgb(${tone * .92},${tone * 1.18},${tone * .9})`);
    x.fillStyle = grad;
    x.beginPath();
    x.moveTo(bx, by);
    const segs = 7;
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const px = bx + dir * len * t, py = by - len * .42 * t * t - wid * Math.sin(t * Math.PI) * .8;
      x.lineTo(px - dir * wid * .35, py + wid * .3);
      x.lineTo(px, py);
    }
    for (let i = segs - 1; i >= 0; i--) {
      const t = i / segs;
      const px = bx + dir * len * t, py = by - len * .42 * t * t + wid * Math.sin(t * Math.PI) * .9;
      x.lineTo(px, py);
    }
    x.closePath(); x.fill();
    x.strokeStyle = 'rgba(24,48,26,.55)'; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx + dir * len * .55, by - len * .16, tipX, tipY); x.stroke();
  };
  for (let i = 0; i < 24; i++) {
    const t = i / 23;                       // 0 base .. 1 tip
    const by = 502 - t * 478;
    const len = 124 * Math.pow(1 - t, .55) * Math.min(1, .3 + t * 5) + 5;
    const tone = 58 + rand() * 26 + t * 16;
    leaflet(128, by, -1, len * (0.92 + rand() * .14), 10.5 - t * 4.6, tone);
    leaflet(128, by - 8, 1, len * (0.92 + rand() * .14), 10.5 - t * 4.6, tone + 5);
  }
  x.strokeStyle = '#3c4c38'; x.lineWidth = 4; x.lineCap = 'round';
  x.beginPath(); x.moveTo(128, 512); x.quadraticCurveTo(126, 260, 128, 14); x.stroke();
  x.strokeStyle = 'rgba(150,190,130,.5)'; x.lineWidth = 1.6;
  x.beginPath(); x.moveTo(126.5, 512); x.quadraticCurveTo(124.5, 260, 126.5, 20); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function organicTexture() {
  const rand = seeded(0x046A);
  const [c, x] = canvas();
  x.fillStyle = '#1e3324'; x.fillRect(0, 0, 512, 512);
  noise(x, 512, .06, 2600, rand);
  for (let i = 0; i < 52; i++) {
    x.fillStyle = `rgba(${48 + rand() * 34},${108 + rand() * 46},${56 + rand() * 28},${.14 + rand() * .2})`;
    blobPath(x, rand() * 512, rand() * 512, 14 + rand() * 46, rand, .7); x.fill();
  }
  for (let i = 0; i < 96; i++) {
    x.strokeStyle = `rgba(${48 + rand() * 36},${96 + rand() * 44},${58 + rand() * 30},.17)`;
    x.lineWidth = 1 + rand() * 3;
    x.beginPath(); const px = rand() * 512, py = rand() * 512; x.moveTo(px, py);
    x.quadraticCurveTo(px + (rand() - .5) * 100, py - 60, px + (rand() - .5) * 160, py - 130); x.stroke();
  }
  stains(x, 512, 'rgba(0,0,0,.16)', 16, rand);
  return tex(c, 3);
}
/**
 * Broken caustic web for wet-floor reflections: thin irregular light
 * filaments on transparency, so floor sheen reads as refracted tank
 * light instead of solid glowing ovals.
 */
export function causticsTexture() {
  const rand = seeded(0xCA05);
  const [c, x] = canvas(256);
  x.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const px = rand() * 256, py = rand() * 256;
    const len = 26 + rand() * 74, ang = rand() * Math.PI;
    const bend = (rand() - .5) * 22;
    x.strokeStyle = `rgba(190,228,242,${.06 + rand() * .2})`;
    x.lineWidth = .7 + rand() * 1.5;
    x.beginPath(); x.moveTo(px, py);
    x.quadraticCurveTo(
      px + Math.cos(ang) * len * .5 - Math.sin(ang) * bend,
      py + Math.sin(ang) * len * .5 + Math.cos(ang) * bend,
      px + Math.cos(ang) * len, py + Math.sin(ang) * len);
    x.stroke();
  }
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = `rgba(150,205,228,${.06 + rand() * .16})`;
    x.lineWidth = .6 + rand();
    x.beginPath();
    x.arc(rand() * 256, rand() * 256, 6 + rand() * 26, rand() * 6.3, rand() * 2 + 1.2);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
/**
 * Deep-ocean backdrop for the Abyss hull glass: vertical light falloff
 * (bright scattering near the surface, near-black at depth), slanted
 * god-ray shafts and suspended particulate, so a flat backdrop plane
 * metres behind the glass still reads as open water with depth.
 */
export function deepOceanTexture() {
  const rand = seeded(0xAB155);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#6fb8d2');
  g.addColorStop(0.32, '#3583a8');
  g.addColorStop(0.62, '#1a5278');
  g.addColorStop(1, '#0a2c48');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  // Slanted god-ray shafts, brightest near the top, dissolving downward.
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 15; i++) {
    const sx = rand() * 1150 - 80;
    const w = 22 + rand() * 86;
    const slant = 120 + rand() * 160;
    const rg = x.createLinearGradient(0, 0, 0, 430);
    rg.addColorStop(0, `rgba(188,232,250,${0.13 + rand() * 0.18})`);
    rg.addColorStop(1, 'rgba(120,190,225,0)');
    x.fillStyle = rg;
    x.beginPath();
    x.moveTo(sx, -10); x.lineTo(sx + w, -10);
    x.lineTo(sx + w + slant, 440); x.lineTo(sx + slant, 440);
    x.closePath(); x.fill();
  }
  // Marine snow: denser/brighter high in the water column.
  for (let i = 0; i < 900; i++) {
    const py = Math.pow(rand(), 1.35) * 512;
    x.fillStyle = `rgba(205,238,250,${0.05 + rand() * 0.3 * (1 - py / 640)})`;
    const r = 0.6 + rand() * 1.7;
    x.beginPath(); x.arc(rand() * 1024, py, r, 0, 6.3); x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  // Distant reef silhouettes along the bottom edge for a depth anchor.
  x.fillStyle = 'rgba(8,32,50,0.62)';
  x.beginPath(); x.moveTo(0, 512);
  let px = 0;
  while (px < 1024) {
    const step = 46 + rand() * 110;
    x.lineTo(px + step * 0.5, 512 - 26 - rand() * 88);
    x.lineTo(px + step, 512 - 10 - rand() * 34);
    px += step;
  }
  x.lineTo(1024, 512); x.closePath(); x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
/**
 * Pressure-glass reflection overlay: faint diagonal sheen bands, edge
 * vignette and salt smudges on transparency. Laid over the glass sheet
 * (additive, very low opacity) so the pane itself is visible as a
 * surface between the viewer and the water.
 */
export function glassReflectionTexture() {
  const rand = seeded(0x61A55);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d')!;
  x.clearRect(0, 0, 512, 256);
  for (let i = 0; i < 7; i++) {
    const sx = -160 + i * 108 + rand() * 40;
    const w = 16 + rand() * 52;
    const g = x.createLinearGradient(sx, 0, sx + w + 130, 256);
    g.addColorStop(0, 'rgba(190,230,248,0)');
    g.addColorStop(0.5, `rgba(190,230,248,${0.05 + rand() * 0.08})`);
    g.addColorStop(1, 'rgba(190,230,248,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(sx, 256); x.lineTo(sx + 130, 0);
    x.lineTo(sx + 130 + w, 0); x.lineTo(sx + w, 256);
    x.closePath(); x.fill();
  }
  // Salt smudges + fine scratches.
  for (let i = 0; i < 34; i++) {
    const px = rand() * 512, py = rand() * 256, r = 12 + rand() * 46;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(200,232,246,${0.02 + rand() * 0.035})`);
    g.addColorStop(1, 'rgba(200,232,246,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill();
  }
  x.strokeStyle = 'rgba(210,240,252,0.13)'; x.lineWidth = 0.7;
  for (let i = 0; i < 22; i++) {
    const px = rand() * 512, py = rand() * 256;
    x.beginPath(); x.moveTo(px, py);
    x.lineTo(px + (rand() - 0.5) * 90, py + (rand() - 0.5) * 26); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function signTexture(text: string, sub = '', color = '#6ee7ff') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d')!;
  const bg = x.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#17323c'); bg.addColorStop(1, '#0b1e26');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 256);
  // Brushed, scuffed plate instead of a flat neon card.
  const rand = seeded(0x516E);
  x.save(); x.scale(4, 1); noise(x, 256, .05, 3200, rand); x.restore();
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = `rgba(190,214,228,${.03 + rand() * .06})`; x.lineWidth = 1;
    const sy = rand() * 256; x.beginPath(); x.moveTo(rand() * 300, sy); x.lineTo(700 + rand() * 324, sy + (rand() - .5) * 6); x.stroke();
  }
  // Type fills the plate: rebuild5's inset safe area made the chapter
  // sign read as a small dark label from spawn. Abyss mullions are now
  // routed around the sign bay, so no inset is needed.
  // Deep safe area: border and type sit well inside the plate edges, so
  // even a grazing foreground silhouette at a hero angle can only ever
  // touch blank plate, never the lettering (Eden audit: 'CH' clipped).
  x.strokeStyle = color; x.lineWidth = 5; x.strokeRect(64, 30, 896, 196);
  x.globalAlpha = .4; x.lineWidth = 2; x.strokeRect(82, 46, 860, 164); x.globalAlpha = 1;
  // Auto-fit: shrink the type until the whole line sits inside the
  // border with margin, so long chapter titles are never clipped by
  // the sign plate in any language.
  const fit = (value: string, weight: number, start: number, maxWidth: number): number => {
    let size = start;
    x.font = `${weight} ${size}px Arial`;
    while (size > 20 && x.measureText(value).width > maxWidth) {
      size -= 2;
      x.font = `${weight} ${size}px Arial`;
    }
    return size;
  };
  x.textAlign = 'center';
  x.fillStyle = color;
  x.shadowColor = color; x.shadowBlur = 14;
  fit(text, 800, 88, 792);
  x.fillText(text, 512, sub ? 122 : 162);
  x.shadowBlur = 0;
  if (sub) {
    x.fillStyle = '#e8f4f2';
    fit(sub, 600, 46, 748);
    x.fillText(sub, 512, 196);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.anisotropy = 8; return t;
}
export function screenTexture(title: string, color = '#6ee7ff') {
  const rand = seeded(0x5C9E);
  const c = document.createElement('canvas'); c.width = 512; c.height = 320;
  const x = c.getContext('2d')!;
  // Eden's mint accent on a teal screen glowed against the garden;
  // its consoles get a deep-sage screen with cream/amber readouts.
  const eden = color.toLowerCase() === '#7fe8a8';
  const ink = eden ? '#dce8ba' : color;
  const amber = '#ffb454';
  const sbg = x.createLinearGradient(0, 0, 0, 320);
  if (eden) { sbg.addColorStop(0, '#3d5741'); sbg.addColorStop(.55, '#2c4433'); sbg.addColorStop(1, '#213528'); }
  else { sbg.addColorStop(0, '#2c6a7e'); sbg.addColorStop(.55, '#1e5064'); sbg.addColorStop(1, '#173f52'); }
  x.fillStyle = sbg; x.fillRect(0, 0, 512, 320);
  // Faint engineering grid behind every widget.
  x.strokeStyle = 'rgba(190,230,248,.07)'; x.lineWidth = 1;
  for (let gx = 16; gx < 512; gx += 32) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, 320); x.stroke(); }
  for (let gy = 16; gy < 320; gy += 32) { x.beginPath(); x.moveTo(0, gy); x.lineTo(512, gy); x.stroke(); }
  // Header bar: title left, live-status pills right.
  x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 0, 512, 52);
  x.fillStyle = ink; x.fillRect(0, 52, 512, 2);
  x.shadowColor = ink; x.shadowBlur = eden ? 5 : 10;
  let titleSize = 34;
  x.font = `700 ${titleSize}px monospace`;
  while (titleSize > 16 && x.measureText(title).width > 300) {
    titleSize -= 2; x.font = `700 ${titleSize}px monospace`;
  }
  x.fillText(title, 22, 38); x.shadowBlur = 0;
  const pill = (px: number, label: string, col: string) => {
    x.strokeStyle = col; x.lineWidth = 1.4;
    x.beginPath(); x.roundRect(px, 14, 76, 24, 12); x.stroke();
    x.fillStyle = col; x.beginPath(); x.arc(px + 15, 26, 4.5, 0, 7); x.fill();
    x.font = '700 13px monospace'; x.fillText(label, px + 26, 31);
  };
  pill(330, 'LIVE', '#62ffb5');
  pill(416, 'SYNC', amber);
  // Left column: log lines (real glyphs, varied alpha) + data bars.
  const logs = ['> pressure 101.3 kPa', '> core temp 36.8 C', '> door servo .... OK',
    '> uplink 2 nodes', '> O2 scrubber 94%', '> echo trace ....', '> seal integrity 98%'];
  x.font = '15px monospace';
  logs.forEach((line, i) => {
    x.globalAlpha = .45 + rand() * .5;
    x.fillStyle = i === 5 ? amber : ink;
    x.fillText(line, 22, 84 + i * 21);
  });
  x.globalAlpha = 1;
  for (let i = 0; i < 4; i++) { // labelled level bars
    const by = 240 + i * 18, frac = .35 + rand() * .6;
    x.strokeStyle = 'rgba(220,240,248,.35)'; x.lineWidth = 1;
    x.strokeRect(22, by, 196, 9);
    x.fillStyle = i === 2 ? amber : ink; x.globalAlpha = .75;
    x.fillRect(24, by + 2, 192 * frac, 5); x.globalAlpha = 1;
    for (let tick = 1; tick < 8; tick++) {
      x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(22 + tick * 24.5, by, 1.6, 9);
    }
  }
  // Right-top: waveform scope with axes, trace + ghost trace.
  x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(248, 66, 242, 104);
  x.strokeStyle = 'rgba(220,240,248,.4)'; x.lineWidth = 1.2; x.strokeRect(248, 66, 242, 104);
  x.strokeStyle = 'rgba(220,240,248,.16)';
  for (let gx = 278; gx < 490; gx += 30) { x.beginPath(); x.moveTo(gx, 66); x.lineTo(gx, 170); x.stroke(); }
  x.beginPath(); x.moveTo(248, 118); x.lineTo(490, 118); x.stroke();
  const trace = (phase: number, amp: number, col: string, width: number, alpha: number) => {
    x.globalAlpha = alpha; x.strokeStyle = col; x.lineWidth = width; x.beginPath();
    for (let i = 0; i <= 60; i++) {
      const px = 254 + i * 3.9;
      const py = 118 - (Math.sin(i * .42 + phase) * .62 + Math.sin(i * 1.13 + phase * 2) * .38) * amp;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.stroke(); x.globalAlpha = 1;
  };
  trace(1.7, 34, ink, 1.4, .35);
  trace(0, 42, amber, 2.6, .95);
  x.font = '700 12px monospace'; x.fillStyle = ink; x.fillText('ECHO TRACE', 256, 82);
  // Right-bottom: radial gauge + numeric readouts.
  const gx = 316, gy = 246;
  x.lineWidth = 9; x.strokeStyle = 'rgba(220,240,248,.18)';
  x.beginPath(); x.arc(gx, gy, 44, Math.PI * .75, Math.PI * 2.25); x.stroke();
  x.strokeStyle = ink; x.shadowColor = ink; x.shadowBlur = 8;
  x.beginPath(); x.arc(gx, gy, 44, Math.PI * .75, Math.PI * .75 + Math.PI * 1.5 * .72); x.stroke();
  x.shadowBlur = 0;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * .75 + i / 10 * Math.PI * 1.5;
    x.strokeStyle = 'rgba(230,244,250,.65)'; x.lineWidth = 2;
    x.beginPath();
    x.moveTo(gx + Math.cos(a) * 54, gy + Math.sin(a) * 54);
    x.lineTo(gx + Math.cos(a) * 60, gy + Math.sin(a) * 60);
    x.stroke();
  }
  x.fillStyle = '#eef7fa'; x.font = '700 26px monospace'; x.textAlign = 'center';
  x.fillText('72%', gx, gy + 4);
  x.font = '11px monospace'; x.fillStyle = ink; x.fillText('POWER', gx, gy + 22);
  x.textAlign = 'left';
  const readouts: [string, string][] = [['TEMP', '36.8'], ['FLOW', '1.24'], ['SEAL', '98.1']];
  readouts.forEach(([label, value], i) => {
    const ry = 208 + i * 38;
    x.font = '700 12px monospace'; x.fillStyle = 'rgba(220,240,248,.55)';
    x.fillText(label, 398, ry);
    x.font = '700 24px monospace'; x.fillStyle = i === 1 ? amber : '#eef7fa';
    x.fillText(value, 398, ry + 24);
  });
  // Corner brackets, scanlines and a soft vignette: a lit CRT/LCD
  // surface, not a flat poster.
  x.strokeStyle = ink; x.lineWidth = 3;
  for (const [cx, cy, dx, dy] of [[8, 8, 1, 1], [504, 8, -1, 1], [8, 312, 1, -1], [504, 312, -1, -1]] as const) {
    x.beginPath(); x.moveTo(cx + dx * 26, cy); x.lineTo(cx, cy); x.lineTo(cx, cy + dy * 26); x.stroke();
  }
  x.fillStyle = 'rgba(0,0,0,.13)';
  for (let sy = 0; sy < 320; sy += 3) x.fillRect(0, sy, 512, 1);
  const vg = x.createRadialGradient(256, 160, 130, 256, 160, 360);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.34)');
  x.fillStyle = vg; x.fillRect(0, 0, 512, 320);
  const sheen = x.createLinearGradient(0, 0, 512, 320);
  sheen.addColorStop(0, 'rgba(255,255,255,.1)'); sheen.addColorStop(.35, 'rgba(255,255,255,0)');
  x.fillStyle = sheen; x.fillRect(0, 0, 512, 320);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export interface MaterialSet {
  wall: THREE.MeshStandardMaterial; floor: THREE.MeshStandardMaterial; dark: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial; accent: THREE.MeshStandardMaterial; glass: THREE.Material;
  glow: THREE.MeshStandardMaterial;
}
const materialsCache = new Map<string, MaterialSet>();
export function materials(theme: string, low = false): MaterialSet {
  // Cache per theme: regenerating the 512px PBR canvases (thousands
  // of noise/stain rects) on every chapter rebuild was pure CPU on
  // the loading path. dispose() may deallocate the GPU copies;
  // three re-uploads from the same canvases on next use.
  const cacheKey = theme + (low ? ':low' : '');
  const cached = materialsCache.get(cacheKey);
  if (cached) return cached;
  const set = buildMaterials(theme, low);
  materialsCache.set(cacheKey, set);
  return set;
}
function buildMaterials(theme: string, low: boolean): MaterialSet {
  const palettes: Record<string, [string, string, string]> = {
    cryo: ['#364a58', '#22303a', '#6ee7ff'],
    power: ['#363d44', '#22282e', '#ffb454'],
    eden: ['#46543f', '#33402a', '#a8c686'],
    abyss: ['#1d3f54', '#0c2233', '#54c8ff'],
    architect: ['#363244', '#23222c', '#b79cff'],
    freedom: ['#33373c', '#1e2124', '#ffd27a'],
  };
  const [wall, floor, accent] = palettes[theme] || palettes.cryo;
  // Real height/roughness maps for the facility surfaces; Eden keeps
  // its organic rock/soil (bump from colour there is foliage relief).
  const wallPbr = theme === 'eden' ? null
    : theme === 'freedom' ? concretePbr('#3c4147') : panelPbr(wall, accent);
  const floorPbrSet = theme === 'eden' ? null
    : floorPbr(theme === 'abyss' ? '#0e2438' : floor, accent);
  const wallTex = wallPbr ? wallPbr.map : rockTexture('#5a6852');
  const floorTex = floorPbrSet ? floorPbrSet.map : soilTexture();
  // Shared painted-steel detail for every dark/metal part in the shell:
  // trim, pilasters and housings stop being flat single-colour stock.
  const steel = paintedSteelPbr();
  return {
    wall: new THREE.MeshStandardMaterial({
      map: wallTex,
      bumpMap: wallPbr ? wallPbr.bumpMap : wallTex,
      bumpScale: theme === 'eden' ? .07 : .12,
      roughnessMap: wallPbr ? wallPbr.roughnessMap : undefined,
      roughness: theme === 'eden' ? .95 : 1,
      metalness: theme === 'eden' ? .02 : .16, envMapIntensity: .3,
    }),
    floor: new THREE.MeshStandardMaterial({
      map: floorTex,
      bumpMap: floorPbrSet ? floorPbrSet.bumpMap : floorTex,
      bumpScale: theme === 'eden' ? .03 : .04,
      roughnessMap: floorPbrSet ? floorPbrSet.roughnessMap : undefined,
      roughness: theme === 'eden' ? .97 : 1,
      metalness: theme === 'eden' ? 0 : theme === 'abyss' ? .22 : .14,
      envMapIntensity: theme === 'abyss' ? .45 : .2,
    }),
    dark: new THREE.MeshStandardMaterial({
      map: steel.map, bumpMap: steel.bumpMap, bumpScale: .06,
      roughnessMap: steel.roughnessMap, roughness: 1,
      color: theme === 'eden' ? 0x4a5844 : 0x33424e,
      metalness: theme === 'eden' ? .5 : .62, envMapIntensity: .5,
    }),
    metal: new THREE.MeshStandardMaterial({
      map: steel.map, bumpMap: steel.bumpMap, bumpScale: .05,
      roughnessMap: steel.roughnessMap, roughness: 1,
      color: theme === 'eden' ? 0x7d8a6e : 0x8ca2b0,
      metalness: theme === 'eden' ? .66 : .8, envMapIntensity: .52,
    }),
    accent: new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), emissive: new THREE.Color(accent), emissiveIntensity: .55, roughness: .35, metalness: .15, envMapIntensity: .5 }),
    // Low: plain transparent standard material — clearcoat physical
    // glass over room-sized panes is a per-fragment tax Low skips.
    glass: low
      ? new THREE.MeshStandardMaterial({ color: 0x9fdcff, transparent: true, opacity: .1, roughness: .2, metalness: 0, side: THREE.DoubleSide })
      : new THREE.MeshPhysicalMaterial({ color: 0x9fdcff, transparent: true, opacity: .1, roughness: .05, metalness: 0, clearcoat: .7, clearcoatRoughness: .12, envMapIntensity: 1.25, side: THREE.DoubleSide }),
    glow: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(accent), emissiveIntensity: .7, roughness: .3, envMapIntensity: .3 }),
  };
}
