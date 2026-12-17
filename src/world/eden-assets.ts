import * as THREE from 'three';
import soilDiff from '../assets/eden/soil-diff.webp';
import soilNor from '../assets/eden/soil-nor.webp';
import soilArm from '../assets/eden/soil-arm.webp';
import barkDiff from '../assets/eden/bark-diff.webp';
import barkNor from '../assets/eden/bark-nor.webp';
import barkArm from '../assets/eden/bark-arm.webp';
import concDiff from '../assets/eden/moss-concrete-diff.webp';
import concNor from '../assets/eden/moss-concrete-nor.webp';
import concArm from '../assets/eden/moss-concrete-arm.webp';
import rockDiff from '../assets/eden/moss-rock-diff.webp';
import rockNor from '../assets/eden/moss-rock-nor.webp';
import rockArm from '../assets/eden/moss-rock-arm.webp';
import fernFrond from '../assets/eden/fern-frond.webp';
import leafSpray from '../assets/eden/leaf-spray.webp';

/**
 * Rebuild 23: real CC0 Poly Haven PBR sets for Eden (see
 * ASSET_LICENSES.md), re-encoded locally to WebP (~650 KB total for
 * 13 maps, no hotlinking). Materials keep their procedural canvas
 * maps until each photo map lands, then swap in place — no pop to
 * black, no new draw calls, same collectors. ARM = AO(R) /
 * Roughness(G) / Metalness(B): one texture feeds aoMap (R) and
 * roughnessMap (G) exactly as three.js samples them.
 */
const SETS = {
  soil: [soilDiff, soilNor, soilArm],
  bark: [barkDiff, barkNor, barkArm],
  concrete: [concDiff, concNor, concArm],
  rock: [rockDiff, rockNor, rockArm],
} as const;
export type EdenSet = keyof typeof SETS;

const loader = new THREE.TextureLoader();
const cache = new Map<string, Array<(t: THREE.Texture) => void> | THREE.Texture>();
function load(url: string, rx: number, ry: number, srgb: boolean,
  done: (t: THREE.Texture) => void): void {
  const key = `${url}|${rx}|${ry}`;
  const hit = cache.get(key);
  if (hit instanceof THREE.Texture) { done(hit); return; }
  if (hit) { hit.push(done); return; }
  const waiters = [done];
  cache.set(key, waiters);
  const tex = loader.load(url, (t) => { cache.set(key, t); waiters.forEach((w) => w(t)); });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 16; // rebuild 30: grazing-angle floor/bark stays sharp
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  void tex;
}

/** Swap a material's procedural maps for a CC0 PBR set when loaded. */
export function applyEdenPbr(mat: THREE.MeshStandardMaterial, set: EdenSet,
  rx: number, ry: number, normalScale = 0.85): void {
  const [diff, nor, arm] = SETS[set];
  load(diff, rx, ry, true, (t) => { mat.map = t; mat.needsUpdate = true; });
  load(nor, rx, ry, false, (t) => {
    mat.normalMap = t; mat.normalScale.set(normalScale, normalScale);
    mat.bumpMap = null; mat.needsUpdate = true;
  });
  load(arm, rx, ry, false, (t) => {
    mat.roughnessMap = t; mat.aoMap = t; mat.aoMapIntensity = 0.8;
    mat.needsUpdate = true;
  });
}

/** Real scanned fern frond (fern_02 atlas crop, alpha preserved). */
export function applyEdenFern(mat: THREE.MeshStandardMaterial): void {
  load(fernFrond, 1, 1, true, (t) => {
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    mat.map = t; mat.alphaTest = 0.36; mat.needsUpdate = true; // rebuild 30: crisper frond edge, less halo
  });
}

/**
 * Rebuild 24: real scanned leaf-spray atlas for the canopy cards —
 * jacaranda bipinnate fronds, a pachira palmate cluster and island-
 * tree broad leaves (CC0 Poly Haven, see ASSET_LICENSES.md), cropped
 * and composited locally into one alpha atlas. Card UVs in
 * chapters-eden-abyss.ts address the six atlas rects; the dark inner
 * core samples one opaque leaf texel so it never reads as a printed
 * ball. Same canopy material/collector: zero new draw calls.
 */
export function applyEdenLeafSpray(mat: THREE.MeshStandardMaterial): void {
  load(leafSpray, 1, 1, true, (t) => {
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    mat.map = t; mat.alphaTest = 0.38; mat.needsUpdate = true; // rebuild 30: leaflets resolve, heart fills gaps
  });
}
