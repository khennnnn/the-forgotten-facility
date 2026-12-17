import * as THREE from 'three';
import { interactablesFor, chapterDef } from '../game/content';
import type { CampaignState, Role } from '../core/types';
import { materials, signTexture, screenTexture, aoGradientTexture, contactShadowTexture, barkTexture } from './textures';
import {
  mesh, box, addCollider, std, glowMat, Collector, mergeParts, mat4, setLowDetail, lowMaterial,
  UNIT_BOX, UNIT_BEVEL_BOX, UNIT_CYL, UNIT_OCT, UNIT_PLANE, UNIT_TORUS, UNIT_SPHERE, taperedBoxGeo,
  UNIT_CYL_HI, UNIT_SPHERE_HI, ringGeo, softGlowMat,
  panelFrameGeo, panelInsetGeo, consoleGeo, ventGeo, chamferPlateGeo,
  type AnimatedItem, type Collider,
} from './kit';
import { buildEdenSet, buildAbyssSet } from './chapters-eden-abyss';
import { buildCryoSet, buildPowerSet, buildArchitectSet, buildFreedomSet } from './chapters-facility';
let _sprite: THREE.Texture | null = null;
function dotSprite(): THREE.Texture {
  if (_sprite) return _sprite;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.4, 'rgba(255,255,255,0.5)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 64);
  _sprite = new THREE.CanvasTexture(c); return _sprite;
}

/** Layered dawn vista for the Freedom elevator glazing (rebuild
 *  24): multi-stop sky, elliptical sun glow, dark cloud strata
 *  with lit rims, hazy far ridge and a pine-tooth near ridge —
 *  painted into a fine vertex grid so the door never reads as a
 *  flat orange pane with a white circle sticker (audit). */
function dawnPanel(w: number, h: number, phase = 0): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, h, 44, 56); // rebuild29: finer skyline teeth
  const uv = geo.attributes.uv;
  const colors = new Float32Array(uv.count * 3);
  const stops: [number, number][] = [[0, 0x160806], [0.16, 0x571f08], [0.34, 0xb84810],
    [0.5, 0xf07818], [0.62, 0xffa030], [0.72, 0xe08840], [0.86, 0x6a7684], [1, 0x304256]];
  const cA = new THREE.Color(), cB = new THREE.Color();
  const smooth = (a: number, b: number, x: number) => {
    const f = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return f * f * (3 - 2 * f);
  };
  for (let i = 0; i < uv.count; i++) {
    const t = uv.getY(i), u = uv.getX(i);
    let lo = stops[0], hi = stops[stops.length - 1];
    for (let k = 0; k + 1 < stops.length; k++)
      if (t >= stops[k][0] && t <= stops[k + 1][0]) { lo = stops[k]; hi = stops[k + 1]; break; }
    const f = hi[0] > lo[0] ? (t - lo[0]) / (hi[0] - lo[0]) : 0;
    cA.setHex(lo[1]); cB.setHex(hi[1]); cA.lerp(cB, f);
    // Elliptical sun glow centred on the door sun (u~0.66, t~0.64),
    // amber-gold, zero at the leaf edges.
    const core = Math.exp(-((u - 0.66) * (u - 0.66) * 4.2 + (t - 0.64) * (t - 0.64) * 13));
    cA.lerp(new THREE.Color(0xffd88a), core * 0.42);
    // Cloud strata crossing the sun and sky, lit upper rims.
    for (const [ct, thick, ph, dark] of [
      [0.84, 0.03, 1.9, 0.4], [0.74, 0.042, 4.6, 0.46], [0.65, 0.026, 2.8, 0.52],
      [0.56, 0.038, 6.1, 0.44], [0.46, 0.03, 0.9, 0.48],
    ] as const) {
      const edge = ct + Math.sin(u * 6 + ph + phase) * 0.014
        + Math.sin(u * 15 + ph * 2) * 0.007;
      const band = smooth(edge - thick, edge - thick * 0.25, t)
        * (1 - smooth(edge + thick * 0.25, edge + thick, t));
      cA.lerp(new THREE.Color(0x2c1c1e), band * dark);
      const rim = Math.exp(-Math.pow((t - edge - thick * 0.85) / 0.014, 2));
      cA.lerp(new THREE.Color(0xffb060), rim * 0.28);
    }
    // Far hazy ridge, then near pine-tooth ridge at the foot.
    const farRidge = 0.3 + Math.sin(u * 7 + 1.2 + phase) * 0.05
      + Math.sin(u * 19 + 4) * 0.03;
    cA.lerp(new THREE.Color(0x54383c),
      (1 - smooth(farRidge - 0.014, farRidge + 0.014, t)) * 0.85);
    const rimFar = Math.exp(-Math.pow((t - farRidge) / 0.012, 2));
    cA.lerp(new THREE.Color(0xffa050), rimFar * 0.32);
    // Rebuild 29 parallax: a mid ridge + distant tower row between
    // the far ridge and the near pines, plus a sun-reflection
    // column - four painted depths before the real mullions/glass.
    const midRidge = 0.22 + Math.sin(u * 9 + 2.6 + phase) * 0.04
      + Math.sin(u * 23 + 1) * 0.018;
    cA.lerp(new THREE.Color(0x2c1e20),
      (1 - smooth(midRidge - 0.01, midRidge + 0.01, t)) * 0.9);
    const towerTop = 0.34 + (Math.abs(Math.sin(Math.floor(u * 14 + phase) * 12.9898)) % 1) * 0.14;
    const towerBand = (1 - smooth(towerTop - 0.006, towerTop + 0.006, t))
      * smooth(0.24, 0.26, t) * (u < 0.3 || u > 0.74 ? 1 : 0.25);
    cA.lerp(new THREE.Color(0x3c2a30), towerBand * 0.55);
    const sunCol = Math.exp(-Math.pow((u - 0.66) / 0.09, 2))
      * smooth(0.05, 0.3, t) * (1 - smooth(0.55, 0.68, t));
    cA.lerp(new THREE.Color(0xffb060), sunCol * 0.3);
    const nearRidge = 0.15 + Math.sin(u * 11 + 4 + phase) * 0.035
      + Math.abs(Math.sin(u * 64 + phase * 3)) * 0.022;
    cA.lerp(new THREE.Color(0x120d0b),
      (1 - smooth(nearRidge - 0.012, nearRidge + 0.012, t)) * 0.96);
    const lum = 0.2126 * cA.r + 0.7152 * cA.g + 0.0722 * cA.b;
    cA.setRGB(Math.max(0, lum + (cA.r - lum) * 1.45),
      Math.max(0, lum + (cA.g - lum) * 1.45),
      Math.max(0, lum + (cA.b - lum) * 1.45));
    cA.multiplyScalar((0.66 + 0.46 * Math.cos((u - 0.5) * Math.PI)) * 1.3);
    colors.set([cA.r, cA.g, cA.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  m.castShadow = false; m.receiveShadow = false;
  return m;
}

export type { Collider } from './kit';
export { buildCharacter, type CharacterRig } from './character';

export interface BuiltWorld {
  group: THREE.Group;
  colliders: Collider[];
  interactMeshes: THREE.Object3D[];
  markers: Map<string, THREE.Object3D>;
  door: THREE.Group;
  elevatorDoorL: THREE.Mesh;
  elevatorDoorR: THREE.Mesh;
  spawns: Record<Role, THREE.Vector3>;
  update: (t: number, dt: number, state: CampaignState) => void;
  dispose: () => void;
}

const ACCENTS: Record<string, number> = {
  cryo: 0x6ee7ff, power: 0xffb454, eden: 0x7fe8a8,
  abyss: 0x54c8ff, architect: 0x93a7c9, freedom: 0xe89840, // rebuild 21: saturated amber, not pale tan
};

export function buildWorld(chapter: number, quality = 'high'): BuiltWorld {
  const def = chapterDef(chapter);
  // Low is a real LOD tier, not just a lower pixel ratio: kit
  // collectors substitute coarse geometry + Lambert materials (see
  // kit.ts setLowDetail), and the shell below thins decoration
  // density and point lights. Colliders/gameplay are untouched.
  const low = quality === 'low';
  setLowDetail(low);
  const mats = materials(def.theme, low);
  const group = new THREE.Group();
  const colliders: Collider[] = [];
  const interactMeshes: THREE.Object3D[] = [];
  const markers = new Map<string, THREE.Object3D>();
  const animated: AnimatedItem[] = [];
  const accent = ACCENTS[def.theme] || 0x6ee7ff;
  const accentCss = '#' + accent.toString(16).padStart(6, '0');
  // Long accent runs (ceiling/floor/elevator strips) use a dim inlay, not
  // the full accent material: metres of emissive line bloom into neon.
  const dimAccent = std(0x333d45, 0.55, 0.3, accent, 0.15); // rebuild 20: dimmer inlay, no bright grid lines
  // Rebuild 14 palette discipline: wall furniture sits ONE snap step
  // above the wall tone, never the old 0x8090a0/0x607080 paper plates.
  // trimMat snaps to the exact key the old skirt material used, and
  // frame/pilaster/jamb parts now share it, so darkening also merges
  // Collector buckets instead of adding draws.
  // Rebuild 21: rebuild-20 deep slate overshot — panelMat/cavityMat
  // snapped to near-black and panels read as black rectangles with
  // the machinery detail crushed inside. Cold steel register one
  // clear step up (colours chosen on the std() snap grid so hue
  // survives), cavity stays deep only as the recess/shadow tone
  // that light detail parts contrast against.
  const trimMat = std(0x506070, 0.62, 0.48);
  const panelMat = std(0x405060, 0.72, 0.38);
  const cavityMat = std(0x283038, 0.85, 0.3);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactShadowTexture(), transparent: true, depthWrite: false });
  const facility = chapter !== 3; // Eden is overgrown: facility shell mostly buried
  // One global collector for every static shell/prop part in the room;
  // chapter sets run their own collector for set dressing.
  const col = new Collector();
  // Dynamic terminal surfaces: shared screen materials pulse subtly and
  // scan bars sweep the decorative consoles (see update()).
  const screenPulse: { mat: THREE.MeshBasicMaterial; base: THREE.Color; phase: number }[] = [];
  const scanBars: { obj: THREE.Mesh; base: THREE.Matrix4; phase: number }[] = [];

  // ---- Floor / ceiling -------------------------------------------------
  // Shell slabs never cast shadows: the key light sits above the ceiling,
  // so a casting roof would put the whole interior in shadow and flatten
  // the lighting. Set pieces inside cast; the shell only receives.
  // Rebuild 20: clone + deepen the deck (textures.ts is out of scope
  // this round): darker tint, less metal/env sheen and softer bump
  // so the plate grid stops shining as a bright lattice.
  const floorMat = mats.floor.clone();
  if (chapter !== 3) {
    floorMat.color.multiplyScalar(0.94);
    floorMat.metalness = Math.min(floorMat.metalness, 0.08);
    floorMat.envMapIntensity = 0.1;
    floorMat.bumpScale = 0.04;
  }
  const floor = box(low ? lowMaterial(floorMat) : floorMat, 0, -0.12, 0, 36, 0.24, 24);
  floor.castShadow = false;
  group.add(floor);
  if (chapter === 3) {
    // Broken skylight ceiling: beams only, daylight shafts come from chapter set
    for (let x = -16; x <= 16; x += 4) col.bevelBox(mats.dark, x, 6.05, 0, 0.5, 0.35, 23.4, [0, 0, 0], false);
    for (let z = -10; z <= 10; z += 5) col.box(mats.dark, 0, 6.2, z, 35, 0.22, 0.4, [0, 0, 0], false);
  } else if (chapter === 6) {
    // Collapsed roof with a clean slot over the dawn-gate axis: two slabs
    // frame the opening so daylight and the eye both run north to the gate.
    // No tilted slab hanging over the hall.
    col.box(mats.wall, -11.5, 6.15, 0, 13, 0.3, 24, [0, 0, 0], false);
    col.box(mats.wall, 11.5, 6.15, -1, 13, 0.3, 22, [0, 0, 0], false);
    col.box(mats.wall, 11.5, 6.15, 10.6, 13, 0.3, 1.6, [0, 0, 0], false);
    for (const x of [-16, -12, -8, 8, 12, 16])
      col.box(mats.metal, x, 5.82, x > 0 ? -2 : 0, 0.26, 0.4, x > 0 ? 19.4 : 23.4, [0, 0, 0], false);
    // Purlins framing the light slot, converging on the gate.
    for (const side of [-1, 1]) {
      col.box(mats.metal, side * 5, 5.86, 2, 0.3, 0.42, 18.4, [0, 0, 0], false);
      col.box(dimAccent, side * 5, 5.62, 2, 0.1, 0.05, 18.4, [0, 0, 0], false);
    }
    for (const z of [-6, 0, 6]) col.box(mats.dark, 0, 5.95, z, 10.3, 0.18, 0.24, [0, 0, 0], false);
  } else {
    col.box(std(0x4c5a66, 0.82, 0.25), 0, 6.15, 0, 36, 0.3, 24, [0, 0, 0], false);
    for (let x = -16; x <= 16; x += 4) {
      // No beam at x=0: it ran straight across the partition chapter
      // sign and cropped its lettering at every hero angle. Beams are
      // I-sections (web + lower flange) so the ceiling reads as structure
      // with a lit edge, not flat bars glued to a slab.
      if (x !== 0) {
        col.box(mats.metal, x, 5.86, 0, 0.16, 0.34, 23.4, [0, 0, 0], false);
        col.bevelBox(mats.metal, x, 5.66, 0, 0.42, 0.07, 23.4, [0, 0, 0], false);
        col.box(dimAccent, x, 5.61, 0, 0.1, 0.03, 23.4, [0, 0, 0], false);
      }
      if (facility && x < 16 && (!low || x % 8 === 0)) for (let z = -7.5; z <= 7.5; z += low ? 7.5 : 5) {
        // Framed light panel: dark housing, recessed diffuser, end caps.
        col.box(mats.dark, x + 2, 5.97, z, 0.86, 0.09, 3.44, [0, 0, 0], false);
        col.box(std(0x708090, 0.55, 0.2, accent, 0.16), x + 2, 5.92, z, 0.62, 0.05, 3.2, [0, 0, 0], false);
        for (const ez of [-1.66, 1.66])
          col.box(mats.metal, x + 2, 5.93, z + ez, 0.9, 0.1, 0.12, [0, 0, 0], false);
      }
    }
    for (let z = -10; z <= 10; z += 5) {
      col.box(mats.dark, 0, 5.98, z, 35, 0.14, 0.2, [0, 0, 0], false);
      col.box(mats.metal, 0, 5.88, z, 35, 0.06, 0.34, [0, 0, 0], false);
    }
  }

  // Ceiling duct runs: segmented round ducts slung below the beams on
  // hangers, with flange rings and elbow drops at both ends, so the
  // ceiling has serviced depth instead of a flat slab with light bars.
  if (chapter !== 3) {
    for (const dz of chapter === 6 ? [-8.7] : [-8.7, 8.7]) {
      col.cyl(mats.metal, 0, 5.28, dz, 0.23, 31, [0, 0, Math.PI / 2], false);
      col.cyl(mats.dark, 0, 5.28, dz + (dz < 0 ? 0.42 : -0.42), 0.11, 31, [0, 0, Math.PI / 2], false);
      for (let x = -14; x <= 14; x += low ? 7 : 4) {
        col.add(UNIT_TORUS, mats.dark,
          mat4(x, 5.28, dz, [0, Math.PI / 2, 0], [0.24, 0.24, 2.6]), false);
        if (chapter !== 6 || Math.abs(x) > 6)
          col.segment(mats.dark, [x, 5.5, dz], [x, 6.0, dz], 0.028, false);
      }
      for (const ex of [-15.5, 15.5]) {
        col.sphere(mats.metal, ex, 5.28, dz, [0.24, 0.24, 0.24], [0, 0, 0], false);
        col.cyl(mats.metal, ex, 4.92, dz, 0.2, 0.72, [0, 0, 0], false);
        col.add(UNIT_TORUS, dimAccent,
          mat4(ex, 4.62, dz, [Math.PI / 2, 0, 0], [0.21, 0.21, 1.6]), false);
      }
    }
  }

  // ---- Perimeter walls (collision shell preserved) ---------------------
  const wallSeg = (x: number, z: number, sx: number, sz: number) => {
    col.box(mats.wall, x, 3, z, sx, 6, sz, [0, 0, 0], false);
    addCollider(colliders, x, z, sx, sz);
  };
  if (chapter === 4) {
    // ABYSS pressure hull: the perimeter is mostly panoramic glass, so
    // the shell is only sill band + header band + corner/centre pillars.
    // The openings (y 0.7..5.6) look into a real ocean volume built by
    // the chapter set metres beyond the hull; colliders stay the full
    // shell so gameplay bounds are unchanged.
    const band = (x: number, z: number, sx: number, sz: number, y0: number, y1: number) =>
      col.box(mats.wall, x, (y0 + y1) / 2, z, sx, y1 - y0, sz, [0, 0, 0], false);
    for (const zz of [-11.3, 11.3]) {
      band(0, zz, 36.6, 0.6, 0, 0.7);
      band(0, zz, 36.6, 0.6, 5.6, 6);
      band(-17.35, zz, 1.9, 0.6, 0.7, 5.6);
      band(17.35, zz, 1.9, 0.6, 0.7, 5.6);
      band(0, zz, zz < 0 ? 1.8 : 5.2, 0.6, 0.7, 5.6); // partition / elevator pillar
      addCollider(colliders, 0, zz, 36.6, 0.6);
    }
    for (const zz of [-11.02, 11.02]) {
      col.bevelBox(mats.metal, 0, 0.74, zz, 34.6, 0.09, 0.16, [0, 0, 0], false);
      col.bevelBox(mats.metal, 0, 5.56, zz, 34.6, 0.09, 0.16, [0, 0, 0], false);
      col.box(dimAccent, 0, 0.66, zz + (zz < 0 ? 0.06 : -0.06), 34.6, 0.035, 0.05, [0, 0, 0], false);
    }
    for (const xx of [-17.3, 17.3]) {
      band(xx, 0, 0.6, 23.2, 0, 0.7);
      band(xx, 0, 0.6, 23.2, 5.6, 6);
      band(xx, -11.15, 0.6, 1.1, 0.7, 5.6);
      band(xx, 11.15, 0.6, 1.1, 0.7, 5.6);
      addCollider(colliders, xx, 0, 0.6, 23.2);
    }
  } else {
    wallSeg(0, -11.3, 36.6, 0.6);
    wallSeg(0, 11.3, 36.6, 0.6);
    wallSeg(-17.3, 0, 0.6, 23.2);
    wallSeg(17.3, 0, 0.6, 23.2);
  }
  if (chapter !== 3 && chapter !== 4) {
    const pilaster = (x: number, z: number, alongX: boolean) => {
      // Twin stiles with a recessed centre channel, stepped base and
      // capital, incised panel seams and scuffed kick zone: a built
      // column in the wall's own dark register, not a flat grey slab.
      // All parts reuse trim/panel/cavity buckets already in the shell.
      const face = alongX ? (z < 0 ? 1 : -1) : (x < 0 ? 1 : -1);
      const put = (mat: THREE.Material, y: number, su: number, sy: number, sv: number, v = 0, u = 0) => {
        if (alongX) col.bevelBox(mat, x + u, y, z + v, su, sy, sv, [0, 0, 0], false);
        else col.bevelBox(mat, x + v, y, z + u, sv, sy, su, [0, 0, 0], false);
      };
      const putBox = (mat: THREE.Material, y: number, su: number, sy: number, sv: number, v = 0, u = 0) => {
        if (alongX) col.box(mat, x + u, y, z + v, su, sy, sv, [0, 0, 0], false);
        else col.box(mat, x + v, y, z + u, sv, sy, su, [0, 0, 0], false);
      };
      const groove = (y: number, su: number, sy: number, v: number, u = 0) => {
        if (alongX) col.box(cavityMat, x + u, y, z + v, su, sy, 0.04, [0, 0, 0], false);
        else col.box(cavityMat, x + v, y, z + u, 0.04, sy, su, [0, 0, 0], false);
      };
      // Rebuild 19: pilasters vary by position (inlay present on 2 of
      // 3, seam/collar heights drift, one stile carries a conduit
      // drop + junction box) so the colonnade is built, not stamped.
      const seed = Math.abs(Math.round((alongX ? x : z) * 2)) % 3;
      for (const u of [-0.185, 0.185]) put(trimMat, 3, 0.18, 6, 0.35, 0, u); // stiles
      putBox(panelMat, 3, 0.19, 4.9, 0.26, face * -0.045);                  // recessed channel
      groove(3, 0.035, 4.9, face * 0.1, -0.06);                              // channel seams
      groove(3, 0.035, 4.9, face * 0.1, 0.06);
      if (seed !== 1) put(dimAccent, 3, 0.035, 4.7, 0.03, face * 0.12);      // dim inlay, recessed
      if (seed === 1) {                                                      // conduit drop instead
        put(cavityMat, 2.3, 0.07, 3.4, 0.07, face * 0.16, 0.185);
        put(panelMat, 2.75, 0.2, 0.3, 0.1, face * 0.17, 0.185);
        put(dimAccent, 2.75, 0.08, 0.08, 0.04, face * 0.23, 0.185);
      }
      for (const y of [2.0 + seed * 0.14, 3.0, 4.0 - seed * 0.11])
        for (const u of [-0.185, 0.185])
          groove(y, 0.16, 0.035, face * 0.185, u);                          // panel seams
      // Stepped base + scuffed kick plate.
      put(trimMat, 0.17, 0.86, 0.34, 0.56, face * 0.08);
      put(panelMat, 0.44, 0.72, 0.2, 0.48, face * 0.05);
      groove(0.14, 0.68, 0.17, face * 0.37);
      groove(0.56, 0.6, 0.04, face * 0.3);
      // Stepped capital.
      put(panelMat, 5.42, 0.72, 0.2, 0.48, face * 0.05);
      put(trimMat, 5.68, 0.84, 0.32, 0.56, face * 0.08);
      groove(5.3, 0.6, 0.04, face * 0.3);
      for (const y of [1.35 + seed * 0.12, 4.65 - seed * 0.09]) {            // collars + grooves
        put(trimMat, y, 0.66, 0.1, 0.44, face * 0.03);
        for (const u of [-0.185, 0.185]) {
          groove(y - 0.09, 0.16, 0.03, face * 0.185, u);
          groove(y + 0.09, 0.16, 0.03, face * 0.185, u);
        }
      }
      groove(0.85, 0.1, 0.34, face * 0.185, seed === 2 ? 0.185 : -0.185);    // wear patch, one stile
      groove(0.62, 0.07, 0.2, face * 0.185, seed === 2 ? -0.185 : 0.185);    // scuff, other stile
      putBox(cavityMat, 5.12, 0.5, 0.05, 0.3, face * 0.1);                   // dust ledge under capital
    };
    for (let x = -15; x <= 15; x += low ? 10 : 5) {
      pilaster(x, -10.82, true);
      // No pilaster behind the elevator doors / across the dawn window.
      if (Math.abs(x) > (chapter === 6 ? 5 : 0)) pilaster(x, 10.82, true);
    }
    for (let z = -8; z <= 8; z += low ? 8 : 4) { pilaster(-16.82, z, false); pilaster(16.82, z, false); }
  }

  // Wall dressing: skirting, chair rails and recessed panel frames so
  // perimeter walls read as built architecture with a lit mid-tone band,
  // not flat black slabs. All instanced through the shell collector.
  if (chapter !== 3 && chapter !== 4) {
    const skirt = trimMat;
    const frameMat = trimMat;
    const insetMat = panelMat;
    // Rebuild 21 panel detail register: worn light steel for pipes,
    // louvres, bezels, hinges and ledges (catches raking light),
    // near-black rubber cable against the mid plate, and one muted
    // amber lamp tone. Light-dark separation, not brighter plates,
    // is what stops the bay reading as a black rectangle.
    const panelLight = std(0x8090a0, 0.42, 0.65);
    const cableMat = std(0x202830, 0.78, 0.18);
    const lampMat = glowMat(0xffa848, 0.42);
    // Rebuild 25 shared bay materials: one live-screen texture and
    // one warning stencil for every service bay (collector buckets,
    // not per-bay draws).
    const bayScreenMat = new THREE.MeshBasicMaterial({
      map: screenTexture('PWR // BUS', accentCss), color: 0xc4d2d6 });
    screenPulse.push({ mat: bayScreenMat, base: bayScreenMat.color.clone(), phase: 0.7 });
    const bayWarnMat = new THREE.MeshBasicMaterial({
      map: signTexture('400V', 'NGUY HIỂM ĐIỆN', '#ffb454'), color: 0xe8e2d4 });
    // Framed-register screens are wide/short wells; the shared bay
    // texture squashes unreadably into them. A cropped clone (same
    // texture, centre band) keeps glyphs at true aspect.
    const framedScreenTex = bayScreenMat.map!.clone();
    framedScreenTex.repeat.set(1, 0.36); framedScreenTex.offset.set(0, 0.32);
    framedScreenTex.needsUpdate = true;
    const framedScreenMat = new THREE.MeshBasicMaterial({
      map: framedScreenTex, color: 0xc4d2d6 });
    screenPulse.push({ mat: framedScreenMat, base: framedScreenMat.color.clone(), phase: 1.1 });
    const labelMat = std(0xb8b09a, 0.68, 0.08);
    const hazardMat = std(0x8f7434, 0.66, 0.2); // worn stencil ochre
    // Rebuild 26: kit chamferPlateGeo bakes wear + a pressed frame
    // ring into vertex colours; a plain std() material ignores both
    // and the leaf renders as one flat slab (the audit read). One
    // shared vertex-coloured clone per tone, never per bay.
    const plateVC = (color: number, rough = 0.58, metal = 0.4) => {
      const m = std(color, rough, metal).clone();
      m.vertexColors = true; m.envMapIntensity = 0.55;
      return m;
    };
    const bayDoorVC = plateVC(0x828f82);
    // Filter vessel register: lighter than the door so the cylinder
    // models against it, with a deep shade tone for the far limb.
    const filterMat = std(0x6e7d74, 0.48, 0.55);
    const filterShade = std(0x3a4540, 0.62, 0.45);
    const fluidMat = glowMat(0x63c8b4, 0.38); // sight-glass fluid
    for (const zz of chapter === 6 ? [-10.94] : [-10.94, 10.94]) {
      col.box(skirt, 0, 0.19, zz, 34.6, 0.38, 0.1, [0, 0, 0], false);
      col.box(mats.metal, 0, 1.08, zz, 34.6, 0.07, 0.09, [0, 0, 0], false);
      col.box(frameMat, 0, 3.62, zz, 34.6, 0.09, 0.09, [0, 0, 0], false);
      col.box(dimAccent, 0, 3.52, zz, 34.6, 0.035, 0.06, [0, 0, 0], false);
    }
    for (const xx of [-16.94, 16.94]) {
      col.box(skirt, xx, 0.19, 0, 0.1, 0.38, 22.6, [0, 0, 0], false);
      col.box(mats.metal, xx, 1.08, 0, 0.09, 0.07, 22.6, [0, 0, 0], false);
      col.box(frameMat, xx, 3.62, 0, 0.09, 0.09, 22.6, [0, 0, 0], false);
      col.box(dimAccent, xx, 3.52, 0, 0.06, 0.035, 22.6, [0, 0, 0], false);
    }
    // Wall service bay (rebuild 25): ONE monolithic powder-coated
    // cabinet, not a grid of modules. Rebuild 24's DIN rows of equal
    // breaker/relay boxes with labels, LED studs, duct slot ticks
    // and hazard ticks read as toy bricks (user audit). Now: deep
    // chamfered carcass on a heavy plinth with a sloped hood, a
    // single door slab with incised seams, hinge barrels and a
    // lever latch; features are large, unequal and mostly recessed
    // — glass screen well, two round gauges of different sizes,
    // flush warning stencil, a recessed breaker channel where only
    // grouped toggle levers break the surface, a continuous louvre
    // field, a strapped filter vessel, curved trunking entering
    // through glands. Olive-charcoal powder coat, worn steel
    // arrises, baked AO strips. Variant mirrors the cabinet and
    // changes needle/lever states only.
    const panelFrame = (x: number, z: number, alongX: boolean, face = 1, seed = 0) => {
      const variant = ((seed % 4) + 4) % 4;
      const m = variant % 2 ? -1 : 1;
      const cavity = cavityMat;
      const shell = std(0x556257, 0.62, 0.35);       // olive-charcoal coat
      const fieldMat = std(0x4e5a50, 0.72, 0.3);
      const wornMat = std(0x9aa39c, 0.42, 0.65);
      const put = (mat: THREE.Material, u: number, yy: number, v: number, su: number, sy: number,
        depth = 0.05, tilt = 0) => {
        if (alongX) col.box(mat, x + m * u, yy, z + face * v, su, sy, depth, [face * tilt, 0, 0], false);
        else col.box(mat, x + face * v, yy, z + m * u, depth, sy, su, [0, 0, -face * tilt], false);
      };
      const putBevel = (mat: THREE.Material, u: number, yy: number, v: number,
        su: number, sy: number, depth: number, tilt = 0) => {
        if (alongX) col.bevelBox(mat, x + m * u, yy, z + face * v, su, sy, depth, [face * tilt, 0, 0], false);
        else col.bevelBox(mat, x + face * v, yy, z + m * u, depth, sy, su, [0, 0, -face * tilt], false);
      };
      const putCyl = (mat: THREE.Material, u: number, yy: number, v: number, r: number, len: number) => {
        if (alongX) col.cyl(mat, x + m * u, yy, z + face * v, r, len, [Math.PI / 2, 0, 0], false);
        else col.cyl(mat, x + face * v, yy, z + m * u, r, len, [0, 0, Math.PI / 2], false);
      };
      // Rebuild 30 hero cylinder: 24-seg unit for gauge/vessel
      // faces the player inspects (9-seg read as octagon Lego).
      const putCylHi = (mat: THREE.Material, u: number, yy: number, v: number, r: number, len: number) => {
        const [wx, wy, wz] = world(u, yy, v);
        const e: [number, number, number] = alongX ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2];
        col.add(UNIT_CYL_HI, mat, mat4(wx, wy, wz, e, [r, len, r]), false);
      };
      const putCylV = (mat: THREE.Material, u: number, yy: number, v: number, r: number, len: number) => {
        const [wx, wy, wz] = world(u, yy, v);
        col.cyl(mat, wx, wy, wz, r, len, [0, 0, 0], false);
      };
      const world = (u: number, yy: number, v: number): [number, number, number] =>
        alongX ? [x + m * u, yy, z + face * v] : [x + face * v, yy, z + m * u];
      const putPlane = (mat: THREE.Material, u: number, yy: number, v: number,
        pw: number, ph: number) => {
        const [wx, wy, wz] = world(u, yy, v);
        const yaw = alongX ? (face > 0 ? 0 : Math.PI) : (face > 0 ? Math.PI / 2 : -Math.PI / 2);
        col.plane(mat, wx, wy, wz, pw, ph, [0, yaw, 0], false);
      };
      const seg = (mat: THREE.Material, u1: number, y1: number, v1: number,
        u2: number, y2: number, v2: number, r: number) =>
        col.segment(mat, world(u1, y1, v1), world(u2, y2, v2), r, false);
      const pipe = (mat: THREE.Material, pts: [number, number, number][], r: number) =>
        col.conduit(mat, pts.map(([u, yy, v]) => world(u, yy, v)), r, false);
      // --- Carcass: plinth, deep chamfered body, hood, sill ledge
      putBevel(std(0x2c332f, 0.78, 0.3), 0, 1.08, 0.2, 3.5, 0.24, 0.52); // plinth
      put(cavity, 0, 0.94, 0.3, 3.3, 0.05, 0.4);                        // plinth shadow
      putBevel(shell, 0, 2.34, 0.17, 3.34, 2.34, 0.36);                 // carcass
      putBevel(shell, 0, 3.58, 0.26, 3.46, 0.1, 0.62, 0.38);            // sloped hood
      putBevel(std(0x424e46, 0.7, 0.35), 0, 1.22, 0.26, 3.46, 0.12, 0.5); // sill ledge
      put(wornMat, 0, 1.29, 0.6, 3.3, 0.022, 0.02);                     // worn sill arris
      put(cavity, 0, 1.08, 0.47, 3.1, 0.13, 0.03);                      // plinth recess
      put(wornMat, 0, 1.0, 0.48, 3.1, 0.025, 0.02);                     // kick arris
      // Carcass cheeks (rebuild 26): recessed side field, lit crown
      // rail, shadow foot and a vertical stiffener, so the cabinet
      // models in three-quarter view instead of a blank olive wall.
      for (const sx of [-1, 1]) {
        put(fieldMat, sx * 1.675, 2.34, 0.17, 0.025, 1.84, 0.29);
        put(wornMat, sx * 1.69, 3.28, 0.17, 0.02, 0.04, 0.31);
        put(cavity, sx * 1.69, 1.42, 0.17, 0.02, 0.06, 0.31);
        putBevel(std(0x46524a, 0.66, 0.36), sx * 1.69, 2.34, 0.17, 0.045, 1.88, 0.08);
        putBevel(shell, sx * 1.7, 3.52, 0.3, 0.05, 0.16, 0.44, 0.38);   // hood cheek
      }
      // Rebuild 29 carcass finish: worn vertical arrises on both
      // front corners, hood underside shade, and a cable tray under
      // the sill with two drops into the plinth - one cast shell
      // with services, not stacked slabs.
      for (const sx of [-1, 1])
        put(wornMat, sx * 1.66, 2.34, 0.36, 0.025, 2.2, 0.025);
      put(cavity, 0, 3.5, 0.44, 3.3, 0.05, 0.3, 0.38);
      putBevel(std(0x424e46, 0.7, 0.35), -0.4, 1.13, 0.52, 2.2, 0.07, 0.3);
      pipe(cableMat, [[-1.2, 1.16, 0.52], [-0.4, 1.1, 0.56], [0.5, 1.16, 0.52]], 0.026);
      pipe(panelLight, [[0.62, 1.14, 0.5], [0.62, 0.94, 0.42], [0.8, 0.78, 0.3]], 0.032);
      // --- Door face (rebuild 26): kit chamfer plate with its
      // pressed frame ring + baked wear, rendered through the shared
      // vertex-coloured material. Inside the ring, three recessed
      // register fields at two depths (upper machinery, lower-left
      // breakers, lower-right louvre/filter) each framed by long
      // lit/shadow rails — formed sheet steel, not one flat leaf
      // with stickers. Features sit proud of the fields.
      const doorYaw = alongX ? (face > 0 ? 0 : Math.PI)
        : (face > 0 ? Math.PI / 2 : -Math.PI / 2);
      const doorBase = new THREE.Matrix4()
        .makeTranslation(...world(0, 2.36, 0.37))
        .multiply(new THREE.Matrix4().makeRotationY(doorYaw));
      col.local(chamferPlateGeo(3.06, 2.1, 0.09), bayDoorVC, doorBase,
        0, 0, 0, [0, 0, 0], [1, 1, 1], false);
      const register = (cu: number, cy: number, w: number, h: number, v: number) => {
        put(fieldMat, cu, cy, v, w, h, 0.02);
        // Rebuild 29 pressed-well occlusion: deep shade under the
        // head reveal, bounce line at the foot, darker hinge-side
        // wall - the field is a recess, not a flat inset rectangle.
        put(cavity, cu, cy + h / 2 - 0.045, v + 0.012, w * 0.97, 0.07, 0.012);
        put(wornMat, cu, cy - h / 2 + 0.03, v + 0.012, w * 0.97, 0.022, 0.012);
        put(cavity, cu - w / 2 + 0.035, cy, v + 0.012, 0.05, h * 0.94, 0.012);
        put(std(0x5d6a5f, 0.62, 0.4), cu + w / 2 - 0.03, cy, v + 0.012, 0.03, h * 0.94, 0.012);
        putBevel(wornMat, cu, cy + h / 2, v + 0.014, w, 0.035, 0.03);
        putBevel(cavity, cu, cy - h / 2, v + 0.014, w, 0.045, 0.03);
        putBevel(std(0x5d6a5f, 0.62, 0.4), cu - w / 2, cy, v + 0.014, 0.035, h, 0.03);
        putBevel(std(0x424e46, 0.68, 0.34), cu + w / 2, cy, v + 0.014, 0.035, h, 0.03);
      };
      register(-0.18, 2.96, 2.78, 0.8, 0.428);                           // upper field
      register(-0.52, 1.99, 2.12, 1.0, 0.436);                           // breaker field, prouder
      register(1.08, 1.98, 0.82, 1.08, 0.428);                           // louvre/filter field
      put(cavity, 0.68, 2.36, 0.452, 0.02, 1.94, 0.015);                // leaf seam
      put(wornMat, 0.7, 2.36, 0.452, 0.012, 1.94, 0.015);                // seam arris
      put(hazardMat, -0.18, 1.36, 0.44, 2.78, 0.05, 0.02);              // foot stencil band
      put(cavity, -0.6, 1.36, 0.455, 1.1, 0.016, 0.012);
      for (const hy of [1.72, 3.0]) {                                    // hinge barrels + leaves
        putCylV(panelLight, -1.58, hy, 0.42, 0.05, 0.44);
        putCylV(cavity, -1.58, hy + 0.25, 0.42, 0.062, 0.055);
        putCylV(cavity, -1.58, hy - 0.25, 0.42, 0.062, 0.055);
        putBevel(panelLight, -1.47, hy, 0.44, 0.18, 0.3, 0.03);
        putBevel(fieldMat, -1.66, hy, 0.3, 0.1, 0.34, 0.2);
      }
      putBevel(cavity, 1.42, 2.36, 0.45, 0.14, 0.6, 0.04);              // latch back plate
      putBevel(panelLight, 1.42, 2.36, 0.48, 0.09, 0.52, 0.05);         // latch escutcheon
      seg(panelLight, 1.42, 2.44, 0.54, 1.3, 2.44, 0.58, 0.03);         // latch lever
      seg(panelLight, 1.3, 2.44, 0.58, 1.3, 2.26, 0.58, 0.027);         // lever grip
      col.sphere(panelLight, ...world(1.3, 2.24, 0.58), [0.04, 0.04, 0.04], [0, 0, 0], false);
      // --- Screen well: deep bezel, live glass, reflection sheet
      put(cavity, -0.82, 2.98, 0.44, 1.12, 0.7, 0.07);
      put(panelLight, -0.82, 3.35, 0.48, 1.12, 0.045, 0.05);
      put(fieldMat, -0.82, 2.61, 0.48, 1.12, 0.045, 0.05);
      putPlane(bayScreenMat, -0.82, 2.98, 0.485, 1.0, 0.6);
      putPlane(mats.glass, -0.82, 2.98, 0.5, 1.02, 0.62);
      // Rebuild 29 glass-well depth: angled reveal walls, rubber
      // gasket line inside the bezel, bezel shadow across the glass
      // head and two diagonal reflection streaks over the pane.
      put(cavity, -0.82, 3.3, 0.47, 1.04, 0.07, 0.06, 0.55);
      put(std(0x5c6a64, 0.6, 0.4), -0.82, 2.66, 0.47, 1.04, 0.07, 0.06, -0.55);
      put(cavity, -0.82, 3.24, 0.505, 1.0, 0.05, 0.012);
      seg(wornMat, -1.18, 3.26, 0.515, -0.62, 2.72, 0.515, 0.02);
      seg(panelLight, -0.98, 3.28, 0.515, -0.52, 2.84, 0.515, 0.009);
      // Machined status strip under the screen: flush lenses only.
      putBevel(fieldMat, -0.82, 2.52, 0.45, 1.0, 0.09, 0.04);
      for (let i = 0; i < 3; i++)
        putCyl(i === variant % 3 ? lampMat : dimAccent, -1.14 + i * 0.32, 2.52, 0.475, 0.026, 0.02);
      // --- Gauges: one large, one small, glass over warm dials
      const gauge = (gu: number, gy: number, r: number, needle: number) => {
        // Rebuild 29 instrument: shadow socket, tapered rear can,
        // stepped bezel (dark outer ring, worn lip, rubber gasket),
        // recessed shaded dial with radial ticks + danger arc,
        // tapered needle with counterweight and cast shadow, domed
        // hub, CONVEX glass dome with two glints, bezel screws and
        // a copper impulse pipe dropping to the register below.
        putCylHi(cavity, gu, gy - r * 0.06, 0.445, r * 1.18, 0.03);     // socket shadow
        putCylHi(fieldMat, gu, gy, 0.47, r * 1.08, 0.1);                // rear can, round
        putCylHi(std(0x39423e, 0.58, 0.45), gu, gy, 0.515, r * 1.04, 0.05); // outer bezel
        putCylHi(panelLight, gu, gy, 0.555, r * 0.97, 0.045);           // worn lip, prouder
        putCylHi(cavity, gu, gy, 0.555, r * 0.9, 0.03);                 // gasket
        putCylHi(std(0xcabfa2, 0.62, 0.1), gu, gy, 0.53, r * 0.86, 0.025); // dial, deeper recess
        putCylHi(std(0x8f8266, 0.7, 0.08), gu, gy - r * 0.34, 0.538, r * 0.62, 0.012); // dial foot shade
        // Machined bezel rings (rebuild 30): dark outer torus +
        // worn inner torus stand proud of the recessed dial, so
        // the instrument has a turned-metal rim, not flat discs.
        for (const [rr, tube, vv2, mm] of [[1.0, 0.14, 0.56, std(0x2c3530, 0.5, 0.6)],
          [0.9, 0.1, 0.585, wornMat]] as const) {
          const [wx, wy, wz] = world(gu, gy, vv2);
          col.add(ringGeo(r * rr, r * tube), mm,
            mat4(wx, wy, wz, alongX ? [0, face > 0 ? 0 : Math.PI, 0]
              : [0, face > 0 ? Math.PI / 2 : -Math.PI / 2, 0]), false);
        }
        for (let i = 0; i <= 10; i++) {                                 // radial ticks
          const a = Math.PI * (0.84 - i * 0.168), major = i % 5 === 0;
          seg(i >= 9 ? std(0x8a3a30, 0.55, 0.2) : cavity,
            gu + Math.cos(a) * r * (major ? 0.6 : 0.66), gy + Math.sin(a) * r * (major ? 0.6 : 0.66), 0.562,
            gu + Math.cos(a) * r * 0.78, gy + Math.sin(a) * r * 0.78, 0.548, major ? 0.011 : 0.007);
        }
        for (let i = 0; i < 3; i++) {                                   // danger arc
          const a = -0.28 + i * 0.24;
          seg(std(0x8a3a30, 0.55, 0.2),
            gu + Math.cos(a) * r * 0.8, gy + Math.sin(a) * r * 0.8, 0.546,
            gu + Math.cos(a + 0.24) * r * 0.8, gy + Math.sin(a + 0.24) * r * 0.8, 0.546, 0.013);
        }
        seg(std(0x8a7f68, 0.7, 0.05), gu + r * 0.05, gy - r * 0.07, 0.544, // needle shadow
          gu + Math.cos(needle) * r * 0.74 + r * 0.05, gy + Math.sin(needle) * r * 0.74 - r * 0.07, 0.544, 0.011);
        seg(std(0x8a3a30, 0.55, 0.2), gu, gy, 0.575,
          gu + Math.cos(needle) * r * 0.74, gy + Math.sin(needle) * r * 0.74, 0.575, 0.013); // needle
        seg(cavity, gu, gy, 0.572,
          gu - Math.cos(needle) * r * 0.3, gy - Math.sin(needle) * r * 0.3, 0.572, 0.02);   // counterweight
        col.sphere(cavity, ...world(gu, gy, 0.578),
          alongX ? [r * 0.17, r * 0.17, r * 0.12] : [r * 0.12, r * 0.17, r * 0.17], [0, 0, 0], false); // domed hub
        col.add(UNIT_SPHERE_HI, mats.glass, mat4(...world(gu, gy, 0.56), [0, 0, 0],
          alongX ? [r * 0.9, r * 0.9, r * 0.42] : [r * 0.42, r * 0.9, r * 0.9]), false); // convex glass, smooth
        seg(wornMat, gu - r * 0.52, gy + r * 0.58, 0.63,
          gu - r * 0.08, gy + r * 0.18, 0.66, r * 0.045);               // dome glint
        seg(panelLight, gu - r * 0.3, gy + r * 0.72, 0.6,
          gu + r * 0.18, gy + r * 0.42, 0.63, r * 0.022);               // rim glint
        for (const sa of [0.5, 2.6, 4.7])                               // bezel screws
          putCyl(panelLight, gu + Math.cos(sa) * r * 1.0, gy + Math.sin(sa) * r * 1.0, 0.568, r * 0.07, 0.018);
        pipe(std(0x8a5a3c, 0.45, 0.7), [[gu, gy - r * 1.05, 0.5],
          [gu, gy - r * 1.7, 0.48], [gu + r * 0.55, gy - r * 1.95, 0.46]], 0.016); // impulse pipe
        putCylV(panelLight, gu, gy - r * 1.12, 0.5, 0.03, 0.045);       // union nut
      };
      gauge(0.08, 3.04, 0.21, 0.7 + variant * 0.45);
      gauge(0.52, 2.9, 0.125, 2.15 - variant * 0.4);
      // --- Warning stencil in a riveted frame on the door
      putBevel(fieldMat, 1.08, 3.08, 0.445, 0.72, 0.42, 0.035);
      put(cavity, 1.08, 3.08, 0.46, 0.66, 0.36, 0.03);
      putPlane(bayWarnMat, 1.08, 3.08, 0.48, 0.6, 0.31);
      put(wornMat, 1.08, 3.3, 0.465, 0.72, 0.025, 0.02);
      put(labelMat, 1.08, 2.8, 0.445, 0.44, 0.04, 0.015);
      put(cavity, 1.02, 2.8, 0.455, 0.3, 0.014, 0.01);
      // --- Recessed breaker channel: shadow slot, grouped levers
      const channel = (cy: number, cu: number, len: number, hh: number, knobs: boolean) => {
        put(std(0x1e2622, 0.85, 0.25), cu, cy, 0.44, len, hh, 0.05);
        // Rebuild 26: inner back plate one tone up from the slot and
        // a continuous pivot rail the levers hang from, so the
        // channel has a floor and hardware, not a black rectangle
        // with tick marks.
        put(std(0x323e38, 0.78, 0.32), cu, cy, 0.458, len * 0.96, hh * 0.8, 0.02);
        put(panelLight, cu, cy + hh / 2, 0.47, len, 0.022, 0.04);
        put(fieldMat, cu, cy - hh / 2, 0.47, len, 0.022, 0.04);
        put(std(0x646e6a, 0.52, 0.55), cu, cy, 0.482, len * 0.94, 0.028, 0.03);
        // Rebuild 29 wired raceway: cable loom along the channel
        // floor + occlusion shade under the head rail.
        seg(cableMat, cu - len * 0.46, cy - hh * 0.3, 0.478, cu + len * 0.46, cy - hh * 0.3, 0.478, 0.02);
        seg(std(0x8a5a3c, 0.45, 0.7), cu - len * 0.44, cy - hh * 0.14, 0.486, cu + len * 0.44, cy - hh * 0.14, 0.486, 0.012);
        put(cavity, cu, cy + hh * 0.4, 0.466, len * 0.96, hh * 0.16, 0.012);
        for (const sx of [-1, 1])
          putBevel(fieldMat, cu + sx * len / 2, cy, 0.47, 0.045, hh, 0.055);
        const groups = [[3, 0.05], [2, 0.36], [4, 0.6], [1, 0.9]] as const;
        let gi = 0;
        for (const [count, at] of groups) {
          if ((gi + variant) % 4 === 3) {
            putBevel(fieldMat, cu - len / 2 + len * at + 0.09, cy, 0.475,
              len * 0.14, hh * 0.82, 0.045);                             // blank cover
            put(cavity, cu - len / 2 + len * at + 0.09, cy, 0.5,
              len * 0.08, 0.03, 0.015);                                  // cover finger recess
            put(wornMat, cu - len / 2 + len * at + 0.09, cy + hh * 0.41, 0.5,
              len * 0.14, 0.018, 0.015);                                 // cover top arris
            for (const cdx of [-0.09, 0.09])                             // cover screws
              putCyl(panelLight, cu - len / 2 + len * at + 0.09 + cdx, cy + hh * 0.3, 0.505, 0.016, 0.014);
          } else if (knobs && gi === 1) {
            for (let i = 0; i < 2; i++) {                                // rotary selectors
              const ku = cu - len / 2 + len * at + i * 0.24;
              putCyl(panelLight, ku, cy, 0.48, 0.075, 0.05);
              putCyl(cavity, ku, cy, 0.52, 0.058, 0.05);
              seg(wornMat, ku, cy, 0.55, ku + Math.cos(0.8 + i * 1.7 + variant) * 0.05,
                cy + Math.sin(0.8 + i * 1.7 + variant) * 0.05, 0.55, 0.011);
            }
          } else {
            for (let i = 0; i < count; i++) {
              const lu = cu - len / 2 + len * at + i * 0.1;
              const on = (i + gi + variant) % 3 !== 1;
              seg(panelLight, lu - 0.035, cy, 0.5, lu + 0.035, cy, 0.5, 0.017); // pivot barrel
              // Rebuild 30 round toggle: tapered shaft leaning to
              // its state + ball tip, throw varies per lever - the
              // equal boxes were Lego pegs.
              const lean = (on ? 1 : -1) * (0.3 + ((i * 7 + gi * 3) % 3) * 0.07);
              seg(std(0x22282a, 0.6, 0.3), lu, cy, 0.51,
                lu, cy + lean * hh * 0.52, 0.575, 0.021);
              col.add(UNIT_SPHERE, panelLight,
                mat4(...world(lu, cy + lean * hh * 0.56, 0.58), [0, 0, 0],
                  [0.03, 0.03, 0.03]), false);                           // ball tip
              put(on ? dimAccent : lampMat, lu, cy + hh * 0.4, 0.475,
                0.05, 0.016, 0.02);                                      // flush indicator
            }
          }
          gi++;
        }
      };
      channel(2.24, -0.52, 2.0, 0.34, false);
      channel(1.74, -0.52, 2.0, 0.3, true);
      // Copper busbar running the length of the lower channel.
      put(std(0x8a5a3c, 0.45, 0.7), -0.52, 1.52, 0.46, 1.9, 0.035, 0.03);
      // --- Louvre field, right column: framed opening, thick
      // continuous blades with shadow gaps (rebuild 26).
      put(cavity, 1.08, 2.24, 0.44, 0.8, 0.52, 0.05);
      // Rebuild 29 deep vent well: six continuous blades with folded
      // lip highlights and shadow gaps, a darker rear blade row
      // offset half a pitch, mesh verticals behind, centre mullion,
      // dust-darkening toward the foot, jamb screws.
      for (const fx of [-0.24, 0, 0.24])
        put(std(0x2c3632, 0.7, 0.3), 1.08 + fx, 2.24, 0.452, 0.014, 0.48, 0.012);
      for (let i = 0; i < 6; i++) {
        const by = 2.465 - i * 0.09;
        put(std(0x1c2420, 0.8, 0.25), 1.08, by + 0.045, 0.462, 0.68, 0.055, 0.02, 0.85); // rear row
        put(i === 0 ? panelLight : i > 3 ? std(0x4c5652, 0.62, 0.45) : std(0x646e6a, 0.55, 0.5),
          1.08, by, 0.492, 0.7, 0.062, 0.03, 0.85);                                     // blade
        put(wornMat, 1.08, by - 0.032, 0.512, 0.7, 0.014, 0.012, 0.2);                  // folded lip
        put(cavity, 1.08, by - 0.052, 0.47, 0.7, 0.026, 0.012);                         // shadow gap
      }
      putBevel(fieldMat, 1.08, 2.24, 0.5, 0.035, 0.54, 0.045);                          // centre mullion
      put(wornMat, 1.065, 2.24, 0.525, 0.01, 0.5, 0.01);
      put(panelLight, 1.08, 2.52, 0.47, 0.8, 0.03, 0.04);
      put(cavity, 1.08, 1.97, 0.47, 0.8, 0.04, 0.04);
      putBevel(fieldMat, 1.08, 1.945, 0.5, 0.82, 0.035, 0.09);                          // drip tray
      for (const sx of [-1, 1]) {
        putBevel(fieldMat, 1.08 + sx * 0.39, 2.24, 0.47, 0.05, 0.56, 0.055);
        for (const sy of [2.05, 2.43])
          putCyl(panelLight, 1.08 + sx * 0.39, sy, 0.505, 0.018, 0.016);                // jamb screws
      }
      // --- Filter vessel (rebuild 26): a pressure canister that
      // reads as a tank at hero distance — proud of the door on
      // bracket arms, domed caps, lighter steel with a worn
      // highlight limb and shaded far limb, strap bands with front
      // buckles, a riveted data plate, an external sight-glass tube
      // with a fluid column plumbed top and bottom, a flanged neck
      // with a spoked valve wheel, inlet elbow from the trunk and a
      // valved drain to the sill. The rebuild-25 dark cylinder with
      // one amber dot read as a toy bottle.
      const vu = 1.08, vv = 0.56, vr = 0.165;
      // Rebuild 30: smooth 24-seg vessel + domes (9-seg body read
      // as a faceted toy bottle at hero distance).
      col.add(UNIT_CYL_HI, filterMat, mat4(...world(vu, 1.63, vv), [0, 0, 0], [vr, 0.42, vr]), false);
      col.add(UNIT_SPHERE_HI, filterMat, mat4(...world(vu, 1.85, vv), [0, 0, 0], [vr, 0.09, vr]), false);
      col.add(UNIT_SPHERE_HI, filterShade, mat4(...world(vu, 1.41, vv), [0, 0, 0], [vr, 0.075, vr]), false);
      // Weld seam rings where domes meet the shell.
      for (const wy of [1.83, 1.44])
        col.add(ringGeo(vr * 0.99, 0.012), filterShade,
          mat4(...world(vu, wy, vv), [Math.PI / 2, 0, 0]), false);
      put(wornMat, vu - 0.09, 1.63, vv + 0.145, 0.045, 0.42, 0.02);     // highlight limb
      put(filterShade, vu + 0.12, 1.63, vv + 0.12, 0.05, 0.42, 0.02);   // shaded limb
      for (const by of [1.5, 1.77]) {
        putCylV(cavity, vu, by, vv, vr + 0.012, 0.06);                   // strap band
        putBevel(panelLight, vu, by, vv + vr + 0.01, 0.1, 0.075, 0.035); // buckle
        put(cavity, vu, by, 0.46, 0.13, 0.055, 0.24);                    // bracket arm
      }
      putBevel(std(0x8a927f, 0.6, 0.35), vu, 1.635, vv + vr + 0.004, 0.13, 0.16, 0.015); // data plate
      for (let i = 0; i < 3; i++)
        put(cavity, vu, 1.68 - i * 0.045, vv + vr + 0.014, 0.085 - i * 0.018, 0.014, 0.008);
      // Sight-glass tube left of the vessel, plumbed into both caps.
      const su = vu - 0.27;
      putCylV(mats.glass, su, 1.63, vv + 0.03, 0.034, 0.44);
      putCylV(fluidMat, su, 1.55, vv + 0.03, 0.021, 0.27);              // fluid column
      for (const fy of [1.86, 1.4]) {
        putCylV(panelLight, su, fy, vv + 0.03, 0.047, 0.055);            // tube fitting
        seg(panelLight, su, fy, vv + 0.03, vu - 0.1, fy, vv, 0.024);     // tapping pipe
      }
      // Neck flange, valve stem and spoked handwheel.
      putCylV(panelLight, vu, 1.95, vv, 0.082, 0.05);
      putCylV(filterShade, vu, 2.0, vv, 0.05, 0.07);
      putCylV(panelLight, vu, 2.06, vv, 0.026, 0.09);
      col.add(UNIT_TORUS, std(0x8a3a30, 0.55, 0.4),
        mat4(...world(vu, 2.12, vv), [Math.PI / 2, 0, 0], [0.105, 0.105, 1.5]), false);
      seg(std(0x8a3a30, 0.55, 0.4), vu - 0.1, 2.12, vv, vu + 0.1, 2.12, vv, 0.014);
      seg(std(0x8a3a30, 0.55, 0.4), vu, 2.12, vv - 0.1, vu, 2.12, vv + 0.1, 0.014);
      // Mini pressure gauge on a stalk beside the neck.
      seg(panelLight, vu - 0.14, 1.92, vv + 0.02, vu - 0.17, 2.02, vv + 0.08, 0.018);
      putCyl(panelLight, vu - 0.17, 2.05, vv + 0.09, 0.058, 0.04);
      putCyl(std(0xcfc8b4, 0.62, 0.1), vu - 0.17, 2.05, vv + 0.115, 0.047, 0.02);
      seg(std(0x8a3a30, 0.55, 0.2), vu - 0.17, 2.05, vv + 0.13,
        vu - 0.14, 2.085, vv + 0.13, 0.008);
      // Inlet elbow from the trunk side into the dome shoulder.
      pipe(std(0x646e6a, 0.5, 0.55), [[1.46, 2.12, 0.44], [1.34, 2.04, 0.52],
        [vu + 0.1, 1.96, vv]], 0.042);
      putCylV(panelLight, vu + 0.1, 1.94, vv, 0.058, 0.05);              // inlet flange
      // Valved drain from the bottom cap down to the sill.
      pipe(std(0x646e6a, 0.5, 0.55), [[vu, 1.36, vv], [vu, 1.26, 0.5],
        [0.94, 1.19, 0.42]], 0.034);
      seg(panelLight, 0.94, 1.19, 0.42, 0.94, 1.3, 0.5, 0.018);
      col.add(UNIT_TORUS, std(0x8a3a30, 0.55, 0.4),
        mat4(...world(0.94, 1.33, 0.52), alongX ? [0, 0, 0] : [0, Math.PI / 2, 0],
          [0.055, 0.055, 1.4]), false);
      // --- Services: header pipe, curved drops with glands, trunk
      seg(panelLight, -1.95, 3.84, 0.24, 1.95, 3.84, 0.24, 0.048);      // header pipe
      pipe(cableMat, [[-1.95, 3.7, 0.3], [-0.6, 3.64, 0.32], [0.8, 3.7, 0.3],
        [1.95, 3.66, 0.28]], 0.027);                                     // sagging cable
      for (const du of [-0.82, 0.3, 1.08]) {
        pipe(panelLight, [[du, 3.84, 0.24], [du, 3.68, 0.3], [du, 3.58, 0.36]], 0.036);
        putCylV(panelLight, du, 3.56, 0.36, 0.062, 0.07);                // gland nut
        putCylV(cavity, du, 3.5, 0.36, 0.048, 0.05);                     // cable seal
      }
      for (const cu of [-1.5, 0.65]) put(cavity, cu, 3.84, 0.24, 0.07, 0.14, 0.14);
      // Vertical trunking beside the cabinet, curved cable to rail.
      putBevel(shell, 1.94, 2.3, 0.16, 0.3, 2.7, 0.22);
      put(cavity, 1.94, 2.3, 0.28, 0.02, 2.5, 0.02);                    // trunk seam
      col.add(UNIT_CYL_HI, filterMat, mat4(...world(1.94, 2.62, 0.34), [0, 0, 0], [0.13, 0.42, 0.13]), false); // junction canister, smooth
      col.add(UNIT_SPHERE_HI, filterMat, mat4(...world(1.94, 2.83, 0.34), [0, 0, 0], [0.13, 0.06, 0.13]), false);
      col.add(UNIT_SPHERE_HI, filterShade, mat4(...world(1.94, 2.41, 0.34), [0, 0, 0], [0.13, 0.055, 0.13]), false);
      putCylV(panelLight, 1.94, 2.88, 0.34, 0.07, 0.05);                 // neck flange
      putCylV(cavity, 1.94, 2.5, 0.34, 0.14, 0.05);                      // strap band
      put(wornMat, 1.875, 2.62, 0.45, 0.035, 0.34, 0.018);               // highlight limb
      put(fluidMat, 2.005, 2.58, 0.445, 0.026, 0.22, 0.015);             // sight strip
      putCyl(lampMat, 1.94, 2.74, 0.465, 0.03, 0.03);                    // flush lens
      pipe(panelLight, [[1.8, 2.62, 0.3], [1.66, 2.62, 0.34], [1.6, 2.5, 0.38]], 0.04);
      for (const cy of [1.42, 3.18]) put(fieldMat, 1.94, cy, 0.24, 0.36, 0.07, 0.14);
      pipe(cableMat, [[1.94, 1.0, 0.24], [1.9, 0.72, 0.2], [1.72, 0.5, 0.14]], 0.032);
      pipe(cableMat, [[-0.82, 1.14, 0.3], [-0.86, 0.86, 0.22], [-1.05, 0.62, 0.14]], 0.03);
      seg(panelLight, -1.95, 3.84, 0.24, -1.95, 1.2, 0.24, 0.042);      // riser
      put(cavity, -1.95, 2.34, 0.24, 0.14, 0.08, 0.14);                 // riser clamp
      pipe(panelLight, [[-1.95, 1.2, 0.24], [-1.9, 0.95, 0.2], [-1.7, 0.8, 0.14]], 0.036);
    };
    // Low: every other service bay (each bay is ~120 instanced parts).
    for (const [i, x] of [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5].entries())
      if (!low || i % 2 === 0) panelFrame(x, -10.93, true, 1, i);
    if (chapter !== 6) for (const [i, x] of [-12.5, -7.5, 7.5, 12.5].entries())
      if (!low || i % 2 === 0) panelFrame(x, 10.93, true, -1, i + 2);
    for (const [i, z] of [-6.5, 0, 6.5].entries()) {
      if (low && z === 0) continue;
      panelFrame(-16.93, z, false, 1, i + 1);
      panelFrame(16.93, z, false, -1, i + 3);
    }
    // North-wall service panels flanking the chapter landmark/sign bay,
    // so the hero wall is architecture edge to edge, not blank wings.
    if (chapter !== 6) for (const [i, x] of [-13.8, -5.1, 5.1, 13.8].entries())
      if (!low || i % 2 === 1) panelFrame(x, 3.72, true, -1, i + 1);
    // Raised architectural panel frames (extruded ring geometry, not a
    // painted rectangle): an upper register between pilasters and a
    // wainscot register below the chair rail. Inside each frame sits
    // kit panelInsetGeo (rebuild 18): bevelled back plate, stepped
    // screen well with data bars, angled vent bank, side ribs and
    // bolt seats as ONE merged geometry — the old two flat sub-plates
    // with a centre groove still read as a flat rectangle at hero
    // distance. Same frame/inset materials, so instances, not draws;
    // colliders untouched (pure wall dressing, ~6 cm proud at most).
    // Rebuild 19: upper register cycles all four inset layouts and
    // two frame variants with a small centre offset per bay; the
    // wainscot register alternates the conduit/hatch layouts. That
    // is +5 instanced buckets over the single stamped module, in
    // exchange for no two neighbouring panels reading alike.
    const upperFrames = [panelFrameGeo(3.2, 1.05, 0.08, 0.09, 0),
      panelFrameGeo(3.2, 1.05, 0.08, 0.09, 1)];
    const lowerFrame = panelFrameGeo(3.2, 0.66, 0.07, 0.08, 2);
    // Rebuild 21: vertex-coloured clones so kit's baked light-dark
    // tones (bright frame ring / dark lip / pale dials, bars, pipes
    // and bolts / black cables) actually render. Base colours are
    // bright because they multiply the baked tones; three cold
    // registers keep neighbours distinct without a brown cast.
    const vcMat = (color: number, rough = 0.58, metal = 0.5) => {
      const m = std(color, rough, metal).clone();
      m.vertexColors = true; m.envMapIntensity = 0.55;
      return m;
    };
    // Rebuild 25: near-neutral warm tints so kit's olive-charcoal
    // powder coat reads true instead of slate-blue.
    const frameVC = vcMat(0xb4b8ae, 0.52, 0.55);
    const insetVC = [vcMat(0xb8bcb0), vcMat(0xaeb4a6), vcMat(0xc0c2b6)];
    const framedPanel = (cx: number, cy: number, cz: number, yaw: number,
      geo: THREE.BufferGeometry, w: number, h: number, variant: number) => {
      const off = 0; // rebuild 24: cabinets align to the bay grid, no drift
      const base = new THREE.Matrix4().makeTranslation(
        cx + Math.cos(yaw) * off, cy, cz - Math.sin(yaw) * off)
        .multiply(new THREE.Matrix4().makeRotationY(yaw));
      col.local(geo, frameVC, base, 0, 0, 0.02, [0, 0, 0], [1, 1, 1], false);
      // Recessed machinery inset filling the frame opening: its front
      // lands just behind the frame's front step, so the eye crosses
      // frame -> lip -> machinery, never one flat plate.
      // Rebuild 21: inset tone rotates through three cold registers
      // over the baked vertex tones, so neighbouring panels differ
      // and none crushes to black; proud asymmetric attachments
      // (lamp, valve wheel, diagonal cable, side junction) cross
      // the frame outline and break the rectangle read.
      col.local(panelInsetGeo(w - 0.24, h - 0.24, 0.06, variant),
        insetVC[variant % 3], base, 0, 0, -0.005, [0, 0, 0], [1, 1, 1], false);
      // Rebuild 25 attachments: live glass over the inset screen
      // well, one trunking pipe beside the cabinet with a junction
      // canister and a curved cable drop through a gland. No LED
      // row, no corner bolts, no square junction box (toy tells).
      const side = variant % 2 ? -1 : 1;
      const iw = w - 0.24, ih = h - 0.24;
      const scr: [number, number, number, number] = ih > 0.62
        ? [-iw * 0.26, ih * 0.13, iw * 0.36, ih * 0.3]
        : [-iw * 0.34, 0, iw * 0.21, ih * 0.46];
      col.local(UNIT_PLANE, ih > 0.62 ? framedScreenMat : bayScreenMat,
        base, scr[0], scr[1], 0.062, [0, 0, 0], [scr[2], scr[3], 1], false);
      col.local(UNIT_PLANE, mats.glass, base, scr[0], scr[1], 0.072,
        [0, 0, 0], [scr[2] * 1.02, scr[3] * 1.03, 1], false);
      const pipeLocal = (x1: number, y1: number, x2: number, y2: number,
        r: number, mat: THREE.Material, z: number) => {
        const len = Math.hypot(x2 - x1, y2 - y1);
        col.local(UNIT_CYL, mat, base, (x1 + x2) / 2, (y1 + y2) / 2, z,
          [0, 0, Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2], [r, len, r], false);
      };
      const px2 = side * (w / 2 + 0.17);
      pipeLocal(px2, -h * 0.9, px2, h * 0.9, 0.04, panelLight, 0.09);  // trunking pipe
      // Curved companion cable: bends away below the cabinet.
      const cablePts: [number, number, number][] = [
        [px2 - side * 0.07, h * 0.9, 0.12], [px2 - side * 0.07, -h * 0.4, 0.12],
        [px2 - side * 0.12, -h * 0.95, 0.1], [px2 - side * 0.3, -h * 1.3, 0.05]];
      col.conduit(cableMat, cablePts.map(([lx, ly, lz]) => {
        const p = new THREE.Vector3(lx, ly, lz).applyMatrix4(base);
        return [p.x, p.y, p.z] as [number, number, number];
      }), 0.026, false);
      // Junction canister (rebuild 26): domed filter can, not a
      // plain cylinder — neck flange, strap band, highlight limb,
      // sight strip, gland and an elbow pipe into the frame.
      const canH = Math.min(0.44, h * 0.56);
      col.local(UNIT_CYL, filterMat, base, px2, 0, 0.13, [0, 0, 0],
        [0.105, canH, 0.105], false);
      col.localSphere(filterMat, base, px2, canH / 2, 0.13, [0.105, 0.05, 0.105], [0, 0, 0], false);
      col.localSphere(filterShade, base, px2, -canH / 2, 0.13, [0.105, 0.045, 0.105], [0, 0, 0], false);
      col.local(UNIT_CYL, panelLight, base, px2, canH / 2 + 0.05, 0.13,
        [0, 0, 0], [0.055, 0.045, 0.055], false);
      col.local(UNIT_CYL, cavityMat, base, px2, -canH * 0.28, 0.13,
        [0, 0, 0], [0.114, 0.045, 0.114], false);
      col.localBox(std(0x9aa39c, 0.42, 0.65), base, px2 - 0.05, 0, 0.222,
        0.03, canH * 0.8, 0.015, [0, 0, 0], false);
      col.localBox(fluidMat, base, px2 + 0.055, -0.03, 0.218,
        0.022, canH * 0.5, 0.014, [0, 0, 0], false);
      col.local(UNIT_CYL, cavityMat, base, px2, -Math.min(0.26, h * 0.33), 0.13,
        [0, 0, 0], [0.07, 0.07, 0.07], false);
      col.local(UNIT_CYL, lampMat, base, px2, canH * 0.22, 0.232, [Math.PI / 2, 0, 0],
        [0.028, 0.025, 0.028], false);
      pipeLocal(px2, canH / 2 + 0.07, px2 - side * 0.22, canH / 2 + 0.07,
        0.032, panelLight, 0.13);                                        // elbow into frame
      for (const cy of [-h * 0.62, h * 0.62])                          // pipe clamps
        col.localBox(cavityMat, base, px2, cy, 0.09, 0.13, 0.05, 0.13, [0, 0, 0], false);
    };
    for (const [i, x] of [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5].entries()) {
      if (!low || i % 2 === 1) framedPanel(x, 4.72, -10.97, 0, upperFrames[i % 2], 3.2, 1.05, i);
      if (!low) framedPanel(x, 0.62, -10.97, 0, lowerFrame, 3.2, 0.66, i % 2 ? 3 : 1);
      if (chapter !== 6 && (!low || i % 2 === 0))
        framedPanel(x, 4.72, 10.97, Math.PI, upperFrames[(i + 1) % 2], 3.2, 1.05, i + 2);
    }
    for (const [i, z] of [-6.5, 0, 6.5].entries()) {
      if (z !== 0) framedPanel(-16.97, 4.72, z, Math.PI / 2, upperFrames[i % 2], 3.2, 1.05, i + 1);
      if (!low || z !== 0) framedPanel(16.97, 4.72, z, -Math.PI / 2, upperFrames[(i + 1) % 2], 3.2, 1.05, i + 3);
      if (!low) framedPanel(-16.97, 0.62, z, Math.PI / 2, lowerFrame, 3.2, 0.66, i % 2 ? 1 : 3);
      if (!low) framedPanel(16.97, 0.62, z, -Math.PI / 2, lowerFrame, 3.2, 0.66, i % 2 ? 3 : 1);
    }
    // Fake AO gradient washing up every wall base (and the partition /
    // north-wall faces): corners and skirting sit in shade instead of
    // meeting the floor at a hard, uniformly lit line.
    const aoGradMat = new THREE.MeshBasicMaterial({
      map: aoGradientTexture(), transparent: true, depthWrite: false });
    col.plane(aoGradMat, 0, 0.55, -10.93, 34.6, 1.1, [0, 0, 0], false);
    if (chapter !== 6) col.plane(aoGradMat, 0, 0.55, 10.93, 34.6, 1.1, [0, Math.PI, 0], false);
    col.plane(aoGradMat, -16.93, 0.55, 0, 22.6, 1.1, [0, Math.PI / 2, 0], false);
    col.plane(aoGradMat, 16.93, 0.55, 0, 22.6, 1.1, [0, -Math.PI / 2, 0], false);
    for (const face of [-1, 1])
      col.plane(aoGradMat, face * 0.31, 0.55, -3.5, 14.8, 1.1,
        [0, face > 0 ? Math.PI / 2 : -Math.PI / 2, 0], false);
    for (const sx of [-9.3, 9.3])
      col.plane(aoGradMat, sx, 0.55, 3.71, 15.2, 1.1, [0, Math.PI, 0], false);
  }

  const signBackEarly = std(0x39454f, 0.6, 0.4);
  const chapterSignTex = signTexture(def.title, def.subtitleVi, accentCss);
  // One shared sign material for every chapter plate (partition header +
  // both wings): the collector emits them as a single instanced draw.
  const chapterSignMat = new THREE.MeshBasicMaterial({ map: chapterSignTex, color: 0xdde4e8 });

  // ---- Central partition + north wall + main door ----------------------
  if (chapter === 3) {
    // Living root wall, built properly in the shell (rebuild 17): the
    // old partition was a metronome of straight brown cylinders with
    // flat tops, so the Eden set had to bury it under a second, fatter
    // cladding colonnade — two sets of striped columns, neither one a
    // tree. Now the shell itself is the root wall: irregular spacing
    // with slender secondary stems in the gaps, five-joint S-curves,
    // continuous taper to a leaning tip (no flat top), buttress roots
    // gripping both planters, diagonal cross-roots tying neighbours
    // and alternating eye-level limbs. Grey-sage bark tints over a
    // wide-plate bark map at low bump, so no black-brown striping.
    // Collider is byte-identical; Eden only adds foliage against it.
    const rootBarkTex = barkTexture();
    rootBarkTex.repeat.set(1.15, 2.1); // wide plates, grain stretched: no stripes
    const rootMats = [0xb2b4a6, 0x99a08e, 0xa9a695, 0x8f9784].map((c) =>
      new THREE.MeshStandardMaterial({
        map: rootBarkTex, bumpMap: rootBarkTex, bumpScale: 0.1,
        color: c, roughness: 0.97, metalness: 0, envMapIntensity: 0.22,
      }));
    // Fluted, twisted, tapered segment (base r=1 at y=0, tip 0.62 at
    // y=1): silhouette breaks up like real root wood instead of a pipe.
    const rootGeo = (() => {
      const g = new THREE.CylinderGeometry(0.62, 1.14, 1, 9, 2, true).translate(0, 0.5, 0);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i); const y = pos.getY(i); const z = pos.getZ(i);
        const a = Math.atan2(z, x);
        const flute = 1 + Math.sin(a * 5 + y * 3.1) * 0.075 + Math.cos(a * 8 - y * 3.7) * 0.04;
        const tw = y * 0.72;
        const cx = x * flute * 1.05; const cz = z * flute * 0.95;
        pos.setXYZ(i, cx * Math.cos(tw) - cz * Math.sin(tw), y,
          cx * Math.sin(tw) + cz * Math.cos(tw));
      }
      g.computeVertexNormals();
      return g;
    })();
    const hash = (n: number): number => {
      const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const rootSeg = (mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3,
      rad: number, roll: number): void => {
      const dir = b.clone().sub(a);
      const len = Math.max(0.001, dir.length());
      const quat = new THREE.Quaternion()
        .setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll));
      col.add(rootGeo, mat, new THREE.Matrix4().compose(a, quat,
        new THREE.Vector3(rad, len, rad)));
    };
    interface RootStem { pts: THREE.Vector3[]; mat: THREE.Material; idx: number }
    const stems: RootStem[] = [];
    let rz = -10.62;
    for (let idx = 0; rz < 3.55; idx++) {
      const nearDoor = rz > 1.55;
      const h = nearDoor ? 2.75 + hash(idx * 3 + 1) * 0.85
        : 3.35 + hash(idx * 3 + 1) * 1.65;
      const baseR = 0.2 + hash(idx * 5 + 2) * 0.1;
      const swing = (0.2 + hash(idx * 7 + 3) * 0.24) * (idx % 2 ? 1 : -1);
      const lean = (hash(idx * 11 + 4) - 0.5) * (nearDoor ? 0.34 : 0.72);
      const drift = (hash(idx * 13 + 5) - 0.5) * 0.42;
      const x0 = (hash(idx * 17 + 6) - 0.5) * 0.3;
      const pts = [
        new THREE.Vector3(x0, -0.22, rz),
        new THREE.Vector3(x0 + swing, h * 0.26, rz + drift * 0.4),
        new THREE.Vector3(x0 - swing * 0.78 + lean * 0.24, h * 0.52, rz - drift * 0.55),
        new THREE.Vector3(x0 + swing * 0.42 + lean * 0.62, h * 0.78, rz + drift * 0.3),
        new THREE.Vector3(x0 + lean, h, rz + drift),
      ];
      const mat = rootMats[idx % rootMats.length];
      const radii = [1, 0.8, 0.58, 0.37];
      for (let i = 0; i < 4; i++) {
        // Overlap each joint so the taper is continuous, never stepped.
        const end = pts[i].clone().lerp(pts[i + 1], 1.18);
        rootSeg(mat, pts[i], end, baseR * radii[i], idx * 1.37 + i * 0.9);
      }
      stems.push({ pts, mat, idx });
      // Buttress roots into both partition planters, alternating count
      // and reach so the base rhythm never repeats.
      for (const side of [-1, 1]) {
        if ((idx + (side > 0 ? 1 : 0)) % 4 === 3) continue;
        if (low && (idx + (side > 0 ? 1 : 0)) % 2 === 1) continue;
        const knee = new THREE.Vector3(
          side * (0.44 + hash(idx * 19 + side) * 0.18),
          0.3 + hash(idx * 23 + side) * 0.24,
          rz + (hash(idx * 29 + side) - 0.5) * 0.55);
        rootSeg(mat, new THREE.Vector3(pts[1].x * 0.6, 0.95 + hash(idx + side) * 0.4, rz),
          knee, 0.115, idx + side);
        rootSeg(mat, knee, new THREE.Vector3(side * 0.86, -0.06,
          knee.z + (hash(idx * 31 + side) - 0.5) * 0.6), 0.062, idx * 2 + side);
      }
      // Eye-level limb on a broken rhythm, alternating faces: branching
      // the player actually walks past, not only a crown overhead.
      if (idx % 5 !== 4 && !nearDoor) {
        const side = idx % 2 ? 1 : -1;
        const base = pts[1].clone(); base.y += 0.35 + hash(idx * 37) * 0.55;
        const end = new THREE.Vector3(side * (0.82 + hash(idx * 41) * 0.34),
          base.y + 0.42 + hash(idx * 43) * 0.34, rz + (hash(idx * 47) - 0.5) * 0.7);
        const mid = base.clone().lerp(end, 0.48); mid.y -= 0.09;
        rootSeg(mat, base, mid, 0.105, idx * 1.1);
        rootSeg(mat, mid, end, 0.052, idx * 1.7);
        const twig = mid.clone().lerp(end, 0.55).add(new THREE.Vector3(
          side * 0.26, 0.4, (hash(idx * 53) - 0.5) * 0.55));
        rootSeg(mat, mid.clone().lerp(end, 0.55), twig, 0.028, idx * 2.3);
      }
      // Slender secondary stem in the gap, leaning against its neighbour
      // and stopping at a different height: the wall breathes instead
      // of marching. Skipped occasionally for a real light gap.
      const step = 0.78 + hash(idx * 59 + 7) * 0.42;
      if (!low && idx % 6 !== 5 && rz + step < 3.5) {
        const sz = rz + step * (0.44 + hash(idx * 61) * 0.16);
        const sh = (nearDoor ? 2.3 : 2.7) + hash(idx * 67) * 1.5;
        const sx = (hash(idx * 71) - 0.5) * 0.52;
        const sPts = [
          new THREE.Vector3(sx, -0.18, sz),
          new THREE.Vector3(sx - swing * 0.7, sh * 0.45, sz + drift * 0.5),
          new THREE.Vector3(sx + lean * 0.8, sh, sz - drift * 0.6),
        ];
        const sMat = rootMats[(idx + 2) % rootMats.length];
        rootSeg(sMat, sPts[0], sPts[0].clone().lerp(sPts[1], 1.15), 0.105, idx * 2.9);
        rootSeg(sMat, sPts[1], sPts[2], 0.062, idx * 3.4);
      }
      rz += step;
    }
    // Diagonal cross-roots tying neighbouring stems at uneven heights:
    // a woven root wall, not a row of separate poles.
    for (let i = 0; i + 1 < stems.length; i++) {
      if (i % 4 === 3 || (low && i % 2 === 1)) continue;
      const a = stems[i].pts[1 + (i % 2)].clone();
      const b = stems[i + 1].pts[2 - (i % 2)].clone();
      a.y += 0.24; b.y -= 0.18;
      const mid = a.clone().lerp(b, 0.5); mid.x += (i % 2 ? 0.17 : -0.17); mid.y -= 0.12;
      rootSeg(stems[i].mat, a, mid, 0.058, i * 1.9);
      rootSeg(stems[i].mat, mid, b, 0.045, i * 2.6);
    }
    addCollider(colliders, 0, -3.5, 0.8, 15);
  } else if (chapter === 4) {
    // Glass pressure partition with steel mullions
    const glass = box(mats.glass, 0, 3, -3.5, 0.1, 6, 15);
    glass.castShadow = false;
    group.add(glass);
    for (let z = -10.5; z <= 3.5; z += 1.75) col.box(mats.metal, 0, 3, z, 0.3, 6, 0.24, [0, 0, 0], false);
    col.box(mats.metal, 0, 5.85, -3.5, 0.34, 0.3, 15, [0, 0, 0], false);
    col.box(mats.metal, 0, 0.22, -3.5, 0.34, 0.44, 15, [0, 0, 0], false);
    addCollider(colliders, 0, -3.5, 0.55, 15);
  } else {
    // Panelled lower wall, a real glazed band (sightline between wings,
    // mullioned) and a header carrying the chapter sign on both faces,
    // so the landmark text is readable from either spawn wing.
    col.box(mats.wall, 0, 1.45, -3.5, 0.45, 2.9, 15, [0, 0, 0], false);
    col.box(mats.wall, 0, 5.45, -3.5, 0.45, 1.1, 15, [0, 0, 0], false);
    addCollider(colliders, 0, -3.5, 0.55, 15);
    const glass = box(mats.glass, 0, 3.9, -3.5, 0.1, 2.0, 14.6);
    glass.castShadow = false;
    group.add(glass);
    col.box(mats.metal, 0, 2.92, -3.5, 0.34, 0.12, 15, [0, 0, 0], false);
    col.box(mats.metal, 0, 4.88, -3.5, 0.34, 0.12, 15, [0, 0, 0], false);
    col.box(dimAccent, 0, 2.84, -3.5, 0.2, 0.04, 14.6, [0, 0, 0], false);
    for (let z = -10.4; z <= 3.5; z += 1.99)
      col.box(mats.metal, 0, 3.9, z, 0.2, 2.0, 0.16, [0, 0, 0], false);
    const pFrame = trimMat;
    const pInset = panelMat;
    for (const face of [-1, 1]) {
      col.box(trimMat, face * 0.26, 0.19, -3.5, 0.08, 0.38, 14.8, [0, 0, 0], false);
      for (const [zi, z] of [-9.2, -6.2, -3.2, -0.2, 2.6].entries()) {
        // Offset machinery bays, no perimeter frame (framed-print read):
        // deep louvre bay south, stepped display bay north, protruding
        // ledge/hood, hinge barrels, conduit trunk running from the
        // skirting to the glazed-band rail so the bay is wall system,
        // not a picture hung on it.
        col.box(cavityMat, face * 0.24, 1.58, z - 0.55, 0.06, 1.72, 1.15, [0, 0, 0], false);
        // Rebuild 26: stepped housings are bevelled leaves with a
        // recessed field and lit crown rail, not flat square plates.
        for (const [hy, hz, hs] of [[2.16, z - 0.78, 0.44], [2.1, z - 0.34, 0.34],
          [1.48, z + 0.24, 0.34], [1.44, z + 0.62, 0.28]] as const) {
          col.bevelBox(pInset, face * 0.28, hy, hz, 0.07, hs, hs, [0, 0, 0], false);
          col.box(cavityMat, face * 0.32, hy, hz, 0.025, hs * 0.72, hs * 0.72, [0, 0, 0], false);
          col.box(trimMat, face * 0.325, hy + hs * 0.42, hz, 0.025, 0.03, hs * 0.8, [0, 0, 0], false);
        }
        col.box(cavityMat, face * 0.3, 2.14, z - 0.56, 0.03, 0.44, 0.035, [0, 0, 0], false);
        for (let i = 0; i < 5; i++) // angled louvre blades, dark register
          col.box(i === 0 ? trimMat : pFrame, face * 0.3, 1.78 - i * 0.18, z - 0.55, 0.035, 0.09, 0.85,
            [0, 0, face * 0.72], false);
        for (const dz of [-0.98, -0.12]) // louvre stiles close the field
          col.bevelBox(pInset, face * 0.31, 1.42, z + dz, 0.05, 0.95, 0.055, [0, 0, 0], false);
        // Continuous angled exhaust blades under the louvres (the
        // old three heatsink fins read as toy bricks).
        for (let i = 0; i < 2; i++)
          col.box(pFrame, face * 0.32, 0.92 - i * 0.2, z - 0.55, 0.04, 0.11, 0.88,
            [0, 0, face * 0.72], false);
        col.box(cavityMat, face * 0.26, 1.86, z + 0.42, 0.06, 1.24, 0.92, [0, 0, 0], false);
        col.box(cavityMat, face * 0.3, 2.08, z + 0.42, 0.06, 0.48, 0.72, [0, 0, 0], false);
        col.box(dimAccent, face * 0.34, 2.38, z + 0.42, 0.03, 0.045, 0.82, [0, 0, 0], false);
        for (let i = 0; i < 3; i++)
          col.box(pFrame, face * 0.34, 2.04, z + 0.22 + i * 0.22, 0.03, 0.28 - i * 0.07, 0.1, [0, 0, 0], false);
        col.box(mats.metal, face * 0.36, 0.66, z - 0.55, 0.3, 0.07, 1.3, [0, 0, 0], false); // ledge
        col.box(mats.metal, face * 0.34, 2.56, z + 0.42, 0.26, 0.05, 1.04, [0, 0, -face * 0.42], false); // hood
        for (const hy of [1.0, 1.62, 2.24]) // hinge barrels, south edge
          col.box(pFrame, face * 0.3, hy, z - 1.18, 0.1, 0.28, 0.09, [0, 0, 0], false);
        col.box(mats.metal, face * 0.32, 1.58, z + 0.02, 0.06, 0.4, 0.07, [0, 0, 0], false); // latch
        col.box(trimMat, face * 0.32, 1.62, z + 1.02, 0.16, 2.5, 0.3, [0, 0, 0], false);
        col.box(pFrame, face * 0.38, 2.05, z + 1.02, 0.1, 0.3, 0.36, [0, 0, 0], false);
        col.box(pInset, face * 0.44, 2.05, z + 1.02, 0.03, 0.18, 0.24, [0, 0, 0], false);
        col.box(dimAccent, face * 0.44, 2.05, z + 1.02, 0.03, 0.1, 0.1, [0, 0, 0], false);
        for (const cy of [0.72, 2.72])
          col.box(pFrame, face * 0.4, cy, z + 1.02, 0.08, 0.08, 0.38, [0, 0, 0], false);
        // Rebuild 22: proud asymmetric hardware per bay (filter vessel
        // / stepped housing / diagonal brace, alternating by index) —
        // five identical flat bays marched down the partition (audit).
        const vz = z + (zi % 2 ? 0.78 : -1.02);
        // Rebuild 26 filter canister: fatter domed vessel, round
        // strap rings (square strap boxes read as Lego), highlight
        // limb, sight tube with fluid, neck wheel and data plate.
        const vessel = std(0x6e7d74, 0.48, 0.55);
        const vesselShade = std(0x3a4540, 0.62, 0.45);
        col.box(cavityMat, face * 0.27, 1.58, vz, 0.05, 1.3, 0.34, [0, 0, 0], false);
        col.cyl(vessel, face * 0.42, 1.58, vz, 0.105, 1.0, [0, 0, 0], false);
        col.sphere(vessel, face * 0.42, 2.09, vz, [0.105, 0.07, 0.105], [0, 0, 0], false);
        col.sphere(vesselShade, face * 0.42, 1.07, vz, [0.105, 0.06, 0.105], [0, 0, 0], false);
        col.box(std(0x9aa39c, 0.42, 0.65), face * 0.505, 1.58, vz - 0.055,
          0.02, 0.84, 0.04, [0, 0, 0], false);                            // highlight limb
        col.box(vesselShade, face * 0.5, 1.58, vz + 0.07,
          0.02, 0.84, 0.045, [0, 0, 0], false);                           // shaded limb
        for (const by of [1.28, 1.88]) {
          col.cyl(cavityMat, face * 0.42, by, vz, 0.116, 0.055, [0, 0, 0], false);
          col.box(cavityMat, face * 0.32, by, vz, 0.16, 0.045, 0.07, [0, 0, 0], false);
          col.bevelBox(trimMat, face * 0.535, by, vz, 0.03, 0.07, 0.09, [0, 0, 0], false);
        }
        col.bevelBox(std(0xb8b09a, 0.68, 0.08), face * 0.528, 1.58, vz,
          0.015, 0.2, 0.13, [0, 0, 0], false);                            // data plate
        col.cyl(mats.glass, face * 0.46, 1.58, vz + 0.17, 0.028, 0.72, [0, 0, 0], false);
        col.cyl(glowMat(0x63c8b4, 0.38), face * 0.46, 1.46, vz + 0.17, 0.017, 0.46, [0, 0, 0], false);
        for (const fy of [1.96, 1.2]) {
          col.cyl(trimMat, face * 0.46, fy, vz + 0.17, 0.04, 0.05, [0, 0, 0], false);
          col.segment(trimMat, [face * 0.46, fy, vz + 0.17], [face * 0.44, fy, vz + 0.06], 0.02, false);
        }
        col.cyl(trimMat, face * 0.42, 2.19, vz, 0.055, 0.05, [0, 0, 0], false);
        col.add(UNIT_TORUS, std(0x8a3a30, 0.55, 0.4),
          mat4(face * 0.42, 2.28, vz, [Math.PI / 2, 0, 0], [0.075, 0.075, 1.5]), false);
        col.bevelBox(trimMat, face * 0.38, zi % 2 ? 0.86 : 2.42, z + (zi % 2 ? -0.72 : 0.55),
          0.26, 0.52, 0.62, [0, 0, 0], false);
        col.box(cavityMat, face * 0.52, zi % 2 ? 0.86 : 2.42, z + (zi % 2 ? -0.72 : 0.55),
          0.03, 0.36, 0.44, [0, 0, 0], false); // recessed housing door
        col.box(std(0x9aa39c, 0.42, 0.65), face * 0.54, (zi % 2 ? 0.86 : 2.42) + 0.2,
          z + (zi % 2 ? -0.72 : 0.55), 0.02, 0.03, 0.46, [0, 0, 0], false);
        col.cyl(trimMat, face * 0.56, zi % 2 ? 0.86 : 2.42,
          z + (zi % 2 ? -0.52 : 0.75), 0.02, 0.26, [0, 0, 0], false);     // door pull
        // Short brace: vessel lower strap back down to the partition.
        col.segment(vessel, [face * 0.4, 1.24, vz],
          [face * 0.27, 0.86, vz + (zi % 2 ? -0.3 : 0.3)], 0.025, false);
        col.conduit(cavityMat, [[face * 0.42, 2.16, vz], [face * 0.48, 2.62, z + 0.3],
          [face * 0.4, 2.82, z + 1.02]], 0.026, false);
      }
      // Chapter plate on the partition header, sized to the full header
      // band and instanced with the wing plates (one shared sign draw).
      // This is the plate the south-facing hero angles actually read, so
      // nothing may cross it: hanging signs and trays are routed clear.
      // Plate shifted north (z=-2.4) and narrowed: at z=-3.5 its south
      // end sat behind the Cryo gantry post and the ceiling cable sag at
      // the hero angle, cropping 'AWAKENING' on both faces.
      col.box(signBackEarly, face * 0.28, 5.32, -2.4, 0.1, 1.02, 4.14, [0, 0, 0], false);
      col.box(mats.metal, face * 0.32, 5.86, -2.4, 0.08, 0.07, 4.22, [0, 0, 0], false);
      col.box(mats.metal, face * 0.32, 4.78, -2.4, 0.08, 0.07, 4.22, [0, 0, 0], false);
      col.box(dimAccent, face * 0.34, 5.78, -2.4, 0.04, 0.04, 4.0, [0, 0, 0], false);
      col.box(dimAccent, face * 0.34, 4.86, -2.4, 0.04, 0.04, 4.0, [0, 0, 0], false);
      for (const ez of [-4.42, -0.38])
        col.box(mats.metal, face * 0.32, 5.32, ez, 0.08, 1.06, 0.09, [0, 0, 0], false);
      col.add(UNIT_PLANE, chapterSignMat,
        mat4(face * 0.34, 5.32, -2.4, [0, face > 0 ? Math.PI / 2 : -Math.PI / 2, 0], [3.9, 0.88, 1]), false);
    }
  }
  if (chapter === 4) {
    // Hero pressure glass: openings x +-(4.2..14.0), y 0.7..5.6 into the
    // flooded observation channel the Abyss set builds behind the glass
    // (whale/turtle metres beyond it, not in the room). Solid centre
    // pillar carries the door + chapter sign; colliders unchanged.
    for (const side of [-1, 1]) {
      col.box(mats.wall, side * 9.3, 0.35, 4, 15.4, 0.7, 0.5, [0, 0, 0], false);
      col.box(mats.wall, side * 9.3, 5.8, 4, 15.4, 0.4, 0.5, [0, 0, 0], false);
      col.box(mats.wall, side * 2.95, 3.15, 4, 2.5, 4.9, 0.5, [0, 0, 0], false);
      col.box(mats.wall, side * 15.5, 3.15, 4, 3.0, 4.9, 0.5, [0, 0, 0], false);
      addCollider(colliders, side * 9.3, 4, 15.4, 0.6);
    }
  } else {
    col.box(mats.wall, -9.3, 3, 4, 15.4, 6, 0.5, [0, 0, 0], false);
    addCollider(colliders, -9.3, 4, 15.4, 0.6);
    col.box(mats.wall, 9.3, 3, 4, 15.4, 6, 0.5, [0, 0, 0], false);
    addCollider(colliders, 9.3, 4, 15.4, 0.6);
  }
  col.box(mats.wall, 0, 5.25, 4, 3.4, 1.5, 0.5, [0, 0, 0], false);

  const door = new THREE.Group();
  door.position.set(0, 0, 4);
  const doorBodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.55 });
  const doorPanels: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const panel = new THREE.Group();
    panel.position.x = side * 0.82;
    const parts = [
      { geo: UNIT_BEVEL_BOX, matrix: mat4(0, 2.25, 0, [0, 0, 0], [1.64, 4.5, 0.28]), color: chapter === 3 ? 0x4c5a52 : 0x55636e },
      { geo: UNIT_BOX, matrix: mat4(-side * 0.64, 1.47, 0.19, [0, 0, 0], [0.07, 1.7, 0.03]), color: accent },
    ];
    // Door face (rebuild 26): pressed register fields with lit/
    // shadow rails and a diagonal stiffening brace per leaf, front
    // and back — the old ladder of equal horizontal ribs over a
    // flat slab read as Lego panelling. Window bezel gets a worn
    // inner reveal; kick plate gets a scuffed arris.
    for (const fz of [1, -1]) {
      const z = fz * 0.155;
      parts.push(
        // recessed lower field + frame rails
        { geo: UNIT_BOX, matrix: mat4(0, 1.47, z, [0, 0, 0], [1.36, 1.78, 0.025]), color: 0x48565f },
        { geo: UNIT_BEVEL_BOX, matrix: mat4(0, 2.38, fz * 0.17, [0, 0, 0], [1.4, 0.055, 0.045]), color: 0x9aa8b2 },
        { geo: UNIT_BEVEL_BOX, matrix: mat4(0, 0.56, fz * 0.17, [0, 0, 0], [1.4, 0.065, 0.045]), color: 0x2e363e },
        { geo: UNIT_BEVEL_BOX, matrix: mat4(-0.69, 1.47, fz * 0.17, [0, 0, 0], [0.055, 1.86, 0.045]), color: 0x7d8b96 },
        { geo: UNIT_BEVEL_BOX, matrix: mat4(0.69, 1.47, fz * 0.17, [0, 0, 0], [0.055, 1.86, 0.045]), color: 0x5d6b76 },
        // diagonal brace, mirrored so the pair chevrons to centre
        { geo: UNIT_BEVEL_BOX, matrix: mat4(0, 1.47, fz * 0.165, [0, 0, side * fz * 0.64], [0.1, 2.06, 0.04]), color: 0x5d6b76 },
        // two long pressed channels crossing the field
        { geo: UNIT_BOX, matrix: mat4(0, 1.02, fz * 0.172, [0, 0, 0], [1.3, 0.045, 0.03]), color: 0x39454f },
        { geo: UNIT_BOX, matrix: mat4(0, 1.98, fz * 0.172, [0, 0, 0], [1.3, 0.045, 0.03]), color: 0x39454f },
        // upper field around the window + crown rail
        { geo: UNIT_BOX, matrix: mat4(0, 3.55, z, [0, 0, 0], [1.36, 1.72, 0.025]), color: 0x4d5c66 },
        { geo: UNIT_BEVEL_BOX, matrix: mat4(0, 4.42, fz * 0.17, [0, 0, 0], [1.44, 0.06, 0.045]), color: 0x9aa8b2 },
      );
    }
    parts.push(
      { geo: UNIT_BOX, matrix: mat4(0, 3.98, 0.17, [0, 0, 0], [0.92, 0.09, 0.05]), color: 0x3d4a56 },
      { geo: UNIT_BOX, matrix: mat4(0, 2.52, 0.17, [0, 0, 0], [0.92, 0.09, 0.05]), color: 0x3d4a56 },
      { geo: UNIT_BOX, matrix: mat4(-0.44, 3.25, 0.17, [0, 0, 0], [0.09, 1.5, 0.05]), color: 0x3d4a56 },
      { geo: UNIT_BOX, matrix: mat4(0.44, 3.25, 0.17, [0, 0, 0], [0.09, 1.5, 0.05]), color: 0x3d4a56 },
      { geo: UNIT_BOX, matrix: mat4(0, 3.9, 0.185, [0, 0, 0], [0.8, 0.03, 0.02]), color: 0x9aa8b2 },
      { geo: UNIT_BOX, matrix: mat4(0, 2.6, 0.185, [0, 0, 0], [0.8, 0.03, 0.02]), color: 0x232b32 },
      { geo: UNIT_BOX, matrix: mat4(0, 0.32, 0.16, [0, 0, 0], [1.5, 0.55, 0.04]), color: 0x46545f },
      { geo: UNIT_BOX, matrix: mat4(0, 0.58, 0.185, [0, 0, 0], [1.44, 0.035, 0.02]), color: 0x9aa8b2 },
      { geo: UNIT_BOX, matrix: mat4(-0.3, 0.2, 0.185, [0, 0, 0], [0.7, 0.05, 0.015]), color: 0x2e363e },
      { geo: UNIT_BOX, matrix: mat4(0.42, 0.38, 0.185, [0, 0, 0], [0.5, 0.04, 0.015]), color: 0x2e363e },
      { geo: UNIT_BOX, matrix: mat4(-side * 0.5, 1.55, 0.185, [0, 0, 0], [0.24, 0.66, 0.05]), color: 0x2e363e },
      { geo: UNIT_BOX, matrix: mat4(-side * 0.5, 1.55, 0.215, [0, 0, 0], [0.075, 0.46, 0.04]), color: 0x8d9ca6 },
      { geo: UNIT_CYL, matrix: mat4(-side * 0.5, 1.9, 0.21, [Math.PI / 2, 0, 0], [0.045, 0.035, 0.045]), color: 0x8d9ca6 },
    );
    const body = new THREE.Mesh(mergeParts(parts), doorBodyMat);
    body.castShadow = true; body.receiveShadow = true;
    panel.add(body);
    const win = box(mats.glass, 0, 3.25, 0.17, 0.72, 1.25, 0.05);
    win.castShadow = false;
    panel.add(win);
    door.add(panel);
    doorPanels.push(panel);
  }
  group.add(door);
  addCollider(colliders, 0, 4, 3.4, 0.7, 'main-door');

  // ---- Signs (mounted plates, clear of beams and the door swing) -------
  const signBack = signBackEarly;
  // Per-wing chapter plates on the north wall in EVERY chapter. The old
  // single plate over the door sat at frame centre-top (behind the HUD
  // objective at the Ch1 hero angle, at the right frame edge in Ch2) and
  // read as cropped; wing plates at |x|=8.8 sit inside the frame from
  // either spawn, below the ceiling beams (bottom 5.61) and above the
  // wing landmark (vault hatch / busbar crown lowered to clear them).
  // Abyss keeps its plates proud of the hero glass. All plates share
  // chapterSignMat + UNIT_PLANE, so they instance into one draw with the
  // partition-header plates.
  // Wing plates lowered to y=4.78 and narrowed (4.0 m): at y=5.14 they
  // sat in the ceiling-beam/duct band and the HUD strip, and the Cryo
  // gantry post cut straight through the lettering. The wing landmarks
  // (vault hatch / busbar crown) are lowered to clear the plate bottom.
  // Architect (5) has no wing plates: from the hero angle one was behind
  // the core and the other behind the camera; its chapter plate is the
  // angled stack beside the elevator (below), readable with the lift.
  const signZ = chapter === 4 ? 3.3 : 3.62;
  // Wing plates pulled inboard, narrowed and lowered (rebuild 11): at
  // |x|=8.8 / w=4.0 the Cryo vault rib crossed the plate's outer end
  // at the hero angle and cut the final glyph ('AWAKENIN|G'), and the
  // plate top sat in the HUD strip. Projected from the hero camera the
  // plate now ends ~17 px clear of the rib, fully below the HUD.
  const signXs = chapter === 5 ? [] : chapter === 4 ? [-4.55, 4.55] : chapter === 3 ? [-7.9, 7.9] : [-7.75, 7.75];
  const signW = chapter === 4 ? 3.9 : 3.6;
  const signY = chapter === 4 ? 4.8 : chapter === 3 ? 5.02 : 4.7;
  for (const signX of signXs) {
    col.bevelBox(signBack, signX, signY, signZ, signW, 0.98, 0.1, [0, 0, 0], false);
    col.box(mats.metal, signX, signY + 0.52, signZ - 0.03, signW + 0.08, 0.07, 0.12, [0, 0, 0], false);
    col.box(mats.metal, signX, signY - 0.52, signZ - 0.03, signW + 0.08, 0.07, 0.12, [0, 0, 0], false);
    col.box(dimAccent, signX, signY + 0.44, signZ - 0.07, signW - 0.2, 0.04, 0.04, [0, 0, 0], false);
    col.box(glowMat(accent, 0.26), signX, signY - 0.6, signZ - 0.08, signW - 0.5, 0.035, 0.05, [0, 0, 0], false);
    for (const sx of [-1, 1]) {
      col.box(mats.metal, signX + sx * (signW / 2 - 0.35), signY + 0.3, signZ + 0.22, 0.06, 0.06, 0.48, [0, 0, 0], false);
      col.box(mats.metal, signX + sx * (signW / 2 + 0.02), signY, signZ - 0.03, 0.09, 1.06, 0.12, [0, 0, 0], false);
      col.box(mats.metal, signX + sx * (signW / 2 - 0.18), signY, signZ - 0.07, 0.07, 0.07, 0.04, [0, 0, 0], false);
    }
    // Rebuild 29: hood shade + rail bolts + side returns so the
    // chapter plate is a sign cabinet in depth; plate position and
    // lettering area are byte-identical (whole-frame guarantee).
    col.box(mats.metal, signX, signY + 0.58, signZ - 0.06, signW + 0.14, 0.04, 0.22, [0.32, 0, 0], false);
    col.box(signBack, signX, signY - 0.57, signZ - 0.02, signW + 0.1, 0.035, 0.12, [0, 0, 0], false);
    for (const sx of [-1, 1]) {
      col.box(signBack, signX + sx * (signW / 2 + 0.05), signY, signZ + 0.04, 0.05, 0.98, 0.2, [0, 0, 0], false);
      for (const sy of [-1, 1])
        col.cyl(mats.metal, signX + sx * (signW / 2 - 0.18), signY + sy * 0.52, signZ - 0.1,
          0.03, 0.03, [Math.PI / 2, 0, 0], false);
    }
    col.add(UNIT_PLANE, chapterSignMat,
      mat4(signX, signY, signZ - 0.07, [0, Math.PI, 0], [signW - 0.16, 0.86, 1]), false);
  }
  // Door header dressing where the centre plate used to be: vent grille,
  // dim strip and twin bulkhead lamps, so the bay is finished architecture
  // rather than a blank band over the door.
  if (chapter !== 3 && chapter !== 4) {
    for (let i = 0; i < 7; i++)
      col.box(mats.dark, -1.2 + i * 0.4, 5.42, 3.72, 0.24, 0.5, 0.05, [0, 0, 0], false);
    col.box(dimAccent, 0, 5.08, 3.72, 3.1, 0.045, 0.04, [0, 0, 0], false);
    for (const sx of [-1, 1]) {
      col.box(signBack, sx * 1.52, 5.42, 3.7, 0.34, 0.62, 0.1, [0, 0, 0], false);
      col.box(glowMat(accent, 0.3), sx * 1.52, 5.42, 3.64, 0.2, 0.44, 0.04, [0, 0, 0], false);
    }
  }
  const echoX = chapter === 4 ? -16.24 : -16.96;
  col.box(signBack, echoX, 4.32, -2, 0.08, 1.16, 4.35, [0, 0, 0], false);
  const echoSign = mesh(UNIT_PLANE,
    new THREE.MeshBasicMaterial({ map: signTexture('ECHO', 'I AM STILL LISTENING', '#ffb454'), color: 0xdde4e8, transparent: true, opacity: 0.95 }),
    echoX + 0.06, 4.3, -2, 4.15, 1.04, 1);
  echoSign.rotation.y = Math.PI / 2;
  echoSign.castShadow = false; echoSign.receiveShadow = false;
  group.add(echoSign);

  // ---- Facility traces (pipes/cables/consoles) only where they belong --
  if (chapter === 1 || chapter === 2 || chapter === 5) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        col.cyl(i === 1 ? dimAccent : mats.metal, side * (16.35 - i * 0.32), 5.15 - i * 0.38, 0,
          0.13 - i * 0.02, 21, [Math.PI / 2, 0, 0], false);
      for (let z = -9; z <= 9; z += 6)
        col.cyl(mats.dark, side * 16.35, 5.15, z, 0.2, 0.34, [Math.PI / 2, 0, 0], false);
    }
    const cableMat = std(0x39434d, 0.55, 0.25);
    // Cable sag stays above y=5.5: the old 4.9 m sag crossed the
    // partition chapter plate at every south-wing hero angle.
    for (let i = 0; i < 5; i++)
      col.conduit(cableMat, [
        [-16, 5.78, -8 + i * 4],
        [-7, 5.58 + Math.sin(i) * 0.08, -7 + i * 4],
        [2, 5.74, -8 + i * 4],
        [16, 5.62, -7 + i * 4],
      ], 0.045);
  }
  // Decorative consoles/crates only in the working facility chapters.
  // Architect (5) reads through its server ring and station; extra dark
  // console blocks there only blocked sightlines to the core.
  if (chapter === 1 || chapter === 2) {
    // Rebuild 25: olive-charcoal powder coat; consoleGeo bakes the
    // wear, so the body material is a vertex-coloured clone.
    const consoleMat = std(0x606a60, 0.6, 0.38).clone();
    consoleMat.vertexColors = true; consoleMat.envMapIntensity = 0.5;
    // Rebuild 26: door leaves / screen housing are kit chamfer
    // plates; without vertexColors their pressed ring + wear never
    // render and the doors read as flat teal slabs (audit).
    const consolePlateVC = std(0x828f82, 0.6, 0.4).clone();
    consolePlateVC.vertexColors = true; consolePlateVC.envMapIntensity = 0.55;
    const housingVC = std(0x5d6a5f, 0.62, 0.4).clone();
    housingVC.vertexColors = true; housingVC.envMapIntensity = 0.5;
    const bezelVC = std(0x39423e, 0.8, 0.3).clone();
    bezelVC.vertexColors = true; bezelVC.envMapIntensity = 0.45;
    const consoleTrim = std(0x7c867c, 0.48, 0.6);
    // Shared screen-optics materials (rebuild 30): one bucket each
    // across all consoles, not a material per console.
    const sheenCool = softGlowMat(0xbcd8e0, 0.14);
    const sheenEdge = softGlowMat(0xd8ecf2, 0.16);
    const sheenFoot = softGlowMat(0x63c8b4, 0.1);
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture('ECHO // ' + chapter, accentCss), color: 0xaeb8bc });
    screenPulse.push({ mat: screenMat, base: screenMat.color.clone(), phase: 0 });
    // Screens face the room/spawns, never the wall: the old yaw showed
    // every hero angle a blank grey console back in the foreground.
    for (const [x, z, ry] of [[-11, -2, -2.55], [11, -2, 2.55], [-11, 8, 1.95], [11, 8, -1.95]] as const) {
      const base = new THREE.Matrix4().makeTranslation(x, 0, z)
        .multiply(new THREE.Matrix4().makeRotationY(ry));
      // Monolithic body (rebuild 25): heavy plinth, one cast
      // consoleGeo shell, two door leaves with incised seam and
      // hinge barrels, ergonomic deck with a recessed control field
      // (long grooves, rotary knob, lever — no key grid), deep
      // bezelled screen housing, louvred back with trunking.
      col.localBevelBox(std(0x2c332f, 0.78, 0.3), base, 0, 0.09, -0.04, 2.3, 0.18, 0.82);
      col.local(consoleGeo(2.4, 1.06, 0.92), consoleMat, base, 0, 0.68, -0.04);
      col.localBox(std(0x232a27, 0.82, 0.28), base, 0, 0.66, 0.4, 2.05, 0.72, 0.06, [0, 0, 0], false);
      // Door leaves (rebuild 26): pressed-ring chamfer plates via
      // the vertex-coloured material, a round inspection port and
      // stencil plate on the left leaf, a framed louvre field on
      // the right, pull handles at the seam and a scuffed kick
      // plate — no flat slab with a beige sticker.
      col.local(chamferPlateGeo(0.92, 0.64, 0.07), consolePlateVC, base, -0.52, 0.68, 0.45, [0, 0, 0], [1, 1, 1], false);
      col.local(chamferPlateGeo(0.86, 0.56, 0.06), consolePlateVC, base, 0.55, 0.64, 0.435, [0, 0, 0], [1, 1, 1], false);
      col.localBox(std(0x171d1b, 0.85, 0.25), base, -0.06, 0.66, 0.475, 0.02, 0.62, 0.02, [0, 0, 0], false); // leaf seam
      col.local(UNIT_CYL, std(0x2c3530, 0.7, 0.4), base, -0.6, 0.62, 0.49, [Math.PI / 2, 0, 0], [0.145, 0.04, 0.145], false);
      col.local(UNIT_CYL, consoleTrim, base, -0.6, 0.62, 0.505, [Math.PI / 2, 0, 0], [0.125, 0.03, 0.125], false);
      col.local(UNIT_CYL, std(0x2c4a44, 0.35, 0.3), base, -0.6, 0.62, 0.515, [Math.PI / 2, 0, 0], [0.105, 0.02, 0.105], false);
      col.localBox(std(0x63c8b4, 0.5, 0.2), base, -0.6, 0.56, 0.528, 0.14, 0.035, 0.01, [0, 0, 0], false); // fluid line in port
      col.localBox(std(0xb8b09a, 0.68, 0.08), base, -0.52, 0.9, 0.49, 0.44, 0.08, 0.02, [0, 0, 0], false); // stencil plate
      col.localBox(std(0x2c3530, 0.8, 0.25), base, -0.56, 0.9, 0.502, 0.3, 0.02, 0.01, [0, 0, 0], false);
      col.localBox(std(0x8f7434, 0.66, 0.2), base, -0.52, 0.42, 0.49, 0.72, 0.045, 0.02, [0, 0, 0], false); // worn band
      for (const sx of [-1, 1]) // louvre stiles, right door
        col.localBevelBox(std(0x46524a, 0.66, 0.38), base, 0.55 + sx * 0.35, 0.64, 0.47, 0.045, 0.44, 0.04, [0, 0, 0], false);
      col.localBox(std(0x171d1b, 0.85, 0.25), base, 0.55, 0.64, 0.455, 0.66, 0.4, 0.02, [0, 0, 0], false);
      for (let v = 0; v < 3; v++) // continuous louvre blades, right door
        col.localBox(v === 0 ? consoleTrim : std(0x4c5652, 0.6, 0.45), base,
          0.55, 0.79 - v * 0.16, 0.485, 0.64, 0.1, 0.035, [0.85, 0, 0], false);
      for (const hx of [-0.17, 0.2]) { // pull handles at the seam
        col.local(UNIT_CYL, consoleTrim, base, hx, 0.66, 0.545, [0, 0, 0], [0.022, 0.36, 0.022], false);
        for (const hy of [0.52, 0.8])
          col.localBox(consoleTrim, base, hx, hy, 0.515, 0.045, 0.045, 0.07, [0, 0, 0], false);
      }
      col.localBox(std(0x39423e, 0.74, 0.35), base, 0, 0.27, 0.455, 1.95, 0.1, 0.03, [0, 0, 0], false); // kick plate
      col.localBox(std(0x9aa39c, 0.45, 0.6), base, -0.4, 0.3, 0.472, 0.8, 0.025, 0.012, [0, 0, 0], false);
      for (const hx of [-0.98, 0.98]) // hinge barrels
        for (const hy of [0.46, 0.88])
          col.local(UNIT_CYL, consoleTrim, base, hx, hy, 0.44, [0, 0, 0], [0.035, 0.2, 0.035], false);
      // Ergonomic deck: sloped slab, recessed field, long grooves.
      col.localBevelBox(std(0x576259, 0.58, 0.45), base, 0, 1.24, 0.1, 2.42, 0.08, 0.96, [-0.22, 0, 0]);
      col.localBox(std(0x232a27, 0.8, 0.3), base, -0.34, 1.3, 0.16, 1.5, 0.03, 0.52, [-0.22, 0, 0], false);
      for (let gRow = 0; gRow < 3; gRow++)
        col.localBox(std(0x39423e, 0.7, 0.35), base, -0.34, 1.345 - gRow * 0.038,
          0.3 - gRow * 0.15, 1.34, 0.018, 0.07, [-0.22, 0, 0], false);
      col.local(UNIT_CYL, consoleTrim, base, 0.82, 1.32, 0.2, [-0.22, 0, 0], [0.11, 0.07, 0.11], false); // rotary knob
      col.local(UNIT_CYL, std(0x22282a, 0.6, 0.3), base, 0.82, 1.37, 0.2, [-0.22, 0, 0], [0.085, 0.06, 0.085], false);
      col.localBox(std(0x22282a, 0.6, 0.3), base, 0.82, 1.3, -0.12, 0.05, 0.16, 0.06, [-0.5, 0, 0], false); // lever
      col.localBox(dimAccent, base, 0.82, 1.38, -0.16, 0.07, 0.03, 0.04, [-0.5, 0, 0], false);
      col.local(chamferPlateGeo(2.3, 1.26, 0.22, 1), housingVC, base, 0, 1.92, -0.06, [0, 0, 0], [1, 1, 1], false); // deep chamfered housing
      col.local(chamferPlateGeo(2.12, 1.1, 0.05, 3), bezelVC, base, 0, 1.92, 0.03, [0, 0, 0], [1, 1, 1], false);
      // Inner bezel shadow reveal + support arms desk->housing, so the
      // screen is mounted machinery, not a slab balanced on a box.
      for (const [bx, by, bw, bh] of [[0, 2.5, 2.16, 0.07], [0, 1.34, 2.16, 0.07],
        [-1.05, 1.92, 0.07, 1.16], [1.05, 1.92, 0.07, 1.16]] as const)
        col.localBox(std(0x232b32, 0.82, 0.28), base, bx, by, 0.055, bw, bh, 0.035, [0, 0, 0], false);
      for (const sx of [-1.02, 1.02]) {
        col.localBox(consoleTrim, base, sx, 1.52, -0.1, 0.08, 0.78, 0.08, [0.5, 0, 0], false);
        col.localBox(std(0x39454f, 0.72, 0.35), base, sx, 1.3, 0.08, 0.14, 0.08, 0.2, [0, 0, 0], false);
      }
      // Back: recessed louvre field, rounded trunking with a
      // junction canister and flush lens — finished from behind.
      col.localBox(std(0x232a27, 0.82, 0.28), base, -0.35, 1.92, -0.14, 1.35, 0.98, 0.05, [0, 0, 0], false);
      for (let v = 0; v < 4; v++) // continuous horizontal blades
        col.localBox(v === 0 ? consoleTrim : std(0x4c5652, 0.6, 0.45), base,
          -0.35, 2.26 - v * 0.23, -0.19, 1.2, 0.12, 0.02, [-0.72, 0, 0], false);
      col.localBevelBox(std(0x3d4540, 0.66, 0.38), base, 0.82, 1.85, -0.16, 0.34, 1.15, 0.16, [0, 0, 0], false);
      // Back filter canister: domed, strapped, sight strip.
      col.local(UNIT_CYL, std(0x6e7d74, 0.5, 0.52), base, 0.82, 2.14, -0.28, [0, 0, 0], [0.13, 0.4, 0.13], false);
      col.localSphere(std(0x6e7d74, 0.5, 0.52), base, 0.82, 2.34, -0.28, [0.13, 0.06, 0.13], [0, 0, 0], false);
      col.localSphere(std(0x3a4540, 0.62, 0.45), base, 0.82, 1.94, -0.28, [0.13, 0.055, 0.13], [0, 0, 0], false);
      col.local(UNIT_CYL, consoleTrim, base, 0.82, 2.42, -0.28, [0, 0, 0], [0.06, 0.05, 0.06], false);
      col.local(UNIT_CYL, std(0x232a27, 0.8, 0.3), base, 0.82, 2.02, -0.28, [0, 0, 0], [0.14, 0.05, 0.14], false);
      col.localBox(std(0x9aa39c, 0.45, 0.6), base, 0.76, 2.14, -0.4, 0.035, 0.32, 0.018, [0, 0, 0], false);
      col.localBox(glowMat(0x63c8b4, 0.38), base, 0.88, 2.1, -0.398, 0.026, 0.22, 0.015, [0, 0, 0], false);
      col.local(UNIT_CYL, dimAccent, base, 0.82, 2.28, -0.41, [Math.PI / 2, 0, 0], [0.032, 0.03, 0.032], false);
      for (const cy of [1.45, 1.85])
        col.localBox(consoleTrim, base, 0.82, cy, -0.24, 0.4, 0.07, 0.06, [0, 0, 0], false);
      col.localBox(dimAccent, base, 0, 2.44, -0.13, 1.9, 0.045, 0.04, [0, 0, 0], false);
      col.localBox(consoleTrim, base, 0, 2.6, 0.0, 2.36, 0.09, 0.2);
      col.localBox(glowMat(accent, 0.3), base, 0, 2.66, 0.06, 1.5, 0.04, 0.06, [0, 0, 0], false);
      for (const sx of [-1.16, 1.16]) {
        col.localBox(consoleTrim, base, sx, 1.92, 0.0, 0.1, 1.26, 0.2);
        // Corner posts only (rebuild 26): the old full side slab
        // buried kit consoleGeo's recessed cheek relief.
        for (const pz of [-0.38, 0.34])
          col.localBevelBox(std(0x3d4540, 0.7, 0.35), base, sx, 0.66, pz, 0.09, 1.0, 0.13);
        for (let v = 0; v < 3; v++) // long side louvre blades
          col.localBox(std(0x4c5652, 0.62, 0.42), base, sx * 1.04, 0.86 - v * 0.22, 0.05,
            0.03, 0.1, 0.62, [0, 0, sx > 0 ? 0.6 : -0.6], false);
      }
      col.localBox(std(0x9aa39c, 0.45, 0.6), base, 0, 0.24, 0.44, 2.1, 0.03, 0.03, [0, 0, 0], false); // worn kick arris
      // Screen as an instanced plane sharing one texture/material.
      const screenMatrix = base.clone().multiply(mat4(0, 1.92, 0.06, [0, 0, 0], [2.02, 1.04, 1]));
      col.add(UNIT_PLANE, screenMat, screenMatrix, false);
      // Glass sheet over the screen + a sweeping scan bar: the terminal
      // is a live surface with depth, not a printed rectangle.
      col.add(UNIT_PLANE, mats.glass,
        base.clone().multiply(mat4(0, 1.92, 0.085, [0, 0, 0], [2.06, 1.08, 1])), false);
      // Rebuild 30 screen optics: diagonal cool sheen + narrow
      // edge streak over the glass, bezel shadow across the head,
      // warm bounce at the foot - a lit pane in a deep housing,
      // not a bright printed rectangle.
      col.add(UNIT_PLANE, sheenCool,
        base.clone().multiply(mat4(-0.35, 1.92, 0.095, [0, 0, 0.42], [0.55, 1.25, 1])), false);
      col.add(UNIT_PLANE, sheenEdge,
        base.clone().multiply(mat4(0.42, 1.92, 0.096, [0, 0, 0.42], [0.12, 1.15, 1])), false);
      col.localBox(std(0x0e1416, 0.9, 0.1), base, 0, 2.42, 0.09, 2.0, 0.09, 0.012, [0, 0, 0], false);
      col.add(UNIT_PLANE, sheenFoot,
        base.clone().multiply(mat4(0, 1.48, 0.094, [0, 0, 0], [1.9, 0.3, 1])), false);
      // Trackball in a machined socket + wrist rest on the deck,
      // cable from deck up into the housing (rebuild 30).
      col.local(UNIT_CYL_HI, consoleTrim, base, -0.82, 1.3, 0.18, [-0.22, 0, 0], [0.13, 0.05, 0.13], false);
      col.local(UNIT_SPHERE_HI, std(0x2c4a44, 0.3, 0.35), base, -0.82, 1.35, 0.18, [0, 0, 0], [0.095, 0.095, 0.095], false);
      col.localBevelBox(std(0x3d4540, 0.78, 0.25), base, -0.3, 1.22, 0.42, 1.5, 0.07, 0.18, [-0.22, 0, 0], false);
      col.conduit(std(0x202830, 0.78, 0.18), [[0.95, 1.3, 0.05], [1.08, 1.55, -0.05],
        [1.02, 1.85, -0.12]].map(([lx, ly, lz]) => {
          const pt = new THREE.Vector3(lx, ly, lz).applyMatrix4(base);
          return [pt.x, pt.y, pt.z] as [number, number, number];
        }), 0.028, false);
      // Inspection port: smooth ring + convex glass dome.
      col.local(UNIT_CYL_HI, consoleTrim, base, -0.6, 0.62, 0.505, [Math.PI / 2, 0, 0], [0.125, 0.03, 0.125], false);
      col.local(UNIT_SPHERE_HI, mats.glass, base, -0.6, 0.62, 0.51, [0, 0, 0], [0.105, 0.105, 0.05], false);
      const scan = box(glowMat(accent, 0.5), 0, 0, 0, 1.94, 0.028, 0.012);
      scan.castShadow = false; scan.receiveShadow = false;
      scan.matrixAutoUpdate = false;
      scan.matrix.copy(base).multiply(mat4(0, 1.92, 0.1, [0, 0, 0], [1.94, 0.028, 0.012]));
      group.add(scan);
      scanBars.push({ obj: scan, base: base.clone(), phase: x * 0.37 + z });
      col.plane(contactMat, x, 0.014, z, 3.3, 3.3, [-Math.PI / 2, 0, 0], false);
      addCollider(colliders, x, z, 2.3, 2.3); // rotated body footprint
    }
    const crateMat = panelMat;
    const crateTrim = std(0x424c54, 0.65, 0.45);
    const crateVentMat = std(0xb8bcb0, 0.6, 0.45).clone();
    crateVentMat.vertexColors = true; // ventGeo bakes recess/blade tones
    [[-14, 1], [14, 1], [-8, 9.5], [8, 9.5]].forEach(([x, z], i) => {
      const base = new THREE.Matrix4().makeTranslation(x, 0, z)
        .multiply(new THREE.Matrix4().makeRotationY(i * 0.22));
      col.localBevelBox(crateMat, base, 0, 0.55, 0, 1.15, 1.1, 1.15);
      col.localBox(crateTrim, base, 0, 1.12, 0, 1.22, 0.09, 1.22);
      col.localBox(crateTrim, base, 0, 0.06, 0, 1.22, 0.12, 1.22);
      for (const sx of [-0.55, 0.55]) for (const sz of [-0.55, 0.55])
        col.localBox(crateTrim, base, sx, 0.55, sz, 0.09, 1.1, 0.09);
      col.localBox(dimAccent, base, 0, 0.94, 0.59, 0.72, 0.06, 0.03, [0, 0, 0], false);
      col.local(ventGeo(0.72, 0.52, 4), crateVentMat, base, 0, 0.52, 0.6, [0, 0, 0], [1, 1, 1], false);
      col.plane(contactMat, x, 0.014, z, 2.0, 2.0, [-Math.PI / 2, 0, 0], false);
      if (i % 2 === 0) {
        col.localBevelBox(crateMat, base, 0.12, 1.58, -0.08, 0.85, 0.84, 0.85, [0, 0.3, 0]);
        col.localBox(crateTrim, base, 0.12, 2.02, -0.08, 0.9, 0.08, 0.9, [0, 0.3, 0]);
      }
      addCollider(colliders, x, z, 1.3, 1.3);
    });
  }
  // Eden's north planter occupies z=3.42, so the inlay strip would run
  // through the planting; the garden keeps its own door inlays instead.
  if (chapter !== 3) for (let x = -15; x <= 15; x += 3)
    col.box(dimAccent, x, 0.025, 3.35, 1.7, 0.035, 0.12, [0, 0, 0], false);
  // Floor inlay: bordered work zones in each wing and a medallion around
  // the objective pedestal, so open floor reads as composed space.
  if (chapter === 1 || chapter === 2 || chapter === 5) {
    const inlay = panelMat;
    for (const side of [-1, 1]) {
      const cx = side * 8.5, cz = -3.6, w = 11.6, d = 11.4;
      col.box(inlay, cx, 0.02, cz - d / 2, w, 0.03, 0.16, [0, 0, 0], false);
      col.box(inlay, cx, 0.02, cz + d / 2, w, 0.03, 0.16, [0, 0, 0], false);
      col.box(inlay, cx - w / 2, 0.02, cz, 0.16, 0.03, d, [0, 0, 0], false);
      col.box(inlay, cx + w / 2, 0.02, cz, 0.16, 0.03, d, [0, 0, 0], false);
      // Rebuild 20: no emissive inner border (bright rectangle grid
      // on the deck); corners are dark wear plates, not metal studs.
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const)
        col.box(cavityMat, cx + ox * (w / 2 - 0.3), 0.03, cz + oz * (d / 2 - 0.3), 0.5, 0.035, 0.5, [0, 0, 0], false);
    }
  }
  if (chapter === 1 || chapter === 2 || chapter === 5) {
    // Rebuild 22 floor composition: large matte service plates at
    // asymmetric offsets + slatted trench covers crossing the wings,
    // so the open deck is composed ground with scale cues, never one
    // shiny empty slab (Ch.I audit). Flat/walkable, no colliders.
    const fo = chapter === 1 ? 0 : chapter === 2 ? 1.4 : -1.2;
    // Segmented textured steel strips with gaps (never one solid
    // mat: the first rebuild-22 pass read as a purple carpet).
    for (const side of [-1, 1]) {
      for (const [zx, zz, zw, zd, zyaw] of [
        [side * (6.1 + fo * 0.4), -5.6 + fo, 5.2, 3.1, side * 0.05],
        [side * (11.4 - fo * 0.3), 0.4 - fo * 0.6, 4.4, 2.6, -side * 0.04],
        [side * 4.6, 1.8 + fo * 0.5, 3.4, 2.2, side * 0.09],
      ] as const) {
        for (let i = 0; i < 3; i++) {
          const lx = -zw / 2 + (i + 0.5) * (zw / 3);
          col.box(i % 2 ? mats.dark : panelMat,
            zx + Math.cos(zyaw) * lx, 0.02 + i * 0.006, zz - Math.sin(zyaw) * lx,
            zw / 3 - 0.14, 0.035, zd - (i % 2) * 0.35, [0, zyaw, 0], false);
        }
        col.box(cavityMat, zx, 0.045, zz, zw - 0.3, 0.02, 0.09, [0, zyaw, 0], false);
      }
      for (const [px, pz] of [[side * 3.8, -7.0 + fo], [side * 8.4, -4.2 + fo],
        [side * 9.6, 1.5 - fo * 0.6], [side * 13.2, -0.7 - fo * 0.6]] as const)
        col.cyl(cavityMat, px, 0.06, pz, 0.07, 0.05, [0, 0, 0], false); // plate bolts
      // trench cover: dark channel + steel slats, diagonal to the aisle
      const tx = side * 8.5, tz = -1.9 + fo * 0.4;
      col.box(cavityMat, tx, 0.03, tz, 6.8, 0.05, 0.72, [0, side * 0.16, 0], false);
      for (let i = 0; i < 9; i++) {
        const lx = -3 + i * 0.75, a = side * 0.16;
        col.box(trimMat, tx + Math.cos(a) * lx, 0.062, tz - Math.sin(a) * lx,
          0.34, 0.035, 0.62, [0, a, 0], false);
      }
    }
  }
  col.add(UNIT_TORUS, std(0x3d474f, 0.55, 0.5),
    mat4(0, 0.035, 7, [Math.PI / 2, 0, 0], [1.7, 1.7, 1.6]), false);
  // Floor expansion joints + door/elevator thresholds: the slab reads as
  // laid plates with a centre axis, not one flat textured plane.
  if (chapter !== 3) {
    // Rebuild 20: joints are incised shadow lines only — the old
    // emissive centreline in every joint drew a bright lattice
    // across the whole deck. Fewer, thinner, near-black.
    const joint = std(0x232b32, 0.85, 0.25);
    for (const x of [-12, -6, 6, 12])
      col.box(joint, x, 0.014, 0, 0.07, 0.02, 22.4, [0, 0, 0], false);
    for (const z of [-6, 0, 6, 9.9])
      col.box(joint, 0, 0.014, z, 34.4, 0.02, 0.07, [0, 0, 0], false);
    col.box(mats.metal, 0, 0.03, 4, 3.6, 0.045, 0.5, [0, 0, 0], false);
    col.box(mats.metal, 0, 0.03, 10.15, 4.2, 0.045, 0.55, [0, 0, 0], false);
    col.box(dimAccent, 0, 0.055, 9.86, 3.8, 0.03, 0.07, [0, 0, 0], false);
  }

  // ---- Elevator ---------------------------------------------------------
  // A frame, never a solid slab: jambs + header leave the doors, the sign
  // and (in Freedom) the dawn backdrop visible through/behind them. The
  // old housing box sat in front of all three and read as a black void.
  // Rebuild 21: cold worn steel jamb (was warm bronze-brown, which
  // merged with the arch into one brown mass against the dawn).
  const jambMat = chapter === 6 ? std(0x485060, 0.52, 0.68) : trimMat;
  const jambDark = chapter === 6 ? std(0x303840, 0.62, 0.55) : cavityMat;
  for (const side of [-1, 1]) {
    col.bevelBox(jambMat, side * 2.18, 2.7, 10.62, 0.62, 5.4, 0.55);
    col.bevelBox(jambDark, side * 2.18, 0.28, 10.58, 0.72, 0.56, 0.62);
    col.box(mats.metal, side * 1.84, 2.45, 10.5, 0.09, 4.9, 0.12, [0, 0, 0], false);
    col.box(glowMat(accent, 0.3), side * 2.44, 2.45, 10.38, 0.05, 4.5, 0.05, [0, 0, 0], false);
    col.box(std(0x707880, 0.42, 0.72), side * 2.18, 5.42, 10.5, 0.7, 0.1, 0.5, [0, 0, 0], false);
    col.box(std(0x909aa4, 0.36, 0.8), side * 1.9, 2.45, 10.42, 0.05, 4.7, 0.06, [0, 0, 0], false); // worn steel edge catches light
    for (const y of [1.2, 2.7, 4.2])
      col.box(jambDark, side * 2.18, y, 10.32, 0.5, 0.07, 0.05, [0, 0, 0], false);
  }
  if (chapter === 6) {
    // Glazed transom: dawn sky and the sun disc show above the doors;
    // the sign rides above it, inside the arch curve.
    col.box(jambMat, 0, 4.62, 10.62, 4.9, 0.24, 0.55);
    col.box(jambMat, 0, 5.52, 10.62, 4.9, 0.2, 0.55);
    const transom = box(mats.glass, 0, 5.07, 10.66, 3.7, 0.72, 0.05);
    transom.castShadow = false;
    group.add(transom);
    for (const mx of [-1.24, 0, 1.24])
      col.box(jambDark, mx, 5.07, 10.6, 0.09, 0.74, 0.1, [0, 0, 0], false);
  } else {
    col.box(jambMat, 0, 5.02, 10.62, 4.9, 0.92, 0.55);
    col.box(dimAccent, 0, 4.6, 10.36, 4.4, 0.06, 0.05, [0, 0, 0], false);
    // Dark cab recess revealed when the doors slide open.
    col.box(std(0x46525c, 0.85, 0.2), 0, 2.25, 11.02, 3.7, 4.5, 0.12, [0, 0, 0], false);
    col.box(panelMat, 0, 2.25, 10.94, 2.5, 3.4, 0.06, [0, 0, 0], false);
    col.box(glowMat(accent, 0.35), 0, 4.32, 10.94, 2.6, 0.06, 0.05, [0, 0, 0], false);
  }
  const doorSteel = std(chapter === 6 ? 0x505c68 : 0x4c5a66, 0.42, 0.72); // rebuild 21: cold steel leaf
  const elevatorDoorL = mesh(UNIT_BEVEL_BOX, doorSteel, -0.92, 2.25, 10.68, 1.84, 4.5, 0.16);
  const elevatorDoorR = mesh(UNIT_BEVEL_BOX, doorSteel, 0.92, 2.25, 10.68, 1.84, 4.5, 0.16);
  group.add(elevatorDoorL, elevatorDoorR);
  for (const side of [-1, 1]) {
    // Door leaf detailing rides with the leaf as ONE merged vertex-
    // coloured mesh (inset panel / kick plate / dawn mullions), plus the
    // meeting-stile glow strip. Leaf is a scaled unit box; children
    // counter-scale so world size/offset are the values written here.
    const leaf = side < 0 ? elevatorDoorL : elevatorDoorR;
    const dark = chapter === 6 ? 0x202830 : 0x39454f; // mullions near-black cold vs dawn glazing
    const parts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [];
    // Rebuild 29: part() takes a depth step so mullions layer like
    // real glazing bars - gasket recessed, body mid, worn cap proud
    // toward the room (front is -z in leaf space).
    const part = (x: number, y: number, sx: number, sy: number, color = dark, rz = 0,
      zOff = -0.1, thick = 0.04) =>
      parts.push({ geo: UNIT_BOX, color,
        matrix: mat4(x / 1.84, y / 4.5, zOff / 0.16, [0, 0, rz], [sx / 1.84, sy / 4.5, thick / 0.16]) });
    if (chapter !== 6) {
      part(-side * 0.08, 0.35, 1.28, 2.5);
      part(-side * 0.08, 0.35, 1.08, 2.3, chapter === 6 ? 0x60584c : 0x46545f);
      for (let i = 0; i < 4; i++) part(-side * 0.08, -0.55 + i * 0.3, 0.8, 0.06);
    }
    part(0, -1.95, 1.6, 0.5);
    part(0, -1.72, 1.6, 0.06, 0x5d6d79);
    if (chapter === 6) {
      // Glazed dawn leaf: sunrise gradient behind real mullions; panel
      // rides the leaf when it opens and reveals the backdrop + sun.
      const panel = dawnPanel(1.34 / 1.84, 3.3 / 4.5, side > 0 ? 0 : 2.4);
      panel.position.set(0, 0.25 / 4.5, -0.1 / 0.16);
      panel.rotation.y = Math.PI;
      leaf.add(panel);
      // Rebuild 24 glazed leaf: deep steel frame with an inner
      // reveal step and one transom rail — no diagonal brace
      // sticks (toy scaffolding, audit). Depth comes from the
      // frame steps and the layered vista behind the glass.
      // Stepped glazing bars: rubber gasket behind the vista,
      // steel body, worn front cap - three depths per bar.
      for (const [bx, by, bsx, bsy] of [
        [0, 0.25, 0.09, 3.3], [0, 1.35, 1.34, 0.09], [0, -0.85, 1.34, 0.09],
        [-0.67, 0.25, 0.09, 3.3], [0.67, 0.25, 0.09, 3.3],
      ] as const) {
        part(bx, by, bsx + 0.05, bsy + 0.05, 0x141a1c, 0, -0.055, 0.03);  // gasket
        part(bx, by, bsx, bsy, dark, 0, -0.1, 0.07);                      // body
        part(bx, by, bsx * 0.55, bsy === 3.3 ? 3.3 : bsy * 0.55, 0x8a9aa6, 0, -0.145, 0.03); // worn cap
      }
      part(0, 0.25, 0.045, 3.3, 0x46545f, 0, -0.12, 0.05);
      part(-0.6, 0.25, 0.035, 3.14, 0x46545f, 0, -0.12, 0.05);
      part(0.6, 0.25, 0.035, 3.14, 0x46545f, 0, -0.12, 0.05);
      part(0, 1.28, 1.2, 0.035, 0x46545f, 0, -0.12, 0.05);
      part(0, -0.78, 1.2, 0.035, 0x46545f, 0, -0.12, 0.05);
      part(0, 1.95, 1.5, 0.08, dark, 0, -0.11, 0.06);
      part(0, 1.95, 1.5, 0.03, 0x8a9aa6, 0, -0.15, 0.025);
      // Glazing bolts at bar crossings, worn bright.
      for (const bx of [-0.67, 0, 0.67]) for (const by of [-0.85, 1.35])
        part(bx, by, 0.055, 0.055, 0xb4c0c8, 0.78, -0.155, 0.025);
    }
    const detailMesh = new THREE.Mesh(mergeParts(parts),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.45 }));
    detailMesh.castShadow = false; detailMesh.receiveShadow = true;
    leaf.add(detailMesh);
    if (chapter === 6) {
      // Rebuild 29 door-glass sandwich: one transparent merged
      // layer riding the leaf in FRONT of the dawn vista - cool
      // diagonal reflections, warm bounce at the foot, frost band,
      // mullion cast-shadows offset into the pane. Vertex colours
      // carry pale/dark in a single draw per leaf.
      const gp: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [];
      const gpart = (x: number, y: number, sx: number, sy: number, color: number, rz = 0) =>
        gp.push({ geo: UNIT_PLANE, color,
          matrix: mat4(x / 1.84, y / 4.5, -0.165 / 0.16, [0, Math.PI, rz], [sx / 1.84, sy / 4.5, 1]) });
      gpart(-0.3, 0.55, 0.34, 2.9, 0xbcd8e0, 0.42);          // broad cool reflection
      gpart(0.28, 0.2, 0.16, 2.5, 0xd8ecf2, 0.42);           // bright edge streak
      gpart(0.05, -0.55, 1.15, 0.85, 0xffb060);               // warm dawn bounce
      gpart(0, -1.28, 1.3, 0.42, 0xd8e4e8);                   // frost foot
      gpart(-0.56, 0.25, 0.09, 3.2, 0x0a0e10);                // mullion shadows
      gpart(0.11, 0.25, 0.09, 3.2, 0x0a0e10);
      gpart(0, 1.22, 1.3, 0.09, 0x0a0e10);                    // rail shadow
      gpart(-0.48, -0.2, 0.05, 1.7, 0xe8f2f4);                // condensation drip
      const glassLayer = new THREE.Mesh(mergeParts(gp),
        new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true,
          opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
      glassLayer.castShadow = false; glassLayer.receiveShadow = false;
      leaf.add(glassLayer);
    }
    const strip = box(glowMat(accent, 0.32), -side * 0.87 / 1.84, 0, -0.1 / 0.16,
      0.05 / 1.84, 4.3 / 4.5, 0.04 / 0.16);
    strip.castShadow = false;
    leaf.add(strip);
  }
  // Elevator sign placement is chapter-specific so no landmark can crop
  // it: Freedom's arch curve cut the header plate, so the plate hangs
  // proud of the arch on twin brackets from the header; Architect's core
  // + gyro rings occlude the centre, so the plate mounts on the north
  // wall beside the jamb (real facilities sign beside the lift) with a
  // conduit run back to the frame. Other chapters keep the header plate.
  const esignMat = new THREE.MeshBasicMaterial({
    map: signTexture('ELEVATOR', 'LEVEL -13', '#62ffb5'), color: 0xe6ecee });
  // Framed plate at (x,y,z) facing yaw (0 = facing -z/south into the
  // room, as a plane rotated PI about Y). Backing, rails and the plate
  // itself all go through the collector: chapter plates share one
  // instanced draw, elevator plates another.
  const plateAt = (mat: THREE.Material, x: number, y: number, z: number,
    w: number, h: number, yaw = 0, slim = false) => {
    // slim: tighter frame (Freedom stack) so two plates can hang with a
    // clear air gap instead of their frames overlapping (rebuild 11:
    // the chapter plate covered the top of the ELEVATOR plate).
    const pad = slim ? 0.08 : 0.16, rail = slim ? 0.05 : 0.09;
    const base = new THREE.Matrix4().makeTranslation(x, y, z)
      .multiply(new THREE.Matrix4().makeRotationY(yaw));
    col.localBevelBox(signBack, base, 0, 0, 0.05, w + 0.18, h + pad, 0.08, [0, 0, 0], false);
    col.localBox(mats.metal, base, 0, h / 2 + rail, 0.02, w + 0.24, 0.06, 0.12, [0, 0, 0], false);
    col.localBox(mats.metal, base, 0, -h / 2 - rail, 0.02, w + 0.24, 0.06, 0.12, [0, 0, 0], false);
    col.localBox(dimAccent, base, 0, h / 2 + 0.03, -0.01, w, 0.035, 0.04, [0, 0, 0], false);
    col.localBox(glowMat(accent, 0.26), base, 0, -h / 2 - (slim ? 0.11 : 0.16), -0.02, w - 0.4, 0.03, 0.05, [0, 0, 0], false);
    for (const sx of [-1, 1])
      col.localBox(mats.metal, base, sx * (w / 2 + 0.1), 0, 0.02, 0.07, h + 0.2, 0.12, [0, 0, 0], false);
    col.add(UNIT_PLANE, mat,
      base.clone().multiply(mat4(0, 0, -0.005, [0, Math.PI, 0], [w, h, 1])), false);
    // Rebuild 29 plate depth: folded side returns, sloped top hood
    // with shade line, bottom shadow gap and corner bolts seated on
    // the rails (never over the lettering) - a built sign cabinet.
    for (const sx of [-1, 1]) {
      col.localBox(signBack, base, sx * (w / 2 + 0.13), 0, 0.1, 0.05, h + pad, 0.22, [0, 0, 0], false);
      for (const sy of [-1, 1])
        col.local(UNIT_CYL, mats.metal, base, sx * (w / 2 + 0.1), sy * (h / 2 + rail),
          -0.05, [Math.PI / 2, 0, 0], [0.028, 0.03, 0.028], false);
    }
    col.localBox(mats.metal, base, 0, h / 2 + rail + 0.045, -0.02, w + 0.3, 0.035, 0.2, [0.32, 0, 0], false);
    col.localBox(signBack, base, 0, -h / 2 - rail - 0.035, 0.03, w + 0.2, 0.03, 0.1, [0, 0, 0], false);
  };
  if (chapter === 6) {
    // Gate signage hanging in front of the arch crown (rebuild 12):
    // chapter plate over elevator plate with a clear air gap between
    // frames (chapter frame bottom 5.27, elevator frame top 5.14) and
    // BOTH plates on the same z plane, so neither can cover the other
    // at any approach angle. Slim frames keep the stack inside the
    // arch crown above and the door head (4.5) below. Rods run up to
    // the skylight-slot frame; short struts tie the elevator plate in.
    for (const sx of [-1, 1]) {
      col.segment(mats.metal, [sx * 1.38, 6.04, 9.52], [sx * 1.38, 5.98, 10.05], 0.032, false);
      col.segment(mats.metal, [sx * 1.38, 6.04, 9.52], [sx * 1.38, 5.24, 9.52], 0.028, false);
      col.segment(mats.metal, [sx * 1.38, 5.28, 9.5], [sx * 0.92, 5.12, 9.45], 0.022, false);
    }
    plateAt(chapterSignMat, 0, 5.62, 9.38, 3.0, 0.54, 0, true);
    plateAt(esignMat, 0, 4.84, 9.38, 1.95, 0.44, 0, true);
  } else if (chapter === 5) {
    // Angled sign stack on the north wall west of the jamb, turned
    // toward the door approach: the core column occludes everything on
    // the centreline, and a flat wall plate here would be edge-on to
    // the hero camera. Chapter over elevator, conduit back to the jamb.
    // Rebuild 11: the stack sat top-right at the hero angle, cropped
    // by the HUD column and the right frame edge. Lowered, narrowed
    // and slid toward the jamb (yaw eased so it still faces the door
    // approach): projected whole stack now sits inside the frame,
    // clear below the HUD, with the core clear to its left.
    const yaw = 0.42; // plate normal (-sin, -cos) faces south-west
    plateAt(chapterSignMat, -2.62, 4.28, 10.38, 2.05, 0.6, yaw);
    plateAt(esignMat, -2.62, 3.56, 10.38, 1.8, 0.5, yaw);
    for (const ay of [4.52, 3.82]) { // support arms: west corner to wall, east corner to jamb
      col.segment(mats.metal, [-3.42, ay, 10.72], [-3.42, ay, 11.0], 0.03, false);
      col.segment(mats.metal, [-1.82, ay, 10.04], [-2.14, ay, 10.42], 0.03, false);
    }
    col.box(signBack, -3.92, 3.62, 10.92, 0.3, 0.42, 0.08, [0, 0, 0], false);
    col.box(glowMat(accent, 0.32), -3.92, 3.62, 10.87, 0.12, 0.24, 0.04, [0, 0, 0], false);
  } else {
    plateAt(esignMat, 0, 5.14, 10.25, 2.7, 0.62);
  }
  // Elevator call panel beside the jamb: plate, floor readout, up/down
  // chevrons and a key slot, so the lift reads as a working machine.
  {
    const cx = 2.68, cz = 10.42;
    col.box(signBack, cx, 1.5, cz, 0.42, 1.05, 0.1, [0, 0, 0], false);
    col.box(mats.metal, cx, 1.5, cz - 0.04, 0.48, 1.12, 0.05, [0, 0, 0], false);
    col.box(std(0x2e363e, 0.8, 0.3), cx, 1.82, cz - 0.08, 0.3, 0.34, 0.04, [0, 0, 0], false);
    col.box(glowMat(0x62ffb5, 0.4), cx, 1.82, cz - 0.11, 0.16, 0.2, 0.03, [0, 0, 0], false);
    for (const [dy, rz] of [[0.18, 0], [-0.14, Math.PI]] as const)
      col.box(glowMat(accent, 0.36), cx, 1.5 + dy, cz - 0.09, 0.2, 0.07, 0.03, [0, 0, rz + 0.0], false);
    col.cyl(mats.metal, cx, 1.08, cz - 0.09, 0.055, 0.05, [Math.PI / 2, 0, 0], false);
    col.box(dimAccent, cx, 0.98, cz - 0.08, 0.24, 0.04, 0.03, [0, 0, 0], false);
  }
  addCollider(colliders, 0, 10.55, 4.8, 0.8, 'elevator');

  // ---- Chapter set (the real level identity) ----------------------------
  const set = chapter === 1 ? buildCryoSet(mats, accent, quality)
    : chapter === 2 ? buildPowerSet(mats, accent, quality)
    : chapter === 3 ? buildEdenSet(mats, accent, quality)
    : chapter === 4 ? buildAbyssSet(mats, accent, quality)
    : chapter === 5 ? buildArchitectSet(mats, accent, quality)
    : buildFreedomSet(mats, accent, quality);
  group.add(set.group);
  colliders.push(...set.colliders);
  animated.push(...set.animated);

  // ---- Central objective pedestal ---------------------------------------
  // Basalt octagon with a machined socket ring: calm mid-tone in the
  // chapter axis, never a white disc or black slab. Shared UNIT_OCT /
  // UNIT_TORUS geometry through the collector (no one-off geometries).
  const basalt = std(0x5d666e, 0.9, 0.08);
  const basaltTop = std(0x707880, 0.82, 0.12);
  col.add(UNIT_OCT, basalt, mat4(0, 0.08, 7, [0, 0, 0], [1.08, 0.16, 1.08]));
  col.add(UNIT_OCT, basalt, mat4(0, 0.56, 7, [0, 0, 0], [0.78, 0.82, 0.78]));
  col.add(UNIT_OCT, basaltTop, mat4(0, 1.03, 7, [0, 0, 0], [0.74, 0.14, 0.74]));
  col.add(UNIT_TORUS, mats.metal, mat4(0, 1.11, 7, [Math.PI / 2, 0, 0], [0.5, 0.5, 1.7]), false);
  col.add(UNIT_TORUS, glowMat(accent, 0.24), mat4(0, 1.12, 7, [Math.PI / 2, 0, 0], [0.36, 0.36, 0.9]), false);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + Math.PI / 8;
    col.box(std(0x4c565f, 0.85, 0.15), Math.cos(a) * 0.8, 0.56, 7 + Math.sin(a) * 0.8,
      0.07, 0.7, 0.07, [0, -a, 0], false);
  }
  col.plane(contactMat, 0, 0.014, 7, 3.0, 3.0, [-Math.PI / 2, 0, 0], false);
  addCollider(colliders, 0, 7, 1.8, 1.8);
  // Relic: an OPEN cradle, never a solid obelisk. Two curved prongs and
  // a rear spine hold a small faceted heart at chest height; the door,
  // elevator and dawn gate stay visible through and around it from the
  // hero angle (the old 1.5 m shard filled the whole gate opening).
  // Frame is one merged mesh; the heart + its fissure pulse.
  const holo = new THREE.Group();
  const big = chapter === 6;
  // Freedom (rebuild 11): the centred cradle filled the gate opening
  // and hid the elevator doors/dawn behind it at the hero angle. The
  // cradle is scaled down and offset west on the pedestal top (base
  // edge stays flush with the top slab), so the east door leaf, the
  // meeting stile and the dawn glazing read clear beside it. Pedestal,
  // collider and interactable plaque stay centred and unchanged.
  holo.position.set(big ? -0.46 : 0, 1.1, 7);
  if (big) holo.scale.setScalar(0.66); // rebuild22: smaller + further west, dawn/door clear
  const mutedAccent = new THREE.Color(accent).lerp(new THREE.Color(0x4c565f), 0.62).getHex();
  // Rebuild 19: Freedom's cradle is heavy containment hardware, not a
  // toy stand — near-black iron + dark bronze, thick prongs with
  // joint discs and clamp pads, one asymmetric locking arm over the
  // heart instead of the symmetric crown fork. Other chapters keep
  // the lighter frame; heart position/animation are untouched.
  const frameTone = big ? 0x5d6b76 : 0x4c565f;
  const bronzeTone = big ? 0x9a7a4e : 0x626e78;
  const th = big ? 0.82 : 1; // rebuild22: slim open cradle, not heavy black containment
  const frameParts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
    { geo: UNIT_OCT, matrix: mat4(0, 0.07, 0, [0, 0, 0], [0.48, 0.14, 0.48]), color: 0x2e353c },
    { geo: UNIT_CYL, matrix: mat4(0, 0.2, 0, [0, 0, 0], [0.36, 0.14, 0.36]), color: bronzeTone },
    { geo: UNIT_TORUS, matrix: mat4(0, 0.3, 0, [Math.PI / 2, 0, 0], [0.34, 0.34, 2.2]), color: frameTone },
    // rear spine rising behind the heart, cable conduit down its back
    { geo: taperedBoxGeo(0.14 * th, 0.24 * th, 0.95, 0.7), matrix: mat4(0, 0.72, 0.3, [-0.1, 0, 0]), color: frameTone },
    { geo: UNIT_CYL, matrix: mat4(0.13, 0.62, 0.42, [0.12, 0, 0], [0.035, 0.85, 0.035]), color: bronzeTone },
    { geo: UNIT_BOX, matrix: mat4(0, 0.34, 0.4, [0, 0, 0], [0.22, 0.18, 0.1]), color: frameTone },
    // lower cup the heart rests in, with three clamp pads
    { geo: UNIT_CYL, matrix: mat4(0, 0.42, 0, [0, 0, 0], [0.3, 0.1, 0.3]), color: frameTone },
    { geo: UNIT_TORUS, matrix: mat4(0, 0.5, 0, [Math.PI / 2, 0, 0], [0.27, 0.27, 1.8]), color: bronzeTone },
  ];
  if (big) {
    // Rebuild 22: NO arm over the heart (it was the black tangle
    // covering the dawn). One low side latch at cup height only;
    // the heart floats open above the cup, readable against sunrise.
    frameParts.push(
      { geo: UNIT_BOX, matrix: mat4(0.3, 0.52, 0.18, [0, 0, -0.35], [0.07, 0.3, 0.1]), color: bronzeTone },
      { geo: UNIT_CYL, matrix: mat4(0, 0.34, 0.34, [0, 0, Math.PI / 2], [0.06, 0.34, 0.06]), color: bronzeTone },
    );
    for (let i = 0; i < 6; i++) { // base bolt circle
      const a = i / 6 * Math.PI * 2 + 0.26;
      frameParts.push({ geo: UNIT_CYL, color: bronzeTone,
        matrix: mat4(Math.cos(a) * 0.42, 0.16, Math.sin(a) * 0.42, [0, 0, 0], [0.035, 0.07, 0.035]) });
    }
  } else {
    frameParts.push(
      { geo: UNIT_BOX, matrix: mat4(-0.16, 1.24, 0.26, [0, 0, 0.5], [0.07, 0.34, 0.09]), color: bronzeTone },
      { geo: UNIT_BOX, matrix: mat4(0.16, 1.24, 0.26, [0, 0, -0.5], [0.07, 0.34, 0.09]), color: bronzeTone },
    );
  }
  for (const sgn of [-1, 1]) {
    // Side prong: three angled segments sweeping up and inward, with
    // joint discs at the knuckles and a clamp pad at the tip.
    frameParts.push(
      { geo: UNIT_BOX, matrix: mat4(sgn * 0.42, 0.32, 0, [0, 0, -sgn * 0.35], [0.09 * th, 0.5, 0.16]), color: frameTone },
      { geo: UNIT_BOX, matrix: mat4(sgn * 0.5, 0.72, 0, [0, 0, sgn * 0.12], [0.08 * th, 0.55, 0.13]), color: frameTone },
      { geo: UNIT_BOX, matrix: mat4(sgn * (big ? 0.48 : 0.4), big ? 0.92 : 1.08, 0, [0, 0, sgn * 0.55], [0.07 * th, big ? 0.3 : 0.42, 0.11]), color: bronzeTone },
      { geo: UNIT_CYL, matrix: mat4(sgn * 0.52, 0.06, 0.3, [0, 0, 0], [0.055, 0.12, 0.055]), color: bronzeTone },
      { geo: UNIT_CYL, matrix: mat4(sgn * 0.52, 0.06, -0.3, [0, 0, 0], [0.055, 0.12, 0.055]), color: bronzeTone },
    );
    if (big) frameParts.push(
      { geo: UNIT_CYL, matrix: mat4(sgn * 0.52, 0.56, 0, [Math.PI / 2, 0, 0], [0.06, 0.16, 0.06]), color: bronzeTone },
    ); // rebuild22: no clamp pads closing over the heart
  }
  if (big) {
    // Rebuild 29 mature relic hardware: engraved bronze band with
    // index teeth around the cup, three claw pads gripping low on
    // the heart, a tilted orbit ring on bearing posts and a cable
    // loom down the spine - containment machinery, not a toy stand.
    frameParts.push(
      { geo: UNIT_TORUS, matrix: mat4(0, 0.46, 0, [Math.PI / 2, 0, 0], [0.33, 0.33, 2.6]), color: bronzeTone },
      { geo: UNIT_TORUS, matrix: mat4(0, 0.82, 0, [1.15, 0.4, 0.25], [0.44, 0.44, 1.1]), color: frameTone },
      { geo: UNIT_CYL, matrix: mat4(0.4, 0.62, -0.14, [0.3, 0, -0.5], [0.028, 0.42, 0.028]), color: bronzeTone },
      { geo: UNIT_CYL, matrix: mat4(-0.4, 0.62, 0.14, [-0.3, 0, 0.5], [0.028, 0.42, 0.028]), color: bronzeTone },
      { geo: UNIT_CYL, matrix: mat4(0.16, 0.5, 0.44, [0.14, 0, 0], [0.024, 0.8, 0.024]), color: 0x22282a },
    );
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      frameParts.push({ geo: UNIT_BOX, color: i % 3 ? bronzeTone : frameTone,
        matrix: mat4(Math.cos(a) * 0.34, 0.46, Math.sin(a) * 0.34, [0, -a, 0], [0.035, 0.07, 0.02]) });
    }
    for (const a of [0.5, 2.6, 4.7])
      frameParts.push({ geo: UNIT_BOX, color: bronzeTone,
        matrix: mat4(Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2, [0.4, -a, 0], [0.09, 0.16, 0.05]) });
  }
  const relic = new THREE.Mesh(mergeParts(frameParts),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.6, flatShading: true }));
  relic.castShadow = true; relic.receiveShadow = true;
  holo.add(relic);
  // The heart itself: a small elongated octahedron, muted chapter tone
  // with a bright fissure, floating in the cradle opening.
  const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0),
    new THREE.MeshStandardMaterial({ color: big ? 0x6e5638 : mutedAccent,
      roughness: 0.38, metalness: 0.55, flatShading: true,
      emissive: big ? 0xe8a858 : accent, emissiveIntensity: big ? 0.5 : 0.14 }));
  heart.scale.set(big ? 0.7 : 0.82, big ? 1.24 : 1.45, big ? 0.7 : 0.82);
  heart.position.set(0, 0.82, 0);
  heart.castShadow = true;
  holo.add(heart);
  if (big) {
    // Inner core shard visible through the fissure line + two
    // satellite fragments parked in the orbit ring (rebuild 29).
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshStandardMaterial({ color: 0xdca468, roughness: 0.3,
        metalness: 0.4, flatShading: true, emissive: 0xe8a858, emissiveIntensity: 0.55 }));
    core.scale.set(0.7, 1.5, 0.7); core.position.set(0, 0.82, -0.1);
    holo.add(core);
    animated.push({ obj: core, kind: 'bob', phase: 1.4, baseY: 0.82 });
    for (const [sx, sy, sz] of [[0.42, 0.98, -0.12], [-0.38, 0.66, 0.16]] as const) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0),
        new THREE.MeshStandardMaterial({ color: 0x6e5638, roughness: 0.42,
          metalness: 0.6, flatShading: true, emissive: 0xe8a858, emissiveIntensity: 0.3 }));
      shard.scale.set(0.75, 1.6, 0.75); shard.position.set(sx, sy, sz);
      shard.rotation.set(0.4, sx * 2, 0.3);
      holo.add(shard);
      animated.push({ obj: shard, kind: 'bob', phase: sx * 3, baseY: sy });
    }
  }
  animated.push({ obj: heart, kind: 'bob', phase: 0.6, baseY: 0.82 });
  const fissure = box(glowMat(big ? 0xdca468 : accent, big ? 0.4 : 0.46),
    0, 0.82, -0.17, 0.04, 0.52, 0.03);
  fissure.castShadow = false;
  holo.add(fissure);
  animated.push({ obj: fissure, kind: 'pulse', phase: 1.1, baseScale: [0.04, 0.52, 0.03] });
  group.add(holo);

  // ---- Particles ---------------------------------------------------------
  const count = quality === 'low' ? 90 : quality === 'medium' ? 400 : 600;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 33;
    pos[i * 3 + 1] = 0.3 + Math.random() * 5.2;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 21;
  }
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(pgeo, new THREE.PointsMaterial({
    color: accent, size: chapter === 3 ? 0.04 : 0.028, map: dotSprite(),
    alphaTest: 0.01, transparent: true, opacity: 0.17, depthWrite: false,
  }));
  group.add(particles);
  animated.push({ obj: particles, kind: 'particles', phase: 0 });

  // ---- Interaction consoles (merged static body, one raycast target) ----
  // Tapered desk body with a recessed, bezelled screen and a sloped key
  // deck. The pedestal item (0,7) gets only a low angled plaque on the
  // pedestal face: a full console there merged with the relic into a
  // padlock silhouette.
  // Eden consoles are graphite-sage machined metal under glass (the
  // old pale sage/cream body read as painted garden furniture): dark
  // body, brushed trim, deep service wells. Other chapters unchanged.
  const consoleBodyMat = low
    ? new THREE.MeshLambertMaterial({ vertexColors: true })
    : new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: chapter === 3 ? 0.38 : 0.58,
      metalness: chapter === 3 ? 0.68 : 0.32,
      envMapIntensity: chapter === 3 ? 0.85 : 0.5,
    });
  const cBody = chapter === 3 ? 0x46544c : 0x576259;   // olive-charcoal coat
  const cDark = chapter === 3 ? 0x26312b : 0x2c3530;
  const cTrim = chapter === 3 ? 0x8b9a90 : 0x8d979c;
  const cMid = chapter === 3 ? 0x5d6e62 : 0x55625a;
  // Rebuild 25: one cast body (kit consoleGeo ergonomic profile)
  // on a heavy plinth, recessed deck field with long grooves, a
  // rotary knob and lever, door seam + continuous louvre blades on
  // the front, deep chamfered screen housing with the kit door
  // frame as bezel, louvred back with trunking canister and a
  // curved cable. No key grid, no heatsink fins, no stud rows.
  // Screen plane/glass positions and the collider are unchanged.
  const consoleParts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
    { geo: UNIT_BEVEL_BOX, matrix: mat4(0, 0.06, 0, [0, 0, 0], [0.86, 0.12, 0.62]), color: cDark },
    { geo: consoleGeo(0.78, 0.92, 0.56), matrix: mat4(0, 0.56, -0.02), color: cBody },
    { geo: UNIT_BOX, matrix: mat4(0, 0.15, 0.24, [0, 0, 0], [0.66, 0.025, 0.02]), color: 0x9aa39c },
    // Front door face (rebuild 26): recessed field inside a pressed
    // frame ring (lit crown, shadow foot, stiles), seam, stencil
    // plate with a text line, inspection port and pull handle on
    // the narrow leaf — not stickers on a flat slab.
    { geo: UNIT_BOX, matrix: mat4(0, 0.54, 0.258, [0, 0, 0], [0.62, 0.64, 0.02]), color: 0x46524a },
    { geo: UNIT_BEVEL_BOX, matrix: mat4(0, 0.875, 0.272, [0, 0, 0], [0.66, 0.04, 0.035]), color: 0xa8b0a4 },
    { geo: UNIT_BEVEL_BOX, matrix: mat4(0, 0.205, 0.272, [0, 0, 0], [0.66, 0.05, 0.035]), color: 0x2c3530 },
    { geo: UNIT_BEVEL_BOX, matrix: mat4(-0.325, 0.54, 0.272, [0, 0, 0], [0.04, 0.68, 0.035]), color: 0x8b968c },
    { geo: UNIT_BEVEL_BOX, matrix: mat4(0.325, 0.54, 0.272, [0, 0, 0], [0.04, 0.68, 0.035]), color: 0x646e64 },
    { geo: UNIT_BOX, matrix: mat4(0.14, 0.54, 0.275, [0, 0, 0], [0.018, 0.62, 0.02]), color: 0x171d1b },
    { geo: UNIT_BOX, matrix: mat4(-0.12, 0.8, 0.275, [0, 0, 0], [0.36, 0.06, 0.02]), color: 0xb8b09a },
    { geo: UNIT_BOX, matrix: mat4(-0.15, 0.8, 0.287, [0, 0, 0], [0.24, 0.018, 0.01]), color: 0x2c3530 },
    { geo: UNIT_BOX, matrix: mat4(0, 0.27, 0.275, [0, 0, 0], [0.58, 0.04, 0.02]), color: 0x8f7434 },
    { geo: UNIT_CYL_HI, matrix: mat4(0.235, 0.68, 0.28, [Math.PI / 2, 0, 0], [0.068, 0.035, 0.068]), color: cTrim },
    { geo: UNIT_SPHERE_HI, matrix: mat4(0.235, 0.68, 0.295, [0, 0, 0], [0.052, 0.052, 0.028]), color: 0x2c4a44 },
    { geo: UNIT_BOX, matrix: mat4(0.235, 0.655, 0.307, [0, 0, 0], [0.07, 0.018, 0.01]), color: 0x63c8b4 },
    { geo: UNIT_CYL, matrix: mat4(0.235, 0.42, 0.31, [0, 0, 0], [0.016, 0.24, 0.016]), color: cTrim },
    { geo: UNIT_BOX, matrix: mat4(0.235, 0.52, 0.29, [0, 0, 0], [0.035, 0.035, 0.05]), color: cTrim },
    { geo: UNIT_BOX, matrix: mat4(0.235, 0.32, 0.29, [0, 0, 0], [0.035, 0.035, 0.05]), color: cTrim },
    // sloped deck: recessed field + long grooves + knob + lever
    { geo: UNIT_BEVEL_BOX, matrix: mat4(0, 0.99, 0.05, [-0.32, 0, 0], [0.7, 0.06, 0.46]), color: cTrim },
    { geo: UNIT_BOX, matrix: mat4(-0.1, 1.025, 0.08, [-0.32, 0, 0], [0.44, 0.025, 0.3]), color: cDark },
    { geo: UNIT_CYL_HI, matrix: mat4(0.24, 1.04, 0.12, [-0.32, 0, 0], [0.07, 0.055, 0.07]), color: cTrim },
    { geo: UNIT_CYL_HI, matrix: mat4(0.24, 1.075, 0.12, [-0.32, 0, 0], [0.052, 0.05, 0.052]), color: 0x22282a },
    // Rebuild 30 deck trackball + socket, wrist rest, housing cable gland
    { geo: UNIT_CYL_HI, matrix: mat4(-0.26, 1.03, 0.14, [-0.32, 0, 0], [0.085, 0.04, 0.085]), color: cTrim },
    { geo: UNIT_SPHERE_HI, matrix: mat4(-0.26, 1.065, 0.14, [0, 0, 0], [0.062, 0.062, 0.062]), color: 0x2c4a44 },
    { geo: UNIT_BEVEL_BOX, matrix: mat4(-0.05, 0.965, 0.27, [-0.32, 0, 0], [0.56, 0.05, 0.12]), color: cDark },
    { geo: UNIT_BOX, matrix: mat4(0.24, 1.02, -0.08, [-0.55, 0, 0], [0.04, 0.14, 0.05]), color: 0x22282a },
    // neck + deep screen housing + recessed bezel well
    { geo: taperedBoxGeo(0.3, 0.42, 0.34, 0.7), matrix: mat4(0, 1.12, -0.14), color: cMid },
    { geo: chamferPlateGeo(0.98, 0.78, 0.18), matrix: mat4(0, 1.5, -0.07, [-0.14, 0, 0]), color: chapter === 3 ? 0x39463e : 0x4c564e },
    { geo: UNIT_BOX, matrix: mat4(0, 1.5, -0.005, [-0.14, 0, 0], [0.86, 0.66, 0.03]), color: cDark },
    { geo: panelFrameGeo(0.92, 0.72, 0.055, 0.06), color: cTrim,
      matrix: mat4(0, 1.5, 0.005, [-0.14, 0, 0]) },
    // back: louvre field, trunking canister, curved cable drop
    { geo: UNIT_BOX, matrix: mat4(-0.14, 0.55, -0.29, [0, 0, 0], [0.4, 0.66, 0.04]), color: cDark },
    { geo: UNIT_BEVEL_BOX, matrix: mat4(0.26, 0.6, -0.27, [0, 0, 0], [0.16, 0.8, 0.1]), color: cMid },
    // back filter canister: domed caps, strap, sight strip
    { geo: UNIT_CYL_HI, matrix: mat4(0.26, 0.88, -0.34, [0, 0, 0], [0.085, 0.3, 0.085]), color: 0x6e7d74 },
    { geo: UNIT_SPHERE_HI, matrix: mat4(0.26, 1.03, -0.34, [0, 0, 0], [0.085, 0.045, 0.085]), color: 0x6e7d74 },
    { geo: UNIT_SPHERE_HI, matrix: mat4(0.26, 0.73, -0.34, [0, 0, 0], [0.085, 0.04, 0.085]), color: 0x3a4540 },
    { geo: UNIT_CYL, matrix: mat4(0.26, 1.09, -0.34, [0, 0, 0], [0.045, 0.04, 0.045]), color: cTrim },
    { geo: UNIT_CYL, matrix: mat4(0.26, 0.8, -0.34, [0, 0, 0], [0.092, 0.04, 0.092]), color: 0x232a27 },
    { geo: UNIT_BOX, matrix: mat4(0.225, 0.88, -0.418, [0, 0, 0], [0.025, 0.24, 0.015]), color: 0x9aa39c },
    { geo: UNIT_BOX, matrix: mat4(0.3, 0.85, -0.415, [0, 0, 0], [0.02, 0.17, 0.012]), color: 0x63c8b4 },
    { geo: UNIT_BOX, matrix: mat4(0, 1.5, -0.18, [-0.14, 0, 0], [0.7, 0.5, 0.04]), color: cDark },
    { geo: UNIT_TORUS, matrix: mat4(0.26, 0.32, -0.36, [0, Math.PI / 2, 0], [0.22, 0.22, 2.2]), color: 0x22282a },
  ];
  for (let i = 0; i < 3; i++) {
    consoleParts.push(
      // front louvre blades (continuous, angled)
      { geo: UNIT_BOX, color: i === 0 ? cTrim : 0x4c5652,
        matrix: mat4(-0.12, 0.62 - i * 0.14, 0.285, [0.85, 0, 0], [0.4, 0.085, 0.03]) },
      // back louvre blades
      { geo: UNIT_BOX, color: i === 0 ? cTrim : 0x4c5652,
        matrix: mat4(-0.14, 0.74 - i * 0.2, -0.32, [-0.72, 0, 0], [0.34, 0.1, 0.018]) },
      // deck grooves (long, incised)
      { geo: UNIT_BOX, color: 0x39423e,
        matrix: mat4(-0.1, 1.045 - i * 0.028, 0.16 - i * 0.09, [-0.32, 0, 0], [0.38, 0.014, 0.045]) },
    );
  }
  const consoleBodyGeo = mergeParts(consoleParts);
  // One shared screen texture for every console (tinted per interactable
  // colour below): texture count drops from one-per-console to one.
  const sharedScreenTex = screenTexture('ECHO // ' + chapter, accentCss);
  const consoleMarkerGeo = mergeParts([
    { geo: new THREE.TorusGeometry(0.52, 0.02, 6, 28), matrix: mat4(0, 0.045, 0, [Math.PI / 2, 0, 0]), color: 0xb9c4ca },
    { geo: UNIT_BOX, matrix: mat4(0, 0.99, 0.2, [-0.32, 0, 0], [0.5, 0.025, 0.05]), color: 0xb9c4ca },
  ]);
  for (const defI of interactablesFor(chapter)) {
    const g = new THREE.Group();
    g.position.set(defI.x, 0, defI.z);
    // Eden is entered from the south spawns and the door, so every
    // garden console faces south (or inward on the side walls): the
    // lit screen, not the dark back, meets the approaching player.
    // Footprint and interactable position are unchanged.
    g.rotation.y = defI.x < -14 ? Math.PI / 2 : defI.x > 14 ? -Math.PI / 2
      : chapter === 3 ? Math.PI : defI.z > 0 ? Math.PI : 0;
    const markerMat = new THREE.MeshStandardMaterial({
      color: defI.color, emissive: defI.color, emissiveIntensity: 0.32, roughness: 0.4,
    });
    if (!(defI.x === 0 && defI.z === 7))
      col.plane(contactMat, defI.x, 0.014, defI.z, 1.7, 1.7, [-Math.PI / 2, 0, 0], false);
    if (defI.x === 0 && defI.z === 7) {
      const plaque = box(std(0x46525c, 0.6, 0.5), 0, 0.8, 0.78, 0.66, 0.44, 0.06);
      plaque.rotation.x = -0.42;
      g.add(plaque);
      const plaqueMat = new THREE.MeshBasicMaterial({ map: sharedScreenTex,
        color: new THREE.Color(0xd8e0e4).lerp(new THREE.Color(defI.color), 0.35) });
      screenPulse.push({ mat: plaqueMat, base: plaqueMat.color.clone(), phase: 1.3 });
      const screen = mesh(UNIT_PLANE, plaqueMat, 0, 0.815, 0.825, 0.56, 0.34, 1);
      screen.castShadow = false; screen.receiveShadow = false;
      screen.rotation.x = -0.42;
      g.add(screen);
      if (!low) {
        const plaqueGlass = mesh(UNIT_PLANE, mats.glass, 0, 0.823, 0.842, 0.58, 0.36, 1);
        plaqueGlass.castShadow = false; plaqueGlass.receiveShadow = false;
        plaqueGlass.rotation.x = -0.42;
        g.add(plaqueGlass);
      }
      const ring = mesh(UNIT_TORUS, markerMat, 0, 0.05, 0, 1.28, 1.28, 0.86);
      ring.rotation.x = Math.PI / 2;
      ring.castShadow = false;
      g.add(ring);
    } else {
      const body = new THREE.Mesh(consoleBodyGeo, consoleBodyMat);
      body.castShadow = true; body.receiveShadow = true;
      g.add(body);
      const termMat = new THREE.MeshBasicMaterial({ map: sharedScreenTex,
        color: new THREE.Color(chapter === 3 ? 0xdfe8dc : 0xd8e0e4).lerp(new THREE.Color(defI.color), 0.35) });
      screenPulse.push({ mat: termMat, base: termMat.color.clone(), phase: defI.x * 0.41 + defI.z });
      const screen = mesh(UNIT_PLANE, termMat, 0, 1.5, 0.015, 0.82, 0.62, 1);
      screen.castShadow = false; screen.receiveShadow = false;
      screen.rotation.x = -0.14;
      g.add(screen);
      if (!low) {
        const screenGlass = mesh(UNIT_PLANE, mats.glass, 0, 1.5, 0.038, 0.84, 0.64, 1);
        screenGlass.castShadow = false; screenGlass.receiveShadow = false;
        screenGlass.rotation.x = -0.14;
        g.add(screenGlass);
        // Rebuild 30 diagonal sheen over the terminal glass.
        const sheen = mesh(UNIT_PLANE, softGlowMat(0xbcd8e0, 0.15), -0.14, 1.52, 0.048, 0.22, 0.72, 1);
        sheen.castShadow = false; sheen.receiveShadow = false;
        sheen.rotation.set(-0.14, 0, 0.42);
        g.add(sheen);
      }
      const marker = new THREE.Mesh(consoleMarkerGeo, markerMat);
      marker.castShadow = false; marker.receiveShadow = true;
      g.add(marker);
    }
    g.traverse(o => { o.userData.interactId = defI.id; if (o instanceof THREE.Mesh) interactMeshes.push(o); });
    markers.set(defI.id, g);
    group.add(g);
    addCollider(colliders, defI.x, defI.z, 0.95, 0.75);
  }

  // ---- Lighting per chapter (bounded, controlled bloom) -----------------
  // Directional key now actually reaches the interior (shell does not
  // cast), so intensities are trimmed versus the old fully-shadowed rig.
  // Freedom's key sits beyond the gate: pillars/arch throw long shadows
  // into a deliberately darker hall. Architect is cooler and dimmer so
  // holograms sit under the bloom threshold instead of burning out.
  const rigs: Record<number, { hemi: number; sky: number; hemiGround: number; key: number; keyColor: number; points: [number, number, number, number, number][]; fill?: [number, number, number, number, number] }> = {
    1: { hemi: 1.22, sky: 0xdfe9ea, hemiGround: 0x55626a, key: 1.72, keyColor: 0xeef2ec, points: [[-12, 4.9, -6, 0xd4e4e8, 12], [12, 4.9, -6, 0xdce8ea, 10], [0, 4.9, 7, 0xd4e4e8, 9], [-8, 4.7, 7, 0xe2ecec, 7], [8, 4.7, 7, 0xe2ecec, 7]] },
    2: { hemi: 1.14, sky: 0xe9dfcd, hemiGround: 0x5d5042, key: 1.8, keyColor: 0xf2e6ce, points: [[-8.5, 5.1, -4.5, 0xf2d8b4, 18], [11, 4.9, -4, 0xf6e2c2, 13], [0, 4.9, 7, 0xf2d8b4, 10], [-12, 4.7, 7, 0xeed2ae, 8], [12, 4.7, 7, 0xf2d8b4, 8]] },
    // Eden (rebuild 11): the old rig (hemi 1.08, key 1.72, only 3
    // points) left the garden near-black under ACES + fog. Balanced
    // mature-green daylight instead: lifted hemisphere with a real
    // ground bounce, warmer stronger key, a desaturated green fill
    // from the north-west so shadow sides keep leaf colour without
    // washing to neon, and the same 5-point coverage as other chapters.
    // Rebuild 18: audit still read Eden murky with near-black canopy
    // cards. Controlled lift only — hemi +10% with brighter sky/ground
    // bounce, key +7%, green fill +33% (shadow-side leaf colour),
    // points +~20%. The bigger fix is material-side in the Eden set
    // (texture x tint x material colour were multiplying to black);
    // light alone would have washed the sign/screens before lifting
    // the foliage.
    3: { hemi: 1.32, sky: 0xe6f2d2, hemiGround: 0x55663f, key: 2.55, keyColor: 0xffeec2, fill: [0xa8c49a, 0.48, -9, 7, 9], points: [[0, 5.4, 0.6, 0xf2e8bc, 19], [-11, 4.4, -6, 0xc4dcb0, 12], [11, 4.4, -6, 0xffe0b0, 13], [-11, 4.4, 7, 0xd4e4bc, 11], [11, 4.4, 7, 0xffd9a8, 12]] },
    4: { hemi: 0.96, sky: 0xbfe6ff, hemiGround: 0x0a1e2c, key: 1.18, keyColor: 0xbfe6ff, points: [[0, 4.8, 7, 0x54c8ff, 17], [-13, 4.2, -6, 0x2a7a9c, 12], [13, 4.2, -6, 0x2a7a9c, 12]] },
    5: { hemi: 1.12, sky: 0xdde4ea, hemiGround: 0x505a62, key: 1.7, keyColor: 0xe8edf0, points: [[0, 4.9, 0.6, 0xc9d4de, 13], [-12, 4.7, -6, 0xb4c2d0, 9], [12, 4.7, 7, 0xe2c294, 8], [-4.5, 4.8, 4.2, 0xd8e0e6, 11], [4.5, 4.8, 4.2, 0xd8e0e6, 9]] },
    // Rebuild 21: darker, cooler hall + saturated amber gate key so
    // the dawn carries the frame; the warm point south of the arch
    // is cut (it washed the arch front brown) and a cold steel-blue
    // fill from the south-west rakes the arch/panel fronts, so worn
    // steel edges read cold against the amber — complementary
    // contrast instead of one warm mid-tone.
    6: { hemi: 0.78, sky: 0xcfdce8, hemiGround: 0x38342c, key: 2.7, keyColor: 0xffa050, fill: [0x9fc0d8, 0.85, -10, 7, -7], points: [[1.2, 4.2, 8.6, 0xff9a40, 18], [0, 3.4, 4.2, 0xd8e2ea, 6], [-12, 4.4, -6, 0x9fb4c4, 7], [12, 4.4, -6, 0xc8d4de, 6], [0, 4.6, -5, 0xb9c9d6, 6]] },
  };
  const rig = rigs[chapter] || rigs[1];
  // Low: hemisphere/key carry the scene, only the first two point
  // lights survive (each point light is per-fragment cost on every
  // standard/Lambert surface). Slight hemi/key lift compensates.
  group.add(new THREE.HemisphereLight(rig.sky, rig.hemiGround, rig.hemi * (low ? 1.18 : 1)));
  const key = new THREE.DirectionalLight(rig.keyColor, rig.key * (low ? 1.12 : 1));
  key.position.set(
    chapter === 6 ? 5 : chapter === 3 ? 6 : -7,
    chapter === 6 ? 9.5 : 11,
    chapter === 6 ? 17 : chapter === 5 ? -3 : -7);
  key.castShadow = quality !== 'low';
  key.shadow.mapSize.set(quality === 'ultra' ? 2048 : 1024, quality === 'ultra' ? 2048 : 1024);
  key.shadow.camera.left = -23; key.shadow.camera.right = 23;
  key.shadow.camera.top = 17; key.shadow.camera.bottom = -17;
  key.shadow.camera.near = 1; key.shadow.camera.far = 45;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.03;
  group.add(key);
  if (rig.fill) {
    const [fc, fi, fx, fy, fz] = rig.fill;
    const fill = new THREE.DirectionalLight(fc, fi);
    fill.position.set(fx, fy, fz);
    group.add(fill);
  }
  for (const [x, y, z, c, intensity] of low ? rig.points.slice(0, 2) : rig.points) {
    const p = new THREE.PointLight(c, intensity * (low ? 1.35 : 1), 23, 1.6);
    p.position.set(x, y, z);
    group.add(p);
  }
  // Contact-shadow strips along the walls, instanced with the shell.
  const aoMat = new THREE.MeshBasicMaterial({ color: 0x232c34, transparent: true, opacity: 0.3, depthWrite: false });
  for (const [x, z, sx, sz] of [[0, -10.55, 34, 0.9], [0, 10.55, 34, 0.9], [-16.55, 0, 0.9, 21], [16.55, 0, 0.9, 21]] as const)
    col.plane(aoMat, x, 0.018, z, sx, sz, [-Math.PI / 2, 0, 0], false);

  col.build(group);

  let doorAmount = 0, elevAmount = 0;
  const update = (t: number, dt: number, state: CampaignState) => {
    const target = state.flags.doorOpen ? 1 : 0;
    doorAmount += (target - doorAmount) * Math.min(1, dt * 2.4);
    doorPanels[0].position.x = -0.82 - doorAmount * 1.45;
    doorPanels[1].position.x = 0.82 + doorAmount * 1.45;
    const et = state.flags.elevator ? 1 : 0;
    elevAmount += (et - elevAmount) * Math.min(1, dt * 1.8);
    elevatorDoorL.position.x = -0.92 - elevAmount * 1.55;
    elevatorDoorR.position.x = 0.92 + elevAmount * 1.55;
    for (const p of screenPulse)
      p.mat.color.copy(p.base).multiplyScalar(0.93 + 0.07 * Math.sin(t * 2.3 + p.phase));
    for (const bar of scanBars) {
      const y = 1.92 + Math.sin(t * 0.85 + bar.phase) * 0.44;
      bar.obj.matrix.copy(bar.base)
        .multiply(mat4(0, y, 0.1, [0, 0, 0], [1.94, 0.028, 0.012]));
      bar.obj.matrixWorldNeedsUpdate = true;
    }
    for (const a of animated) {
      switch (a.kind) {
        case 'spin': a.obj.rotation.x += dt * 0.45; a.obj.rotation.y += dt * 0.7; break;
        case 'spinY': a.obj.rotation.y += dt * 0.55; break;
        case 'bob': a.obj.position.y = (a.baseY ?? a.obj.position.y) + Math.sin(t * 1.3 + a.phase) * 0.05; break;
        case 'flow': a.obj.position.y = (a.baseY ?? a.obj.position.y) + Math.sin(t * 2.1 + a.phase) * 0.05; break;
        case 'marker': a.obj.rotation.y += dt * 2.2; a.obj.position.y = 2.25 + Math.sin(t * 2.4 + a.phase) * 0.09; break;
        case 'pulse': { const s = 1 + Math.sin(t * 2 + a.phase) * 0.035; const b = a.baseScale ?? [1, 1, 1]; a.obj.scale.set(b[0] * s, b[1] * s, b[2] * s); break; }
        case 'blink': a.obj.visible = Math.sin(t * 3.2 + a.phase) > -0.25; break;
        case 'particles': a.obj.rotation.y = t * 0.008; break;
        case 'fan': a.obj.rotation.z += dt * 7; break;
        case 'sway': a.obj.rotation.z = Math.sin(t * 1.15 + a.phase) * 0.045; break;
        case 'whale': {
          const amp = (a.obj.userData.amp as number) ?? 1.2;
          const baseZ = (a.obj.userData.baseZ as number) ?? a.obj.position.z;
          const heading = (a.obj.userData.heading as number) ?? 0;
          a.obj.position.x = (a.baseX ?? 0) + Math.sin(t * 0.055 + a.phase) * amp;
          a.obj.position.z = baseZ + Math.sin(t * 0.037 + a.phase * 1.7) * amp * 0.16;
          a.obj.position.y = (a.baseY ?? 3.9) + Math.sin(t * 0.22 + a.phase) * 0.22;
          a.obj.rotation.y = heading + Math.sin(t * 0.16 + a.phase) * 0.14;
          a.obj.rotation.z = Math.sin(t * 0.3 + a.phase) * 0.035;
          a.obj.rotation.x = Math.sin(t * 0.24 + a.phase * 2.1) * 0.03;
          break;
        }
        case 'fish':
          a.obj.position.z += Math.sin(t * 0.45 + a.phase) * dt * 1.15;
          a.obj.position.y = (a.baseY ?? a.obj.position.y) + Math.cos(t * 0.8 + a.phase) * 0.22;
          a.obj.rotation.y += Math.sin(t * 0.6 + a.phase) * dt * 0.35;
          break;
        default: break;
      }
    }
    markers.forEach((g, id) => { g.visible = id === 'ch1-keycard' ? !state.flags.keycardTaken : true; });
  };

  // Shadow discipline: instanced buckets keep the cast flag the collector
  // chose (large static parts only, one draw per bucket in the shadow
  // pass); small/transparent/basic meshes never cast.
  group.traverse(o => {
    if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && o.castShadow) {
      const mat = o.material as THREE.MeshStandardMaterial;
      if (mat.transparent || 'isMeshBasicMaterial' in mat) { o.castShadow = false; return; }
      o.geometry.computeBoundingSphere();
      const r = (o.geometry.boundingSphere?.radius || 0) * Math.max(o.scale.x, o.scale.y, o.scale.z);
      if (r < 1.05) o.castShadow = false;
    }
  });

  return {
    group, colliders, interactMeshes, markers, door, elevatorDoorL, elevatorDoorR,
    spawns: { host: new THREE.Vector3(-13, 1.7, -6.5), guest: new THREE.Vector3(13, 1.7, -6.5) },
    update,
    dispose: () => {
      group.traverse(o => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
          o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach(m => {
            for (const v of Object.values(m as unknown as Record<string, unknown>)) {
              if (v instanceof THREE.Texture) v.dispose();
            }
            m.dispose();
          });
        }
      });
    },
  };
}

export function resolveCollision(pos: THREE.Vector3, colliders: Collider[], radius = 0.42, doorOpen = false) {
  for (const c of colliders) {
    if (c.id === 'main-door' && doorOpen) continue;
    const nx = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const nz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - nx, dz = pos.z - nz, d2 = dx * dx + dz * dz;
    if (d2 < radius * radius) {
      if (d2 < 1e-6) {
        const left = Math.abs(pos.x - c.minX), right = Math.abs(c.maxX - pos.x);
        const top = Math.abs(pos.z - c.minZ), bot = Math.abs(c.maxZ - pos.z);
        const m = Math.min(left, right, top, bot);
        if (m === left) pos.x = c.minX - radius;
        else if (m === right) pos.x = c.maxX + radius;
        else if (m === top) pos.z = c.minZ - radius;
        else pos.z = c.maxZ + radius;
      } else {
        const d = Math.sqrt(d2);
        pos.x = nx + dx / d * radius;
        pos.z = nz + dz / d * radius;
      }
    }
  }
  pos.x = Math.max(-16.4, Math.min(16.4, pos.x));
  pos.z = Math.max(-10.4, Math.min(10.4, pos.z));
}
