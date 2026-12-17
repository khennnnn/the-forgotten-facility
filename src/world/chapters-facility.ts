import * as THREE from 'three';
import {
  mesh, box, cyl, sphere, capsule, torus, addCollider, std, glowMat,
  Collector, mergeParts, mat4, archBandGeo, torusGeo, cylGeo, taperedBoxGeo,
  panelInsetGeo, boltGeo, softGlowMat, ringGeo,
  UNIT_BOX, UNIT_CYL, UNIT_CONE, UNIT_SPHERE, UNIT_CIRCLE, UNIT_PLANE, UNIT_TORUS, UNIT_OCT,
  UNIT_CYL_HI, UNIT_SPHERE_HI, UNIT_CONE_HI,
  UNIT_BEVEL_BOX,
  type V3, type Xf,
} from './kit';
import type { ChapterSet, Collider, AnimatedItem, MaterialSet } from './kit';

/**
 * Facility chapter set dressing (I Cryo, II Power, V Architect, VI Freedom).
 * Original procedural geometry only. Layout contract (see environment.ts):
 * room x ±17.3 / z ±11.3, partition x=0 (z -11..4), door at (0,4),
 * elevator at z≈10.7, spawns (±13,-6.5). Props keep those routes and every
 * interactable (x -15..15, z -9..9.8) reachable; colliders only on solids.
 * Each chapter is built from a different silhouette family so the room reads
 * differently even with colour removed:
 *  I   leaning cryopod rows + gantry cranes + vault ribs
 *  II  offset finned generator + transformer bushings + catwalk
 *  V   anchored ECHO server column + gyro rings + crescent server wall
 *  VI  dawn-gate arch with lit backdrop + twin staircases + colonnade
 *
 * Performance: every static column/tank/console/cabinet/sign/cable in a
 * chapter registers into one Collector and is emitted as a few InstancedMesh
 * buckets; only animated or landmark hero pieces stay individual meshes.
 * Emissive budget: focal accents <=0.85, long runs/frames <=0.45, so
 * nothing crosses the bloom threshold (0.88) and burns out to white.
 */

const ZERO: V3 = [0, 0, 0];
const ONE: V3 = [1, 1, 1];
const ICO_GEO = new THREE.IcosahedronGeometry(1, 1);
const DODECA_GEO = new THREE.DodecahedronGeometry(1, 0);
const OCTA_GEO = new THREE.OctahedronGeometry(1, 0);
const TRI_GEO = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 3);
const RING_GEO = new THREE.TorusGeometry(0.5, 0.045, 8, 28);
const EYE_GEO = new THREE.TorusGeometry(0.3, 0.045, 8, 32);

/** Deterministic scatter so sets look identical for host and guest. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
}

/** Base matrix at (x,y,z) with yaw and an optional backward lean about pivotY. */
function baseMat(x: number, y: number, z: number, yaw = 0, lean = 0, pivotY = 0): THREE.Matrix4 {
  const m = new THREE.Matrix4().makeTranslation(x, y, z);
  m.multiply(new THREE.Matrix4().makeRotationY(yaw));
  if (lean) {
    m.multiply(new THREE.Matrix4().makeTranslation(0, pivotY, 0));
    m.multiply(new THREE.Matrix4().makeRotationX(lean));
    m.multiply(new THREE.Matrix4().makeTranslation(0, -pivotY, 0));
  }
  return m;
}

/** Soft elliptical contact shadows, instanced; list entries use s=[rx,rz,1]. */
function addShadows(col: Collector, list: Xf[]): void {
  if (!list.length) return;
  const mat = new THREE.MeshBasicMaterial({ color: 0x232c34, transparent: true, opacity: 0.24, depthWrite: false });
  col.list(UNIT_CIRCLE, mat,
    list.map(t => ({ p: [t.p[0], 0.02, t.p[2]] as V3, e: [-Math.PI / 2, 0, 0] as V3, s: t.s })), false);
}

/** Small blinking dome lamp; the dome mesh animates, its base is instanced. */
function blinkLamp(animated: AnimatedItem[], col: Collector, g: THREE.Group, x: number, y: number, z: number,
  color: number, phase: number, r = 0.09): void {
  col.cyl(std(0x39454f, 0.6, 0.5), x, y - r * 0.7, z, r * 0.85, r * 0.9, ZERO, false);
  const dome = sphere(glowMat(color, 0.55), x, y, z, r, 12, 9);
  dome.castShadow = false;
  g.add(dome);
  animated.push({ obj: dome, kind: 'blink', phase });
}

const beaconRotorGeo = mergeParts([
  { geo: UNIT_BOX, matrix: mat4(0, 0, 0, ZERO, [0.46, 0.07, 0.07]), color: 0x4c565f },
  { geo: UNIT_CONE, matrix: mat4(-0.24, 0, 0, [0, 0, -Math.PI / 2], [0.09, 0.16, 0.09]), color: 0xc9a06a },
  { geo: UNIT_CONE, matrix: mat4(0.24, 0, 0, [0, 0, Math.PI / 2], [0.09, 0.16, 0.09]), color: 0xc9a06a },
]);
const beaconRotorMat = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.5, metalness: 0.5, emissive: 0xb87634, emissiveIntensity: 0.18 });
/** Rotating warning beacon: amber dome, spinning reflector bar, blinking core. */
function beacon(animated: AnimatedItem[], col: Collector, g: THREE.Group, x: number, y: number, z: number, phase: number): void {
  col.cyl(std(0x46525c, 0.55, 0.6), x, y, z, 0.16, 0.12, ZERO, false);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xc98a4e, emissive: 0xb87634, emissiveIntensity: 0.3,
    transparent: true, opacity: 0.5, roughness: 0.3,
  });
  const dome = sphere(domeMat, x, y + 0.16, z, 0.17, 14, 10);
  dome.scale.y = 1.15; dome.castShadow = false;
  g.add(dome);
  const rotor = new THREE.Mesh(beaconRotorGeo, beaconRotorMat);
  rotor.position.set(x, y + 0.16, z);
  rotor.castShadow = false;
  g.add(rotor);
  animated.push({ obj: rotor, kind: 'spin', phase });
}

const wheelGeoCache = new Map<number, THREE.BufferGeometry>();
/** Valve hand-wheel facing local +z, instanced under a prop base matrix. */
function valveWheel(col: Collector, mats: MaterialSet, base: THREE.Matrix4,
  x: number, y: number, z: number, r = 0.3): void {
  let geo = wheelGeoCache.get(r);
  if (!geo) { geo = new THREE.TorusGeometry(r, 0.04, 8, 28); wheelGeoCache.set(r, geo); }
  col.local(geo, std(0x8a4a3e, 0.55, 0.45), base, x, y, z);
  for (let i = 0; i < 3; i++)
    col.localBox(mats.metal, base, x, y, z, r * 1.9, 0.045, 0.045, [0, 0, i * Math.PI / 3]);
  col.localCyl(mats.dark, base, x, y, z - 0.06, 0.07, 0.18, [Math.PI / 2, 0, 0]);
}

type SignSymbol = 'snow' | 'cross' | 'bolt' | 'eye';
/** Hanging double-faced pictogram sign (geometric symbol, no text texture). */
function hangingSign(col: Collector, mats: MaterialSet, accent: number,
  x: number, y: number, z: number, yaw: number, symbol: SignSymbol): void {
  const base = baseMat(x, y, z, yaw);
  col.localBox(std(0x5f6e7a, 0.6, 0.4), base, 0, 0, 0, 2.35, 1.05, 0.09, ZERO, false);
  const trim = glowMat(accent, 0.18);
  for (const fy of [0.48, -0.48]) for (const fz of [0.05, -0.05])
    col.localBox(trim, base, 0, fy, fz, 2.22, 0.05, 0.03, ZERO, false);
  // Recessed inner plate + frame rails + corner bolts on both faces, so
  // the sign is a built fixture, not a blank grey board with a symbol.
  for (const fz of [0.055, -0.055]) {
    col.localBox(std(0x46525c, 0.65, 0.4), base, 0, 0, fz, 2.08, 0.8, 0.025, ZERO, false);
    for (const fy of [0.42, -0.42])
      col.localBox(mats.metal, base, 0, fy, fz * 1.15, 2.14, 0.045, 0.03, ZERO, false);
    for (const fx of [-1.05, 1.05]) {
      col.localBox(mats.metal, base, fx, 0, fz * 1.15, 0.045, 0.88, 0.03, ZERO, false);
      for (const fy of [0.36, -0.36])
        col.localBox(mats.dark, base, fx, fy, fz * 1.3, 0.06, 0.06, 0.03, ZERO, false);
    }
    for (let i = 0; i < 4; i++)
      col.localBox(trim, base, -0.84 + i * 0.56, -0.34, fz * 1.2, 0.3, 0.035, 0.02, ZERO, false);
  }
  for (const s of [-0.85, 0.85])
    col.localCyl(mats.metal, base, s, (6.0 - y) / 2 + 0.4, 0, 0.025, 6.0 - y, ZERO, false);
  const symMat = symbol === 'cross' ? glowMat(0xc46a5e, 0.34) : glowMat(accent, 0.34);
  for (const face of [1, -1]) {
    const fz = face * 0.07;
    if (symbol === 'snow' || symbol === 'cross') {
      const arms = symbol === 'snow' ? 3 : 2;
      for (let i = 0; i < arms; i++) {
        const len = symbol === 'cross' && i === 1 ? 0.5 : 0.74;
        col.localBox(symMat, base, 0, 0, fz, len, 0.13, 0.03,
          [0, 0, i * Math.PI / arms + (symbol === 'cross' ? Math.PI / 2 : 0)], false);
      }
    } else if (symbol === 'bolt') {
      const seg: [number, number, number][] = [[0.12, 0.28, 0.5], [-0.06, 0, -0.35], [0.1, -0.28, 0.5]];
      for (const [sx, sy, rz] of seg)
        col.localBox(symMat, base, sx, sy, fz, 0.15, 0.4, 0.03, [0, 0, rz], false);
    } else {
      // Aperture, not an eyeball: ring, vertical slit, index ticks.
      col.local(EYE_GEO, symMat, base, 0, 0, fz, ZERO, [1.25, 1.25, 1], false);
      col.localBox(symMat, base, 0, 0, fz, 0.09, 0.52, 0.03, ZERO, false);
      for (const tx of [-0.52, 0.52])
        col.localBox(symMat, base, tx, 0, fz, 0.16, 0.06, 0.03, ZERO, false);
    }
  }
}

/** Merge same-material animated cluster parts (plumes, charges, fog,
 *  packets) into one mesh/draw; the cluster animates as a whole. */
function clusterMesh(parts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }[],
  mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(
    mergeParts(parts.map(pt => ({ ...pt, color: 0xffffff }))), mat);
  m.castShadow = false; m.receiveShadow = false;
  return m;
}

/** Flat glowing floor channel between two points (visual only, walkable). */
function floorChannel(col: Collector, mats: MaterialSet, x1: number, z1: number, x2: number, z2: number, w = 0.55): void {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const yaw = Math.atan2(x2 - x1, z2 - z1);
  col.box(mats.dark, (x1 + x2) / 2, 0.03, (z1 + z2) / 2, w, 0.055, len, [0, yaw, 0], false);
  col.box(std(0x5d5346, 0.5, 0.4, 0xdca468, 0.2), (x1 + x2) / 2, 0.062, (z1 + z2) / 2, w * 0.3, 0.028, len, [0, yaw, 0], false);
}

/** Sagging cable/pipe through points, instanced as conduit segments. */
function cable(col: Collector, mat: THREE.Material, points: V3[], r = 0.05): void {
  col.conduit(mat, points, r);
}

/** Vertical-gradient backdrop plane (dawn sky / skylight), bloom-friendly. */
function gradientMesh(w: number, h: number, stops: [number, number][], glowT = 0.56, gain = 0.97, sat = 1.5, glowU = 0.5, vista = false): THREE.Mesh {
  // Segmented both ways so colour can fall off toward the edges as
  // well as up the gradient: a purely vertical ramp reads as flat
  // coloured glass, a centred glow with darkened corners reads as sky.
  const geo = new THREE.PlaneGeometry(w, h, 64, 40);
  const uv = geo.attributes.uv;
  const colors = new Float32Array(uv.count * 3);
  const cA = new THREE.Color(), cB = new THREE.Color();
  for (let i = 0; i < uv.count; i++) {
    const t = uv.getY(i), u = uv.getX(i);
    let lo = stops[0], hi = stops[stops.length - 1];
    for (let s = 0; s + 1 < stops.length; s++)
      if (t >= stops[s][0] && t <= stops[s + 1][0]) { lo = stops[s]; hi = stops[s + 1]; break; }
    const f = hi[0] > lo[0] ? (t - lo[0]) / (hi[0] - lo[0]) : 0;
    // Rebuild 21: stronger corner falloff for contrast (was 0.58
    // floor — the whole pane sat at one pale value).
    const edge = 0.4 + 0.6 * Math.cos((u - 0.5) * Math.PI);
    cA.setHex(lo[1]); cB.setHex(hi[1]); cA.lerp(cB, f).multiplyScalar(gain * edge);
    // Radial dawn glow centred just above the horizon band: the sky
    // brightens toward the sun and falls off to the corners, so the
    // backdrop reads as lit air with depth, never a flat orange pane.
    // Kept amber-gold and weaker than rebuild 20's cream lerp, which
    // bleached the saturated stops back to tan.
    // Elliptical glow (wider than tall): dawn light spreads along
    // the horizon, it is not a circular sticker (rebuild 24).
    const glowAmt = Math.exp(-((u - glowU) * (u - glowU) * 3.1 + (t - glowT) * (t - glowT) * 11));
    cA.lerp(new THREE.Color(0xffd88a), glowAmt * 0.34);
    if (vista) {
      // Layered sky (rebuild 24): dark cloud strata with wobbling
      // edges and lit rims, then two mountain ridges with a hazy
      // far range and a near-black near range — depth painted into
      // the gradient itself, so no flat orange pane survives.
      const smooth = (a: number, b: number, x: number) => {
        const f = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return f * f * (3 - 2 * f);
      };
      for (const [ct, thick, phase, dark] of [
        [0.86, 0.028, 1.7, 0.42], [0.76, 0.04, 4.2, 0.5], [0.64, 0.032, 2.6, 0.55],
        [0.52, 0.045, 5.9, 0.48], [0.41, 0.036, 0.8, 0.52],
      ] as const) {
        const edge = ct + Math.sin(u * 7 + phase) * 0.012 + Math.sin(u * 17 + phase * 2) * 0.006;
        const band = smooth(edge - thick, edge - thick * 0.25, t)
          * (1 - smooth(edge + thick * 0.25, edge + thick, t));
        const taper = 0.45 + 0.55 * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);
        cA.lerp(new THREE.Color(0x2c1e20), band * dark * taper);
        const rim = Math.exp(-Math.pow((t - edge - thick * 0.85) / 0.012, 2));
        cA.lerp(new THREE.Color(0xffb060), rim * 0.3 * taper);
      }
      const farRidge = 0.3 + Math.sin(u * 9 + 1.3) * 0.055 + Math.sin(u * 23 + 4) * 0.032
        + Math.sin(u * 41) * 0.014;
      const farMix = 1 - smooth(farRidge - 0.012, farRidge + 0.012, t);
      cA.lerp(new THREE.Color(0x54383c), farMix * 0.88);
      const rimFar = Math.exp(-Math.pow((t - farRidge) / 0.01, 2));
      cA.lerp(new THREE.Color(0xffa050), rimFar * 0.35);
      const nearRidge = 0.15 + Math.sin(u * 13 + 4.1) * 0.04 + Math.sin(u * 31 + 2) * 0.022
        + Math.abs(Math.sin(u * 90)) * 0.018; // pine-tooth skyline
      const nearMix = 1 - smooth(nearRidge - 0.01, nearRidge + 0.01, t);
      cA.lerp(new THREE.Color(0x120d0b), nearMix * 0.96);
    }
    // Saturation push in linear space: ACES desaturates highlights,
    // so authored amber must start over-saturated to land saturated.
    const lum = 0.2126 * cA.r + 0.7152 * cA.g + 0.0722 * cA.b;
    cA.setRGB(Math.max(0, lum + (cA.r - lum) * sat),
      Math.max(0, lum + (cA.g - lum) * sat),
      Math.max(0, lum + (cA.b - lum) * sat));
    colors.set([cA.r, cA.g, cA.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })); // rebuild 21: authored sky colour survives
  m.castShadow = false; m.receiveShadow = false;
  return m;
}

// ---------------------------------------------------------------------------
// I — CRYO: leaning pod rows, gantry cranes carrying a spare pod, vault ribs,
// insulated coolant lines, vapour, medical cabinets and lab benches.
// ---------------------------------------------------------------------------
export function buildCryoSet(mats: MaterialSet, accent: number, quality: string): ChapterSet {
  const g = new THREE.Group(), colliders: Collider[] = [], animated: AnimatedItem[] = [];
  const col = new Collector();
  const low = quality === 'low', rand = rng(1103);
  const shellMat = std(0x8ba2b0, 0.48, 0.5);
  const shellDark = std(0x71828e, 0.55, 0.5);
  const innerMat = std(0x2e4c5a, 0.6, 0.3, accent, 0.1);
  const suitMat = std(0x97a5a6, 0.8, 0.05, 0x2a444e, 0.1);
  const skinMat = std(0x9a8574, 0.75, 0);
  const hairMat = std(0x3a2f28, 0.9, 0);
  const frostMat = new THREE.MeshStandardMaterial({
    color: 0xc4d8e2, roughness: 0.92, transparent: true, opacity: 0.34,
    emissive: 0x7fb2c9, emissiveIntensity: 0.12,
  });
  const vapourMat = new THREE.MeshStandardMaterial({
    color: 0xd8f2ff, transparent: true, opacity: 0.12, roughness: 1,
    emissive: 0x7fc4de, emissiveIntensity: 0.2, depthWrite: false, side: THREE.DoubleSide,
  });
  const glow = glowMat(accent, 0.42);
  const screenMat = std(0x2e4c5a, 0.4, 0.2, accent, 0.4);
  const shadows: Xf[] = [];

  // --- Cryopods: one instanced part set, nine placements, two lean angles ---
  const shellGeo = new THREE.CapsuleGeometry(0.72, 1.85, low ? 3 : 5, low ? 10 : 16);
  const cavityGeo = new THREE.CapsuleGeometry(0.6, 1.7, low ? 3 : 5, low ? 9 : 14);
  const glassGeo = new THREE.CapsuleGeometry(0.58, 1.72, low ? 3 : 5, low ? 9 : 14);
  const bodyGeo = new THREE.CapsuleGeometry(0.3, 1.1, low ? 3 : 5, low ? 8 : 12);
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.7, low ? 2 : 4, low ? 7 : 10);
  const archGeo = new THREE.TorusGeometry(0.7, 0.06, low ? 5 : 7, low ? 14 : 22, Math.PI);
  const collarGeo = new THREE.TorusGeometry(0.31, 0.055, low ? 5 : 7, low ? 12 : 20);
  interface Pod { x: number; z: number; yaw: number; lean: number }
  const pods: Pod[] = [];
  [-8.6, -5.4, -2.2, 1.0].forEach((z, i) => pods.push({ x: -15.55, z, yaw: Math.PI / 2, lean: i % 2 ? -0.05 : -0.14 }));
  [-7.5, -4.3, -1.1, 2.1].forEach((z, i) => pods.push({ x: 15.55, z, yaw: -Math.PI / 2, lean: i % 2 ? -0.14 : -0.05 }));
  pods.push({ x: 13.7, z: 8.75, yaw: Math.PI, lean: -0.1 });

  pods.forEach((pod, idx) => {
    const flat = baseMat(pod.x, 0, pod.z, pod.yaw);
    const lean = baseMat(pod.x, 0, pod.z, pod.yaw, pod.lean, 0.45);
    // plinth (stays flat while the capsule leans back against the wall)
    col.local(UNIT_BOX, mats.metal, flat, 0, 0.08, 0, ZERO, [1.8, 0.16, 1.45]);
    col.local(UNIT_BOX, mats.dark, flat, 0, 0.33, 0, ZERO, [1.55, 0.5, 1.2]);
    col.local(UNIT_BOX, glow, flat, 0, 0.3, 0.62, ZERO, [1.2, 0.06, 0.05], false);
    for (let v = 0; v < 3; v++)
      col.local(UNIT_BOX, mats.metal, flat, -0.45 + v * 0.45, 0.44, 0.61, ZERO, [0.3, 0.05, 0.03]);
    // capsule shell, cavity, sleeper, glass
    col.local(shellGeo, shellMat, lean, 0, 2.18, -0.2, ZERO, [1, 1, 0.68]);
    col.local(cavityGeo, innerMat, lean, 0, 2.12, 0.03, ZERO, [1, 1, 0.62]);
    col.local(bodyGeo, suitMat, lean, 0, 1.92, 0.2, ZERO, [1, 1, 0.7]);
    col.local(UNIT_SPHERE, skinMat, lean, 0, 3.02, 0.22, ZERO, [0.24, 0.27, 0.24]);
    col.local(UNIT_SPHERE, hairMat, lean, 0, 3.12, 0.12, ZERO, [0.25, 0.2, 0.25]);
    for (const s of [-1, 1])
      col.local(armGeo, suitMat, lean, s * 0.4, 1.95, 0.24, [0, 0, -s * 0.1]);
    col.local(UNIT_BOX, mats.dark, lean, 0, 2.42, 0.42, [0.2, 0, 0], [0.52, 0.12, 0.08]);
    col.local(UNIT_BOX, mats.dark, lean, 0, 1.52, 0.4, ZERO, [0.5, 0.1, 0.08]);
    col.local(collarGeo, mats.metal, lean, 0, 2.76, 0.2, [Math.PI / 2, 0, 0]);
    col.local(glassGeo, mats.glass, lean, 0, 2.14, 0.34, ZERO, [1, 1, 0.52], false);
    for (const by of [1.18, 2.18, 3.12])
      col.local(archGeo, shellDark, lean, 0, by, -0.18, [0, 0, Math.PI], [1.04, 0.32, 1]);
    // frame rails + arch + crown
    for (const s of [-1, 1]) {
      col.local(UNIT_CYL, mats.metal, lean, s * 0.7, 2.0, 0.3, ZERO, [0.045, 2.6, 0.045]);
      col.local(UNIT_CYL, mats.metal, lean, s * 0.84, 1.9, -0.25, ZERO, [0.07, 2.7, 0.07]);
    }
    col.local(archGeo, mats.metal, lean, 0, 3.15, 0.3);
    col.local(UNIT_BOX, mats.dark, lean, 0, 3.86, -0.05, ZERO, [0.95, 0.3, 0.75]);
    col.local(UNIT_BOX, glow, lean, 0, 3.86, 0.34, ZERO, [0.7, 0.07, 0.05], false);
    col.local(UNIT_CYL, glow, lean, 0.84, 2.6, -0.25, ZERO, [0.085, 0.5, 0.085], false);
    for (let v = 0; v < 3; v++)
      col.local(UNIT_BOX, v === 1 ? mats.dark : glow, lean, 0.58, 2.92 - v * 0.22, 0.45, ZERO, [0.09, 0.12, 0.04], false);
    // frost blooms on the glass, different on every pod
    const frostCount = low ? 2 : 4;
    for (let f = 0; f < frostCount; f++)
      col.local(UNIT_SPHERE, frostMat, lean,
        (rand() - 0.5) * 0.7, 1.25 + rand() * 1.8, 0.6,
        ZERO, [0.16 + rand() * 0.16, 0.24 + rand() * 0.22, 0.05], false);

    const fx = Math.sin(pod.yaw), fz = Math.cos(pod.yaw);       // facing
    const sx = Math.cos(pod.yaw), sz = -Math.sin(pod.yaw);      // local +x
    const sideFacing = Math.abs(fx) > 0.5;
    addCollider(colliders, pod.x, pod.z, sideFacing ? 1.5 : 1.85, sideFacing ? 1.85 : 1.5);
    shadows.push({ p: [pod.x, 0, pod.z], s: sideFacing ? [1.15, 1.35, 1] : [1.35, 1.15, 1] });
    // umbilical hoses from crown back into the wall
    cable(col, mats.dark, [
      [pod.x - fx * 0.3, 3.95, pod.z - fz * 0.3],
      [pod.x - fx * 1.0 + sx * 0.3, 4.45, pod.z - fz * 1.0 + sz * 0.3],
      [pod.x - fx * 1.55, 4.7, pod.z - fz * 1.55],
    ], 0.06);
    cable(col, glow, [
      [pod.x - fx * 0.3 - sx * 0.25, 3.8, pod.z - fz * 0.3 - sz * 0.25],
      [pod.x - fx * 1.1 - sx * 0.2, 4.2, pod.z - fz * 1.1 - sz * 0.2],
      [pod.x - fx * 1.55 - sx * 0.35, 4.45, pod.z - fz * 1.55 - sz * 0.35],
    ], 0.028);
    if (idx % 2 === 0) // status lamp seated on the leaning crown
      blinkLamp(animated, col, g, pod.x - fx * 0.25 + sx * 0.35, 4.06, pod.z - fz * 0.25 + sz * 0.35, accent, idx * 1.3);
  });

  // --- Gantry cranes: rails, bridge, trolley. West spreader hangs empty
  // (its pod is the one already thawed); the east spare pod is compact,
  // segmented and rides high, clear of the hero sightline.
  for (const side of [-1, 1]) {
    for (const rx of [9.2, 14.9]) {
      col.box(mats.metal, side * rx, 5.62, -3.8, 0.22, 0.28, 13, ZERO, false);
      const hangers: Xf[] = [];
      for (let z = -9.5; z <= 2; z += 2.9) hangers.push({ p: [side * rx, 5.88, z], s: [0.05, 0.28, 0.05] });
      col.list(UNIT_CYL, mats.dark, hangers, false);
    }
    const bridgeZ = side < 0 ? -0.6 : -2.6;
    col.box(shellDark, side * 12.05, 5.38, bridgeZ, 6.1, 0.34, 0.42, ZERO, false);
    col.box(glowMat(accent, 0.3), side * 12.05, 5.18, bridgeZ, 5.6, 0.05, 0.08, ZERO, false);
    for (const rx of [9.2, 14.9]) col.box(mats.metal, side * rx, 5.55, bridgeZ, 0.6, 0.5, 0.9, ZERO, false);
    // Whole trolley merged into one vertex-coloured mesh (was ~8-13
    // meshes per side); the spare pod's glass stays separate.
    const liftParts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      { geo: UNIT_BOX, matrix: mat4(0, 0.12, 0, ZERO, [0.95, 0.55, 0.85]), color: 0x71828e },
      { geo: UNIT_BOX, matrix: mat4(0, -0.12, 0, ZERO, [0.98, 0.1, 0.88]), color: 0x8a7134 },
      { geo: UNIT_CYL, matrix: mat4(0, 0.12, 0.55, [Math.PI / 2, 0, 0], [0.24, 0.5, 0.24]), color: 0x8aa4b4 },
      { geo: UNIT_BOX, matrix: mat4(0, -1.18, 0, ZERO, [1.35, 0.13, 0.3]), color: 0x8aa4b4 },
    ];
    for (const cx of [-0.5, 0.5])
      liftParts.push({ geo: UNIT_CYL, matrix: mat4(cx, -0.62, 0, ZERO, [0.022, 1.05, 0.022]), color: 0x39454f });
    for (const cx of [-0.58, 0.58])
      liftParts.push({ geo: new THREE.TorusGeometry(0.11, 0.032, 6, 14, Math.PI * 1.4),
        matrix: mat4(cx, -1.38, 0, [0, 0, Math.PI * 0.8]), color: 0x39454f });
    const lift = new THREE.Group();
    lift.position.set(side * 12.3, 5.05, bridgeZ);
    if (side > 0) {
      // Compact segmented spare pod riding high, clear of the sightline.
      liftParts.push(
        { geo: new THREE.CapsuleGeometry(0.42, 1.05, 4, 12),
          matrix: mat4(0, -1.72, 0, [0, 0, Math.PI / 2], [1, 1, 0.78]), color: 0x8ba2b0 },
        { geo: new THREE.CapsuleGeometry(0.19, 0.72, 4, 10),
          matrix: mat4(0, -1.76, 0.14, [0, 0, Math.PI / 2]), color: 0x97a5a6 },
      );
      for (const cx of [-0.48, 0, 0.48])
        liftParts.push({ geo: new THREE.TorusGeometry(0.46, 0.04, 6, 20),
          matrix: mat4(cx, -1.72, 0, [0, Math.PI / 2, 0]), color: 0x71828e });
      for (const cx of [-0.82, 0.82])
        liftParts.push({ geo: UNIT_CYL, matrix: mat4(cx, -1.72, 0, [0, 0, Math.PI / 2], [0.3, 0.16, 0.3]), color: 0x71828e });
      const spareGlass = capsule(mats.glass, 0, -1.72, 0.24, 0.34, 0.9);
      spareGlass.rotation.z = Math.PI / 2; spareGlass.scale.z = 0.5; spareGlass.castShadow = false;
      lift.add(spareGlass);
    }
    const liftMesh = new THREE.Mesh(mergeParts(liftParts),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.5 }));
    liftMesh.castShadow = true; liftMesh.receiveShadow = true;
    lift.add(liftMesh);
    g.add(lift);
    animated.push({ obj: lift, kind: 'sway', phase: side * 1.7 });
  }

  // --- Revival gantries: midground frames over each wing aisle with a
  // pendant examination lamp, monitor arm and cable drops. They give the
  // open floor a layered landmark between spawns and the door.
  // Gantry lowered (beam 3.55) and moved north to z=1.0: at z=-4.4 /
  // beam 4.82 both posts and the beam cut straight through both
  // CHAPTER I plates at the hero angle. Now the whole frame sits below
  // the wing plate (bottom 4.26) in screen space as well as in world.
  for (const side of [-1, 1]) {
    const gx2 = side * 8.5, gz2 = 1.0;
    for (const ox of [-2.6, 2.6]) {
      col.box(shellDark, gx2 + ox, 1.68, gz2, 0.26, 3.36, 0.42);
      col.box(mats.metal, gx2 + ox, 0.22, gz2, 0.72, 0.44, 0.9);
      col.box(glowMat(accent, 0.32), gx2 + ox - Math.sign(ox) * 0.19, 1.85, gz2, 0.04, 2.3, 0.06, ZERO, false);
      // Post face detail (the west post is foreground at the hero angle):
      // inset service panel, vent louvres, conduit and bolted base plate.
      const px = gx2 + ox, face = -Math.sign(ox);
      col.box(std(0x39454f, 0.8, 0.32), px + face * 0.14, 1.8, gz2, 0.05, 1.95, 0.32, ZERO, false);
      col.box(std(0x5d6d79, 0.6, 0.45), px + face * 0.17, 1.8, gz2, 0.04, 1.75, 0.26, ZERO, false);
      for (let v = 0; v < 5; v++)
        col.box(mats.metal, px + face * 0.2, 1.15 + v * 0.2, gz2, 0.035, 0.08, 0.2, [0, 0, face * 0.5], false);
      col.box(glowMat(accent, 0.26), px + face * 0.2, 2.55, gz2, 0.03, 0.05, 0.22, ZERO, false);
      col.cyl(mats.dark, px, 1.68, gz2 + 0.27, 0.045, 3.1, ZERO, false);
      for (const bz of [-0.32, 0.32]) for (const bx of [-0.26, 0.26])
        col.cyl(mats.dark, px + bx, 0.47, gz2 + bz, 0.04, 0.07, ZERO, false);
      col.box(shellDark, px, 3.2, gz2, 0.4, 0.18, 0.56, ZERO, false);
      addCollider(colliders, gx2 + ox, gz2, 0.55, 0.7);
      shadows.push({ p: [gx2 + ox, 0, gz2], s: [0.6, 0.7, 1] });
    }
    col.box(shellDark, gx2, 3.55, gz2, 5.7, 0.34, 0.56, ZERO, false);
    col.box(mats.metal, gx2, 3.34, gz2, 5.7, 0.1, 0.62, ZERO, false);
    col.box(glowMat(accent, 0.3), gx2, 3.26, gz2 + 0.2, 4.6, 0.045, 0.05, ZERO, false);
    for (let i = 0; i < 7; i++) // beam face ribs: structure, not a bar
      col.box(mats.metal, gx2 - 2.4 + i * 0.8, 3.55, gz2 - 0.3, 0.09, 0.3, 0.05, ZERO, false);
    // pendant lamp over the (empty) revival position
    col.cyl(mats.dark, gx2, 3.08, gz2, 0.03, 0.45, ZERO, false);
    col.cone(shellMat, gx2, 2.72, gz2, 0.46, 0.4, [Math.PI, 0, 0], false);
    col.cyl(glowMat(0xe8e2d2, 0.34), gx2, 2.58, gz2, 0.24, 0.04, ZERO, false);
    // monitor arm + screen on the east post, IV rail on the west post
    col.box(mats.metal, gx2 + 2.15, 2.42, gz2, 0.9, 0.07, 0.07, ZERO, false);
    col.box(std(0x46525c, 0.62, 0.45), gx2 + 1.68, 2.08, gz2, 0.82, 0.6, 0.1, [0, 0.35, 0], false);
    col.box(screenMat, gx2 + 1.65, 2.08, gz2 + 0.06, 0.68, 0.46, 0.03, [0, 0.35, 0], false);
    col.cyl(mats.metal, gx2 - 2.6, 2.86, gz2 + 0.55, 0.03, 1.1, [Math.PI / 2, 0, 0], false);
    col.box(mats.glass, gx2 - 2.6, 2.52, gz2 + 0.95, 0.22, 0.4, 0.06, ZERO, false);
    cable(col, mats.dark, [[gx2 - 2.6, 2.32, gz2 + 0.95], [gx2 - 2.2, 1.85, gz2 + 0.6], [gx2 - 1.7, 1.55, gz2 + 0.2]], 0.018);
    cable(col, mats.dark, [[gx2 + 2.6, 3.4, gz2], [gx2 + 3.6, 4.9, gz2 - 1.4], [gx2 + 4.4, 5.8, gz2 - 2.6]], 0.04);
    // low thawing sled under the lamp, clear of the walking aisle edges
    col.box(shellDark, gx2, 0.32, gz2, 2.5, 0.5, 1.15);
    col.box(std(0x7d8d99, 0.6, 0.4), gx2, 0.62, gz2, 2.6, 0.12, 1.25);
    col.box(std(0x6d7d84, 0.85, 0.05), gx2 - 0.15, 0.74, gz2, 2.0, 0.14, 0.95);
    col.box(std(0x4c6a72, 0.85, 0), gx2 + 0.45, 0.8, gz2, 1.1, 0.1, 0.98);
    col.box(std(0x8b979c, 0.88, 0), gx2 - 0.95, 0.82, gz2, 0.42, 0.16, 0.72);
    for (const rz of [-0.58, 0.58])
      col.cyl(mats.metal, gx2, 0.95, gz2 + rz, 0.03, 2.3, [0, 0, Math.PI / 2], false);
    for (const ox of [-1.05, 1.05]) col.cyl(mats.dark, gx2 + ox, 0.12, gz2, 0.11, 0.24);
    addCollider(colliders, gx2, gz2, 2.7, 1.35);
    shadows.push({ p: [gx2, 0, gz2], s: [1.7, 0.95, 1] });
  }

  // --- Vault ribs over the pod aisles: wall-mounted arches on corbels
  // with diagonal struts. The old floor columns stood in the aisle (one
  // 2 m from the hero camera, a blank foreground column cropping the
  // frame); the arch now springs from the wall and the aisle is clear.
  const ribGeo = new THREE.TorusGeometry(3.15, 0.1, low ? 5 : 7, low ? 18 : 30, Math.PI);
  const ribInnerGeo = new THREE.TorusGeometry(3.02, 0.05, low ? 4 : 6, low ? 16 : 28, Math.PI);
  for (const side of [-1, 1]) for (const z of [-7.2, 0.4]) {
    col.add(ribGeo, mats.metal, mat4(side * 13.7, 2.55, z));
    col.add(ribInnerGeo, shellDark, mat4(side * 13.7, 2.55, z + 0.22), false);
    // Corbel block + capital where the arch meets the wall, and a strut
    // from the arch springing back into the wall above the pods.
    col.box(shellDark, side * 16.55, 2.3, z, 0.7, 0.85, 0.55);
    col.box(mats.metal, side * 16.45, 2.82, z, 0.85, 0.16, 0.66, ZERO, false);
    col.segment(mats.metal, [side * 11.6, 4.62, z], [side * 16.6, 5.35, z], 0.055, false);
    col.segment(shellDark, [side * 12.6, 5.32, z], [side * 16.6, 5.35, z], 0.04, false);
    col.box(glowMat(accent, 0.24), side * 16.18, 2.3, z, 0.05, 0.5, 0.08, ZERO, false);
  }

  // --- Cryo vault landmark on the north wall of each wing: a frosted
  // circular hatch with radial locking spokes, readable from either
  // spawn as the chapter silhouette (pods alone sit out of frame).
  const vaultRingGeo = torusGeo(1.5, 0.15);
  const vaultInnerGeo = torusGeo(1.18, 0.06);
  for (const side of [-1, 1]) {
    const vx = side * 8.5, vy = 2.38, vz = 3.66; // crown (4.03) clears the lowered wing plate (bottom 4.21)
    col.add(vaultRingGeo, shellDark, mat4(vx, vy, vz));
    col.add(torusGeo(1.62, 0.09), mats.metal, mat4(vx, vy, vz - 0.22), false); // proud outer ring, real depth
    col.add(vaultInnerGeo, mats.metal, mat4(vx, vy, vz - 0.14), false);
    for (let i = 0; i < 8; i++) { // radial locking dogs standing proud of the ring
      const a = i / 8 * Math.PI * 2 + 0.2;
      col.box(shellMat, vx + Math.cos(a) * 1.62, vy + Math.sin(a) * 1.62, vz - 0.26,
        0.2, 0.3, 0.18, [0, 0, a - Math.PI / 2], false);
    }
    col.add(UNIT_CIRCLE, frostMat, mat4(vx, vy, vz + 0.04, [0, Math.PI, 0], [1.42, 1.42, 1]), false);
    col.cyl(shellMat, vx, vy, vz - 0.1, 0.34, 0.16, [Math.PI / 2, 0, 0]);
    col.cyl(glowMat(accent, 0.3), vx, vy, vz - 0.2, 0.13, 0.06, [Math.PI / 2, 0, 0], false);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.26;
      col.box(mats.metal, vx + Math.cos(a) * 0.82, vy + Math.sin(a) * 0.82, vz - 0.08,
        0.11, 1.05, 0.09, [0, 0, a - Math.PI / 2], false);
      col.cyl(shellDark, vx + Math.cos(a) * 1.5, vy + Math.sin(a) * 1.5, vz - 0.14,
        0.075, 0.1, [Math.PI / 2, 0, 0], false);
    }
    col.box(shellDark, vx, vy - 1.78, vz, 2.2, 0.22, 0.3, ZERO, false);
    col.box(glowMat(accent, 0.24), vx, vy - 1.63, vz - 0.1, 1.7, 0.045, 0.05, ZERO, false);
  }

  // --- Insulated coolant lines on the south wall, drops, valves, vapour ---
  const pipeMat = std(0x8fa5b0, 0.64, 0.3); // darker frosted steel, not bright silver
  const bands: Xf[] = [], icicles: Xf[] = [];
  for (const side of [-1, 1]) {
    col.cyl(pipeMat, side * 8.5, 4.75, -10.55, 0.34, 15, [0, 0, Math.PI / 2], false);
    col.cyl(mats.metal, side * 8.5, 4.22, -10.72, 0.19, 15, [0, 0, Math.PI / 2], false);
    for (let x = 2.2; x <= 15.5; x += 2.45)
      bands.push({ p: [side * x, 4.75, -10.55], e: [0, 0, Math.PI / 2], s: [0.38, 0.18, 0.38] });
    if (!low) for (let i = 0; i < 11; i++)
      icicles.push({
        p: [side * (2 + rand() * 13.5), 4.28, -10.45 + rand() * 0.2],
        e: [Math.PI, 0, 0], s: [0.05 + rand() * 0.05, 0.22 + rand() * 0.3, 0.05],
      });
    for (const dx of [5, 11.5]) {
      col.cyl(pipeMat, side * dx, 2.55, -10.55, 0.16, 4.3);
      col.box(mats.dark, side * dx, 0.42, -10.45, 0.95, 0.84, 0.75);
      col.box(glow, side * dx, 0.68, -10.05, 0.7, 0.07, 0.05, ZERO, false);
      valveWheel(col, mats, baseMat(0, 0, 0), side * dx, 1.55, -10.18, 0.3);
      addCollider(colliders, side * dx, -10.45, 1.0, 0.85);
      shadows.push({ p: [side * dx, 0, -10.4], s: [0.8, 0.65, 1] });
    }
    const plumeParts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }[] = [];
    for (const vx of [3.5, 8, 13]) {
      col.cyl(mats.metal, side * vx, 4.32, -10.4, 0.09, 0.3, ZERO, false);
      plumeParts.push({ geo: UNIT_CONE, matrix: mat4(side * vx, 3.45, -10.35, ZERO, [0.55, 1.85, 0.55]) });
    }
    const plumes = clusterMesh(plumeParts, vapourMat);
    g.add(plumes);
    animated.push({ obj: plumes, kind: 'bob', phase: side * 2, baseY: 0 });
    // transparent coolant conduit with flowing charge spheres
    col.cyl(mats.glass, side * 8, 3.85, -10.6, 0.15, 12.5, [0, 0, Math.PI / 2], false);
    const charges = clusterMesh([0, 1, 2].map(i => ({
      geo: UNIT_SPHERE,
      matrix: mat4(side * (4.5 + i * 3.4), 3.85, -10.6, ZERO, [0.085, 0.085, 0.085]),
    })), glow);
    g.add(charges);
    animated.push({ obj: charges, kind: 'flow', phase: side, baseY: 0 });
  }
  col.list(UNIT_CYL, mats.dark, bands, false);
  if (icicles.length) col.list(UNIT_CONE, frostMat, icicles, false);

  // --- Floor drainage channels along pod rows + north ring drain ---
  const slats: Xf[] = [];
  for (const side of [-1, 1]) {
    col.box(mats.dark, side * 13.85, 0.03, -3.6, 0.62, 0.06, 12.6, ZERO, false);
    col.box(glowMat(accent, 0.3), side * 13.48, 0.045, -3.6, 0.05, 0.04, 12.6, ZERO, false);
    for (let z = -9.6; z <= 2.4; z += low ? 1.15 : 0.64)
      slats.push({ p: [side * 13.85, 0.075, z], s: [0.54, 0.045, 0.13] });
  }
  col.add(UNIT_TORUS, shellDark, mat4(0, 0.045, 7.6, [Math.PI / 2, 0, 0], [1.95, 1.95, 1.8]), false);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    slats.push({ p: [Math.cos(a) * 1.95, 0.07, 7.6 + Math.sin(a) * 1.95], e: [0, -a, 0], s: [0.13, 0.04, 0.4] });
  }
  col.list(UNIT_BOX, mats.metal, slats, false);

  // --- Low fog banks drifting at pod feet ---
  const fogMat = new THREE.MeshStandardMaterial({
    color: 0xaec6d2, transparent: true, opacity: 0.08, roughness: 1, depthWrite: false,
  });
  const fogSpots: [number, number][] = low
    ? [[-13.6, -4], [13.6, -2.8], [0, 6.2]]
    : [[-13.6, -7], [-13.6, -0.6], [13.6, -5.8], [13.6, 0.6], [-8, 6.4], [8.5, 6.2], [0, 5.6]];
  const fog = clusterMesh(fogSpots.map(([x, z]) => ({
    geo: UNIT_SPHERE, matrix: mat4(x, 0.32, z, ZERO, [1.7, 0.34, 1.05]),
  })), fogMat);
  g.add(fog);
  animated.push({ obj: fog, kind: 'bob', phase: 0.7, baseY: 0 });

  // --- Medical cabinets (glass doors, bottles, red cross) ---
  const cabinet = (x: number, z: number, yaw: number): void => {
    const base = baseMat(x, 0, z, yaw);
    col.localBox(std(0xa2b2ba, 0.55, 0.35), base, 0, 1.45, 0, 1.9, 2.6, 0.55);
    col.localBox(mats.dark, base, 0, 1.45, 0.24, 1.66, 2.3, 0.08);
    for (let s = 0; s < 3; s++) col.localBox(mats.metal, base, 0, 0.75 + s * 0.72, 0.3, 1.6, 0.05, 0.3);
    const bottles: Xf[] = [];
    const bottleMats = [std(0x7fb8c9, 0.3, 0.1), std(0xc9a86a, 0.3, 0.1), std(0x9fc9a8, 0.3, 0.1)];
    for (let s = 0; s < 3; s++) for (let b = 0; b < 6; b++)
      bottles.push({ p: [-0.68 + b * 0.27, 0.95 + s * 0.72, 0.32], s: [0.075, 0.34, 0.075] });
    bottleMats.forEach((bm, mi) =>
      col.listLocal(UNIT_CYL, bm, base, bottles.filter((_, i) => i % 3 === mi), false));
    for (const s of [-1, 1]) {
      col.localBox(mats.glass, base, s * 0.44, 1.45, 0.34, 0.82, 2.28, 0.04, ZERO, false);
      col.localCyl(mats.metal, base, s * 0.08, 1.45, 0.4, 0.025, 0.7);
    }
    col.localBox(std(0xa8b2b4, 0.65, 0.05), base, 0, 2.95, 0.1, 0.72, 0.52, 0.1);
    col.localBox(glowMat(0xc45a4e, 0.42), base, 0, 2.95, 0.17, 0.14, 0.4, 0.04, ZERO, false);
    col.localBox(glowMat(0xc45a4e, 0.42), base, 0, 2.95, 0.17, 0.4, 0.14, 0.04, ZERO, false);
    const sideFacing = Math.abs(Math.sin(yaw)) > 0.5;
    addCollider(colliders, x, z, sideFacing ? 0.85 : 2.0, sideFacing ? 2.0 : 0.85);
    shadows.push({ p: [x, 0, z], s: sideFacing ? [0.75, 1.25, 1] : [1.25, 0.75, 1] });
  };
  cabinet(-16.05, 6.1, Math.PI / 2);
  cabinet(-16.05, -9.55, Math.PI / 2);

  // --- Lab benches with flasks, tube racks, monitors and stools ---
  const bench = (x: number, z: number, yaw: number): void => {
    const base = baseMat(x, 0, z, yaw);
    col.localBox(mats.metal, base, 0, 0.92, 0, 2.7, 0.12, 1.05);
    col.localBox(mats.dark, base, 0, 0.35, 0, 2.45, 0.08, 0.85);
    for (const lx of [-1.2, 1.2]) for (const lz of [-0.42, 0.42])
      col.localCyl(mats.dark, base, lx, 0.45, lz, 0.045, 0.9);
    col.localBox(mats.dark, base, 0, 1.32, -0.44, 2.7, 0.68, 0.1);
    col.localBox(screenMat, base, -0.7, 1.38, -0.37, 1.05, 0.5, 0.04, ZERO, false);
    col.localBox(mats.dark, base, 0.85, 1.35, -0.37, 0.85, 0.44, 0.04);
    for (let i = 0; i < 5; i++)
      col.localBox(glow, base, 0.55 + (i % 3) * 0.24, 1.24 + Math.floor(i / 3) * 0.2, -0.34, 0.16, 0.07, 0.03, ZERO, false);
    col.local(UNIT_CONE, mats.glass, base, -1.05, 1.14, 0.18, ZERO, [0.17, 0.34, 0.17], false);
    col.localCyl(mats.glass, base, -1.05, 1.38, 0.18, 0.05, 0.18, ZERO, false);
    col.localSphere(mats.glass, base, -0.62, 1.13, 0.22, [0.15, 0.15, 0.15], ZERO, false);
    col.localSphere(glowMat(accent, 0.42), base, -0.62, 1.08, 0.22, [0.12, 0.08, 0.12], ZERO, false);
    col.localBox(mats.dark, base, 0.35, 1.03, 0.24, 0.85, 0.1, 0.3);
    const tubes: Xf[] = [];
    for (let i = 0; i < 6; i++) tubes.push({ p: [0.05 + i * 0.13, 1.22, 0.24], s: [0.035, 0.3, 0.035] });
    col.listLocal(UNIT_CYL, std(0xbfe0ea, 0.25, 0.1, accent, 0.3), base, tubes, false);
    // microscope silhouette
    col.localBox(mats.dark, base, 1.05, 1.02, 0.15, 0.34, 0.08, 0.42);
    col.localCyl(mats.metal, base, 1.05, 1.3, 0.02, 0.04, 0.55, [0.35, 0, 0]);
    col.localCyl(mats.dark, base, 1.05, 1.48, 0.14, 0.055, 0.42, [0.7, 0, 0]);
    col.localCyl(std(0x2e4a56, 0.7, 0.2), base, -0.5, 0.62, 0.95, 0.3, 0.09);
    col.localCyl(mats.metal, base, -0.5, 0.3, 0.95, 0.04, 0.6);
    addCollider(colliders, x, z, 2.85, 1.2);
    shadows.push({ p: [x, 0, z], s: [1.7, 0.85, 1] });
  };
  bench(-8.5, -9.55, 0);
  bench(8.5, -9.55, 0);
  bench(-8.8, 9.55, Math.PI);

  // --- Examination bed with IV stand and vitals monitor (north-east) ---
  col.box(mats.metal, 8.6, 0.55, 9.35, 2.5, 0.16, 1.1);
  for (const lx of [-1.1, 1.1]) for (const lz of [-0.45, 0.45])
    col.cyl(mats.dark, 8.6 + lx, 0.27, 9.35 + lz, 0.045, 0.55);
  const mattress = capsule(std(0x71828a, 0.88, 0), 8.6, 0.78, 9.35, 0.42, 1.6);
  mattress.rotation.z = Math.PI / 2; mattress.scale.set(1, 1, 1.25);
  g.add(mattress);
  const pillow = sphere(std(0x828f94, 0.9, 0), 7.65, 0.98, 9.35, 0.34, 12, 9);
  pillow.scale.set(1, 0.42, 1.25);
  g.add(pillow);
  col.box(std(0x4c6a72, 0.85, 0), 9.02, 0.92, 9.35, 1.55, 0.14, 1.02);
  col.box(mats.metal, 7.28, 0.95, 9.35, 0.1, 1.15, 1.1);
  col.cyl(mats.metal, 7.15, 1.15, 8.6, 0.035, 2.3);
  col.box(mats.glass, 7.15, 2.05, 8.6, 0.24, 0.42, 0.07, ZERO, false);
  cable(col, std(0xcfe4ea, 0.6, 0), [[7.15, 1.85, 8.6], [7.5, 1.3, 8.9], [7.9, 1.02, 9.2]], 0.018);
  const vitalsBase = baseMat(10.35, 0, 8.55, -0.6);
  col.localCyl(mats.dark, vitalsBase, 0, 0.75, 0, 0.05, 1.5);
  col.localBox(mats.dark, vitalsBase, 0, 1.78, 0, 0.78, 0.58, 0.09);
  col.localBox(glowMat(0x6ab894, 0.4), vitalsBase, 0, 1.82, 0.06, 0.64, 0.4, 0.03, ZERO, false);
  for (let i = 0; i < 4; i++)
    col.localBox(mats.dark, vitalsBase, -0.24 + i * 0.16, 1.82 + (i % 2) * 0.1, 0.085, 0.09, 0.16, 0.02, ZERO, false);
  blinkLamp(animated, col, g, 10.35, 2.18, 8.55, 0x62ffb5, 2.4, 0.06);
  addCollider(colliders, 8.6, 9.35, 2.7, 1.35);
  addCollider(colliders, 10.35, 8.55, 0.5, 0.5);
  shadows.push({ p: [8.6, 0, 9.35], s: [1.6, 0.9, 1] });

  // --- Ceiling cold ducts, frost crystals, signs ---
  const ductSlats: Xf[] = [];
  for (const side of [-1, 1]) {
    // Ducts run over the pod aisles (x=+-13.8): at x=+-8 the duct body
    // crossed the wing chapter plate at the hero angle.
    col.box(mats.dark, side * 13.8, 5.68, -4, 1.05, 0.55, 12, ZERO, false);
    col.box(std(0x55636e, 0.66, 0.45), side * 13.8, 5.38, -4, 1.12, 0.07, 12, ZERO, false);
    col.box(glowMat(accent, 0.34), side * 13.8, 5.33, -4, 0.22, 0.05, 11.6, ZERO, false);
    for (let z = -9.4; z <= 1.4; z += low ? 1.9 : 1.05)
      ductSlats.push({ p: [side * 13.8, 5.36, z], s: [0.95, 0.04, 0.16] });
    for (const z of [-8.5, -4, 0.5])
      col.box(mats.metal, side * 13.8, 5.95, z, 1.2, 0.1, 0.18, ZERO, false);
  }
  col.list(UNIT_BOX, mats.metal, ductSlats, false);
  const crystals: Xf[] = [];
  const crystalCount = low ? 18 : 38;
  for (let i = 0; i < crystalCount; i++) {
    const side = i % 2 ? 1 : -1;
    crystals.push({
      p: [side * (14.6 + rand() * 1.9), 0.14, -10 + rand() * 13],
      e: [(rand() - 0.5) * 0.5, rand() * 3, (rand() - 0.5) * 0.5],
      s: [0.07 + rand() * 0.09, 0.24 + rand() * 0.4, 0.07 + rand() * 0.09],
    });
  }
  col.list(UNIT_CONE, frostMat, crystals, false);
  // Pictogram signs hug the pod aisles, facing the room centre: at the old
  // x=+-8 spots they crossed the sightline to the chapter/partition
  // plates and cropped the lettering at the hero angles.
  hangingSign(col, mats, accent, -13.2, 4.35, -2.6, Math.PI / 2, 'snow');
  hangingSign(col, mats, accent, 13.2, 4.35, -2.6, -Math.PI / 2, 'snow');
  hangingSign(col, mats, accent, -11.5, 4.35, 6.2, Math.PI, 'cross');

  const frostFloorMat = new THREE.MeshStandardMaterial({
    color: 0xaec8d4, roughness: 0.95, transparent: true, opacity: 0.15, depthWrite: false });
  // Rebuild 22 Cryo floor landmark: thaw pads under each gantry
  // (octagonal steel ring + frost bloom + sled tracks running north
  // to the vault wall + diagonal cable covers). The open deck was a
  // shiny empty slab in the hero frame; now each wing floor tells
  // the thaw story at ground level. Flat/walkable, no colliders.
  for (const side of [-1, 1]) {
    const gx2 = side * 8.5;
    col.add(UNIT_TORUS, shellDark, mat4(gx2, 0.04, 1.0, [Math.PI / 2, 0, 0], [2.45, 2.45, 1.4]), false);
    col.add(UNIT_TORUS, glowMat(accent, 0.2), mat4(gx2, 0.045, 1.0, [Math.PI / 2, 0, 0], [2.05, 2.05, 0.9]), false);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + side * 0.3;
      col.box(mats.metal, gx2 + Math.cos(a) * 2.45, 0.055, 1.0 + Math.sin(a) * 2.45,
        0.34, 0.04, 0.2, [0, -a, 0], false);
    }
    for (const [fx, fz, fr] of [[-1.4, -0.9, 1.15], [1.2, 0.8, 0.9], [0.2, -1.7, 0.75]] as const)
      col.add(UNIT_CIRCLE, frostFloorMat, mat4(gx2 + fx, 0.032, 1.0 + fz, [-Math.PI / 2, 0, side * 0.4],
        [fr, fr * 0.72, 1]), false);
    for (const ox of [-0.72, 0.72]) // sled tracks gantry -> vault wall
      col.box(shellDark, gx2 + ox, 0.035, 2.55, 0.14, 0.045, 2.6, ZERO, false);
    for (let i = 0; i < 6; i++)
      col.box(mats.metal, gx2, 0.04, 1.55 + i * 0.42, 1.6, 0.035, 0.14, ZERO, false);
    // diagonal cable cover from thaw pad toward the partition door
    const cx1 = gx2 - side * 1.8, cz1 = -0.6, cx2 = side * 2.4, cz2 = 3.1;
    const clen = Math.hypot(cx2 - cx1, cz2 - cz1), cyaw = Math.atan2(cx2 - cx1, cz2 - cz1);
    col.box(shellDark, (cx1 + cx2) / 2, 0.04, (cz1 + cz2) / 2, 0.42, 0.055, clen, [0, cyaw, 0], false);
    col.box(glowMat(accent, 0.18), (cx1 + cx2) / 2, 0.075, (cz1 + cz2) / 2, 0.1, 0.03, clen, [0, cyaw, 0], false);
    // frost field + drainage cross-channel in the south wing floor
    for (const [fx, fz, fr] of [[side * 6.2, -7.8, 1.5], [side * 11.8, -5.4, 1.1], [side * 4.4, -3.2, 0.85]] as const)
      col.add(UNIT_CIRCLE, frostFloorMat, mat4(fx, 0.03, fz, [-Math.PI / 2, 0, fx], [fr, fr * 0.68, 1]), false);
    col.box(mats.dark, side * 8.5, 0.032, -8.9, 11.5, 0.05, 0.55, ZERO, false);
    for (let i = 0; i < 12; i++)
      col.box(mats.metal, side * 8.5 - 5.2 + i * 0.95, 0.06, -8.9, 0.5, 0.035, 0.46, ZERO, false);
  }

  addShadows(col, shadows);
  col.build(g);
  return { group: g, colliders, animated };
}

// ---------------------------------------------------------------------------
// II — POWER: finned generator offset into the west wing, transformer tanks
// with stacked porcelain bushings, copper inductor coils, open breaker
// cabinets, cable trays/trenches, a catwalk and rotating warning beacons.
// ---------------------------------------------------------------------------
export function buildPowerSet(mats: MaterialSet, accent: number, quality: string): ChapterSet {
  const g = new THREE.Group(), colliders: Collider[] = [], animated: AnimatedItem[] = [];
  const col = new Collector();
  const low = quality === 'low', rand = rng(2207);
  const copper = std(0x96755a, 0.45, 0.75);
  const brass = std(0x96865e, 0.45, 0.75);
  const porcelain = std(0xb2aa9a, 0.45, 0.08);
  const tankMat = std(0x828e98, 0.58, 0.5);
  const tankDark = std(0x606c76, 0.62, 0.5);
  const hazard = std(0x9a7c3c, 0.72, 0.1, 0x4a3608, 0.1);
  const glow = glowMat(accent, 0.46);
  const steamMat = new THREE.MeshStandardMaterial({
    color: 0xc9cccc, transparent: true, opacity: 0.09, roughness: 1, depthWrite: false,
  });
  const shadows: Xf[] = [];

  // --- Main generator: octagonal plinth, finned drum, turbine face, stacks ---
  const gx = -8.5, gz = -4.5;
  // Generator body through the collector (shared unit geometry); only the
  // pulsing equator ring and the fan rotor stay individual meshes.
  col.add(new THREE.CylinderGeometry(2.75, 2.75, 0.4, 8), tankDark, mat4(gx, 0.2, gz));
  col.cyl(tankMat, gx, 2.05, gz, 2.12, 3.35);
  col.sphere(tankMat, gx, 3.72, gz, [2.12, 0.47, 2.12]);
  for (const ry of [0.85, 3.25])
    col.add(UNIT_TORUS, tankDark, mat4(gx, ry, gz, [Math.PI / 2, 0, 0], [2.2, 2.2, 2.0]));
  const pulseRing = torus(glowMat(accent, 0.32), gx, 2.05, gz, 2.2, 0.09);
  pulseRing.rotation.x = Math.PI / 2; pulseRing.castShadow = false;
  g.add(pulseRing);
  animated.push({ obj: pulseRing, kind: 'pulse', phase: 0.6, baseScale: [1, 1, 1] });
  const fins: Xf[] = [], finsCopper: Xf[] = [];
  const finCount = low ? 14 : 22;
  for (let i = 0; i < finCount; i++) {
    const a = i / finCount * Math.PI * 2;
    (i % 4 === 0 ? finsCopper : fins).push({
      p: [gx + Math.sin(a) * 2.28, 2.0, gz + Math.cos(a) * 2.28],
      e: [0, a, 0], s: [0.13, 2.55, 0.42],
    });
  }
  col.list(UNIT_BOX, tankDark, fins);
  col.list(UNIT_BOX, copper, finsCopper);
  // hazard ring painted on the floor around the plinth
  // Painted safety ring: muted ochre segments with gaps, never an
  // alternating black/yellow checkerboard.
  const hzSegs: Xf[] = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    hzSegs.push({
      p: [gx + Math.sin(a) * 3.15, 0.035, gz + Math.cos(a) * 3.15],
      e: [0, a, 0], s: [0.92, 0.04, 0.3],
    });
  }
  col.list(UNIT_BOX, hazard, hzSegs, false);
  // turbine intake on the south face, spinning fan behind a guard ring
  col.add(UNIT_TORUS, mats.metal, mat4(gx, 2.2, gz - 2.18, ZERO, [0.95, 0.95, 2.6]));
  const fanParts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
    { geo: UNIT_SPHERE, matrix: mat4(0, 0, 0, ZERO, [0.24, 0.24, 0.24]), color: 0x39454f },
  ];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    fanParts.push({ geo: UNIT_BOX, color: 0x96755a,
      matrix: mat4(-Math.sin(a) * 0.52, Math.cos(a) * 0.52, 0, [0, 0.55, a], [0.3, 0.78, 0.05]) });
  }
  const fanRotor = new THREE.Mesh(mergeParts(fanParts),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.6 }));
  fanRotor.position.set(gx, 2.2, gz - 2.24);
  fanRotor.castShadow = false;
  g.add(fanRotor);
  animated.push({ obj: fanRotor, kind: 'fan', phase: 0 });
  for (let i = 0; i < 4; i++)
    col.box(mats.dark, gx, 2.2, gz - 2.34, 1.95, 0.05, 0.04, [0, 0, i * Math.PI / 4], false);
  // control face toward the central aisle (east side)
  const panelBase = baseMat(gx + 2.2, 0, gz, Math.PI / 2);
  col.localBox(tankDark, panelBase, 0, 1.65, 0, 1.7, 2.3, 0.22);
  col.localBox(std(0x7d8892, 0.55, 0.5), panelBase, 0, 1.65, 0.1, 1.5, 2.1, 0.06);
  col.localBox(glowMat(accent, 0.34), panelBase, 0, 2.55, 0.15, 1.45, 0.09, 0.04, ZERO, false);
  for (let i = 0; i < 3; i++) {
    col.localCyl(std(0xcac2b2, 0.5, 0.1), panelBase, -0.52 + i * 0.52, 2.08, 0.13, 0.19, 0.06, [Math.PI / 2, 0, 0]);
    col.localBox(std(0xa85a4a, 0.5, 0.2), panelBase, -0.52 + i * 0.52, 2.13, 0.17, 0.035, 0.15, 0.02,
      [0, 0, -0.7 + i * 0.55], false);
  }
  for (let i = 0; i < 6; i++)
    col.localBox(i % 2 ? glow : mats.metal, panelBase,
      -0.62 + (i % 3) * 0.42, 1.52 - Math.floor(i / 3) * 0.34, 0.13, 0.3, 0.2, 0.04, ZERO, i % 2 === 0);
  // Panel face detail: frame rails, vent bank, conduit drop, nameplate —
  // the control face is finished machinery, not a grey slab with dials.
  for (const fy of [0.62, 2.68])
    col.localBox(tankDark, panelBase, 0, fy, 0.14, 1.56, 0.07, 0.04, ZERO, false);
  for (const fx of [-0.76, 0.76])
    col.localBox(tankDark, panelBase, fx, 1.65, 0.14, 0.07, 2.12, 0.04, ZERO, false);
  for (let v = 0; v < 4; v++)
    col.localBox(tankDark, panelBase, 0.42, 0.78 + v * 0.13, 0.14, 0.52, 0.055, 0.03, ZERO, false);
  col.localBox(brass, panelBase, -0.42, 1.18, 0.14, 0.44, 0.16, 0.03, ZERO, false);
  col.localCyl(mats.dark, panelBase, 0.68, 0.35, 0.1, 0.045, 0.7, ZERO, false);
  for (const bx of [-0.68, 0.68]) for (const by of [0.72, 2.58])
    col.localBox(mats.metal, panelBase, bx, by, 0.16, 0.06, 0.06, 0.03, ZERO, false);
  const bigButton = sphere(glowMat(0xc45a4a, 0.55), gx + 2.36, 0.95, gz - 0.55, 0.14, 12, 9);
  bigButton.castShadow = false;
  g.add(bigButton);
  animated.push({ obj: bigButton, kind: 'blink', phase: 1.1 });
  valveWheel(col, mats, panelBase, -0.45, 0.95, 0.22, 0.26);
  // Rebuild 22: proud asymmetric hardware on the control face —
  // filter vessel, stepped housing, diagonal brace, header pipe.
  col.localCyl(std(0x9aa6b0, 0.42, 0.65), panelBase, 0.98, 1.72, 0.3, 0.15, 1.7, ZERO, false);
  for (const by of [1.2, 2.25])
    col.localBox(tankDark, panelBase, 0.98, by, 0.3, 0.34, 0.08, 0.34, ZERO, false);
  col.localBox(tankDark, panelBase, -0.62, 0.52, 0.24, 0.66, 0.55, 0.36, ZERO, false);
  col.localBox(brass, panelBase, -0.62, 0.52, 0.44, 0.4, 0.3, 0.05, ZERO, false);
  col.localCyl(copper, panelBase, 0, 2.92, 0.3, 0.055, 1.9, [0, 0, Math.PI / 2], false);
  // exhaust stacks with drifting steam, beacons on the dome rim
  const steamParts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }[] = [];
  for (const [ox, oz] of [[-0.9, -0.7], [0.85, 0.65]] as const) {
    col.cyl(tankDark, gx + ox, 4.55, gz + oz, 0.3, 1.5);
    col.cyl(copper, gx + ox, 5.05, gz + oz, 0.34, 0.16);
    col.cyl(mats.dark, gx + ox, 5.32, gz + oz, 0.38, 0.14);
    steamParts.push({ geo: UNIT_SPHERE, matrix: mat4(gx + ox, 5.75, gz + oz, ZERO, [0.55, 0.41, 0.55]) });
  }
  const steam = clusterMesh(steamParts, steamMat);
  g.add(steam);
  animated.push({ obj: steam, kind: 'bob', phase: 1.2, baseY: 0 });
  beacon(animated, col, g, gx - 1.85, 3.95, gz - 1.15, 0.4);
  beacon(animated, col, g, gx + 1.85, 3.95, gz + 1.15, 2.2);
  addCollider(colliders, gx, gz, 4.7, 4.7);
  shadows.push({ p: [gx, 0, gz], s: [3.3, 3.3, 1] });

  // --- Transformers: ribbed tanks, porcelain bushing stacks, busbar cables ---
  const transformer = (x: number, z: number, yaw: number, phase: number): void => {
    const base = baseMat(x, 0, z, yaw);
    col.localBox(mats.dark, base, 0, 0.18, 0, 1.85, 0.36, 1.35);
    col.localBox(tankMat, base, 0, 1.42, 0, 1.6, 2.15, 1.1);
    col.localBox(mats.metal, base, 0, 2.58, 0, 1.78, 0.16, 1.28);
    const ribs: Xf[] = [];
    for (let i = 0; i < 7; i++)
      ribs.push({ p: [-0.72 + i * 0.24, 1.42, 0.6], s: [0.11, 1.95, 0.16] });
    col.listLocal(UNIT_BOX, tankMat, base, ribs);
    // conservator drum on the lid
    col.localCyl(tankMat, base, 0, 2.95, -0.42, 0.3, 1.25, [0, 0, Math.PI / 2]);
    // three bushing stacks: stem + instanced porcelain sheds + brass terminal
    const sheds: Xf[] = [];
    for (const bx of [-0.52, 0, 0.52]) {
      col.localCyl(mats.dark, base, bx, 3.05, 0.28, 0.07, 0.95);
      for (let s = 0; s < 5; s++)
        sheds.push({ p: [bx, 2.72 + s * 0.17, 0.28], s: [0.17 - s * 0.016, 0.07, 0.17 - s * 0.016] });
      col.localSphere(brass, base, bx, 3.58, 0.28, [0.1, 0.1, 0.1]);
    }
    col.listLocal(UNIT_CYL, porcelain, base, sheds);
    col.localCyl(std(0xcac2b2, 0.5, 0.1), base, 0.55, 1.95, 0.7, 0.15, 0.06, [Math.PI / 2, 0, 0]);
    col.local(TRI_GEO, hazard, base, -0.5, 1.7, 0.7, [Math.PI / 2, 0, Math.PI]);
    for (const wx of [-0.62, 0.62])
      col.localCyl(mats.dark, base, wx, 0.22, 0.45, 0.22, 0.12, [0, 0, Math.PI / 2]);
    beacon(animated, col, g, x + Math.cos(yaw) * 0.72, 2.72, z - Math.sin(yaw) * 0.72, phase);
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    cable(col, copper, [
      [x + fx * 0.28, 3.6, z + fz * 0.28],
      [x - fx * 0.5, 4.7, z - fz * 0.5],
      [x - fx * 1.35, 5.35, z - fz * 1.35],
    ], 0.045);
    const sideFacing = Math.abs(fx) > 0.5;
    addCollider(colliders, x, z, sideFacing ? 1.45 : 1.95, sideFacing ? 1.95 : 1.45);
    shadows.push({ p: [x, 0, z], s: sideFacing ? [1.05, 1.35, 1] : [1.35, 1.05, 1] });
  };
  transformer(15.45, -8.6, -Math.PI / 2, 0.9);
  transformer(15.45, -2.8, -Math.PI / 2, 2.6);
  transformer(15.45, 0.9, -Math.PI / 2, 4.1);
  transformer(-15.45, 0.8, Math.PI / 2, 1.7);
  transformer(-12.6, 9.45, Math.PI, 3.3);
  transformer(12.6, 9.45, Math.PI, 5.0);

  // --- Copper inductor coil towers ---
  const LOOP_GEO = new THREE.TorusGeometry(0.56, 0.1, 8, 30);
  const coilTower = (x: number, z: number, phase: number): void => {
    col.cyl(mats.dark, x, 0.22, z, 0.72, 0.44);
    col.cyl(std(0x5d5346, 0.62, 0.4), x, 1.55, z, 0.34, 2.3);
    for (let i = 0; i < 5; i++) {
      if (i === 2) {
        const loop = torus(copper, x, 0.78 + i * 0.42, z, 0.56, 0.1);
        loop.rotation.x = Math.PI / 2;
        g.add(loop);
        animated.push({ obj: loop, kind: 'pulse', phase });
      } else {
        col.add(LOOP_GEO, copper, mat4(x, 0.78 + i * 0.42, z, [Math.PI / 2, 0, 0]));
      }
    }
    col.sphere(brass, x, 2.92, z, [0.16, 0.16, 0.16]);
    blinkLamp(animated, col, g, x + 0.6, 0.58, z + 0.34, accent, phase, 0.07);
    cable(col, copper, [[x, 2.95, z], [x + 0.8, 3.9, z - 0.6], [x + 1.4, 5.2, z - 1.1]], 0.04);
    addCollider(colliders, x, z, 1.35, 1.35);
    shadows.push({ p: [x, 0, z], s: [0.95, 0.95, 1] });
  };
  coilTower(7.6, -7.6, 0.5);
  coilTower(12.2, -4.9, 2.0);
  coilTower(-11.5, 6.2, 3.4);
  coilTower(11.0, 6.0, 4.8);

  // --- Open breaker cabinets (rebuild 25) ---
  // Was a 5x4 grid of equal switch boxes with glow toggles — toy
  // brickwork. Now one deep olive-charcoal carcass on a plinth,
  // recessed interior with three long breaker channels (only
  // grouped toggle levers break the surface), copper busbars, a
  // continuous louvre field and a gauge; the open door carries
  // louvre blades, a stencil band and a lever latch. Collider and
  // footprint unchanged.
  const cabinet = (x: number, z: number, yaw: number): void => {
    const base = baseMat(x, 0, z, yaw);
    const shell = std(0x4c564e, 0.62, 0.38);
    const field = std(0x232a27, 0.82, 0.28);
    const steel = std(0x8d979c, 0.45, 0.65);
    col.localBevelBox(std(0x2c332f, 0.78, 0.3), base, 0, 0.09, 0.02, 1.86, 0.18, 0.78);
    col.localBevelBox(shell, base, 0, 1.62, 0, 1.7, 2.9, 0.62);
    col.localBevelBox(shell, base, 0, 3.12, 0.08, 1.78, 0.1, 0.8, [0.34, 0, 0], false); // hood
    col.localBox(field, base, 0, 1.62, 0.3, 1.46, 2.62, 0.08, ZERO, false);            // recess
    col.localBox(steel, base, 0, 2.94, 0.34, 1.46, 0.025, 0.03, ZERO, false);          // top reveal
    // Gauge + stencil plate across the head of the recess.
    col.local(UNIT_CYL, steel, base, -0.44, 2.62, 0.36, [Math.PI / 2, 0, 0], [0.17, 0.06, 0.17], false);
    col.local(UNIT_CYL, std(0xcfc8b4, 0.62, 0.1), base, -0.44, 2.62, 0.4, [Math.PI / 2, 0, 0], [0.145, 0.03, 0.145], false);
    col.localBox(std(0x8a3a30, 0.55, 0.2), base, -0.4, 2.66, 0.42, 0.16, 0.02, 0.015, [0, 0, 0.7], false);
    col.localBox(std(0xb8b09a, 0.68, 0.08), base, 0.36, 2.66, 0.35, 0.62, 0.2, 0.025, ZERO, false);
    col.localBox(field, base, 0.36, 2.7, 0.37, 0.48, 0.035, 0.012, ZERO, false);
    col.localBox(std(0x8f7434, 0.66, 0.2), base, 0.36, 2.58, 0.37, 0.62, 0.045, 0.012, ZERO, false);
    // Three recessed breaker channels with grouped levers.
    for (let row = 0; row < 3; row++) {
      const cy = 2.14 - row * 0.52;
      col.localBox(std(0x171d1b, 0.85, 0.25), base, 0, cy, 0.35, 1.34, 0.34, 0.05, ZERO, false);
      col.localBox(steel, base, 0, cy + 0.18, 0.38, 1.34, 0.022, 0.035, ZERO, false);
      col.localBox(copper, base, 0, cy - 0.24, 0.36, 1.3, 0.035, 0.03, ZERO, false);   // busbar
      const groups = [[3, -0.58], [2, -0.08], [4, 0.3]] as const;
      let gi = 0;
      for (const [count, at] of groups) {
        if ((gi + row) % 3 === 2) {
          col.localBevelBox(std(0x39423e, 0.7, 0.35), base, at + 0.12, cy, 0.38,
            0.3, 0.28, 0.04, ZERO, false);                                             // blank cover
        } else {
          for (let i = 0; i < count; i++) {
            const lu = at + i * 0.11;
            const on = rand() > 0.35;
            col.localBox(std(0x22282a, 0.6, 0.3), base, lu, cy, 0.42,
              0.04, 0.2, 0.08, [on ? -0.34 : 0.34, 0, 0], false);                      // lever
            col.localBox(steel, base, lu, cy + (on ? 0.11 : -0.11), 0.46,
              0.05, 0.05, 0.035, ZERO, false);                                         // lever tip
            col.localBox(on ? glow : hazard, base, lu, cy + 0.14, 0.39,
              0.055, 0.016, 0.02, ZERO, false);                                        // flush indicator
          }
        }
        gi++;
      }
    }
    // Louvre field at the foot of the recess.
    col.localBox(std(0x171d1b, 0.85, 0.25), base, 0, 0.52, 0.35, 1.34, 0.42, 0.05, ZERO, false);
    for (let i = 0; i < 3; i++)
      col.localBox(i === 0 ? steel : std(0x4c5652, 0.6, 0.45), base, 0,
        0.66 - i * 0.14, 0.39, 1.22, 0.08, 0.02, [0.72, 0, 0], false);
    col.localBox(glow, base, 0, 2.98, 0.36, 1.3, 0.035, 0.03, ZERO, false);            // head light strip
    // Open door: chamfered leaf, inner louvres, stencil band, latch.
    const doorBase = base.clone()
      .multiply(new THREE.Matrix4().makeTranslation(-0.85, 0, 0.32))
      .multiply(new THREE.Matrix4().makeRotationY(-1.05));
    col.localBevelBox(shell, doorBase, 0.85, 1.62, 0, 1.7, 2.9, 0.09);
    col.localBox(field, doorBase, 0.85, 1.62, 0.055, 1.44, 2.6, 0.03, ZERO, false);
    for (let i = 0; i < 4; i++)
      col.localBox(i === 0 ? steel : std(0x4c5652, 0.6, 0.45), doorBase, 0.85,
        2.5 - i * 0.24, 0.09, 1.24, 0.13, 0.02, [0.72, 0, 0], false);
    col.localBox(hazard, doorBase, 0.85, 1.28, 0.08, 1.3, 0.09, 0.025, ZERO, false);
    col.localBox(std(0xb8b09a, 0.68, 0.08), doorBase, 0.85, 0.92, 0.08, 0.7, 0.16, 0.025, ZERO, false);
    for (const hy of [0.72, 2.52])                                                      // hinge barrels
      col.local(UNIT_CYL, steel, doorBase, 0.02, hy, 0.02, ZERO, [0.045, 0.44, 0.045], false);
    col.localBevelBox(steel, doorBase, 1.56, 1.62, 0.09, 0.09, 0.52, 0.05, ZERO, false); // latch escutcheon
    col.local(UNIT_CYL, steel, doorBase, 1.56, 1.68, 0.16, [0, 0, Math.PI / 2], [0.026, 0.3, 0.026], false);
    cable(col, mats.dark, [[x, 0.35, z], [x + Math.sin(yaw) * 1.1, 0.12, z + Math.cos(yaw) * 1.1],
      [x + Math.sin(yaw) * 2.2, 0.09, z + Math.cos(yaw) * 2.2]], 0.07);
    const sideFacing = Math.abs(Math.sin(yaw)) > 0.5;
    addCollider(colliders, x, z, sideFacing ? 0.95 : 1.9, sideFacing ? 1.9 : 0.95);
    shadows.push({ p: [x, 0, z], s: sideFacing ? [0.85, 1.3, 1] : [1.3, 0.85, 1] });
  };
  cabinet(-15.95, -1.6, Math.PI / 2);
  cabinet(15.95, 8.4, -Math.PI / 2);

  // --- Catwalk along the north-west wall with an east-descending stair ---
  const deckY = 2.28;
  const grating: Xf[] = [];
  for (let z = 5.0; z <= 9.8; z += low ? 0.68 : 0.42)
    grating.push({ p: [-15.25, deckY, z], s: [1.7, 0.09, 0.2] });
  col.list(UNIT_BOX, mats.metal, grating);
  col.box(mats.dark, -15.25, deckY - 0.16, 7.4, 1.8, 0.14, 5.1);
  for (const cz of [5.3, 7.4, 9.5]) {
    col.cyl(mats.metal, -15.95, deckY / 2, cz, 0.09, deckY);
    col.cyl(mats.metal, -14.6, deckY / 2, cz, 0.09, deckY);
    addCollider(colliders, -14.6, cz, 0.35, 0.35);
  }
  const posts: Xf[] = [];
  for (let z = 5.0; z <= 9.8; z += 0.95) posts.push({ p: [-14.48, deckY + 0.52, z], s: [0.04, 1.05, 0.04] });
  col.list(UNIT_CYL, mats.metal, posts, false);
  for (const ry of [deckY + 1.04, deckY + 0.58])
    col.cyl(mats.metal, -14.48, ry, 7.4, 0.04, 5.0, [Math.PI / 2, 0, 0], false);
  col.cyl(glowMat(accent, 0.2), -14.48, deckY + 0.98, 7.4, 0.018, 5.0, [Math.PI / 2, 0, 0], false);
  const steps: Xf[] = [];
  for (let i = 0; i < 8; i++)
    steps.push({ p: [-14.15 + i * 0.36, deckY - 0.28 - i * 0.27, 5.3], s: [0.42, 0.09, 1.45] });
  col.list(UNIT_BOX, mats.metal, steps);
  col.box(mats.dark, -12.9, 1.05, 4.62, 3.4, 0.4, 0.12, [0, 0, -0.65]);
  col.cyl(mats.metal, -12.9, 2.15, 4.62, 0.04, 3.5, [0, 0, Math.PI / 2 - 0.65], false);
  addCollider(colliders, -13.0, 5.3, 2.9, 1.55);
  shadows.push({ p: [-15.25, 0, 7.4], s: [1.15, 2.9, 1] });
  beacon(animated, col, g, -14.6, deckY + 1.15, 9.6, 1.2);

  // --- Ceiling cable trays with sagging runs, wall busbars ---
  const rungs: Xf[] = [];
  for (const side of [-1, 1]) {
    for (const rx of [7.9, 9.1]) col.box(mats.metal, side * rx, 5.48, -3.2, 0.09, 0.16, 12.6, ZERO, false);
    for (let z = -9.3; z <= 3.0; z += low ? 1.35 : 0.82)
      rungs.push({ p: [side * 8.5, 5.44, z], s: [1.3, 0.05, 0.14] });
    for (let c = 0; c < 3; c++)
      cable(col, c === 1 ? copper : mats.dark, [
        [side * (8.1 + c * 0.4), 5.66, -9.4],
        [side * (8.1 + c * 0.4), 5.48, -5.5],
        [side * (8.1 + c * 0.4), 5.66, -1.5],
        [side * (8.1 + c * 0.4), 5.5, 2.8],
      ], 0.045);
    for (let i = 0; i < 3; i++)
      col.cyl(i === 1 ? copper : mats.metal, side * 16.55, 4.85 - i * 0.34, -3.5, 0.07, 13.5,
        [Math.PI / 2, 0, 0], false);
    const insulators: Xf[] = [];
    for (let z = -9; z <= 2.5; z += 2.3) for (let i = 0; i < 3; i++)
      insulators.push({ p: [side * 16.72, 4.85 - i * 0.34, z], e: [0, 0, Math.PI / 2], s: [0.13, 0.3, 0.13] });
    col.list(UNIT_CYL, porcelain, insulators, false);
  }
  col.list(UNIT_BOX, mats.dark, rungs, false);

  // --- Floor cable trenches + thick wall cables + charge flow conduit ---
  floorChannel(col, mats, gx + 2.5, gz, -2.2, gz);
  floorChannel(col, mats, -6.0, gz + 2.4, -6.0, 1.15);
  floorChannel(col, mats, 14.5, -2.8, 11.0, -2.8);
  floorChannel(col, mats, 11.0, -2.8, 11.0, 0.75);
  floorChannel(col, mats, -6.0, 7.0, -2.7, 9.25, 0.45);
  floorChannel(col, mats, 6.0, 7.0, 2.7, 9.25, 0.45);
  for (const side of [-1, 1]) {
    cable(col, mats.dark, [
      [side * 16.45, 0.32, -9.6], [side * 16.2, 0.16, -5.5],
      [side * 16.45, 0.34, -1.5], [side * 16.2, 0.16, 2.6],
    ], 0.09);
    cable(col, copper, [
      [side * 16.3, 0.55, -9.6], [side * 16.05, 0.38, -5.5],
      [side * 16.3, 0.56, -1.5], [side * 16.05, 0.38, 2.6],
    ], 0.05);
    col.cyl(mats.glass, side * 8, 3.7, -10.62, 0.14, 12.5, [0, 0, Math.PI / 2], false);
    const charges = clusterMesh([0, 1, 2].map(i => ({
      geo: UNIT_SPHERE,
      matrix: mat4(side * (4.5 + i * 3.4), 3.7, -10.62, ZERO, [0.08, 0.08, 0.08]),
    })), glow);
    g.add(charges);
    animated.push({ obj: charges, kind: 'flow', phase: side, baseY: 0 });
  }

  // --- Damaged junction spitting controlled sparks (east wing) ---
  const jx = 12.6, jz = -6.9;
  col.box(mats.dark, jx, 0.75, jz, 0.85, 1.5, 0.7);
  col.box(hazard, jx, 1.28, jz + 0.37, 0.7, 0.24, 0.04, ZERO, false);
  cable(col, mats.dark, [[jx, 1.5, jz], [jx + 0.7, 2.3, jz - 0.5], [jx + 1.5, 3.4, jz - 1.0]], 0.06);
  cable(col, copper, [[jx + 0.2, 1.45, jz + 0.2], [jx + 0.85, 1.9, jz + 0.55], [jx + 0.75, 1.25, jz + 0.95]], 0.035);
  const scorch = mesh(UNIT_CIRCLE,
    new THREE.MeshBasicMaterial({ color: 0x3a332c, transparent: true, opacity: 0.42, depthWrite: false }),
    jx + 0.4, 0.025, jz + 0.5, 0.85, 0.85, 1);
  scorch.rotation.x = -Math.PI / 2; scorch.castShadow = false;
  g.add(scorch);
  const sparkGeo = mergeParts([0, 1, 2].map(b => ({
    geo: UNIT_BOX, color: 0xe8c98e,
    matrix: mat4(0, 0, 0, [b * 1.1, b * 0.7, b * Math.PI / 3], [0.34, 0.03, 0.03]),
  })));
  const sparkMat = new THREE.MeshStandardMaterial({
    vertexColors: true, emissive: 0xe8c98e, emissiveIntensity: 0.5, roughness: 0.4 });
  for (let i = 0; i < (low ? 2 : 4); i++) {
    const spark = new THREE.Mesh(sparkGeo, sparkMat);
    spark.position.set(jx + 0.75 + (rand() - 0.5) * 0.3, 1.3 + rand() * 0.5, jz + 0.9 + (rand() - 0.5) * 0.3);
    spark.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    spark.castShadow = false;
    g.add(spark);
    animated.push({ obj: spark, kind: 'blink', phase: i * 1.9 });
  }
  addCollider(colliders, jx, jz, 1.0, 0.85);
  shadows.push({ p: [jx, 0, jz], s: [0.75, 0.65, 1] });

  // Practical light fixtures matched to the point-light rig: caged
  // bulkheads on the partition and south wall, pendants over both wings.
  // The room reads lit by its own fittings, not by invisible fill.
  const lampLens = glowMat(0xe2c9a2, 0.34);
  const bulkhead = (x: number, y: number, z: number, yaw: number): void => {
    const base = baseMat(x, y, z, yaw);
    col.localBox(tankDark, base, 0, 0, 0, 0.52, 0.34, 0.16, ZERO, false);
    col.localBox(lampLens, base, 0, 0, 0.09, 0.42, 0.24, 0.04, ZERO, false);
    for (const bx of [-0.14, 0, 0.14])
      col.localBox(tankDark, base, bx, 0, 0.12, 0.035, 0.3, 0.03, ZERO, false);
    col.localBox(tankDark, base, 0, 0.24, 0.05, 0.6, 0.08, 0.3, [0.35, 0, 0], false);
  };
  for (const face of [-1, 1]) for (const z of [-8.5, -3.5, 1.5])
    bulkhead(face * 0.34, 4.35, z, face > 0 ? Math.PI / 2 : -Math.PI / 2);
  for (const x of [-12, -4, 4, 12]) bulkhead(x, 4.35, -10.9, 0);
  for (const [px, pz] of [[-8.5, -4.5], [11, -4], [-12, 7], [12, 7]] as const) {
    col.cyl(mats.dark, px, 5.55, pz, 0.03, 0.85, ZERO, false);
    col.cone(tankDark, px, 5.02, pz, 0.52, 0.42, [Math.PI, 0, 0], false);
    col.cyl(lampLens, px, 4.88, pz, 0.3, 0.04, ZERO, false);
  }
  // Frequency mural on both partition faces: framed panel, bar graph and
  // a stepped waveform, all instanced dim inlay.
  for (const face of [-1, 1]) {
    const base = baseMat(face * 0.3, 0, -3.5, face > 0 ? Math.PI / 2 : -Math.PI / 2);
    col.localBox(tankDark, base, 0, 1.72, 0, 4.6, 1.9, 0.09, ZERO, false);
    col.localBox(std(0x55636e, 0.7, 0.3), base, 0, 1.72, 0.05, 4.35, 1.66, 0.04, ZERO, false);
    for (let i = 0; i < 9; i++) {
      const h = 0.35 + Math.abs(Math.sin(i * 1.35)) * 0.95;
      col.localBox(i % 3 === 0 ? copper : glowMat(accent, 0.26), base,
        -1.85 + i * 0.34, 1.05 + h / 2, 0.09, 0.2, h, 0.03, ZERO, false);
    }
    for (let i = 0; i < 7; i++)
      col.localBox(glowMat(0xe2c184, 0.3), base, 0.95 + i * 0.19,
        1.95 + Math.sin(i * 1.1) * 0.34, 0.09, 0.22, 0.06, 0.03, [0, 0, Math.cos(i * 1.1) * 0.8], false);
    col.localBox(glowMat(accent, 0.28), base, 0, 2.52, 0.09, 4.1, 0.06, 0.03, ZERO, false);
  }

  // Busbar landmark on the north wall of each wing: open octagonal
  // frame with three horizontal copper busbars on porcelain insulators,
  // so the east wing (no generator) still has a chapter silhouette.
  for (const side of [-1, 1]) {
    const bx = side * 8.5, by = 2.68, bz = 3.66; // crown clears the wing plate
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + Math.PI / 8;
      col.box(tankDark, bx + Math.cos(a) * 1.52, by + Math.sin(a) * 1.52, bz,
        1.28, 0.24, 0.3, [0, 0, a + Math.PI / 2]);
    }
    for (const oy of [-0.72, 0, 0.72]) {
      col.cyl(copper, bx, by + oy, bz - 0.12, 0.07, 2.7, [0, 0, Math.PI / 2], false);
      for (const ox of [-1.05, 1.05])
        col.cyl(porcelain, bx + ox, by + oy, bz + 0.02, 0.13, 0.3, [Math.PI / 2, 0, 0], false);
    }
    col.cyl(brass, bx, by, bz - 0.2, 0.3, 0.18, [Math.PI / 2, 0, 0]);
    col.cyl(glowMat(accent, 0.3), bx, by, bz - 0.32, 0.12, 0.06, [Math.PI / 2, 0, 0], false);
    col.box(tankDark, bx, by - 1.86, bz, 2.4, 0.22, 0.32, ZERO, false);
  }
  // Bolt signs hug the side walls: at x=+-8 they crossed the sightline
  // to the partition chapter plate and cropped it at the hero angle.
  hangingSign(col, mats, accent, -13.4, 4.35, -4.6, Math.PI / 2, 'bolt');
  hangingSign(col, mats, accent, 13.4, 4.35, -4.6, -Math.PI / 2, 'bolt');
  hangingSign(col, mats, accent, 11.5, 4.35, 6.4, Math.PI, 'bolt');

  // Rebuild 22 Power landmark: three copper busbar conductors on
  // porcelain insulator posts running from the generator crown east
  // to the partition, with sagging jumpers — the chapter silhouette
  // overhead, distinct from Cryo ribs / Architect gyro / Freedom arch.
  for (const dz of [-0.85, 0, 0.85]) {
    cable(col, copper, [[gx + 1.2, 4.55, gz + dz], [-4.6, 4.32, gz + dz],
      [-2.2, 4.5, gz + dz], [-0.55, 4.38, gz + dz]], 0.05);
    cable(col, mats.dark, [[gx + 1.2, 4.38, gz + dz], [-4.6, 4.16, gz + dz],
      [-0.55, 4.22, gz + dz]], 0.028);
  }
  for (const px of [-5.9, -3.4, -1.1]) {
    col.cyl(tankDark, px, 2.2, gz, 0.09, 4.4, ZERO, false);
    col.box(tankDark, px, 0.16, gz, 0.62, 0.32, 0.62, ZERO, false);
    col.box(tankDark, px, 4.42, gz, 0.16, 0.14, 2.3, ZERO, false);
    for (const dz of [-0.85, 0, 0.85]) {
      col.cyl(porcelain, px, 4.62, gz + dz, 0.11, 0.3, ZERO, false);
      col.sphere(brass, px, 4.82, gz + dz, [0.09, 0.09, 0.09], ZERO, false);
    }
    addCollider(colliders, px, gz, 0.45, 0.45);
    shadows.push({ p: [px, 0, gz], s: [0.55, 0.55, 1] });
  }
  // Generator side manifold: horizontal pressure tank + pipework on
  // the south face, breaking the plain drum silhouette.
  col.cyl(tankMat, gx, 1.05, gz - 2.55, 0.52, 3.1, [0, 0, Math.PI / 2]);
  for (const ox of [-1.25, 0, 1.25])
    col.add(UNIT_TORUS, copper, mat4(gx + ox, 1.05, gz - 2.55, [0, Math.PI / 2, 0], [0.55, 0.55, 1.6]), false);
  for (const ox of [-0.9, 0.9]) {
    col.segment(copper, [gx + ox, 1.5, gz - 2.45], [gx + ox, 2.6, gz - 2.05], 0.07, false);
    col.cyl(brass, gx + ox, 1.62, gz - 2.38, 0.11, 0.18, ZERO, false);
  }
  addCollider(colliders, gx, gz - 2.55, 3.4, 1.1);

  addShadows(col, shadows);
  col.build(g);
  return { group: g, colliders, animated };
}

// ---------------------------------------------------------------------------
// V — ARCHITECT: anchored ECHO server column with gyro rings, crescent server
// wall, caged data columns, anchored hologram displays, the Architect's
// station and a memory archive. Emissive budget is deliberately low
// (glowSoft 0.5 / glowDim 0.34 for long runs and LED fields)
// so holograms stay translucent and nothing burns out under bloom.
// ---------------------------------------------------------------------------
export function buildArchitectSet(mats: MaterialSet, accent: number, quality: string): ChapterSet {
  const g = new THREE.Group(), colliders: Collider[] = [], animated: AnimatedItem[] = [];
  const col = new Collector();
  const low = quality === 'low', rand = rng(5501);
  const coreMat = std(0x55626e, 0.42, 0.62, accent, 0.04);
  const monoMat = std(0x5f6b76, 0.48, 0.6);
  const monoBase = std(0x49545e, 0.58, 0.5);
  const glowSoft = glowMat(accent, 0.4);
  const glowDim = glowMat(accent, 0.22);
  const holoMat = new THREE.MeshStandardMaterial({
    color: accent, emissive: accent, emissiveIntensity: 0.22,
    transparent: true, opacity: 0.14, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false,
  });
  // Merged hologram frames: one vertex-coloured mesh per display.
  const holoFrameMat = new THREE.MeshStandardMaterial({
    vertexColors: true, emissive: accent, emissiveIntensity: 0.13, roughness: 0.4, metalness: 0.1,
  });
  const shadows: Xf[] = [];

  // --- ECHO core: a vertical mechanical column, NOT a ball. Stacked
  // server drums with cooling fins and service panels, a recessed
  // aperture slit, twin gyro rings on bearing housings, and a mast
  // tying it to the ceiling halo. It is anchored to the dais (collider
  // below), slim enough that the elevator sign stack west of the jamb
  // and both server crescents stay readable around it. All static
  // fittings merge into ONE vertex-coloured mesh; glow parts merge into
  // one cluster; only the two gyro rings animate individually.
  const core = new THREE.Group();
  core.position.set(0, 0, 7.7);
  const graphite = 0x626e78, gunmetal = 0x74808c, paleMetal = 0x9aa6b0; // rebuild22: core reads in shade
  const darkWell = 0x2e363e, bronze = 0x8a6f4c;
  const parts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [];
  const glowParts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }[] = [];
  const add = (geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: number) =>
    parts.push({ geo, matrix, color });
  // Plinth + tapered socket housing + bolt ring
  add(UNIT_OCT, mat4(0, 0.14, 0, ZERO, [1.18, 0.28, 1.18]), graphite);
  add(UNIT_OCT, mat4(0, 0.36, 0, ZERO, [0.98, 0.18, 0.98]), gunmetal);
  add(cylGeo(0.68, 0.88, 0.62, 20), mat4(0, 0.76, 0), gunmetal);
  add(torusGeo(0.8, 0.05), mat4(0, 0.48, 0, [Math.PI / 2, 0, 0]), bronze);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    add(UNIT_CYL, mat4(Math.cos(a) * 1.0, 0.32, Math.sin(a) * 1.0, ZERO, [0.05, 0.1, 0.05]), paleMetal);
  }
  // Three server drums separated by recessed drive rings. Each drum:
  // finned shell, front service panel (south), side conduit pipes.
  const drums: [number, number][] = [[1.62, 0.64], [2.78, 0.6], [3.92, 0.54]]; // centreY, radius
  drums.forEach(([cy, r], di) => {
    add(cylGeo(r, r, 0.92, 24), mat4(0, cy, 0), di === 1 ? gunmetal : graphite);
    add(cylGeo(r * 0.82, r * 0.82, 0.2, 20), mat4(0, cy + 0.56, 0), darkWell);
    add(torusGeo(r * 0.9, 0.035), mat4(0, cy + 0.47, 0, [Math.PI / 2, 0, 0]), paleMetal);
    glowParts.push({ geo: torusGeo(r * 0.84, 0.022),
      matrix: mat4(0, cy + 0.56, 0, [Math.PI / 2, 0, 0]) });
    const finCount = low ? 10 : 16;
    for (let i = 0; i < finCount; i++) {
      const a = i / finCount * Math.PI * 2;
      if (Math.cos(a) < -0.86) continue; // keep the south panel clear
      add(UNIT_BOX, mat4(Math.sin(a) * (r + 0.045), cy, Math.cos(a) * (r + 0.045),
        [0, a, 0], [0.07, 0.8, 0.09]), di === 1 ? paleMetal : gunmetal);
    }
    // Front service panel: recessed well, vent slots, LED column
    add(UNIT_BOX, mat4(0, cy, -r - 0.015, ZERO, [0.62, 0.72, 0.07]), darkWell);
    add(UNIT_BOX, mat4(0, cy + 0.4, -r - 0.03, ZERO, [0.7, 0.07, 0.09]), paleMetal);
    add(UNIT_BOX, mat4(0, cy - 0.4, -r - 0.03, ZERO, [0.7, 0.07, 0.09]), paleMetal);
    for (let v = 0; v < 4; v++)
      add(UNIT_BOX, mat4(-0.16, cy - 0.24 + v * 0.15, -r - 0.06, [0.5, 0, 0], [0.3, 0.055, 0.03]), paleMetal);
    for (let v = 0; v < 3; v++)
      glowParts.push({ geo: UNIT_BOX,
        matrix: mat4(0.2, cy + 0.22 - v * 0.2, -r - 0.06, ZERO, [0.09, 0.09, 0.03]) });
    for (const sgn of [-1, 1]) {
      add(UNIT_CYL, mat4(sgn * (r + 0.1), cy, 0.18, ZERO, [0.045, 0.95, 0.045]), bronze);
      add(UNIT_CYL, mat4(sgn * (r + 0.1), cy + 0.3, 0.18, ZERO, [0.07, 0.09, 0.07]), graphite);
    }
  });
  // Aperture brow on the middle drum: recessed slit + sensor lenses in
  // machined barrels. It watches; it is not a face.
  add(UNIT_BOX, mat4(0, 3.18, -0.62, [0.3, 0, 0], [0.86, 0.2, 0.16]), paleMetal);
  add(UNIT_BOX, mat4(0, 2.98, -0.66, ZERO, [0.78, 0.16, 0.1]), darkWell);
  glowParts.push({ geo: UNIT_BOX, matrix: mat4(0, 2.98, -0.72, ZERO, [0.62, 0.045, 0.03]) });
  for (const lx of [-0.28, 0, 0.28]) {
    add(UNIT_CYL, mat4(lx, 2.72, -0.64, [Math.PI / 2, 0, 0], [0.085, 0.12, 0.085]), graphite);
    glowParts.push({ geo: UNIT_CYL,
      matrix: mat4(lx, 2.72, -0.71, [Math.PI / 2, 0, 0], [0.04, 0.03, 0.04]) });
  }
  // Gyro bearing housings + horizontal drive shafts at mid height
  for (const sgn of [-1, 1]) {
    add(UNIT_CYL, mat4(sgn * 0.82, 3.35, 0, [0, 0, Math.PI / 2], [0.2, 0.5, 0.2]), gunmetal);
    add(UNIT_CYL, mat4(sgn * 1.08, 3.35, 0, [0, 0, Math.PI / 2], [0.13, 0.14, 0.13]), bronze);
    add(UNIT_BOX, mat4(sgn * 0.62, 3.02, 0, [0, 0, sgn * 0.6], [0.09, 0.62, 0.2]), graphite);
  }
  // Crown: tapered cap, sensor dome (small, machined), mast to halo
  add(cylGeo(0.3, 0.52, 0.42, 20), mat4(0, 4.68, 0), gunmetal);
  add(torusGeo(0.42, 0.04), mat4(0, 4.5, 0, [Math.PI / 2, 0, 0]), bronze);
  add(UNIT_SPHERE, mat4(0, 4.98, 0, ZERO, [0.24, 0.18, 0.24]), paleMetal);
  glowParts.push({ geo: UNIT_CYL, matrix: mat4(0, 4.98, -0.2, [Math.PI / 2, 0, 0], [0.05, 0.04, 0.05]) });
  add(UNIT_CYL, mat4(0, 5.42, 0, ZERO, [0.055, 0.72, 0.055]), graphite);
  add(UNIT_CYL, mat4(0, 5.78, 0, ZERO, [0.16, 0.14, 0.16]), gunmetal);
  const columnMesh = new THREE.Mesh(mergeParts(parts),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.64 }));
  columnMesh.castShadow = true; columnMesh.receiveShadow = true;
  core.add(columnMesh);
  const coreGlow = clusterMesh(glowParts, glowMat(0xdca468, 0.42));
  core.add(coreGlow);
  animated.push({ obj: coreGlow, kind: 'pulse', phase: 1.6, baseScale: [1, 1, 1] });
  // Gyro rings: thick machined rings with bearing blocks merged in, so
  // the nodes rotate WITH the ring instead of floating beside it.
  const gyro = (r: number, tube: number, tilt: V3, tone: number, phase: number) => {
    const ringParts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      { geo: torusGeo(r, tube), matrix: mat4(0, 0, 0), color: tone },
    ];
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + 0.4;
      ringParts.push({ geo: UNIT_CYL, color: bronze,
        matrix: mat4(Math.cos(a) * r, Math.sin(a) * r, 0, [Math.PI / 2, 0, 0], [0.09, 0.16, 0.09]) });
      ringParts.push({ geo: UNIT_BOX, color: graphite,
        matrix: mat4(Math.cos(a) * r, Math.sin(a) * r, 0, [0, 0, a], [0.16, 0.1, 0.12]) });
    }
    const ring = new THREE.Mesh(mergeParts(ringParts),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.7 }));
    ring.position.set(0, 3.35, 0);
    ring.rotation.set(tilt[0], tilt[1], tilt[2]);
    ring.castShadow = true;
    core.add(ring);
    animated.push({ obj: ring, kind: 'spin', phase });
  };
  gyro(1.22, 0.042, [0.42, 0.15, 0], 0x8d9aa6, 0);
  gyro(1.44, 0.032, [-0.3, 0.85, 0.35], 0x74808c, 1.3); // rebuild22: slimmer, lighter rings
  g.add(core);
  addCollider(colliders, 0, 7.7, 1.9, 1.9);
  shadows.push({ p: [0, 0, 7.7], s: [1.5, 1.5, 1] });
  for (const [cx, cz] of [[-3.6, 5.4], [3.6, 5.4], [-3.6, 9.9], [3.6, 9.9]] as const)
    cable(col, mats.dark, [[cx * 0.14, 5.55, 7.7 + (cz - 7.7) * 0.14], [cx * 0.7, 5.72, cz], [cx, 6.0, cz]], 0.04);
  cable(col, glowDim, [[0.24, 5.3, 7.55], [0.55, 5.62, 7.5], [0.4, 6.0, 7.45]], 0.022);
  // Rebuild 22 asymmetric service arm: articulated boom from the
  // core's east bearing down to a floor docking cradle — the chapter
  // landmark is anchored machinery, not a symmetric gyro toy.
  col.segment(mats.metal, [0.95, 3.35, 7.7], [2.35, 2.55, 6.55], 0.085, false);
  col.segment(mats.dark, [2.35, 2.55, 6.55], [3.05, 1.25, 6.05], 0.065, false);
  col.sphere(std(0x8a6f4c, 0.48, 0.65), 2.35, 2.55, 6.55, [0.17, 0.17, 0.17], ZERO, false);
  col.sphere(mats.metal, 0.95, 3.35, 7.7, [0.15, 0.15, 0.15], ZERO, false);
  col.box(monoBase, 3.15, 0.42, 5.95, 0.85, 0.84, 0.85);
  col.box(mats.metal, 3.15, 0.9, 5.95, 0.95, 0.1, 0.95, ZERO, false);
  col.box(glowDim, 3.15, 0.62, 5.5, 0.4, 0.08, 0.04, ZERO, false);
  cable(col, mats.dark, [[2.35, 2.4, 6.7], [2.9, 1.5, 6.35], [3.15, 0.95, 6.1]], 0.032);
  addCollider(colliders, 3.15, 5.95, 1.0, 1.0);
  shadows.push({ p: [3.15, 0, 5.95], s: [0.85, 0.85, 1] });
  // Floor data trench from dais to archive/station (flat, walkable)
  for (const side of [-1, 1]) {
    const x1 = side * 2.2, z1 = 8.6, x2 = side * 11.6, z2 = 9.2;
    const len = Math.hypot(x2 - x1, z2 - z1), yaw = Math.atan2(x2 - x1, z2 - z1);
    col.box(monoBase, (x1 + x2) / 2, 0.032, (z1 + z2) / 2, 0.66, 0.05, len, [0, yaw, 0], false);
    col.box(glowDim, (x1 + x2) / 2, 0.065, (z1 + z2) / 2, 0.12, 0.03, len, [0, yaw, 0], false);
    for (let i = 0; i < 8; i++) {
      const f = (i + 0.5) / 8;
      col.box(mats.metal, x1 + (x2 - x1) * f, 0.06, z1 + (z2 - z1) * f,
        0.56, 0.035, 0.3, [0, yaw, 0], false);
    }
  }
  // Floor conduit runs from the plinth to the dais ring
  for (const sgn of [-1, 1])
    cable(col, mats.dark, [[sgn * 0.9, 0.12, 7.7], [sgn * 1.9, 0.07, 7.7], [sgn * 3.0, 0.06, 7.7]], 0.05);

  // --- Circular dais pattern under the core (flat, walkable) ---
  for (const [r, m] of [[2.2, mats.metal], [3.1, glowDim], [4.0, mats.metal]] as const)
    col.add(UNIT_TORUS, m, mat4(0, 0.05, 7.7, [Math.PI / 2, 0, 0], [r, r, 1.1]), false);
  // Elliptical floor ring tying the server crescent together.
  col.add(UNIT_TORUS, std(0x66727d, 0.55, 0.5),
    mat4(0, 0.04, 7.7, [Math.PI / 2, 0, 0], [10.2, 3.06, 0.9]), false);
  const glyphs: Xf[] = [], spokes: Xf[] = [];
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2;
    glyphs.push({
      p: [Math.cos(a) * 3.55, 0.06, 7.7 + Math.sin(a) * 3.55],
      e: [0, -a, 0], s: [0.1, 0.045, 0.34 + (i % 3) * 0.14],
    });
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.2;
    spokes.push({ p: [Math.cos(a) * 2.65, 0.045, 7.7 + Math.sin(a) * 2.65], e: [0, -a + Math.PI / 2, 0], s: [0.09, 0.04, 0.95] });
  }
  col.list(UNIT_BOX, glowDim, glyphs, false);
  col.list(UNIT_BOX, mats.metal, spokes, false);

  // --- Crescent server wall embracing the core (instanced monolith parts) ---
  const angles = [40, 15, -10, -35, -60, 140, 165, 190, 215, 240];
  for (const deg of angles) {
    const a = deg * Math.PI / 180;
    const x = Math.cos(a) * 11.0, z = 7.7 + Math.sin(a) * 3.1;
    const yaw = Math.atan2(0 - x, 7.7 - z);
    const base = baseMat(x, 0, z, yaw);
    col.local(UNIT_BOX, monoBase, base, 0, 0.22, 0, ZERO, [1.6, 0.44, 1.1]);
    col.local(UNIT_BOX, std(0x707c87, 0.55, 0.45), base, 0, 0.48, 0, ZERO, [1.48, 0.1, 1.0], false);
    col.local(UNIT_BOX, monoMat, base, 0, 2.45, 0, ZERO, [1.35, 4.05, 0.85]);
    col.local(UNIT_BOX, mats.metal, base, 0, 4.62, -0.05, [0.28, 0, 0], [1.45, 0.34, 1.0]);
    col.local(UNIT_BOX, glowDim, base, 0, 4.95, -0.28, [0.28, 0, 0], [0.16, 0.5, 0.08], false);
    // Recessed dark front cavity with a proud frame, heatsink fins and a
    // glass data strip: the monolith face is machinery with depth, not
    // a light-grey slab (the old front plate was the flattest surface
    // in the chapter at hero distance).
    col.local(UNIT_BOX, std(0x2e363e, 0.82, 0.3), base, 0, 2.5, 0.42, ZERO, [1.02, 3.55, 0.06], false);
    for (const fy of [0.72, 4.28])
      col.local(UNIT_BOX, mats.metal, base, 0, fy, 0.46, ZERO, [1.14, 0.09, 0.1], false);
    for (let v = 0; v < 5; v++)
      col.local(UNIT_BOX, std(0x707c87, 0.55, 0.45), base, -0.38 + v * 0.13, 1.55, 0.48, ZERO, [0.06, 1.5, 0.09], false);
    for (let v = 0; v < 5; v++) // angled vent blades upper bay
      col.local(UNIT_BOX, monoBase, base, -0.3, 3.05 + v * 0.2, 0.48, [0.55, 0, 0], [0.42, 0.07, 0.035], false);
    col.local(UNIT_BOX, monoBase, base, 0.34, 3.6, 0.48, ZERO, [0.26, 0.62, 0.08], false);
    col.local(UNIT_BOX, glowDim, base, 0.34, 3.6, 0.53, ZERO, [0.1, 0.44, 0.03], false);
    col.local(UNIT_BOX, mats.glass, base, 0.3, 1.85, 0.47, ZERO, [0.3, 2.2, 0.04], false);
    col.local(UNIT_BOX, glowDim, base, 0.3, 1.85, 0.5, ZERO, [0.05, 2.05, 0.03], false);
    for (const sx of [-0.6, 0.6]) {
      col.local(UNIT_BOX, mats.metal, base, sx, 2.45, 0.44, ZERO, [0.09, 3.7, 0.12], false);
      col.local(UNIT_BOX, monoBase, base, sx * 1.12, 2.45, 0, ZERO, [0.07, 3.6, 0.8], false);
    }
    const ledRows = low ? 4 : 6;
    for (let row = 0; row < ledRows; row++) for (const lx of [-0.48, 0.48])
      col.local(UNIT_BOX, (row + (lx > 0 ? 1 : 0)) % 4 === 0 ? glowDim : std(0x7d8892, 0.55, 0.4),
        base, lx, 0.85 + row * (3.3 / ledRows), 0.5, ZERO, [0.2, 0.09, 0.04], false);
    addCollider(colliders, x, z, 1.55, 1.55);
    shadows.push({ p: [x, 0, z], s: [1.1, 1.1, 1] });
    cable(col, mats.dark, [[x, 4.85, z], [x * 0.82, 5.6, 7.7 + (z - 7.7) * 0.82], [x * 0.55, 5.95, 7.7 + (z - 7.7) * 0.55]], 0.035);
  }

  // --- Caged data columns in the south wings ---
  const colRings: Xf[] = [];
  for (const side of [-1, 1]) for (const z of [-7.6, -3.6, 0.4]) {
    const x = side * 4.3;
    col.cyl(monoBase, x, 0.24, z, 0.58, 0.48);
    col.cyl(mats.glass, x, 2.85, z, 0.44, 4.7, ZERO, false);
    col.cyl(glowDim, x, 2.85, z, 0.055, 4.55, ZERO, false);
    for (const [ox, oz] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]] as const)
      col.cyl(mats.metal, x + ox, 2.85, z + oz, 0.025, 4.7, ZERO, false);
    for (let i = 0; i < 6; i++) colRings.push({ p: [x, 0.85 + i * 0.8, z] });
    col.cyl(monoMat, x, 5.38, z, 0.56, 0.34);
    col.add(RING_GEO, glowDim, mat4(x, 5.74, z, [Math.PI / 2, 0, 0], [0.7, 0.7, 0.7]), false);
    addCollider(colliders, x, z, 1.0, 1.0);
    shadows.push({ p: [x, 0, z], s: [0.8, 0.8, 1] });
  }
  col.list(RING_GEO, mats.metal, colRings.map(t => ({ p: t.p, e: [Math.PI / 2, 0, 0] as V3 })));

  // --- Anchored hologram displays: projector stands in the collector;
  // all four sheets merge into one cluster and all frames/bars into one
  // vertex-coloured mesh (8 draws -> 2), bobbing together.
  const holoSheets: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }[] = [];
  const holoFrames: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [];
  const panelAt = (x: number, z: number, yaw: number, phase: number): void => {
    col.cyl(monoBase, x, 0.05, z, 0.5, 0.1);
    col.cyl(mats.metal, x, 0.9, z, 0.05, 1.7);
    col.box(monoBase, x, 1.78, z, 0.5, 0.16, 0.34, [0, yaw, 0]);
    col.box(glowDim, x, 1.88, z, 0.3, 0.04, 0.2, [0, yaw, 0], false);
    addCollider(colliders, x, z, 0.6, 0.6);
    const base = baseMat(x, 2.65, z, yaw);
    holoSheets.push({ geo: UNIT_PLANE,
      matrix: base.clone().multiply(mat4(0, 0, 0, ZERO, [2.5, 1.55, 1])) });
    const local: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      { geo: UNIT_BOX, matrix: mat4(0, 0.8, 0, ZERO, [2.56, 0.05, 0.04]), color: accent },
      { geo: UNIT_BOX, matrix: mat4(0, -0.8, 0, ZERO, [2.56, 0.05, 0.04]), color: accent },
      { geo: UNIT_BOX, matrix: mat4(-1.27, 0, 0, ZERO, [0.05, 1.62, 0.04]), color: accent },
      { geo: UNIT_BOX, matrix: mat4(1.27, 0, 0, ZERO, [0.05, 1.62, 0.04]), color: accent },
    ];
    for (let i = 0; i < 6; i++) {
      const h = 0.25 + ((i * 37 + Math.floor(phase * 10)) % 5) * 0.16;
      local.push({ geo: UNIT_BOX, matrix: mat4(-0.95 + i * 0.34, -0.62 + h / 2, 0.03, ZERO, [0.2, h, 0.03]), color: accent });
    }
    local.push({ geo: new THREE.TorusGeometry(0.3, 0.03, 7, 24, Math.PI * 1.5),
      matrix: mat4(0.82, 0.38, 0.03), color: accent });
    for (const part of local)
      holoFrames.push({ ...part, matrix: base.clone().multiply(part.matrix) });
  };
  panelAt(-9, -6.2, 0.55, 0.4);
  panelAt(9, -6.2, -0.55, 1.8);
  panelAt(-9, 1.3, 0.4, 3.1);
  panelAt(9, 1.3, -0.4, 4.4);
  const holoGroup = new THREE.Group();
  holoGroup.add(clusterMesh(holoSheets, holoMat));
  const holoFrameMesh = new THREE.Mesh(mergeParts(holoFrames), holoFrameMat);
  holoFrameMesh.castShadow = false;
  holoGroup.add(holoFrameMesh);
  g.add(holoGroup);
  animated.push({ obj: holoGroup, kind: 'bob', phase: 1.4, baseY: 0 });

  // (Suspended memory shards removed: floating diamonds read as toys and
  // crossed the hero sightline to the core; the crescent + columns carry
  // the chapter silhouette without them.)

  // --- Architect's station: high-back chair, arc desk, floating screens ---
  const stationBase = baseMat(12.9, 0, 8.7, Math.atan2(0 - 12.9, 7.7 - 8.7));
  col.localCyl(mats.dark, stationBase, 0, 0.3, -0.35, 0.62, 0.6);
  col.localBox(monoMat, stationBase, 0, 0.82, -0.35, 0.95, 0.22, 0.9);
  col.localBox(monoMat, stationBase, 0, 2.05, -0.85, 1.05, 2.5, 0.22, [0.1, 0, 0]);
  for (let i = 0; i < 4; i++)
    col.localBox(monoBase, stationBase, 0, 1.25 + i * 0.55, -0.72 - i * 0.055, 0.82, 0.14, 0.06, [0.1, 0, 0], false);
  col.localBox(std(0x8a6f4c, 0.48, 0.65), stationBase, 0, 3.28, -0.98, 1.1, 0.09, 0.14, [0.1, 0, 0], false);
  col.local(new THREE.TorusGeometry(0.55, 0.05, 8, 28, Math.PI), glowDim, stationBase, 0, 3.05, -0.92, ZERO, ONE, false);
  col.localBox(glowDim, stationBase, 0, 2.5, -0.72, 0.14, 1.5, 0.05, ZERO, false);
  for (const s of [-1, 1]) {
    col.localBox(mats.metal, stationBase, s * 0.62, 1.22, -0.3, 0.16, 0.1, 0.85);
    col.localCyl(mats.dark, stationBase, s * 0.62, 0.95, -0.05, 0.05, 0.5);
  }
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.42;
    col.localBox(mats.dark, stationBase, Math.sin(a) * 1.55, 1.02, Math.cos(a) * 1.55 - 0.35, 0.72, 0.1, 0.55, [0, a, 0]);
    col.localCyl(mats.metal, stationBase, Math.sin(a) * 1.55, 0.5, Math.cos(a) * 1.55 - 0.35, 0.045, 1.0);
  }
  col.localBox(glowDim, stationBase, 0, 1.1, 1.18, 0.85, 0.04, 0.34, ZERO, false);
  const station = new THREE.Group();
  station.position.set(12.9, 0, 8.7);
  station.rotation.y = Math.atan2(0 - 12.9, 7.7 - 8.7);
  // Three station screens merge into one sheet cluster + one frame mesh.
  const stationSheets: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }[] = [];
  const stationFrames: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [];
  for (const s of [-1, 0, 1]) {
    const base = baseMat(s * 1.25, 1.95, 1.05 - Math.abs(s) * 0.35, -s * 0.45);
    stationSheets.push({ geo: UNIT_PLANE,
      matrix: base.clone().multiply(mat4(0, 0, 0, [0, Math.PI, 0], [1.05, 0.72, 1])) });
    const local: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      { geo: UNIT_BOX, matrix: mat4(0, 0.38, 0, ZERO, [1.1, 0.04, 0.03]), color: accent },
      { geo: UNIT_BOX, matrix: mat4(0, -0.38, 0, ZERO, [1.1, 0.04, 0.03]), color: accent },
    ];
    for (let r = 0; r < 3; r++)
      local.push({ geo: UNIT_BOX, matrix: mat4(-0.18 + r * 0.1, 0.18 - r * 0.2, -0.02, ZERO, [0.62 - r * 0.14, 0.06, 0.02]), color: accent });
    for (const part of local)
      stationFrames.push({ ...part, matrix: base.clone().multiply(part.matrix) });
  }
  station.add(clusterMesh(stationSheets, holoMat));
  const stationFrameMesh = new THREE.Mesh(mergeParts(stationFrames), holoFrameMat);
  stationFrameMesh.castShadow = false;
  station.add(stationFrameMesh);
  animated.push({ obj: station, kind: 'bob', phase: 2, baseY: 0 });
  g.add(station);
  addCollider(colliders, 12.9, 8.7, 2.5, 2.1);
  shadows.push({ p: [12.9, 0, 8.7], s: [1.7, 1.45, 1] });

  // --- Memory archive shelves (north-west) with glowing memory cubes ---
  const archiveBase = baseMat(-13.2, 0, 9.35, Math.PI);
  col.localBox(monoMat, archiveBase, 0, 1.7, 0, 2.9, 3.4, 0.55);
  col.localBox(std(0x2e363e, 0.82, 0.3), archiveBase, 0, 1.7, 0.26, 2.62, 3.1, 0.08);
  for (const sx of [-1.42, 1.42])
    col.localBox(mats.metal, archiveBase, sx, 1.7, 0.3, 0.12, 3.45, 0.14, ZERO, false);
  col.localBox(mats.metal, archiveBase, 0, 3.44, 0.3, 2.96, 0.12, 0.16, ZERO, false);
  col.localBox(glowDim, archiveBase, 0, 3.3, 0.34, 2.5, 0.04, 0.05, ZERO, false);
  for (let s = 0; s < 4; s++) {
    col.localBox(mats.metal, archiveBase, 0, 0.45 + s * 0.82, 0.34, 2.6, 0.06, 0.34);
    col.localBox(std(0x8a6f4c, 0.48, 0.65), archiveBase, 0, 0.45 + s * 0.82, 0.52, 2.6, 0.045, 0.04, ZERO, false);
  }
  const cubes: Xf[] = [], cubesDim: Xf[] = [];
  for (let s = 0; s < 4; s++) for (let i = 0; i < 7; i++) {
    const t: Xf = {
      p: [-1.08 + i * 0.36, 0.68 + s * 0.82, 0.36],
      e: [0, (rand() - 0.5) * 0.4, 0], s: [0.24, 0.34 + rand() * 0.14, 0.24],
    };
    ((s * 7 + i) % 3 === 0 ? cubesDim : cubes).push(t);
  }
  col.listLocal(UNIT_BOX, std(0x66727d, 0.5, 0.4, accent, 0.16), archiveBase, cubes, false);
  col.listLocal(UNIT_BOX, std(0x55626e, 0.55, 0.4, accent, 0.09), archiveBase, cubesDim, false);
  col.local(new THREE.TorusGeometry(1.45, 0.05, 8, 40, Math.PI), glowDim, archiveBase, 0, 3.42, 0.1, ZERO, ONE, false);
  addCollider(colliders, -13.2, 9.35, 3.0, 1.0);
  shadows.push({ p: [-13.2, 0, 9.35], s: [1.8, 0.8, 1] });

  // --- South floor rings, ceiling halo, data-flow conduit, eye signs ---
  const ticks: Xf[] = [];
  for (const side of [-1, 1]) {
    for (const [r, m] of [[3.35, mats.metal], [2.45, glowDim]] as const)
      col.add(UNIT_TORUS, m, mat4(side * 8.5, 0.045, -3.5, [Math.PI / 2, 0, 0], [r, r, 1.2]), false);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2;
      ticks.push({
        p: [side * 8.5 + Math.cos(a) * 2.9, 0.05, -3.5 + Math.sin(a) * 2.9],
        e: [0, -a, 0], s: [0.09, 0.04, 0.3],
      });
    }
    col.cyl(mats.glass, side * 8, 4.25, -10.62, 0.13, 12.5, [0, 0, Math.PI / 2], false);
    const packets = clusterMesh([0, 1, 2].map(i => ({
      geo: UNIT_BOX, matrix: mat4(side * (4.5 + i * 3.4), 4.25, -10.62, ZERO, [0.3, 0.16, 0.16]),
    })), glowDim);
    g.add(packets);
    animated.push({ obj: packets, kind: 'flow', phase: side, baseY: 0 });
  }
  col.list(UNIT_BOX, glowDim, ticks, false);
  col.add(UNIT_TORUS, mats.metal, mat4(0, 5.88, 7.7, [Math.PI / 2, 0, 0], [3.25, 3.25, 1.8]), false);
  const haloGlow = torus(glowDim, 0, 5.8, 7.7, 3.25, 0.025);
  haloGlow.rotation.x = Math.PI / 2; haloGlow.castShadow = false;
  g.add(haloGlow);
  animated.push({ obj: haloGlow, kind: 'pulse', phase: 2.2 });
  hangingSign(col, mats, accent, -12, 4.35, 2.2, Math.PI, 'eye');
  hangingSign(col, mats, accent, 12, 4.35, 2.2, Math.PI, 'eye');

  addShadows(col, shadows);
  col.build(g);
  return { group: g, colliders, animated };
}

// ---------------------------------------------------------------------------
// VI — FREEDOM: dawn-gate arch framing a lit backdrop and the elevator,
// twin staircases climbing toward it, snapped colonnade, rubble, trees
// splitting the floor and a skylight slot. No floating cones, banners,
// sun rays, halos or clouds: light comes from the backdrop, the roof slot
// and a floor light-spill, so the gate reads as one clear landmark.
// ---------------------------------------------------------------------------
export function buildFreedomSet(mats: MaterialSet, accent: number, quality: string): ChapterSet {
  const g = new THREE.Group(), colliders: Collider[] = [], animated: AnimatedItem[] = [];
  const col = new Collector();
  const low = quality === 'low', rand = rng(6607);
  // Cast concrete + machined steel, NOT warm brown stone: the old
  // all-brown palette made the gate read as a flat wooden bridge
  // against the orange backdrop. Cool concrete segments, dark steel
  // cladding/reveal and bronze only as a thin engineered accent;
  // dawn warmth comes from the sky and light spill, not the structure.
  // Rebuild 17 audit: the arch crushed to a black band that swallowed
  // the frame (front faces turn away from the dawn key light). Palette
  // lifted a full step and every structural material carries a faint
  // warm/cool emissive lift, so concrete and steel segments stay
  // readable in shade without crossing the bloom budget.
  // Rebuild 21: cold worn steel + cold cast concrete, NO emissive
  // lift. Rebuild 20's warm stone/clad (0x6b655a/0x7a7264) snapped
  // through std()'s colour grid to pinkish brown and, under the
  // warm gate point, the whole arch read dark brown against a pale
  // dawn. Every tone below sits ON the snap grid with blue > red,
  // so hue survives: blue-grey steel/concrete against saturated
  // amber is the contrast. Bronze survives only as thin pinstripe.
  const stone = std(0x505860, 0.92, 0.05);
  const stoneDark = std(0x303840, 0.92, 0.06);
  const steel = std(0x607080, 0.38, 0.8);
  const steelDark = std(0x384050, 0.48, 0.72);
  const bronze = std(0x706040, 0.5, 0.68);
  const bronzeDark = std(0x484030, 0.56, 0.7);
  const iron = std(0x202830, 0.52, 0.78);
  // Worn bright steel: polished edges/rails/bolts that catch the
  // cold fill and the dawn rim — the arch's light-catching outline.
  const wornLight = std(0x90a0b0, 0.3, 0.9);
  const cladLight = std(0x8090a0, 0.52, 0.58);
  const cladSteel = std(0x485868, 0.36, 0.84);
  const trunkMat = std(0x403830, 0.96, 0);
  // Vertex-coloured clones for the arch bands / service insets so
  // kit's baked wear + panel tones render (base bright, multiplies).
  const vcClone = (m: THREE.MeshStandardMaterial, env = 0.65) => {
    const c = m.clone(); c.vertexColors = true; c.envMapIntensity = env; return c;
  };
  const archStone = vcClone(std(0x8898a8, 0.88, 0.08), 0.4);
  const archClad = vcClone(std(0x7c8fa2, 0.34, 0.86), 0.75);
  const archSoffit = vcClone(std(0x5c6c7c, 0.46, 0.74), 0.6);
  const archPatch = vcClone(std(0xa8b8c8, 0.5, 0.6), 0.6);
  const insetVC = vcClone(std(0x8fa2b2, 0.56, 0.52), 0.55);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x31443a, roughness: 0.96, flatShading: true });
  const glowDim = glowMat(accent, 0.22);
  const shadows: Xf[] = [];

  // --- Dawn backdrop: a real sunrise behind the gate, in DEPTH
  // layers, not one flat orange pane. Pale desaturated gradient sky
  // (edge falloff in gradientMesh), a small sun core inside three
  // halo shells, volumetric-feeling cloud masses (flattened spheres
  // with lit tops / dark bellies, never flat bars), then three
  // silhouette planes at different z: hazy far ridge, mid towers,
  // near dark ridge — plus a twin-tower + skybridge landmark framing
  // the sun so the gate axis has a destination, not just a glow.
  // Rebuild 19: deeper zenith and a narrower, hotter horizon band —
  // contrast carries the landmark, not a uniformly bright pane.
  // Rebuild 20: hottest band moved up to the actual sun height
  // (y 4.5 -> t~0.71; the old peak at t 0.43 left the sun sitting
  // in grey-green sky) with saturated amber and >1 gain.
  // Rebuild 21: saturated amber core, near-black foot, cold zenith.
  // The old cream waist (0xffc478 -> 0xe8c9a0 -> grey) was the pale
  // wash the audit flagged; saturation + corner falloff in
  // gradientMesh now carry a real sunrise gradient.
  // Rebuild 27 gradient: indigo zenith -> violet band -> magenta
  // shoulder -> saturated amber core at sun height -> ember foot.
  // More stops, tighter hot band: the sky itself carries depth
  // before any silhouette layer is laid over it.
  const backdrop = gradientMesh(14.6, 6.9, [
    [0, 0x0e0605], [0.14, 0x381408], [0.3, 0x8c2f0e], [0.44, 0xd85414],
    [0.56, 0xf07c1c], [0.64, 0xffa234], [0.7, 0xffc05a], [0.76, 0xe08a44],
    [0.84, 0x9c5c50], [0.91, 0x4c4c5e], [1, 0x222e42],
  ], 0.68, 1.38, 1.55, 0.59, true); // rebuild27: layered dawn gradient
  backdrop.position.set(0, 3.05, 10.98);
  backdrop.rotation.y = Math.PI;
  g.add(backdrop);
  // Sun (rebuild 24): soft radial-falloff glow cards, elliptical
  // and additive — NO flat UNIT_CIRCLE discs. The rebuild-23
  // nested constant-opacity circles read as a white sticker on
  // orange in every hero shot (audit). Core sits low over the
  // far ridge, strata cross it, falloff reaches zero at the rim.
  for (const [gw, gh, op, colr, z] of [
    [6.4, 4.2, 0.42, 0xff8428, 10.965], [3.6, 2.5, 0.5, 0xffa040, 10.955],
    [1.7, 1.25, 0.62, 0xffc478, 10.945], [0.78, 0.6, 0.72, 0xffe2b0, 10.94],
  ] as const) {
    const glow = mesh(UNIT_PLANE, softGlowMat(colr, op), 1.35, 4.32, z, gw, gh, 1);
    glow.rotation.y = Math.PI; glow.castShadow = false; glow.receiveShadow = false;
    g.add(glow);
  }
  // Horizon light pool: one wide soft ellipse, no hard-edged band.
  const horizonGlow = mesh(UNIT_PLANE, softGlowMat(0xff8428, 0.3), 0, 1.7, 10.96, 13.5, 2.6, 1);
  horizonGlow.rotation.y = Math.PI;
  horizonGlow.castShadow = false; horizonGlow.receiveShadow = false;
  g.add(horizonGlow);
  // Cloud masses: overlapping flattened ellipsoids, warm-lit top
  // shell over a darker belly, drifting at two depths.
  // Rebuild 19: clouds are long dark strata with a thin lit top
  // edge, asymmetric and low-opacity — the old puffy ellipsoids
  // read as cartoon clouds pasted on the sky.
  const cloudLit = new THREE.MeshBasicMaterial({ color: 0xc46a34, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false });
  const cloudDark = new THREE.MeshBasicMaterial({ color: 0x241c1a, transparent: true, opacity: 0.38, depthWrite: false });
  for (const [cx, cy, cw, z] of [
    [-4.6, 5.6, 4.6, 10.93], [4.9, 5.3, 3.6, 10.94], [-5.4, 4.55, 3.2, 10.92],
    [5.6, 4.05, 4.0, 10.93], [-3.1, 3.55, 4.4, 10.95], [3.4, 3.15, 3.0, 10.94],
    [-1.8, 5.95, 3.4, 10.94],
  ] as const) {
    col.sphere(cloudDark, cx, cy, z, [cw / 2, 0.085, 0.1], ZERO, false);
    col.sphere(cloudLit, cx - cw * 0.1, cy + 0.075, z - 0.01, [cw / 2.6, 0.045, 0.08], ZERO, false);
    col.sphere(cloudDark, cx + cw * 0.34, cy - 0.05, z, [cw / 3.6, 0.06, 0.08], ZERO, false);
  }
  // Dark strata crossing the sun itself (rebuild 23): breaks the
  // halo circle into a real sunrise behind cloud bands.
  for (const [cx, cy, cw, z] of [[1.3, 4.42, 3.4, 10.93], [1.5, 4.18, 2.6, 10.925]] as const) {
    col.sphere(cloudDark, cx, cy, z, [cw / 2, 0.07, 0.08], ZERO, false);
    col.sphere(cloudLit, cx - 0.2, cy + 0.06, z - 0.01, [cw / 3, 0.035, 0.06], ZERO, false);
  }
  col.sphere(cloudDark, 0.68, 3.06, 10.55, [0.85, 0.045, 0.05], ZERO, false);
  col.sphere(cloudDark, 0.6, 2.88, 10.55, [0.65, 0.035, 0.05], ZERO, false);
  // Haze bands between silhouette depths: aerial perspective, so the
  // layers separate by atmosphere instead of flat cut-out shapes.
  const hazeGlow = mesh(UNIT_PLANE, softGlowMat(0xe8a05c, 0.16), 0, 1.0, 10.945, 14.2, 2.2, 1);
  hazeGlow.rotation.y = Math.PI;
  hazeGlow.castShadow = false; hazeGlow.receiveShadow = false;
  g.add(hazeGlow);
  // Parallax skyline (rebuild 27): two extra depth planes between
  // the backdrop and the silhouette set — a hazy distant city row
  // and a great distant arch landmark echoing the gate (legs read
  // through the side glazing, crown behind the main arch), a sun
  // reflection column, near rooftop furniture at the frame edges
  // and a few birds. Layers separate by haze + value, so moving
  // sideways shifts them against each other like real distance.
  const skylineFar = std(0x68484a, 0.95, 0);
  const skylineMid = std(0x38282c, 0.95, 0);
  col.add(archBandGeo(2.95, 3.32, 0.07, Math.PI), skylineFar, mat4(0, 0.5, 10.955), false);
  col.add(ringGeo(3.3, 0.03, Math.PI), std(0x8c5c50, 0.9, 0), mat4(0, 0.5, 10.945), false);
  for (const [tx, th, tw] of [
    [-6.9, 1.7, 0.55], [-6.2, 2.3, 0.45], [-5.55, 1.35, 0.6], [-4.8, 2.0, 0.42],
    [-4.15, 1.15, 0.55], [-3.45, 1.8, 0.4], [-2.8, 1.05, 0.5], [2.85, 1.25, 0.48],
    [3.5, 1.95, 0.42], [4.2, 1.2, 0.58], [4.9, 2.2, 0.44], [5.6, 1.45, 0.6],
    [6.3, 2.45, 0.46], [7.0, 1.6, 0.55],
  ] as const) {
    col.add(taperedBoxGeo(tw * 0.78, tw, th, 0.3), skylineFar, mat4(tx, th / 2, 10.96), false);
    if (th > 1.9) col.cyl(skylineFar, tx, th + 0.22, 10.96, 0.016, 0.45, ZERO, false);
  }
  const hazeMid = mesh(UNIT_PLANE, softGlowMat(0xe89a58, 0.13), 0, 1.15, 10.935, 14.2, 2.5, 1);
  hazeMid.rotation.y = Math.PI; hazeMid.castShadow = false; hazeMid.receiveShadow = false;
  g.add(hazeMid);
  const sunColumn = mesh(UNIT_PLANE, softGlowMat(0xffa040, 0.17), 1.35, 2.1, 10.95, 0.95, 4.3, 1);
  sunColumn.rotation.y = Math.PI; sunColumn.castShadow = false; sunColumn.receiveShadow = false;
  g.add(sunColumn);
  // Rebuild 29 extra parallax depths: a mid city row (z 10.9)
  // between the hazy far row and the near silhouettes, with lit
  // windows and setback crowns, so sideways movement shears four
  // skyline layers against each other instead of two.
  for (const [tx, th, tw] of [
    [-6.55, 1.45, 0.62], [-5.15, 1.85, 0.5], [-3.8, 1.25, 0.58], [-2.45, 1.6, 0.46],
    [2.5, 1.35, 0.52], [3.85, 1.75, 0.48], [5.25, 1.2, 0.6], [6.6, 1.65, 0.54],
  ] as const) {
    col.add(taperedBoxGeo(tw * 0.8, tw, th, 0.32), skylineMid, mat4(tx, th / 2, 10.9), false);
    col.box(skylineMid, tx, th + 0.07, 10.9, tw * 0.72, 0.14, 0.12, ZERO, false);
    for (let wy = 0.35; wy < th - 0.15; wy += 0.34)
      if ((Math.round(tx * 10) + Math.round(wy * 10)) % 3 !== 1)
        col.box(glowMat(0xdca468, 0.34), tx + ((Math.round(wy * 7) % 2) - 0.5) * tw * 0.4,
          wy, 10.86, 0.07, 0.1, 0.03, ZERO, false);
  }
  // Near rooftop furniture at the frame edges (darkest, lowest):
  // water towers, a construction crane, parapet blocks.
  for (const side of [-1, 1]) {
    col.box(skylineMid, side * 6.55, 0.55, 10.84, 1.7, 1.1, 0.09, ZERO, false);
    col.cyl(skylineMid, side * 6.35, 1.42, 10.84, 0.3, 0.62, ZERO, false);
    col.cone(skylineMid, side * 6.35, 1.9, 10.84, 0.38, 0.36, ZERO, false);
    for (const lx of [-0.2, 0.2])
      col.segment(skylineMid, [side * 6.35 + lx, 1.12, 10.84],
        [side * 6.35 + lx * 1.5, 0.62, 10.84], 0.025, false);
  }
  col.box(skylineMid, -5.7, 1.65, 10.85, 0.09, 3.3, 0.09, ZERO, false);       // crane mast
  col.box(skylineMid, -4.85, 3.24, 10.85, 1.9, 0.07, 0.07, ZERO, false);       // jib
  col.segment(skylineMid, [-5.7, 3.55, 10.85], [-4.05, 3.26, 10.85], 0.014, false);
  col.segment(skylineMid, [-5.7, 3.55, 10.85], [-6.35, 3.26, 10.85], 0.014, false);
  col.segment(skylineMid, [-4.3, 3.22, 10.85], [-4.3, 2.45, 10.85], 0.012, false);
  col.box(skylineMid, -4.3, 2.32, 10.85, 0.3, 0.24, 0.08, ZERO, false);        // hanging load
  col.box(glowMat(0xdca468, 0.4), -5.7, 3.62, 10.83, 0.06, 0.06, 0.04, ZERO, false);
  // Birds: tiny dark chevrons at two depths, off the sun axis.
  const birdMat = std(0x1c1414, 0.95, 0);
  for (const [bx, by, bz, bs] of [
    [-3.4, 5.15, 10.9, 0.16], [-2.95, 5.32, 10.9, 0.12], [-3.85, 5.38, 10.92, 0.1],
    [4.6, 5.5, 10.91, 0.14], [5.05, 5.34, 10.9, 0.1], [2.9, 5.75, 10.93, 0.09],
  ] as const)
    for (const sgn of [-1, 1])
      col.box(birdMat, bx + sgn * bs * 0.5, by + bs * 0.18, bz, bs, 0.022, 0.02,
        [0, 0, sgn * 0.5], false);
  // Three silhouette depths. Far = hazy blue-grey, mid = warm grey,
  // near = near-black; each plane's shapes step down toward the axis.
  // Rebuild 20: silhouettes a full step darker for crisp contrast
  // against the hotter dawn (far ridge stays hazy, near is black).
  const silFar = std(0x504840, 0.95, 0);
  const silMid = std(0x201c1a, 0.95, 0);
  const silNear = std(0x100e0c, 0.95, 0);
  for (const side of [-1, 1]) {
    // far ridge (rebuild 30): irregular tapered peaks descending
    // to the axis, not three rotated slabs with straight edges.
    for (const [rx, rh, rw] of [[6.6, 1.65, 1.5], [5.2, 1.15, 1.25], [3.9, 0.8, 1.05]] as const)
      col.add(taperedBoxGeo(rw * 0.18, rw, rh, 0.12), silFar,
        mat4(side * rx, rh / 2 - 0.06, 10.96, [0, 0, side * 0.05]), false);
    // mid towers: tapered shafts with setback crowns + antenna masts
    col.add(taperedBoxGeo(0.5, 0.72, 3.6, 0.3), silMid, mat4(side * 6.1, 1.8, 10.92), false);
    col.box(silMid, side * 6.1, 3.72, 10.92, 0.62, 0.24, 0.12, ZERO, false);
    col.cyl(silMid, side * 6.1, 4.25, 10.92, 0.025, 0.85, ZERO, false);
    col.box(glowMat(0xdca468, 0.4), side * 6.1, 4.7, 10.9, 0.07, 0.07, 0.04, ZERO, false);
    col.add(taperedBoxGeo(0.38, 0.55, 2.7, 0.3), silMid, mat4(side * 5.0, 1.35, 10.92), false);
    col.box(silMid, side * 5.0, 2.82, 10.92, 0.48, 0.2, 0.12, ZERO, false);
    // lit windows on the mid towers, irregular rhythm
    for (let i = 0; i < 6; i++)
      if (i % 3 !== 1)
        col.box(glowMat(accent, 0.3), side * (5.94 + (i % 2) * 0.3), 0.9 + i * 0.48,
          10.87, 0.09, 0.13, 0.04, ZERO, false);
    // near ridge, darkest and lowest, in front of everything
    col.box(silNear, side * 4.9, 0.3, 10.86, 4.6, 0.85, 0.08, [0, 0, -side * 0.13], false);
    col.box(silNear, side * 6.7, 0.62, 10.86, 1.6, 1.5, 0.08, [0, 0, side * 0.08], false);
  }
  // Landmark: twin tapered pylons + skybridge silhouetted against
  // the sun, centred on the gate axis behind the elevator header.
  for (const side of [-1, 1]) {
    col.add(taperedBoxGeo(0.34, 0.6, 4.1, 0.35), silMid, mat4(side * 2.35, 2.05, 10.9), false);
    col.box(silMid, side * 2.35, 4.22, 10.9, 0.52, 0.24, 0.14, ZERO, false);
    col.cyl(silMid, side * 2.35, 4.62, 10.9, 0.02, 0.6, ZERO, false);
    col.box(glowMat(0xdca468, 0.42), side * 2.35, 4.95, 10.88, 0.06, 0.06, 0.04, ZERO, false);
    // suspension stays from pylon crown down to the bridge deck
    col.segment(silNear, [side * 2.35, 4.15, 10.9], [side * 0.7, 3.62, 10.9], 0.018, false);
    col.segment(silNear, [side * 2.35, 4.15, 10.9], [side * 1.5, 3.62, 10.9], 0.018, false);
  }
  col.box(silMid, 0, 3.58, 10.9, 5.3, 0.16, 0.14, ZERO, false);          // bridge deck
  col.box(silNear, 0, 3.42, 10.9, 5.3, 0.1, 0.12, ZERO, false);          // deck shadow girder
  col.box(glowMat(accent, 0.2), 0, 3.34, 10.87, 5.1, 0.03, 0.04, ZERO, false); // deck light line
  for (const side of [-1, 1])
    col.box(silNear, side * 2.72, 1.5, 10.9, 0.16, 3.0, 0.1, [0, 0, side * 0.16], false);
  // Dawn vista in the elevator door glazing (rebuild 24): soft
  // elliptical sun glow crossed by cloud strata, two mountain
  // ridges and a pine-tree skyline along the foot — the rebuild-23
  // stick towers/skybridge/stays + white circle read as a toy
  // diorama pasted on the door (audit). Layers sit just in front
  // of the glazing (z 10.54-10.57, door panel 10.58); when the
  // leaves slide open they read as the exterior beyond.
  for (const [gw, gh, op, colr, z] of [
    [3.1, 2.1, 0.42, 0xff9028, 10.568], [1.7, 1.2, 0.55, 0xffb050, 10.562],
    [0.68, 0.52, 0.66, 0xffe2b0, 10.558],
  ] as const) {
    const glow = mesh(UNIT_PLANE, softGlowMat(colr, op), 0.68, 3.0, z, gw, gh, 1);
    glow.rotation.y = Math.PI; glow.castShadow = false; glow.receiveShadow = false;
    g.add(glow);
  }
  for (const side of [-1, 1]) {
    // Far hazy ridge + nearer dark ridge, stepping down to the axis.
    col.box(silFar, side * 1.05, 1.52, 10.565, 1.9, 0.8, 0.03, [0, 0, -side * 0.17], false);
    col.box(silFar, side * 0.3, 1.36, 10.565, 1.1, 0.58, 0.03, [0, 0, side * 0.11], false);
    col.box(silMid, side * 1.15, 1.2, 10.555, 1.8, 0.66, 0.04, [0, 0, -side * 0.13], false);
    col.box(silNear, side * 0.95, 0.96, 10.545, 2.0, 0.5, 0.04, [0, 0, -side * 0.1], false);
  }
  // Pine skyline: cone canopies on trunks, varied heights, denser
  // at the leaf edges so the sun axis stays open.
  const pineX: [number, number][] = [
    [-1.58, 1.15], [-1.38, 0.88], [-1.18, 1.28], [-0.96, 0.8], [-0.74, 1.05],
    [-0.5, 0.72], [-0.28, 0.92], [0.02, 0.68], [0.3, 0.84], [1.08, 0.76],
    [1.28, 1.1], [1.48, 0.86], [1.62, 1.22],
  ];
  for (const [px, ph] of pineX) {
    // Rebuild 30 layered canopy: three offset smooth cones +
    // a warm rim cone shifted toward the sun, so the skyline is
    // foliage mass with a lit edge, not flat triangles on glass.
    col.cyl(silNear, px, 0.92 + ph * 0.18, 10.54, 0.016, ph * 0.36, ZERO, false);
    col.add(UNIT_CONE_HI, silNear, mat4(px, 0.92 + ph * 0.52, 10.54, ZERO,
      [ph * 0.19, ph * 0.72, ph * 0.1]), false);
    col.add(UNIT_CONE_HI, silNear, mat4(px + ph * 0.05, 0.92 + ph * 0.76, 10.535, ZERO,
      [ph * 0.14, ph * 0.6, ph * 0.08]), false);
    col.add(UNIT_CONE_HI, silNear, mat4(px - ph * 0.03, 0.92 + ph * 0.97, 10.53, ZERO,
      [ph * 0.09, ph * 0.44, ph * 0.06]), false);
    col.add(UNIT_CONE_HI, std(0x6e4028, 0.95, 0), mat4(px + ph * 0.09, 0.92 + ph * 0.8, 10.545, ZERO,
      [ph * 0.07, ph * 0.5, ph * 0.04]), false);
  }
  // Glazing depth system (rebuild 27): the side openings are a
  // real sandwich, not a flat grid over orange — rear amber-tinted
  // pane, deep mullions with rubber gaskets and worn front caps,
  // front cool pane, then diagonal reflection sheens, a warm dawn
  // bounce near the axis and a frost/dust band at the foot, all
  // at separate z so parallax separates glass from skyline.
  const glassFront = new THREE.MeshBasicMaterial({
    color: 0xa8c8d0, transparent: true, opacity: 0.09,
    depthWrite: false, side: THREE.DoubleSide });
  const glassRear = new THREE.MeshBasicMaterial({
    color: 0xd8a068, transparent: true, opacity: 0.06,
    depthWrite: false, side: THREE.DoubleSide });
  const reflectCool = softGlowMat(0xbcd8e0, 0.17);
  const reflectWarm = softGlowMat(0xffb060, 0.19);
  const frostMat = softGlowMat(0xd8e4e8, 0.12);
  // Mullion cast-shadow on glass (rebuild 28): translucent dark
  // strips offset from each bar - the frame throws a shadow INTO
  // the pane, so glass and mullion separate in depth. Additive
  // sheens alone read as stickers on a flat orange pane (audit).
  const glassShadow = new THREE.MeshBasicMaterial({
    color: 0x0a0e10, transparent: true, opacity: 0.2,
    depthWrite: false, side: THREE.DoubleSide });
  const gasketMat = std(0x181e20, 0.9, 0.05);
  for (const side of [-1, 1]) {
    // rear + front panes spanning the bay (mullions between them)
    col.plane(glassRear, side * 4.14, 2.75, 10.8, 3.34, 5.0, ZERO, false);
    col.plane(glassFront, side * 4.14, 2.75, 10.5, 3.34, 5.0, ZERO, false);
    // reflection sheens on the front pane: broad cool diagonals,
    // one narrow bright edge, warm bounce on the axis-side bay
    col.plane(reflectCool, side * 3.35, 3.7, 10.48, 0.85, 3.6, [0, 0, side * 0.42], false);
    col.plane(reflectCool, side * 4.75, 2.5, 10.48, 0.6, 3.1, [0, 0, side * 0.42], false);
    col.plane(reflectCool, side * 5.35, 4.15, 10.47, 0.2, 2.2, [0, 0, side * 0.42], false);
    col.plane(reflectWarm, side * 2.85, 2.1, 10.49, 0.95, 2.7, [0, 0, side * 0.3], false);
    col.plane(frostMat, side * 4.14, 0.62, 10.49, 3.25, 0.85, ZERO, false);
    col.plane(frostMat, side * 4.9, 1.7, 10.49, 0.34, 2.3, ZERO, false); // dust streak
    // mullion shadows cast into the pane + dawn gradient: warm
    // pool low toward the axis, cool sky wash at the crown
    for (const mx of [2.58, 4.14, 5.7])
      col.plane(glassShadow, side * mx - side * 0.17, 2.65, 10.52, 0.2, 5.0, ZERO, false);
    for (const y of [1.65, 2.95, 4.25])
      col.plane(glassShadow, side * 4.14, y - 0.16, 10.52, 3.25, 0.18, ZERO, false);
    col.plane(reflectWarm, side * 3.1, 1.05, 10.5, 1.7, 1.9, ZERO, false);
    col.plane(reflectCool, side * 4.5, 4.75, 10.5, 2.6, 1.1, ZERO, false);
    // deep mullions: body, gasket behind, worn cap in front, bolts
    for (const mx of [2.58, 4.14, 5.7]) {
      col.box(steelDark, side * mx, 2.65, 10.65, 0.11, 5.3, 0.34, ZERO, false);
      col.box(gasketMat, side * mx, 2.65, 10.84, 0.17, 5.3, 0.05, ZERO, false);
      col.box(cladLight, side * mx, 2.65, 10.45, 0.14, 5.3, 0.06, ZERO, false);
      col.box(bronzeDark, side * mx, 2.65, 10.41, 0.045, 5.3, 0.03, ZERO, false);
    }
    for (const y of [0.35, 1.65, 2.95, 4.25, 5.15]) {
      col.box(steelDark, side * 4.14, y, 10.65, 3.25, 0.1, 0.3, ZERO, false);
      col.box(gasketMat, side * 4.14, y, 10.82, 3.25, 0.15, 0.05, ZERO, false);
      col.box(cladLight, side * 4.14, y, 10.47, 3.25, 0.13, 0.06, ZERO, false);
      for (const mx of [2.58, 4.14, 5.7])
        col.add(boltGeo(0.03), wornLight, mat4(side * mx, y, 10.4, [0, Math.PI, 0]), false);
    }
    // Rebuild 29 near exterior layer: dark pine silhouettes just
    // outside the glass (z 10.72, between rear pane and skyline)
    // at the bay edges, condensation drips and frost creeping from
    // the lower corners - glass, trees and skyline separate.
    for (const [tx, th] of [[3.0, 1.5], [3.45, 1.05], [5.35, 1.35], [5.75, 0.95]] as const) {
      col.cyl(silNear, side * tx, th * 0.22, 10.72, 0.03, th * 0.44, ZERO, false);
      col.add(UNIT_CONE_HI, silNear, mat4(side * tx, th * 0.54, 10.72, ZERO,
        [th * 0.22, th * 0.78, th * 0.14]), false);
      col.add(UNIT_CONE_HI, silNear, mat4(side * tx + side * th * 0.05, th * 0.8, 10.71, ZERO,
        [th * 0.16, th * 0.64, th * 0.1]), false);
      col.add(UNIT_CONE_HI, silNear, mat4(side * tx - side * th * 0.03, th * 1.0, 10.7, ZERO,
        [th * 0.1, th * 0.46, th * 0.07]), false);
      col.add(UNIT_CONE_HI, std(0x6e4028, 0.95, 0),
        mat4(side * tx - side * th * 0.1, th * 0.84, 10.725, ZERO,
          [th * 0.08, th * 0.52, th * 0.05]), false);
    }
    for (const [dx, dy, dl] of [[3.3, 3.4, 1.6], [4.6, 2.9, 1.2], [5.5, 3.8, 1.9]] as const)
      col.plane(frostMat, side * dx, dy, 10.485, 0.045, dl, ZERO, false); // condensation drip
    col.plane(frostMat, side * 2.75, 0.85, 10.485, 0.55, 1.15, ZERO, false); // frost corner
    col.plane(frostMat, side * 5.55, 4.85, 10.485, 0.7, 0.6, ZERO, false);
    // brace cast-shadow into the pane, offset from the front chord
    col.plane(glassShadow, side * 4.02, 2.3, 10.52, 0.13, 3.5, [0, 0, side * 0.72], false);
    // paired diagonal braces at two depths (front + rear chord)
    col.box(steelDark, side * 4.14, 2.3, 10.6, 0.08, 3.6, 0.1, [0, 0, side * 0.72], false);
    col.box(steelDark, side * 4.14, 3.6, 10.6, 0.07, 2.9, 0.09, [0, 0, -side * 0.85], false);
    col.box(gasketMat, side * 4.14, 2.3, 10.78, 0.05, 3.6, 0.06, [0, 0, side * 0.72], false);
    col.box(gasketMat, side * 4.14, 3.6, 10.78, 0.045, 2.9, 0.06, [0, 0, -side * 0.85], false);
    // deep sill machinery under the glazing
    col.bevelBox(steelDark, side * 4.14, 0.52, 10.42, 3.1, 0.62, 0.42, ZERO, false);
    for (let i = 0; i < 5; i++)
      col.box(cladLight, side * (2.85 + i * 0.65), 0.52, 10.18, 0.34, 0.4, 0.06, ZERO, false);
    col.segment(steel, [side * 2.7, 0.9, 10.3], [side * 5.6, 0.9, 10.3], 0.04, false);
    // sill pipe clamps + valve wheel: services run under the glass
    for (const cx of [3.1, 4.14, 5.18])
      col.add(ringGeo(0.055, 0.016), iron, mat4(side * cx, 0.9, 10.3, [0, Math.PI / 2, 0]), false);
    col.cyl(bronzeDark, side * 4.14, 0.9, 10.16, 0.035, 0.24, [Math.PI / 2, 0, 0], false);
    col.add(RING_GEO, std(0x8a4a3e, 0.55, 0.45), mat4(side * 4.14, 0.9, 10.02, ZERO, [0.26, 0.26, 0.45]), false);
    for (let i = 0; i < 3; i++)
      col.box(std(0x8a4a3e, 0.55, 0.45), side * 4.14, 0.9, 10.02, 0.25, 0.028, 0.028,
        [0, 0, i * Math.PI / 3], false);
  }
  // Transom glazing over the elevator header: same sandwich in
  // miniature, so the dawn reads through built glass on axis too.
  col.plane(glassRear, 0, 5.48, 10.72, 3.7, 0.92, ZERO, false);
  col.plane(glassFront, 0, 5.48, 10.52, 3.7, 0.92, ZERO, false);
  col.plane(reflectCool, -0.7, 5.48, 10.5, 0.5, 1.15, [0, 0, 0.42], false);
  col.plane(reflectWarm, 0.85, 5.42, 10.51, 0.8, 0.8, [0, 0, 0.3], false);
  for (const mx of [-1.24, 0, 1.24]) {
    col.box(steelDark, mx, 5.48, 10.62, 0.09, 0.98, 0.26, ZERO, false);
    col.box(cladLight, mx, 5.48, 10.48, 0.12, 0.98, 0.05, ZERO, false);
  }
  col.box(steelDark, 0, 5.96, 10.62, 3.85, 0.1, 0.26, ZERO, false);
  col.box(cladLight, 0, 5.96, 10.48, 3.85, 0.13, 0.05, ZERO, false);
  for (const mx of [-1.24, 0, 1.24])
    col.plane(glassShadow, mx - 0.14, 5.48, 10.54, 0.16, 0.92, ZERO, false);
  col.plane(glassShadow, 0, 5.82, 10.54, 3.7, 0.2, ZERO, false);
  // Elevator door glazing depth (rebuild 28): the dawn leaves were
  // one flat orange pane with mullions drawn on (audit). A fixed
  // optical layer in front of the leaves - broad cool diagonal
  // reflection, narrow bright edge, warm dawn bounce pooling at
  // the foot, frost band, header shadow falling across the crown,
  // mullion cast-shadows offset into the glass, and a sun glint
  // streak on the sun axis - separates glass surface from vista
  // behind it. All transparent planes: when the leaves slide open
  // the layer reads as the portal glazing screen, vista beyond.
  col.plane(glassFront, 0, 2.5, 10.46, 3.5, 3.6, ZERO, false);
  col.plane(reflectCool, -0.75, 3.15, 10.44, 0.95, 3.1, [0, 0, 0.42], false);
  col.plane(reflectCool, 0.55, 2.35, 10.44, 0.55, 2.7, [0, 0, 0.42], false);
  col.plane(reflectCool, 1.18, 3.5, 10.43, 0.16, 2.0, [0, 0, 0.42], false);
  col.plane(reflectWarm, 0.68, 1.35, 10.45, 1.9, 1.7, ZERO, false);
  col.plane(reflectWarm, 0.68, 2.95, 10.43, 0.34, 1.5, [0, 0, 0.18], false); // sun glint
  col.plane(frostMat, 0, 0.98, 10.45, 3.4, 0.62, ZERO, false);
  col.plane(glassShadow, 0, 4.18, 10.47, 3.5, 0.42, ZERO, false);          // header shadow
  for (const mx of [-1.34, -0.67, 0, 0.67, 1.34])
    col.plane(glassShadow, mx - 0.11, 2.5, 10.47, 0.13, 3.3, ZERO, false);  // mullion shadows
  for (const y of [1.4, 3.6])
    col.plane(glassShadow, 0, y - 0.12, 10.47, 3.4, 0.15, ZERO, false);     // rail shadows
  col.plane(reflectCool, 0, 2.5, 10.42, 0.07, 3.4, ZERO, false);            // meeting-stile edge light
  // Dawn god-rays (rebuild 30): three soft additive wedges
  // slanting from the sun through the arch into the hall, so
  // the light has volume between glass and relic. Very low
  // opacity, depthWrite off - atmosphere, not geometry.
  for (const [rx, ry, rz, rw, rl, op] of [
    [0.9, 3.1, 9.4, 1.5, 5.2, 0.1], [-0.7, 2.7, 9.0, 1.0, 4.6, 0.07],
    [2.2, 2.9, 9.2, 0.8, 4.2, 0.06],
  ] as const) {
    const ray = mesh(UNIT_PLANE, softGlowMat(0xffa050, op), rx, ry, rz, rw, rl, 1);
    ray.rotation.set(0.62, 0, 0.18);
    ray.castShadow = false; ray.receiveShadow = false;
    g.add(ray);
  }
  // Stepped deep reveal framing the whole dawn window: three nested
  // frames stepping toward the viewer (concrete -> steel -> bronze
  // pinstripe), each throwing its own shadow line.
  for (const [inset, z, mat, t] of [
    [0, 10.82, stoneDark, 0.44], [0.34, 10.68, steel, 0.2], [0.56, 10.56, bronze, 0.07],
  ] as const) {
    for (const side of [-1, 1])
      col.box(mat, side * (7.05 - inset), 2.95, z, t, 5.9 - inset * 1.4, 0.34, ZERO, false);
    col.box(mat, 0, 5.92 - inset * 0.7, z, 14.5 - inset * 2, t, 0.34, ZERO, false);
  }
  col.box(stoneDark, 0, 0.14, 10.72, 14.5, 0.28, 0.62, ZERO, false);
  col.box(steel, 0, 0.32, 10.6, 14.2, 0.08, 0.3, ZERO, false);

  // --- Gate pylons: cast-concrete shafts with steel cladding panels,
  // counterweight machinery on the outer face and a service inset on
  // the inner face. Same footprint/collider as before.
  for (const side of [-1, 1]) {
    const px = side * 4.7, pz = 10.05;
    col.bevelBox(stoneDark, px, 0.18, pz, 1.55, 0.36, 1.4);
    col.box(steel, px, 0.4, pz, 1.42, 0.09, 1.28, ZERO, false);
    col.bevelBox(stone, px, 0.58, pz, 1.32, 0.3, 1.2);
    // Tapered concrete shaft; front face carries three stacked steel
    // cladding plates with real seams and corner bolts, so the pylon
    // reads as engineered structure, not a plain stone post.
    col.add(taperedBoxGeo(0.92, 1.12, 3.55, 0.88), stone, mat4(px, 2.5, pz));
    // Rebuild 19: cladding is one dark steel family with a single
    // weathered concrete plate per pylon (mirrored heights), thin
    // dark-bronze seams and a conduit riser — no checkerboard plates.
    for (let i = 0; i < 3; i++) {
      const y = 1.35 + i * 1.12;
      const worn = i === (side > 0 ? 0 : 2);
      col.bevelBox(worn ? cladLight : cladSteel, px, y, pz - 0.5, 0.78, 1.0, 0.09, ZERO, false);
      col.box(bronzeDark, px, y - 0.56, pz - 0.52, 0.82, 0.028, 0.05, ZERO, false);
      for (const bx of [-0.3, 0.3]) for (const by of [-0.4, 0.4])
        col.add(boltGeo(0.028), wornLight, mat4(px + bx, y + by, pz - 0.56, [0, Math.PI, 0]), false);
      if (worn) // rain streak bleeding from the plate seam
        col.box(iron, px + side * 0.18, y - 0.72, pz - 0.53, 0.07, 0.34, 0.02, ZERO, false);
    }
    col.segment(steel, [px - side * 0.48, 0.5, pz - 0.42], [px - side * 0.48, 4.3, pz - 0.42], 0.04, false);
    col.segment(iron, [px - side * 0.4, 0.5, pz - 0.46], [px - side * 0.4, 3.6, pz - 0.46], 0.026, false);
    col.bevelBox(steelDark, px - side * 0.48, 2.1, pz - 0.44, 0.2, 0.34, 0.14, ZERO, false);
    col.box(glowDim, px - side * 0.48, 2.1, pz - 0.52, 0.07, 0.07, 0.03, ZERO, false);
    for (const y of [2.05, 3.25])
      col.box(steel, px, y, pz, 1.1, 0.11, 1.0, ZERO, false);
    col.bevelBox(stone, px, 4.42, pz, 1.3, 0.3, 1.18);
    col.box(steel, px, 4.62, pz, 1.38, 0.09, 1.26, ZERO, false);
    col.add(taperedBoxGeo(1.05, 1.24, 0.5, 0.9), stoneDark, mat4(px, 4.92, pz));
    // Tapered buttress fin on the outer face, steel-capped.
    col.add(taperedBoxGeo(0.34, 0.62, 2.5, 1.35), stoneDark,
      mat4(side * 5.55, 1.25, pz, [0, 0, side * 0.18]));
    col.box(steel, side * 5.42, 2.42, pz, 0.42, 0.09, 0.95, [0, 0, side * 0.18], false);
    // Counterweight machinery: guide rails + hanging steel block +
    // cable running up over the capital toward the arch springing.
    // This is the gate's mechanism, readable at hero distance.
    for (const dz of [-0.34, 0.34])
      col.box(steelDark, side * 5.32, 2.6, pz + dz, 0.07, 3.4, 0.07, ZERO, false);
    col.bevelBox(steelDark, side * 5.32, 1.85, pz, 0.3, 1.05, 0.78, ZERO, false);
    for (let i = 0; i < 3; i++)
      col.box(bronze, side * 5.32, 1.55 + i * 0.32, pz, 0.34, 0.05, 0.82, ZERO, false);
    col.add(UNIT_CYL_HI, steel, mat4(side * 5.32, 4.42, pz, [0, 0, Math.PI / 2], [0.17, 0.12, 0.17]), false); // sheave, smooth
    col.add(RING_GEO, iron, mat4(side * 5.32, 4.42, pz, [0, Math.PI / 2, 0], [0.34, 0.34, 0.5]), false); // sheave groove
    col.segment(steelDark, [side * 5.32, 2.4, pz], [side * 5.32, 4.42, pz], 0.022, false);
    col.segment(steelDark, [side * 5.32, 4.55, pz], [side * 4.55, 4.95, pz], 0.022, false);
    // warm light edge on the inner-front corner, leading the eye up the arch
    col.box(glowDim, side * 4.1, 2.7, 9.56, 0.07, 4.5, 0.07, ZERO, false);
    // Rebuild 22: stepped buttress fins on the pylon front corners —
    // vertical depth lines raking in the cold fill, not a flat post.
    for (const fx of [-0.52, 0.52]) {
      col.add(taperedBoxGeo(0.2, 0.34, 3.1, 0.5), stoneDark, mat4(px + fx, 2.05, pz - 0.62));
      col.box(wornLight, px + fx, 3.62, pz - 0.66, 0.24, 0.07, 0.3, ZERO, false);
      col.box(steel, px + fx, 0.62, pz - 0.68, 0.3, 0.1, 0.36, ZERO, false);
    }
    // Service inset on the inner face (kit panelInsetGeo: screen well,
    // vents, bolt seats) instead of the old flat names plaque.
    col.add(panelInsetGeo(0.72, 1.15, 0.07, side > 0 ? 2 : 0), insetVC,
      mat4(side * 4.12, 1.7, pz, [0, -side * Math.PI / 2, 0]), false);
    addCollider(colliders, px, pz, 1.3, 1.15); // keep ending choices (±4,9.8) clear
    shadows.push({ p: [px, 0, pz], s: [1.15, 1.0, 1] });
  }
  // Arch (rebuild 20): one continuous dark cast-concrete band with
  // continuous steel cladding/soffit and edge rails — see below.
  // SIGN CLEARANCE (rebuild 17 audit, mandatory): the CHAPTER VI /
  // ELEVATOR plate stack hangs at z 9.34-9.39 (environment.ts) and
  // the old arch front (clad 9.33, soffit 9.34 with bevel+stagger)
  // sat IN FRONT of it, cutting the lettering. The whole arch is
  // now pushed back and made shallower: the frontmost arch surface
  // (clad face, z >= 9.58 incl. bevel and stagger) is behind the
  // plates, so both signs read whole from any southern approach,
  // with the arch framing them from behind. Centre (0,1.35): inner
  // radius ~4.02, outer 5.04 meets the pylon capitals.
  // Rebuild 20: ONE continuous cast band + continuous steel
  // cladding/soffit. Eleven gapped, depth-staggered segments with
  // per-segment ribs/bolts/streaks read as toy building blocks no
  // matter the palette. Joints are now five incised shadow lines
  // and two iron clamp bands at the haunches — subtle, engineered,
  // seamless. Frontmost surface z ~9.73, still behind the sign
  // stack (9.34-9.39); centre/radii/colliders unchanged.
  // Rebuild 21: vertex-coloured cold steel/concrete bands (kit
  // bakes soffit shade, worn bright arrises, haunch grime, streaks)
  // so the arch is a worn steel structure with a light-catching
  // outline, not a flat dark-brown silhouette band.
  col.add(archBandGeo(4.18, 5.04, 0.62, Math.PI), archStone, mat4(0, 1.35, 10.3));
  col.add(archBandGeo(4.02, 4.3, 0.72, Math.PI), archSoffit, mat4(0, 1.35, 10.26));
  col.add(archBandGeo(4.38, 4.84, 0.12, Math.PI * 0.99), archClad,
    mat4(0, 1.35, 9.82), false);
  // Rebuild 22 arch depth: a second, larger band stepped BEHIND the
  // front band (visible reveal silhouette against dawn) + radial
  // ribs standing proud of the cladding between joints, so the arch
  // is layered structure, not one flat curved slab. Frontmost rib
  // face z 9.63 — still behind the sign stack (9.34-9.39).
  col.add(archBandGeo(4.34, 5.3, 0.34, Math.PI), archSoffit, mat4(0, 1.35, 10.62));
  col.add(torusGeo(5.26, 0.045, Math.PI), wornLight, mat4(0, 1.35, 10.5), false);
  // Rebuild 24: no radial rib blocks / bolt rows / beacons /
  // pinstripe on the arch face — that hardware confetti read as
  // toy construction (audit). Two incised longitudinal grooves in
  // the cladding + a concealed warm wash on the intrados instead:
  // cast concrete and steel with depth, nothing stuck on.
  col.add(torusGeo(4.52, 0.014, Math.PI), iron, mat4(0, 1.35, 9.77), false);
  col.add(torusGeo(4.72, 0.014, Math.PI), iron, mat4(0, 1.35, 9.77), false);
  col.add(torusGeo(4.13, 0.028, Math.PI), glowDim, mat4(0, 1.35, 10.08), false);
  for (const a of [0.42, 0.98, 1.49, 2.08, 2.66]) // incised joints
    col.box(iron, Math.cos(a) * 4.61, 1.35 + Math.sin(a) * 4.61, 9.74,
      0.026, 0.48, 0.03, [0, 0, a - Math.PI / 2], false);
  // Cladding bolt row along the clad centreline, worn bright heads
  // catching the cold fill; skipped at the crown behind the signs.
  for (let i = 0; i <= 16; i++) {
    const a = 0.24 + i * (Math.PI - 0.48) / 16;
    if (Math.abs(a - Math.PI / 2) < 0.3) continue;
    col.add(boltGeo(0.032), wornLight,
      mat4(Math.cos(a) * 4.61, 1.35 + Math.sin(a) * 4.61, 9.73, [0, Math.PI, 0]), false);
  }
  for (const a of [0.58, 2.56]) // haunch clamp bands wrapping the band
    col.add(archBandGeo(4.13, 5.09, 0.68, 0.06), iron,
      mat4(0, 1.35, 10.3, [0, 0, a - Math.PI / 2]), false);
  // Continuous edge rails (rebuild 21): worn bright steel on both
  // front arrises so the arch outline catches light against the
  // amber, a dark reveal rail inside it, finished back edges too.
  // Frontmost rail surface z ~9.74, still behind the sign stack.
  col.add(torusGeo(5.0, 0.048, Math.PI), wornLight, mat4(0, 1.35, 9.79), false);
  col.add(torusGeo(4.22, 0.042, Math.PI), wornLight, mat4(0, 1.35, 9.79), false);
  col.add(torusGeo(4.36, 0.022, Math.PI), iron, mat4(0, 1.35, 9.78), false);
  col.add(torusGeo(4.86, 0.02, Math.PI), bronzeDark, mat4(0, 1.35, 9.78), false);
  col.add(torusGeo(5.03, 0.04, Math.PI), steelDark, mat4(0, 1.35, 10.66), false);
  col.add(torusGeo(4.2, 0.028, Math.PI), iron, mat4(0, 1.35, 10.68), false);
  // Rebuild 27 arch depth: a third reveal band stepped inside
  // the soffit (the gate becomes a short tunnel of cast rings,
  // each catching its own rim), worn + bronze rails on its
  // arris, haunch medallions over the clamp bands, and rain
  // streaks bleeding down the cladding. Frontmost z 10.2 / 9.7 —
  // still behind the sign stack (9.34-9.39).
  col.add(archBandGeo(3.84, 4.06, 0.5, Math.PI), archSoffit, mat4(0, 1.35, 10.48));
  col.add(torusGeo(3.9, 0.035, Math.PI), wornLight, mat4(0, 1.35, 10.24), false);
  col.add(torusGeo(4.02, 0.02, Math.PI), bronze, mat4(0, 1.35, 10.26), false);
  col.add(torusGeo(3.86, 0.024, Math.PI), glowDim, mat4(0, 1.35, 10.34), false);
  for (const a of [0.58, 2.56]) {
    const mx = Math.cos(a) * 4.61, my = 1.35 + Math.sin(a) * 4.61;
    col.add(UNIT_OCT, bronzeDark, mat4(mx, my, 9.72, [Math.PI / 2, 0, a], [0.23, 0.09, 0.23]), false);
    col.add(UNIT_OCT, cladSteel, mat4(mx, my, 9.68, [Math.PI / 2, 0, a + 0.39], [0.16, 0.07, 0.16]), false);
    col.add(boltGeo(0.045), wornLight, mat4(mx, my, 9.63, [0, Math.PI, 0]), false);
  }
  for (const a of [0.72, 1.18, 1.96, 2.42])
    col.box(iron, Math.cos(a) * 4.61, 1.35 + Math.sin(a) * 4.61, 9.75,
      0.055, 0.52, 0.02, [0, 0, a - Math.PI / 2], false);
  // Tie struts from pylon capitals to the arch haunches with
  // turnbuckle barrels: the gate is braced machinery, and the
  // diagonals give the silhouette its mature landmark read. All
  // behind the sign stack (z 9.9 vs plates 9.34-9.39).
  for (const side of [-1, 1]) {
    const haunch: V3 = [side * 2.72, 5.06, 9.92];
    col.segment(steel, [side * 4.55, 4.72, 9.92], haunch, 0.038, false);
    col.segment(steelDark, [side * 4.55, 4.28, 9.92], [side * 3.3, 4.86, 9.92], 0.03, false);
    col.cyl(bronzeDark, side * 3.72, 4.9, 9.92, 0.07, 0.34, [0, 0, side * 1.12], false);
    col.sphere(wornLight, haunch[0], haunch[1], haunch[2], [0.09, 0.09, 0.09], ZERO, false);
    col.bevelBox(steelDark, side * 4.55, 4.5, 9.92, 0.24, 0.62, 0.18, ZERO, false);
  }
  // Rebuild 29 arch structure: second pair of tie rods from the
  // pylon capitals to lower haunch points with turnbuckles, and
  // warm wash strips tucked under the soffit reveal so the tunnel
  // of rings grades dark-to-amber instead of one flat band.
  for (const side of [-1, 1]) {
    col.segment(steelDark, [side * 4.62, 3.9, 9.95], [side * 3.55, 4.62, 9.95], 0.026, false);
    col.cyl(bronzeDark, side * 4.08, 4.27, 9.95, 0.055, 0.26, [0, 0, side * 0.98], false);
    col.sphere(wornLight, side * 3.55, 4.62, 9.95, [0.065, 0.065, 0.065], ZERO, false);
    col.bevelBox(steelDark, side * 4.62, 3.82, 9.95, 0.2, 0.42, 0.16, ZERO, false);
  }
  for (const a of [0.55, 1.05, 2.09, 2.59])
    col.box(glowDim, Math.cos(a) * 3.95, 1.35 + Math.sin(a) * 3.95, 10.3,
      0.05, 0.34, 0.04, [0, 0, a - Math.PI / 2], false);
  // Impost blocks where the arch springs from the pylons + keystone
  // service inset centred on the crown (behind the sign stack).
  for (const side of [-1, 1]) {
    col.bevelBox(stone, side * 4.7, 1.3, 10.02, 1.34, 0.36, 0.95);
    col.box(steel, side * 4.7, 1.52, 9.98, 1.2, 0.08, 0.9, ZERO, false);
    col.add(boltGeo(0.04), wornLight, mat4(side * 4.7, 1.3, 9.5, [0, Math.PI, 0]), false);
  }
  col.add(taperedBoxGeo(0.44, 0.6, 0.95, 0.9), steelDark, mat4(0, 5.95, 10.3));
  col.add(panelInsetGeo(0.34, 0.56, 0.06, 3), insetVC, mat4(0, 5.95, 9.82, [0, Math.PI, 0]), false);
  col.box(glowMat(accent, 0.24), 0, 5.95, 9.74, 0.06, 0.26, 0.03, ZERO, false);

  // --- Elevator portal (rebuild 26): a deep stepped reveal framing
  // the door leaves (x +-1.84, h 4.5, front z 10.6 in environment.ts)
  // so the landmark terminus is built structure in depth — concrete
  // jambs, steel inner reveal, bronze warm edge, header beam with a
  // lit soffit — not two flat glass rectangles under the arch. All
  // inside the existing elevator collider (4.8 wide at z 10.55);
  // header sits behind/below the sign stack sightline.
  for (const side of [-1, 1]) {
    col.bevelBox(stoneDark, side * 2.18, 2.35, 10.38, 0.52, 4.7, 0.55);
    col.bevelBox(stone, side * 2.02, 2.35, 10.3, 0.3, 4.55, 0.42, ZERO, false);
    col.box(cladSteel, side * 1.9, 2.3, 10.34, 0.14, 4.4, 0.34, ZERO, false);
    col.box(bronze, side * 1.845, 2.3, 10.3, 0.045, 4.4, 0.3, ZERO, false);
    col.box(glowMat(0xffa050, 0.32), side * 1.82, 2.3, 10.22, 0.03, 4.3, 0.05, ZERO, false);
    // jamb machinery: hinge barrels + counterweight slot on outer face
    for (const hy of [0.9, 2.3, 3.7])
      col.cyl(steel, side * 2.32, hy, 10.14, 0.075, 0.52, ZERO, false);
    col.box(iron, side * 2.46, 2.35, 10.38, 0.06, 3.6, 0.3, ZERO, false);
    col.bevelBox(steelDark, side * 2.18, 4.82, 10.38, 0.62, 0.28, 0.62);
    col.bevelBox(stoneDark, side * 2.18, 0.16, 10.3, 0.66, 0.32, 0.72);
  }
  col.bevelBox(stoneDark, 0, 4.78, 10.4, 4.9, 0.42, 0.58);
  col.box(cladSteel, 0, 4.56, 10.32, 4.1, 0.16, 0.4, ZERO, false);
  col.box(bronze, 0, 4.45, 10.28, 3.85, 0.05, 0.34, ZERO, false);
  col.box(glowMat(0xffb060, 0.4), 0, 4.4, 10.2, 3.6, 0.035, 0.06, ZERO, false);
  for (const bx of [-1.7, -0.85, 0, 0.85, 1.7])
    col.add(boltGeo(0.04), wornLight, mat4(bx, 4.78, 10.08, [0, Math.PI, 0]), false);
  // Threshold: worn steel sill + bronze nosing + converging floor
  // guide rails pulling the runner axis into the portal.
  col.bevelBox(steelDark, 0, 0.07, 10.18, 4.3, 0.14, 0.62);
  col.box(bronze, 0, 0.15, 9.92, 3.9, 0.035, 0.08, ZERO, false);
  for (const side of [-1, 1]) {
    col.segment(wornLight, [side * 1.55, 0.05, 9.85], [side * 0.98, 0.05, 5.1], 0.028, false);
    col.segment(bronzeDark, [side * 1.72, 0.04, 9.85], [side * 1.12, 0.04, 5.1], 0.02, false);
  }

  // --- Light spill: warm pool widening from the gate, broken by
  // long mullion/pylon shadow stripes so it never reads as flat
  // orange rectangles pasted on the floor.
  const spill: [number, number, number, number][] = [
    [7.4, 5.8, 8.0, 0.24], [5.6, 4.8, 7.2, 0.19], [3.9, 3.9, 6.4, 0.14],
  ];
  spill.forEach(([w, d, z, opacity], i) => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff8c38, transparent: true, opacity, depthWrite: false, toneMapped: false,
    });
    col.plane(mat, 0, 0.026 + i * 0.006, z, w, d, [-Math.PI / 2, 0, 0], false);
  });
  const spillShadow = new THREE.MeshBasicMaterial({
    color: 0x1c1612, transparent: true, opacity: 0.34, depthWrite: false });
  for (const sx of [-2.58, -1.3, 0, 1.3, 2.58])
    col.plane(spillShadow, sx * 1.12, 0.046, 7.1, 0.17, 5.6, [-Math.PI / 2, 0, sx * 0.045], false);
  for (const side of [-1, 1])
    col.plane(spillShadow, side * 4.35, 0.046, 7.6, 0.85, 5.0, [-Math.PI / 2, 0, side * 0.06], false);

  // --- Twin staircases: solid cast-concrete flights (closed risers,
  // bevelled treads, bronze nosings) with cheek stringers, steel
  // balustrades (handrail + mid rail + per-step balusters), newel
  // posts with caps, and landings on corbelled fascias. Same flight
  // footprint/heights and no colliders, exactly as before.
  const stepList: Xf[] = [], treadNosings: Xf[] = [], postList: Xf[] = [], balusterList: Xf[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const top = 0.26 + i * 0.115;
      // Solid step mass from the floor: a built stair, not floating slabs.
      stepList.push({ p: [side * 3.55, top / 2, 5.0 + i * 0.46], s: [2.7, top, 0.54] });
      treadNosings.push({
        p: [side * 3.55, top - 0.015, 4.76 + i * 0.46], s: [2.5, 0.03, 0.05],
      });
      // riser shadow groove under each nosing
      treadNosings.push({
        p: [side * 3.55, top - 0.075, 4.735 + i * 0.46], s: [2.5, 0.035, 0.02],
      });
    }
    // Landing slab with steel fascia, corbels and a lit inner edge.
    col.bevelBox(stone, side * 3.55, 1.24, 9.68, 2.7, 0.3, 1.15);
    col.box(steel, side * 3.55, 1.12, 9.12, 2.74, 0.14, 0.07, ZERO, false);
    for (const cx of [2.55, 3.55, 4.55])
      col.add(taperedBoxGeo(0.3, 0.16, 0.85, 0.8), stoneDark, mat4(side * cx, 0.62, 9.35));
    col.box(glowDim, side * 2.24, 1.42, 9.68, 0.06, 0.05, 1.1, ZERO, false);
    for (const sx of [5.02, 2.08]) {
      // Cheek stringer following the flight slope + steel cap rail bed.
      col.box(stoneDark, side * sx, 0.62, 7.1, 0.26, 0.62, 5.4, [-0.245, 0, 0]);
      col.box(steel, side * sx, 0.95, 7.1, 0.3, 0.07, 5.45, [-0.245, 0, 0], false);
      // Balusters on every tread, posts every other tread.
      for (let i = 0; i < 10; i++) {
        const top = 0.26 + i * 0.115;
        balusterList.push({ p: [side * sx, top + 0.42, 5.0 + i * 0.46], s: [0.032, 0.84, 0.032] });
        if (i % 2 === 0)
          postList.push({ p: [side * sx, top + 0.46, 5.0 + i * 0.46], s: [0.065, 0.95, 0.065] });
      }
      // Handrail + mid rail, parallel to the flight.
      col.add(UNIT_CYL_HI, steel, mat4(side * sx, 1.92, 7.25, [1.326, 0, 0], [0.055, 5.15, 0.055]), false);
      col.add(UNIT_CYL_HI, steelDark, mat4(side * sx, 1.5, 7.25, [1.326, 0, 0], [0.03, 5.15, 0.03]), false);
      // Newel posts with bronze caps at foot and head of the flight.
      for (const [nz, ny] of [[4.72, 0.55], [9.42, 1.72]] as const) {
        col.bevelBox(steelDark, side * sx, ny, nz, 0.14, 1.1, 0.14, ZERO, false);
        col.sphere(iron, side * sx, ny + 0.6, nz, [0.07, 0.07, 0.07], ZERO, false);
        col.box(bronzeDark, side * sx, ny + 0.5, nz, 0.17, 0.045, 0.17, ZERO, false);
      }
    }
    // Landing balustrade: posts, balusters, hand + mid rails, return
    // rail across the landing head toward the pylon.
    for (const pz of [9.2, 9.68, 10.16])
      postList.push({ p: [side * 4.95, 1.85, pz], s: [0.065, 0.95, 0.065] });
    for (let i = 0; i < 5; i++)
      balusterList.push({ p: [side * 4.95, 1.8, 9.28 + i * 0.2], s: [0.032, 0.84, 0.032] });
    col.add(UNIT_CYL_HI, steel, mat4(side * 4.95, 2.34, 9.68, [Math.PI / 2, 0, 0], [0.055, 1.15, 0.055]), false);
    col.cyl(steelDark, side * 4.95, 1.94, 9.68, 0.03, 1.15, [Math.PI / 2, 0, 0], false);
    col.cyl(steel, side * 4.35, 2.34, 10.16, 0.05, 1.25, [0, 0, Math.PI / 2], false);
    shadows.push({ p: [side * 3.55, 0, 7.3], s: [1.8, 2.9, 1] });
  }
  col.list(UNIT_BEVEL_BOX, stone, stepList);
  col.list(UNIT_BOX, bronze, treadNosings, false);
  col.list(UNIT_CYL, steel, postList, false);
  col.list(UNIT_CYL, steelDark, balusterList, false);
  // Central runner between the flights: bordered carpet with a worn
  // centre band and steel threshold strips (flat, walkable).
  col.box(std(0x4e5248, 0.96, 0), 0, 0.035, 7.25, 1.7, 0.05, 4.9, ZERO, false);
  col.box(std(0x5c6054, 0.96, 0), 0, 0.045, 7.25, 1.06, 0.04, 4.7, ZERO, false);
  for (const side of [-1, 1])
    col.box(glowDim, side * 0.92, 0.05, 7.25, 0.06, 0.035, 4.9, ZERO, false);
  for (const tz of [4.86, 9.64])
    col.box(steel, 0, 0.05, tz, 1.78, 0.045, 0.14, ZERO, false);

  // --- Relic containment mechanism around the central pedestal (0,7).
  // Rebuild 19 redesign: the old upright bright-steel ring (r 0.74,
  // alternating pale blocks, glowing ticks, twin thin posts) read as
  // a coin/toy gyro filling the foreground and hiding the gate. Now
  // a smaller multi-axis gimbal centred on the heart (-0.38,1.74,7),
  // tilted on two axes so it never presents a flat circle, in near-
  // black iron + dark bronze, with clamp jaws, a toothed lock arc
  // and piston locks. Support is asymmetric: one heavy west mast
  // with bearing housing, one low east hydraulic actuator — the east
  // door leaf and dawn glazing stay completely clear. Everything
  // remains inside the pedestal collider footprint (x/z +-0.9) or
  // flat on the floor; colliders/interactables/gameplay untouched.
  // Floor ring: segmented iron plates + dark-bronze index plates,
  // no glowing ticks.
  col.add(torusGeo(1.28, 0.04), iron, mat4(0, 0.04, 7, [Math.PI / 2, 0, 0]), false);
  col.add(torusGeo(1.04, 0.024), bronzeDark, mat4(0, 0.035, 7, [Math.PI / 2, 0, 0]), false);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + Math.PI / 8;
    col.bevelBox(i % 2 ? steelDark : iron, Math.cos(a) * 1.28, 0.05, 7 + Math.sin(a) * 1.28,
      0.2, 0.07, 0.15, [0, -a, 0], false);
    if (i % 2 === 0)
      col.box(bronzeDark, Math.cos(a) * 1.13, 0.045, 7 + Math.sin(a) * 1.13,
        0.09, 0.03, 0.05, [0, -a, 0], false);
  }
  // Four corner actuators, asymmetric heights, iron bodies, hoses
  // into the pedestal base, dark piston rods with clevis joints.
  // No bright glow band — one small indicator stud each.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const ax = sx * 0.78, az = 7 + sz * 0.78;
    const lift = (sx < 0 && sz < 0) ? 0.16 : (sx > 0 && sz > 0) ? -0.08 : 0;
    col.bevelBox(steelDark, ax, 0.09, az, 0.46, 0.18, 0.46, ZERO, false);
    col.bevelBox(cladSteel, ax, 0.42 + lift / 2, az, 0.34, 0.5 + lift, 0.34, ZERO, false);
    col.box(bronzeDark, ax, 0.7 + lift, az, 0.4, 0.07, 0.4, ZERO, false);
    col.cyl(iron, ax, 0.9 + lift, az, 0.115, 0.32, ZERO, false);            // piston barrel
    col.cyl(bronzeDark, ax, 1.05 + lift, az, 0.135, 0.07, ZERO, false);     // barrel collar
    col.segment(bronzeDark, [ax, 1.08 + lift, az], [sx * 0.36, 1.16, 7 + sz * 0.36], 0.042, false);
    col.sphere(iron, sx * 0.36, 1.16, 7 + sz * 0.36, [0.085, 0.085, 0.085], ZERO, false);
    col.box(glowMat(accent, 0.3), ax + sx * 0.1, 0.56 + lift, az + sz * 0.18,
      0.06, 0.06, 0.03, ZERO, false);                                       // indicator stud
    col.box(bronze, ax, 0.42 + lift / 2, az + sz * 0.19, 0.2, 0.3, 0.04, ZERO, false); // rebuild22: bronze plate, no black inset
    for (const bx of [-0.16, 0.16]) for (const bz of [-0.16, 0.16])
      col.cyl(iron, ax + bx, 0.2, az + bz, 0.032, 0.06, ZERO, false);
    // hydraulic hose sagging from housing into the pedestal base
    col.conduit(steelDark, [[ax - sx * 0.14, 0.52 + lift, az], [ax - sx * 0.34, 0.3, az - sz * 0.18],
      [sx * 0.52, 0.16, 7 + sz * 0.52]], 0.034, false);
    col.segment(iron, [ax, 0.035, az], [sx * 1.28, 0.035, 7 + sz * 0.4], 0.04, false);
  }
  // Rebuild 22 OPEN cradle (audit: multi-axis gimbal = black tangled
  // rings/teeth/jaws covering the dawn). Now: one horizontal bronze
  // cradle ring BELOW the heart, two slim asymmetric support arms
  // ending in small pads under the heart, and a single thin partial
  // arc low on the west side. Nothing crosses the heart or the east
  // door leaf; sunrise reads through the open centre. Heart centre
  // follows environment.ts: x -0.46, scale 0.66, heart y ~1.64.
  const heartC: V3 = [-0.46, 1.64, 7];
  // Rebuild 30 smooth machined cradle rings (8x28 torus scaled,
  // not the 4x20 faceted unit) with a dark shadow ring beneath.
  col.add(RING_GEO, bronze, mat4(heartC[0], 1.34, 7, [Math.PI / 2, 0, 0], [0.8, 0.8, 0.8]), false);
  col.add(RING_GEO, wornLight, mat4(heartC[0], 1.385, 7, [Math.PI / 2, 0, 0], [0.6, 0.6, 0.5]), false);
  col.add(RING_GEO, iron, mat4(heartC[0], 1.3, 7, [Math.PI / 2, 0, 0], [0.84, 0.84, 0.6]), false);
  for (let i = 0; i < 6; i++) { // cradle index blocks, bronze on steel
    const a = i / 6 * Math.PI * 2 + 0.4;
    col.box(i % 2 ? steel : bronze, heartC[0] + Math.cos(a) * 0.4, 1.34, 7 + Math.sin(a) * 0.4,
      0.11, 0.09, 0.11, [0, -a, 0], false);
  }
  // West arm from mast bearing to cradle west edge; east arm low.
  col.segment(steel, [-0.84, 1.62, 7], [-0.88, 1.36, 7], 0.05, false);
  col.segment(bronze, [-0.88, 1.36, 7], [heartC[0] - 0.38, 1.34, 7], 0.04, false);
  col.segment(steel, [0.08, 1.42, 7], [heartC[0] + 0.36, 1.33, 7], 0.04, false);
  col.sphere(bronze, heartC[0] - 0.4, 1.34, 7, [0.07, 0.07, 0.07], ZERO, false);
  col.sphere(bronze, heartC[0] + 0.38, 1.33, 7, [0.06, 0.06, 0.06], ZERO, false);
  // Two slim pads rising just to the heart's lower facets, open above.
  for (const sgn of [-1, 1]) {
    col.segment(bronze, [heartC[0] + sgn * 0.3, 1.36, 7], [heartC[0] + sgn * 0.17, 1.52, 7], 0.032, false);
    col.box(wornLight, heartC[0] + sgn * 0.16, 1.54, 7, 0.1, 0.05, 0.14, [0, 0, sgn * 0.4], false);
  }
  // Single thin partial arc, low west quadrant only — a hint of the
  // old containment ring, parked open like a gate.
  col.add(torusGeo(0.52, 0.026, Math.PI * 0.62), steel,
    mat4(heartC[0], heartC[1] - 0.06, 7, [0.25, 0.5, 2.35]), false);
  col.sphere(bronze, heartC[0] - 0.5, 1.86, 7.18, [0.055, 0.055, 0.055], ZERO, false);
  // Rebuild 29 cradle finish: three claw pads closing low around
  // the heart, index teeth on the cradle ring, hydraulic lines
  // from both support arms down to the corner actuators.
  for (const a of [0.6, 2.7, 4.8]) {
    col.segment(bronze, [heartC[0] + Math.cos(a) * 0.38, 1.36, 7 + Math.sin(a) * 0.38],
      [heartC[0] + Math.cos(a) * 0.2, 1.52, 7 + Math.sin(a) * 0.2], 0.03, false);
    col.box(wornLight, heartC[0] + Math.cos(a) * 0.18, 1.55, 7 + Math.sin(a) * 0.18,
      0.09, 0.05, 0.12, [0, -a, 0.35], false);
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + 0.15;
    col.box(i % 3 ? bronzeDark : steel, heartC[0] + Math.cos(a) * 0.4, 1.29,
      7 + Math.sin(a) * 0.4, 0.045, 0.05, 0.045, [0, -a, 0], false);
  }
  col.conduit(steelDark, [[-0.88, 1.34, 7.12], [-0.95, 0.9, 7.3], [-0.82, 0.55, 7.72]], 0.024, false);
  col.conduit(bronzeDark, [[0.06, 1.4, 7.1], [0.42, 1.05, 7.32], [0.72, 0.82, 7.6]], 0.02, false);
  // West mast: tapered iron column, bearing housing + arm to the
  // gimbal, ratchet pawl, cable down to the floor conduit.
  col.bevelBox(steelDark, -0.84, 0.13, 7, 0.34, 0.26, 0.56, ZERO, false);
  col.add(taperedBoxGeo(0.16, 0.26, 1.5, 1.5), cladSteel, mat4(-0.84, 0.98, 7));
  col.box(bronzeDark, -0.84, 0.44, 7, 0.32, 0.07, 0.5, ZERO, false);
  col.box(iron, -0.84, 1.32, 7, 0.26, 0.09, 0.44, ZERO, false);
  col.cyl(steel, -0.84, heartC[1], 7, 0.13, 0.3, [0, 0, Math.PI / 2], false); // bearing
  col.cyl(bronze, -0.68, heartC[1], 7, 0.08, 0.14, [0, 0, Math.PI / 2], false);
  col.box(bronze, -0.84, 0.95, 6.76, 0.2, 0.34, 0.04, ZERO, false); // mast plate
  col.conduit(steelDark, [[-0.84, 1.5, 7.24], [-0.92, 1.0, 7.3], [-0.9, 0.4, 7.42],
    [-1.15, 0.05, 7.55]], 0.026, false);
  for (const bz of [-0.2, 0.2])
    col.cyl(iron, -0.84, 0.29, 7 + bz, 0.035, 0.07, ZERO, false);
  // East low hydraulic actuator: barrel + rod up to the gimbal's
  // lower-east quadrant, leaving the door sightline open.
  col.bevelBox(steelDark, 0.74, 0.12, 7, 0.4, 0.24, 0.52, ZERO, false);
  col.bevelBox(cladSteel, 0.74, 0.52, 7, 0.3, 0.58, 0.38, ZERO, false);
  col.box(bronzeDark, 0.74, 0.84, 7, 0.36, 0.07, 0.44, ZERO, false);
  col.segment(steel, [0.7, 0.88, 7], [0.34, 1.24, 7], 0.07, false);           // barrel
  col.segment(bronze, [0.34, 1.24, 7], [0.08, 1.42, 7], 0.038, false);        // rod
  col.sphere(bronze, 0.08, 1.42, 7, [0.065, 0.065, 0.065], ZERO, false);
  col.conduit(steelDark, [[0.74, 0.62, 7.22], [0.6, 0.34, 7.4], [0.86, 0.05, 7.6]], 0.026, false);
  // Machinery drum on the pedestal top under the heart: octagonal
  // iron housing, bolt circle, dim socket ring the cradle rises from.
  col.add(UNIT_OCT, steelDark, mat4(0, 1.16, 7, ZERO, [0.56, 0.14, 0.56]), false);
  // Rebuild 30 stepped circular drum over the octagon: smooth
  // turned plinth rings the cradle rises from, bronze inlay line.
  col.add(UNIT_CYL_HI, cladSteel, mat4(0, 1.24, 7, ZERO, [0.5, 0.07, 0.5]), false);
  col.add(UNIT_CYL_HI, steelDark, mat4(0, 1.29, 7, ZERO, [0.42, 0.06, 0.42]), false);
  col.add(RING_GEO, bronze, mat4(0, 1.325, 7, [Math.PI / 2, 0, 0], [0.76, 0.76, 0.45]), false);
  col.add(torusGeo(0.44, 0.032), bronze, mat4(0, 1.25, 7, [Math.PI / 2, 0, 0]), false);
  col.add(torusGeo(0.34, 0.02), glowMat(accent, 0.28), mat4(0, 1.26, 7, [Math.PI / 2, 0, 0]), false);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + Math.PI / 8;
    col.cyl(bronzeDark, Math.cos(a) * 0.5, 1.26, 7 + Math.sin(a) * 0.5, 0.028, 0.05, ZERO, false);
  }
  for (const side of [-1, 1])
    col.conduit(iron, [
      [side * 1.28, 0.035, 7.4], [side * 1.7, 0.035, 8.6], [side * 2.6, 0.035, 9.7],
      [side * 4.1, 0.035, 9.85],
    ], 0.032, false);

  // --- Snapped colonnade: standing stubs, fallen drums, wall-side beams ---
  const column = (x: number, z: number, h: number): void => {
    col.box(stone, x, 0.28, z, 1.35, 0.56, 1.35);
    col.box(steel, x, 0.6, z, 1.42, 0.08, 1.42, ZERO, false);
    col.add(cylGeo(0.4, 0.47, h, 18), stone, mat4(x, 0.56 + h / 2, z));
    col.cyl(stoneDark, x, 0.78, z, 0.5, 0.16);
    col.add(torusGeo(0.47, 0.04), stoneDark, mat4(x, 0.95, z, [Math.PI / 2, 0, 0]), false);
    for (let i = 0; i < 8; i++) { // fluting grooves
      const a = i / 8 * Math.PI * 2;
      col.box(stoneDark, x + Math.cos(a) * 0.44, 0.56 + h / 2, z + Math.sin(a) * 0.44,
        0.05, h * 0.92, 0.05, [0, -a, 0], false);
    }
    if (h > 2.2) col.cyl(stoneDark, x, 0.56 + h - 0.24, z, 0.5, 0.14);
    if (h > 3.4) {
      col.box(stone, x, 0.72 + h, z, 1.25, 0.32, 1.25);
    } else {
      col.add(DODECA_GEO, stoneDark,
        mat4(x, 0.66 + h, z, [rand() * 3, rand() * 3, rand() * 3], [0.46, 0.28, 0.46]));
    }
    addCollider(colliders, x, z, 1.15, 1.15);
    shadows.push({ p: [x, 0, z], s: [0.95, 0.95, 1] });
  };
  column(-8.2, -8.2, 3.9);
  column(-8.2, -4.2, 2.1);
  column(-8.2, -0.2, 4.5);
  column(8.2, -8.2, 2.6);
  column(8.2, -4.2, 4.4);
  column(8.2, -0.2, 1.7);
  column(-8.6, 6.2, 2.5);
  column(8.6, 6.2, 3.6);
  column(-12.5, 9.2, 4.2);
  column(12.5, 9.2, 2.9);
  // fallen drums lying on the floor
  const drumRingGeo = new THREE.TorusGeometry(0.46, 0.05, 7, 24);
  for (const [x, z, yaw] of [[-9.9, -6.1, 0.4], [9.7, -1.9, -0.5], [-10.6, 1.6, 1.1], [11.2, 7.6, 0.2]] as const) {
    const dx = Math.cos(yaw) * 0.85, dz = Math.sin(yaw) * 0.85;
    col.segment(stone, [x - dx, 0.45, z - dz], [x + dx, 0.45, z + dz], 0.45, true);
    col.add(drumRingGeo, stoneDark, mat4(x, 0.45, z, [0, -yaw + Math.PI / 2, 0]));
    for (const f of [-0.55, 0.55])
      col.add(drumRingGeo, steel, mat4(x + dx * f, 0.45, z + dz * f, [0, -yaw + Math.PI / 2, 0]), false);
    for (const f of [-1, 1])
      col.cyl(steelDark, x + dx * f, 0.45, z + dz * f, 0.3, 0.07,
        [Math.PI / 2, 0, -yaw], false);
    addCollider(colliders, x, z, 1.7, 1.0);
    shadows.push({ p: [x, 0, z], s: [1.15, 0.7, 1] });
  }
  // fallen architrave flat along the west wall, broken stub by the east wall
  col.bevelBox(stone, -14.9, 0.32, -2.2, 0.6, 0.64, 4.6, [0, 0.06, 0]);
  for (const dz of [-1.5, 0, 1.5])
    col.box(steel, -14.9 + dz * 0.06, 0.34, -2.2 + dz, 0.66, 0.7, 0.14, [0, 0.06, 0], false);
  col.box(stoneDark, -14.9, 0.66, -2.2, 0.34, 0.05, 4.2, [0, 0.06, 0], false);
  addCollider(colliders, -14.9, -2.2, 1.0, 4.8);
  col.bevelBox(stone, 14.9, 0.9, 3.1, 0.55, 1.8, 0.55, [0, 0, -0.12]);
  col.box(steel, 14.79, 1.78, 3.1, 0.62, 0.1, 0.62, [0, 0, -0.12], false);
  addCollider(colliders, 14.9, 3.1, 1.0, 1.0);
  // exposed rebar curling from broken concrete
  for (const [x, z] of [[-8.2, -4.2], [8.2, -0.2], [12.5, 9.2]] as const)
    for (let i = 0; i < 3; i++)
      cable(col, std(0x96755a, 0.7, 0.6), [
        [x + (rand() - 0.5) * 0.4, 2.4 + rand(), z + (rand() - 0.5) * 0.4],
        [x + (rand() - 0.5) * 1.1, 3.1 + rand() * 0.7, z + (rand() - 0.5) * 1.1],
        [x + (rand() - 0.5) * 1.5, 2.7 + rand() * 0.6, z + (rand() - 0.5) * 1.5],
      ], 0.025);

  // --- Rubble fields (instanced), kept off spawns and the central aisle ---
  const rubbleLight: Xf[] = [], rubbleDark: Xf[] = [];
  const clusters: [number, number][] = [
    [-8.2, -6], [8.2, -6.2], [-10.5, -0.5], [10.8, 1.2], [-6, 9.6], [6.2, 9.7],
    [-14.5, -9.5], [14.5, 5.8], [-14.8, 7.5], [7.5, -9.6], [-5.5, -9.7],
  ];
  const rubbleTarget = low ? 30 : 62;
  let guard = 0;
  while (rubbleLight.length + rubbleDark.length < rubbleTarget && guard++ < rubbleTarget * 6) {
    const [cx, cz] = clusters[Math.floor(rand() * clusters.length)];
    const x = cx + (rand() - 0.5) * 3.4, z = cz + (rand() - 0.5) * 2.6;
    if (Math.abs(x) > 16.2 || z < -10.5 || z > 10.4) continue;
    if (Math.abs(Math.abs(x) - 13) < 1.7 && Math.abs(z + 6.5) < 1.7) continue; // spawns
    if (Math.abs(x) < 2.6 && z > 3.2) continue;                                 // door/elevator aisle
    if (Math.abs(x) < 1.1 && z < 4) continue;                                   // partition
    const s = 0.1 + rand() * 0.34;
    const item: Xf = { p: [x, s * 0.55, z], e: [rand() * 3, rand() * 3, rand() * 3], s: [s, s * (0.6 + rand() * 0.6), s] };
    ((rubbleLight.length + rubbleDark.length) % 4 === 3 ? rubbleDark : rubbleLight).push(item);
  }
  col.list(DODECA_GEO, stone, rubbleLight);
  col.list(DODECA_GEO, stoneDark, rubbleDark);
  // cracked, tilted floor slabs
  const slabs: Xf[] = [];
  for (let i = 0; i < (low ? 6 : 11); i++) {
    const side = i % 2 ? 1 : -1;
    slabs.push({
      p: [side * (5.5 + rand() * 9.5), 0.06, -9.5 + rand() * 18],
      e: [(rand() - 0.5) * 0.14, rand() * 3, (rand() - 0.5) * 0.14],
      s: [1.1 + rand() * 1.3, 0.11, 0.9 + rand()],
    });
  }
  col.list(UNIT_BEVEL_BOX, stone, slabs);

  // --- Young trees splitting the floor, roots and grass ---
  const grass: Xf[] = [];
  const crackMat = new THREE.MeshBasicMaterial({ color: 0x333a36, transparent: true, opacity: 0.4, depthWrite: false });
  const trunkGeo = new THREE.CylinderGeometry(0.17, 0.34, 2.3, 8);
  // Unit canopy (branches + foliage masses) merged once and scaled per
  // tree: 7 meshes/tree -> 1, and one shared geometry for all five trees.
  const canopyParts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    canopyParts.push({ geo: UNIT_CYL, color: 0x5d534a,
      matrix: mat4(Math.cos(a) * 0.55, 0.42, Math.sin(a) * 0.55,
        [Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85], [0.06, 1.25, 0.06]) });
    const puffR = 0.78 - i * 0.07;
    canopyParts.push({ geo: ICO_GEO, color: i % 2 ? 0x3d5446 : 0x31443a,
      matrix: mat4(Math.cos(a) * 0.95, 0.95 + (i % 2) * 0.4, Math.sin(a) * 0.95,
        [i * 1.3, i * 2.1, 0], [puffR, puffR * 0.72, puffR]) });
  }
  canopyParts.push({ geo: ICO_GEO, color: 0x31443a,
    matrix: mat4(0, 1.55, 0, [0.4, 1.1, 0], [0.95, 0.74, 0.95]) });
  const canopyGeo = mergeParts(canopyParts);
  const canopyMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.96, flatShading: true });
  const tree = (x: number, z: number, scale: number, phase: number): void => {
    col.add(UNIT_CIRCLE, crackMat,
      mat4(x, 0.028, z, [-Math.PI / 2, 0, 0], [1.05 * scale, 1.05 * scale, 1]), false);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + phase;
      col.box(stone, x + Math.cos(a) * 0.85 * scale, 0.1, z + Math.sin(a) * 0.85 * scale,
        0.75 * scale, 0.14, 0.6 * scale, [Math.sin(a) * 0.32, -a, Math.cos(a) * 0.32]);
      cable(col, trunkMat, [
        [x, 0.32 * scale, z],
        [x + Math.cos(a) * 0.8 * scale, 0.16, z + Math.sin(a) * 0.8 * scale],
        [x + Math.cos(a) * 1.55 * scale, 0.05, z + Math.sin(a) * 1.55 * scale],
      ], 0.07 * scale);
    }
    col.add(trunkGeo, trunkMat,
      mat4(x, 1.15 * scale, z, [0, phase, Math.sin(phase) * 0.09], [scale, scale, scale]));
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(x, 2.3 * scale, z);
    canopy.rotation.y = phase;
    canopy.scale.setScalar(scale);
    canopy.castShadow = true; canopy.receiveShadow = true;
    g.add(canopy);
    animated.push({ obj: canopy, kind: 'sway', phase });
    for (let i = 0; i < (low ? 6 : 11); i++) {
      const a = rand() * Math.PI * 2, r = (0.6 + rand() * 1.7) * scale;
      grass.push({
        p: [x + Math.cos(a) * r, 0.2, z + Math.sin(a) * r],
        e: [(rand() - 0.5) * 0.45, rand() * 3, (rand() - 0.5) * 0.45],
        s: [0.04, 0.5 + rand() * 0.35, 0.04],
      });
    }
    addCollider(colliders, x, z, 0.85, 0.85);
    shadows.push({ p: [x, 0, z], s: [1.5 * scale, 1.5 * scale, 1] });
  };
  tree(-11.5, -8.6, 1.05, 0.6);
  tree(12.0, -3.2, 1.2, 1.9);
  tree(-12.0, 0.8, 0.9, 3.2);
  tree(9.8, 8.9, 1.0, 4.5);
  tree(-9.6, 8.7, 1.15, 5.8);
  // grass colonising cracks along the walls
  for (let i = 0; i < (low ? 20 : 48); i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (13.5 + rand() * 2.9), z = -10 + rand() * 20;
    if (Math.abs(Math.abs(x) - 13) < 1.6 && Math.abs(z + 6.5) < 1.6) continue;
    grass.push({
      p: [x, 0.18, z],
      e: [(rand() - 0.5) * 0.5, rand() * 3, (rand() - 0.5) * 0.5],
      s: [0.035, 0.42 + rand() * 0.3, 0.035],
    });
  }
  col.list(UNIT_CONE, leafMat, grass, false);

  // --- Vines climbing the gate pylons and broken columns ---
  const vine = (x: number, z: number, h: number): void => {
    // Vine stem only: flattened leaf discs read as floating plates at
    // hero distance, so foliage stays in the grounded tree canopies.
    const pts: V3[] = [];
    for (let i = 0; i <= 4; i++) {
      const a = i * 1.35;
      pts.push([x + Math.cos(a) * 0.62, 0.25 + i * h / 4, z + Math.sin(a) * 0.62]);
    }
    cable(col, leafMat, pts, 0.04);
  };
  vine(-4.7, 10.05, 4.4);
  vine(4.7, 10.05, 3.6);
  vine(-8.2, -0.2, 4.2);
  vine(8.2, -4.2, 4.0);

  // --- Skylight slot over the gate axis: gradient sky + frame mullions ---
  const sky = gradientMesh(9.6, 5.6, [[0, 0x46586a], [0.4, 0x9aa48e], [0.72, 0xe0aa62], [1, 0xf0c078]], 0.72, 1.02, 1.2);
  sky.position.set(0, 5.96, 7.6);
  sky.rotation.x = Math.PI / 2;
  g.add(sky);
  for (const z of [5.2, 6.4, 7.6, 8.8, 10.0])
    col.box(steelDark, 0, 5.9, z, 9.8, 0.13, 0.16, ZERO, false);
  for (const x of [-3.6, -1.2, 1.2, 3.6])
    col.box(steel, x, 5.92, 7.6, 0.14, 0.12, 5.6, ZERO, false);
  col.box(bronze, 0, 5.88, 7.6, 0.08, 0.1, 5.6, ZERO, false);
  // Skylight glass layer (rebuild 27): cool pane under the
  // gradient sky + two reflection sheens, mullions between.
  col.plane(glassFront, 0, 5.84, 7.6, 9.6, 5.6, [-Math.PI / 2, 0, 0], false);
  col.plane(reflectCool, -1.8, 5.82, 7.2, 1.4, 4.6, [-Math.PI / 2, 0, 0.35], false);
  col.plane(reflectWarm, 2.2, 5.83, 8.4, 1.8, 3.4, [-Math.PI / 2, 0, 0.35], false);

  // --- Dust motes drifting in the gate light ---
  const dustCount = low ? 90 : 170;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (rand() - 0.5) * 7.2;
    dustPos[i * 3 + 1] = 0.4 + rand() * 4.4;
    dustPos[i * 3 + 2] = 4.2 + rand() * 6.0;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xdcae76, size: 0.026, transparent: true, opacity: 0.12, depthWrite: false,
  }));
  g.add(dust);
  animated.push({ obj: dust, kind: 'bob', phase: 1.9, baseY: 0, baseX: 0 });

  addShadows(col, shadows);
  col.build(g);
  return { group: g, colliders, animated };
}
