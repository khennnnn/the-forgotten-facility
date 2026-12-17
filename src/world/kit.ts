import * as THREE from 'three';
import type { MaterialSet } from './textures';

export interface Collider { minX: number; maxX: number; minZ: number; maxZ: number; id?: string }
export interface AnimatedItem { obj: THREE.Object3D; kind: string; phase: number; baseY?: number; baseX?: number; baseScale?: [number, number, number] }
export interface ChapterSet { group: THREE.Group; colliders: Collider[]; animated: AnimatedItem[] }

/**
 * Shared unit geometries. Static set dressing is scaled instances of these,
 * so a whole chapter shell collapses into a handful of InstancedMesh draws
 * instead of hundreds of one-off meshes. Geometry/material caches below are
 * shared across world rebuilds; dispose() on a shared asset is harmless
 * (three re-uploads on next use), matching the long-standing shared box.
 */
export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
// Rebuild 16/28 triangle budget: smooth normals carry the round read
// at these segment counts; the old 16/14x10/44-seg units multiplied by
// thousands of instances were the Chapter I triangle blow-up. Audit
// 27 measured 938,983 tris in Chapter I (2x the 0.21 budget): every
// unit below dropped a segment step the eye cannot see at play
// distance (cyl 48->40, sphere 168->120, torus 384->240 tris).
export const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 9);
export const UNIT_CONE = new THREE.ConeGeometry(1, 1, 8);
export const UNIT_SPHERE = new THREE.SphereGeometry(1, 8, 6);
export const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);
export const UNIT_CIRCLE = new THREE.CircleGeometry(1, 10);
/** Octagonal prism (pedestals/plinths) scaled like UNIT_CYL. */
export const UNIT_OCT = new THREE.CylinderGeometry(1, 1, 1, 8);
/** Unit ring: scale [r, r, 1] gives radius r with a ~0.02r tube, so every
 *  floor/ceiling ring in the game shares one geometry and one bucket per
 *  material instead of a fresh TorusGeometry per ring. */
export const UNIT_TORUS = new THREE.TorusGeometry(1, 0.02, 4, 20);
/** Heavier unit ring (tube 0.055r) for gyro/drive rings that must read as
 *  machined metal, not wire. Scale [r, r, 1] like UNIT_TORUS. */
export const UNIT_TORUS_THICK = new THREE.TorusGeometry(1, 0.055, 5, 24);
// Rebuild 30 hero units: the 9-seg cylinder / 8x6 sphere read as
// octagonal Lego at panel/console close-up (gauge faces, filter
// vessels, glass domes, knobs). Hero parts only use these smooth
// units; the thousands of pipes/segments keep the cheap units, so
// the triangle cost lands only where the eye is close. Low maps
// them back to the coarse units in lowGeo below.
export const UNIT_CYL_HI = new THREE.CylinderGeometry(1, 1, 1, 16);
export const UNIT_SPHERE_HI = new THREE.SphereGeometry(1, 14, 10);
export const UNIT_CONE_HI = new THREE.ConeGeometry(1, 1, 14);

/**
 * Low-detail mode (quality 'low', or Auto on a software renderer):
 * buildWorld() sets this before building, and every Collector created
 * during that build substitutes coarse unit geometry and cheap Lambert
 * materials. This is the main Low lever — the shell/chapter sets ask
 * for the same parts, but a bevel box becomes a plain box (124 -> 12
 * tris), a 12-seg cylinder 6-seg, spheres/tori drop segment counts,
 * and standard/physical materials collapse to Lambert variants keyed
 * only by colour/emissive/map, which also merges Collector buckets
 * (fewer draw calls). High/Ultra never set it, so their geometry and
 * materials are byte-identical to before.
 */
let lowDetail = false;
export function setLowDetail(v: boolean): void { lowDetail = v; }
export function isLowDetail(): boolean { return lowDetail; }
const UNIT_CYL_LOW = new THREE.CylinderGeometry(1, 1, 1, 6);
const UNIT_CONE_LOW = new THREE.ConeGeometry(1, 1, 6);
const UNIT_SPHERE_LOW = new THREE.SphereGeometry(1, 7, 5);
const UNIT_CIRCLE_LOW = new THREE.CircleGeometry(1, 8);
const UNIT_TORUS_LOW = new THREE.TorusGeometry(1, 0.02, 4, 14);
const UNIT_TORUS_THICK_LOW = new THREE.TorusGeometry(1, 0.055, 4, 16);
const LOW_GEO = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
function lowGeo(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!LOW_GEO.size) {
    LOW_GEO.set(UNIT_CYL, UNIT_CYL_LOW);
    LOW_GEO.set(UNIT_CONE, UNIT_CONE_LOW);
    LOW_GEO.set(UNIT_SPHERE, UNIT_SPHERE_LOW);
    LOW_GEO.set(UNIT_CIRCLE, UNIT_CIRCLE_LOW);
    LOW_GEO.set(UNIT_TORUS, UNIT_TORUS_LOW);
    LOW_GEO.set(UNIT_TORUS_THICK, UNIT_TORUS_THICK_LOW);
    LOW_GEO.set(UNIT_BEVEL_BOX, UNIT_BOX);
    LOW_GEO.set(UNIT_CYL_HI, UNIT_CYL_LOW);
    LOW_GEO.set(UNIT_SPHERE_HI, UNIT_SPHERE_LOW);
    LOW_GEO.set(UNIT_CONE_HI, UNIT_CONE_LOW);
  }
  return LOW_GEO.get(geo) ?? geo;
}
const lowMatCache = new Map<string, THREE.Material>();
/** Cheap Lambert stand-in for a standard/physical material on Low.
 *  Keeps colour, emissive, map, alphaTest, side and vertex colours;
 *  drops env/roughness/metalness/bump (the per-fragment cost). Basic
 *  materials and anything transparent pass through untouched. */
export function lowMaterial(mat: THREE.Material): THREE.Material {
  const m = mat as THREE.MeshStandardMaterial;
  if (!m.isMeshStandardMaterial || mat.transparent) return mat;
  const key = [
    m.color.getHexString(), m.emissive.getHexString(), m.emissiveIntensity,
    m.map ? m.map.uuid : '-', m.alphaTest, m.side, m.vertexColors ? 1 : 0,
  ].join('|');
  let out = lowMatCache.get(key);
  if (!out) {
    out = new THREE.MeshLambertMaterial({
      color: m.color.clone(), emissive: m.emissive.clone(),
      emissiveIntensity: m.emissiveIntensity,
      map: m.map ?? undefined, alphaTest: m.alphaTest,
      side: m.side, vertexColors: m.vertexColors,
    });
    lowMatCache.set(key, out);
  }
  return out;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function cachedGeo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let geo = geoCache.get(key);
  if (!geo) { geo = make(); geoCache.set(key, geo); }
  return geo;
}

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1): THREE.Mesh {
  if (lowDetail) { geo = lowGeo(geo); mat = lowMaterial(mat); }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
export function box(mat: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number): THREE.Mesh {
  return mesh(UNIT_BOX, mat, x, y, z, sx, sy, sz);
}
export function cyl(mat: THREE.Material, x: number, y: number, z: number, r: number, h: number, seg = 12): THREE.Mesh {
  seg = Math.min(seg, lowDetail ? 7 : 10);
  return mesh(cachedGeo(`cyl:${r}:${h}:${seg}`, () => new THREE.CylinderGeometry(r, r, h, seg)), mat, x, y, z);
}
export function cone(mat: THREE.Material, x: number, y: number, z: number, r: number, h: number, seg = 10): THREE.Mesh {
  seg = Math.min(seg, lowDetail ? 7 : 10);
  return mesh(cachedGeo(`cone:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg)), mat, x, y, z);
}
export function sphere(mat: THREE.Material, x: number, y: number, z: number, r: number, w = 12, h = 8): THREE.Mesh {
  w = Math.min(w, lowDetail ? 8 : 10); h = Math.min(h, lowDetail ? 6 : 7);
  return mesh(cachedGeo(`sph:${r}:${w}:${h}`, () => new THREE.SphereGeometry(r, w, h)), mat, x, y, z);
}
export function capsule(mat: THREE.Material, x: number, y: number, z: number, r: number, len: number): THREE.Mesh {
  const capSeg = 2, radSeg = lowDetail ? 7 : 8;
  return mesh(cachedGeo(`cap:${r}:${len}:${capSeg}:${radSeg}`, () => new THREE.CapsuleGeometry(r, len, capSeg, radSeg)), mat, x, y, z);
}
export function torus(mat: THREE.Material, x: number, y: number, z: number, r: number, tube: number, arc = Math.PI * 2): THREE.Mesh {
  const tubSeg = 4, radSeg = lowDetail ? 12 : 18;
  return mesh(cachedGeo(`tor:${r}:${tube}:${arc}:${tubSeg}:${radSeg}`, () => new THREE.TorusGeometry(r, tube, tubSeg, radSeg, arc)), mat, x, y, z);
}
export function tube(mat: THREE.Material, points: THREE.Vector3[], radius = 0.05, seg = 24): THREE.Mesh {
  seg = Math.max(8, Math.ceil(seg * 0.55));
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), seg, radius, 4), mat);
}
export function addCollider(c: Collider[], x: number, z: number, sx: number, sz: number, id?: string): void {
  c.push({ minX: x - sx / 2, maxX: x + sx / 2, minZ: z - sz / 2, maxZ: z + sz / 2, id });
}

/**
 * Materials from std()/glowMat() are cached and shared: treat them as
 * immutable. Anything that animates a material property needs its own
 * `new THREE.MeshStandardMaterial(...)` instead.
 */
const matCache = new Map<string, THREE.MeshStandardMaterial>();
/**
 * Palette discipline: colours snap to a coarse grid and surface params to
 * 0.05 steps, so the dozens of near-identical greys/beiges call sites ask
 * for collapse into a small shared palette. Every snapped-away variant is
 * one fewer Collector bucket (draw call) per chapter, and the set reads as
 * one designed material family instead of procedural noise. Steps are
 * small enough that intended contrast between adjacent tones survives.
 */
function snapColor(color: number): number {
  // Rebuild 11: step 13 -> 16 and surface/emissive params snap to a
  // 0.1 grid (was 0.05). Near-identical greys/beiges and glow levels
  // collapse into fewer shared materials = fewer Collector buckets
  // (draw calls) per chapter, with no visible palette change.
  // Rebuild 28: low-saturation green-dominant mid tones (the
  // olive-charcoal powder coat every cabinet/console shell asks
  // for) remap to blue-grey slate - the audit's 'flat olive panel'
  // was this hue at every scale. Saturated greens (Eden foliage,
  // sage fabric) have channel spread > 30 and pass untouched.
  let r = (color >> 16) & 255, g = (color >> 8) & 255, b = color & 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (g === mx && mx - mn < 30 && mx > 55 && mx < 175) {
    const ng = Math.round((g + b) / 2 + 4);
    b = Math.min(255, b + Math.round((g - b) * 0.9) + 12);
    r = Math.max(0, r - Math.round((g - r) * 0.5));
    g = ng;
  }
  const step = 16;
  const ch = (v: number) => Math.min(255, Math.round(v / step) * step);
  return (ch(r) << 16) | (ch(g) << 8) | ch(b);
}
const snap05 = (v: number) => Math.round(v * 10) / 10;
export function std(color: number, roughness = 0.7, metalness = 0.15, emissive = 0x000000, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  // Hard emissive budget: nothing built through std()/glowMat() may cross
  // the bloom threshold (0.88) on emissive alone, however bright the call
  // site asks for. Focal accents read by contrast against darker sets,
  // not by burning out to white.
  const capped = Math.min(0.8, snap05(Math.min(emissiveIntensity, 0.85)));
  color = snapColor(color); emissive = snapColor(emissive);
  roughness = snap05(roughness); metalness = snap05(metalness);
  const key = `std:${color}:${roughness}:${metalness}:${emissive}:${capped}`;
  let mat = matCache.get(key);
  if (!mat) {
    const diffuse = new THREE.Color(color);
    const lum = 0.2126 * diffuse.r + 0.7152 * diffuse.g + 0.0722 * diffuse.b;
    // Rebuild 20 audit: the rebuild-17 dark-lift washed every dark
    // steel/concrete tone up to the same burnt mid-grey, so the
    // Freedom arch and the Ch1 wall panels read as pale toy plastic
    // and lost all silhouette against the dawn. Lift is now only a
    // toe-crush guard for near-black tones, toward a deep slate,
    // and the env contribution drops so shade stays deep.
    if (lum < 0.085) diffuse.lerp(new THREE.Color(0x39434c), (0.085 - lum) / 0.085 * 0.42);
    else if (lum > 0.82) diffuse.multiplyScalar(0.82 / lum);
    mat = new THREE.MeshStandardMaterial({ color: diffuse, roughness, metalness, emissive, emissiveIntensity: capped, envMapIntensity: 0.3 + metalness * 0.45 });
    matCache.set(key, mat);
  }
  return mat;
}
export function glowMat(color: number, intensity = 0.7): THREE.MeshStandardMaterial {
  const capped = Math.min(0.8, snap05(Math.min(intensity, 0.82)));
  color = snapColor(color);
  const key = `glow:${color}:${capped}`;
  let mat = matCache.get(key);
  if (!mat) {
    // Diffuse colour is halved so a lit glow part does not add diffuse +
    // emissive together and bloom like a toy lamp; emissive carries it.
    const diffuse = new THREE.Color(color).multiplyScalar(0.45);
    mat = new THREE.MeshStandardMaterial({ color: diffuse, emissive: color, emissiveIntensity: capped, roughness: 0.45, metalness: 0.05, envMapIntensity: 0.25 });
    matCache.set(key, mat);
  }
  return mat;
}
let _softGlow: THREE.Texture | null = null;
/**
 * Radial falloff sprite (alpha 1 at centre -> 0 at rim, smoothstep
 * shoulder). Sun/halo/lamp glows MUST use this on a plane, never a
 * flat UNIT_CIRCLE disc: a constant-opacity circle always reads as a
 * pasted sticker however many shells are nested (rebuild 23 audit).
 */
export function softGlowTexture(): THREE.Texture {
  if (_softGlow) return _softGlow;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const dx = (x - 127.5) / 127.5, dy = (y - 127.5) / 127.5;
    const d = Math.min(1, Math.hypot(dx, dy));
    // Two-lobe falloff: hot core + long atmospheric tail, zero at rim.
    const a = Math.pow(1 - d, 2.6) * 0.82 + Math.exp(-d * d * 9) * 0.18;
    const i = (y * 256 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
    img.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  ctx.putImageData(img, 0, 0);
  _softGlow = new THREE.CanvasTexture(c);
  return _softGlow;
}
/** Additive soft-glow material (sun core/halo, lamp bloom card). */
export function softGlowMat(color: number, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color, map: softGlowTexture(), transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    side: THREE.DoubleSide,
  });
}
export type { MaterialSet };

export type V3 = [number, number, number];
export interface Xf { p: V3; e?: V3; s?: V3 }
const ZERO: V3 = [0, 0, 0];
const ONE: V3 = [1, 1, 1];

function compose(x: number, y: number, z: number, e: V3, s: V3): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2])),
    new THREE.Vector3(s[0], s[1], s[2]));
}

/**
 * Global static collector: every static column, tank, console, cabinet,
 * sign and trim piece in a chapter is registered here (world space or
 * under a per-prop base matrix) and emitted as one InstancedMesh per
 * (geometry, material, shadow) bucket. Animated/interactive parts stay
 * regular meshes. Buckets whose instances are all small skip the shadow
 * pass; transparent/basic/emissive materials never cast, so their parts
 * merge into one bucket regardless of the shadow flag (fewer draws),
 * while opaque parts keep shadow/no-shadow buckets separate so ceiling
 * beams can never start casting striped shadows.
 */
export class Collector {
  private buckets = new Map<string, {
    geo: THREE.BufferGeometry; mat: THREE.Material; mats: THREE.Matrix4[];
    shadow: boolean; maxDim: number;
  }>();

  add(geo: THREE.BufferGeometry, mat: THREE.Material, matrix: THREE.Matrix4, shadow = true): void {
    if (lowDetail) { geo = lowGeo(geo); mat = lowMaterial(mat); }
    const m = mat as THREE.MeshStandardMaterial;
    const neverCasts = mat.transparent || 'isMeshBasicMaterial' in mat
      || (m.emissiveIntensity ?? 0) > 0.15;
    const key = `${geo.uuid}|${mat.uuid}|${neverCasts || !shadow ? 0 : 1}`;
    let bucket = this.buckets.get(key);
    if (!bucket) { bucket = { geo, mat, mats: [], shadow: shadow && !neverCasts, maxDim: 0 }; this.buckets.set(key, bucket); }
    bucket.mats.push(matrix);
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    // Column lengths of the basis = axis scales; no decompose allocations.
    const e = matrix.elements;
    const scale = Math.max(
      Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
    const dim = (geo.boundingSphere?.radius ?? 0.5) * scale;
    if (dim > bucket.maxDim) bucket.maxDim = dim;
  }

  /** Local-space part under a prop base matrix (yaw/lean/placement). */
  local(geo: THREE.BufferGeometry, mat: THREE.Material, base: THREE.Matrix4,
    x: number, y: number, z: number, e: V3 = ZERO, s: V3 = ONE, shadow = true): void {
    this.add(geo, mat, base.clone().multiply(compose(x, y, z, e, s)), shadow);
  }
  localBox(mat: THREE.Material, base: THREE.Matrix4, x: number, y: number, z: number,
    sx: number, sy: number, sz: number, e: V3 = ZERO, shadow = true): void {
    this.local(UNIT_BOX, mat, base, x, y, z, e, [sx, sy, sz], shadow);
  }
  localCyl(mat: THREE.Material, base: THREE.Matrix4, x: number, y: number, z: number,
    r: number, h: number, e: V3 = ZERO, shadow = true): void {
    this.local(UNIT_CYL, mat, base, x, y, z, e, [r, h, r], shadow);
  }
  localSphere(mat: THREE.Material, base: THREE.Matrix4, x: number, y: number, z: number,
    s: V3, e: V3 = ZERO, shadow = true): void {
    this.local(UNIT_SPHERE, mat, base, x, y, z, e, s, shadow);
  }

  box(mat: THREE.Material, x: number, y: number, z: number,
    sx: number, sy: number, sz: number, e: V3 = ZERO, shadow = true): void {
    this.add(UNIT_BOX, mat, compose(x, y, z, e, [sx, sy, sz]), shadow);
  }
  cyl(mat: THREE.Material, x: number, y: number, z: number,
    r: number, h: number, e: V3 = ZERO, shadow = true): void {
    this.add(UNIT_CYL, mat, compose(x, y, z, e, [r, h, r]), shadow);
  }
  cone(mat: THREE.Material, x: number, y: number, z: number,
    r: number, h: number, e: V3 = ZERO, shadow = true): void {
    this.add(UNIT_CONE, mat, compose(x, y, z, e, [r, h, r]), shadow);
  }
  sphere(mat: THREE.Material, x: number, y: number, z: number,
    s: V3, e: V3 = ZERO, shadow = true): void {
    this.add(UNIT_SPHERE, mat, compose(x, y, z, e, s), shadow);
  }
  plane(mat: THREE.Material, x: number, y: number, z: number,
    w: number, h: number, e: V3 = ZERO, shadow = false): void {
    this.add(UNIT_PLANE, mat, compose(x, y, z, e, [w, h, 1]), shadow);
  }

  /** Bevelled box (UNIT_BEVEL_BOX): chamfered edges catch the key light. */
  bevelBox(mat: THREE.Material, x: number, y: number, z: number,
    sx: number, sy: number, sz: number, e: V3 = ZERO, shadow = true): void {
    this.add(UNIT_BEVEL_BOX, mat, compose(x, y, z, e, [sx, sy, sz]), shadow);
  }
  localBevelBox(mat: THREE.Material, base: THREE.Matrix4, x: number, y: number, z: number,
    sx: number, sy: number, sz: number, e: V3 = ZERO, shadow = true): void {
    this.local(UNIT_BEVEL_BOX, mat, base, x, y, z, e, [sx, sy, sz], shadow);
  }

  /** Straight conduit/cable run between two points (replaces tube meshes). */
  segment(mat: THREE.Material, a: V3, b: V3, r: number, shadow = false): void {
    const from = new THREE.Vector3(a[0], a[1], a[2]);
    const to = new THREE.Vector3(b[0], b[1], b[2]);
    const dir = to.clone().sub(from);
    const len = dir.length();
    if (len < 1e-4) return;
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const mid = from.add(to).multiplyScalar(0.5);
    this.add(UNIT_CYL, mat, new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(r, len, r)), shadow);
  }
  /** Polyline conduit with joint spheres, all instanced. */
  conduit(mat: THREE.Material, points: V3[], r: number, shadow = false): void {
    for (let i = 0; i + 1 < points.length; i++) this.segment(mat, points[i], points[i + 1], r, shadow);
    for (let i = 1; i + 1 < points.length; i++)
      this.sphere(mat, points[i][0], points[i][1], points[i][2], [r * 1.05, r * 1.05, r * 1.05], ZERO, shadow);
  }

  list(geo: THREE.BufferGeometry, mat: THREE.Material, items: Xf[], shadow = true): void {
    for (const t of items) this.add(geo, mat, compose(t.p[0], t.p[1], t.p[2], t.e ?? ZERO, t.s ?? ONE), shadow);
  }
  listLocal(geo: THREE.BufferGeometry, mat: THREE.Material, base: THREE.Matrix4, items: Xf[], shadow = true): void {
    for (const t of items)
      this.add(geo, mat, base.clone().multiply(compose(t.p[0], t.p[1], t.p[2], t.e ?? ZERO, t.s ?? ONE)), shadow);
  }

  /** Number of instanced draws this collector will emit. */
  get drawCount(): number { return this.buckets.size; }

  build(group: THREE.Group): void {
    // Merge shadow/no-shadow bucket pairs whose shadow side is too
    // small to cast (maxDim gate below): they render identically, so
    // emitting both is a wasted draw call per (geometry, material).
    for (const [key, bucket] of this.buckets) {
      if (!bucket.shadow || bucket.maxDim > 1.25) continue;
      const twin = this.buckets.get(key.replace(/\|1$/, '|0'));
      if (twin && twin !== bucket) { twin.mats.push(...bucket.mats); this.buckets.delete(key); }
    }
    for (const bucket of this.buckets.values()) {
      if (!bucket.mats.length) continue;
      const im = new THREE.InstancedMesh(bucket.geo, bucket.mat, bucket.mats.length);
      bucket.mats.forEach((m, i) => im.setMatrixAt(i, m));
      const mat = bucket.mat as THREE.MeshStandardMaterial;
      im.castShadow = bucket.shadow && bucket.maxDim > 1.25 && !mat.transparent && !('isMeshBasicMaterial' in mat) && (mat.emissiveIntensity ?? 0) <= 0.15;
      im.receiveShadow = true;
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.frustumCulled = true;
      group.add(im);
    }
    this.buckets.clear();
  }
}

/**
 * Merge static parts (any indexed geometry + matrix + vertex colour) into
 * one geometry, e.g. an interactable console body in a single draw while
 * keeping one raycast target per console.
 */
export function mergeParts(parts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[]): THREE.BufferGeometry {
  if (lowDetail) parts = parts.map(p => ({ ...p, geo: lowGeo(p.geo) }));
  let vertCount = 0, indexCount = 0;
  for (const part of parts) {
    vertCount += part.geo.attributes.position.count;
    indexCount += part.geo.index ? part.geo.index.count : part.geo.attributes.position.count;
  }
  const pos = new Float32Array(vertCount * 3);
  const nor = new Float32Array(vertCount * 3);
  const col = new Float32Array(vertCount * 3);
  const idx = new Uint32Array(indexCount);
  const normalMat = new THREE.Matrix3();
  const v = new THREE.Vector3();
  let vOff = 0, iOff = 0;
  for (const part of parts) {
    const p = part.geo.attributes.position;
    const n = part.geo.attributes.normal;
    normalMat.getNormalMatrix(part.matrix);
    const c = new THREE.Color(part.color);
    // Rebuild 21: preserve baked vertex colours (panel frame/inset
    // light-dark machinery detail, arch wear) multiplied by the part
    // colour, instead of flattening every part to one tone. Parts
    // without a colour attribute are unchanged.
    const vc = part.geo.attributes.color;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(part.matrix);
      pos.set([v.x, v.y, v.z], (vOff + i) * 3);
      v.fromBufferAttribute(n, i).applyMatrix3(normalMat).normalize();
      nor.set([v.x, v.y, v.z], (vOff + i) * 3);
      if (vc) col.set([c.r * vc.getX(i), c.g * vc.getY(i), c.b * vc.getZ(i)], (vOff + i) * 3);
      else col.set([c.r, c.g, c.b], (vOff + i) * 3);
    }
    if (part.geo.index) {
      for (let i = 0; i < part.geo.index.count; i++) idx[iOff + i] = vOff + part.geo.index.getX(i);
      iOff += part.geo.index.count;
    } else {
      for (let i = 0; i < p.count; i++) idx[iOff + i] = vOff + i;
      iOff += p.count;
    }
    vOff += p.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  return geo;
}

/** Tapered rectangular block (console/pedestal bodies) with axis-aligned
 *  faces: a 4-sided cylinder rotated 45 degrees, cached like other geos. */
export function taperedBoxGeo(topW: number, botW: number, h: number, depthScale = 1): THREE.BufferGeometry {
  return cachedGeo(`tap:${topW}:${botW}:${h}:${depthScale}`, () => {
    const geo = new THREE.CylinderGeometry(topW / Math.SQRT2, botW / Math.SQRT2, h, 4, 1);
    geo.rotateY(Math.PI / 4);
    geo.scale(1, 1, depthScale);
    return geo;
  });
}

/** Matrix helper for mergeParts/collector callers. */
export function mat4(x: number, y: number, z: number, e: V3 = ZERO, s: V3 = ONE): THREE.Matrix4 {
  return compose(x, y, z, e, s);
}

/** Cached torus geometry: identical rings across chapters share one
 *  geometry, so the Collector buckets them into one instanced draw
 *  instead of one bucket per `new THREE.TorusGeometry(...)` call site. */
export function torusGeo(r: number, tube: number, arc = Math.PI * 2): THREE.BufferGeometry {
  // Distinct cache prefix from torus(): the two helpers use different
  // segment counts and must not alias each other's cached geometry.
  // Along-arc segments scale with arc (rebuild 28): a half ring at
  // full segment count pays double for the same silhouette.
  const tubSeg = 4;
  const radSeg = Math.max(6, Math.round((lowDetail ? 12 : 20) * arc / (Math.PI * 2)));
  return cachedGeo(`torg28:${r}:${tube}:${arc}:${tubSeg}:${radSeg}`, () => new THREE.TorusGeometry(r, tube, tubSeg, radSeg, arc));
}
/** Low-segment ring for merged panel hardware (rebuild 27): gauge
 *  bezels, pipe clamps, valve wheels. torusGeo's 6x32 tube costs
 *  384 tris per ring; at panel scale 5x20 (200) reads identically
 *  and pays for the extra bezel/glass/clamp detail. */
export function ringGeo(r: number, tube: number, arc = Math.PI * 2): THREE.BufferGeometry {
  const tubSeg = 4;
  const radSeg = Math.max(5, Math.round((lowDetail ? 10 : 14) * arc / (Math.PI * 2)));
  return cachedGeo(`ring28:${r}:${tube}:${arc}:${tubSeg}:${radSeg}`,
    () => new THREE.TorusGeometry(r, tube, tubSeg, radSeg, arc));
}
/** Flat printed annulus (rebuild 28): gauge scale rings, gaskets,
 *  danger arcs, bezel shadow crescents. These are ink/shading on a
 *  face, not hardware - a RingGeometry at ~2 tris/segment replaces a
 *  128-tri torus the eye never reads as round at panel scale.
 *  Front is +z; start/arc in radians from +x. */
export function flatRingGeo(rIn: number, rOut: number, arc = Math.PI * 2, start = 0): THREE.BufferGeometry {
  const seg = Math.max(5, Math.round(24 * arc / (Math.PI * 2)));
  return cachedGeo(`fring28:${rIn}:${rOut}:${arc}:${start}`,
    () => new THREE.RingGeometry(rIn, rOut, seg, 1, start, arc));
}
/** Flat disc with baked vertex shading (rebuild 28): crown lit, foot
 *  in shade, rim darkened by occlusion - a printed face (screw head,
 *  gauge socket/dial) that carries depth a flat disc cannot.
 *  Pair with a white part colour in mergeParts. */
export function gradDiscGeo(r: number, top: number, bottom: number, rim = 0.72): THREE.BufferGeometry {
  return cachedGeo(`gdisc28:${r}:${top}:${bottom}:${rim}`, () => {
    const geo = new THREE.CircleGeometry(r, 20);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
    const cT = new THREE.Color(top), cB = new THREE.Color(bottom), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / r, y = pos.getY(i) / r;
      const t = THREE.MathUtils.clamp(y * 0.5 + 0.5, 0, 1);
      tmp.copy(cB).lerp(cT, t * t * (3 - 2 * t));
      const rr = Math.hypot(x, y);
      const occ = 1 - (1 - rim) * THREE.MathUtils.smoothstep(rr, 0.72, 1);
      cols.set([tmp.r * occ, tmp.g * occ, tmp.b * occ], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  });
}
/** Gradient field quad (rebuild 28): a pressed panel field / glass
 *  pane / vent cavity as ONE 16-tri vertex-coloured plane - light
 *  falls from the crown, corners vignette, foot sinks into grime.
 *  Replaces flat single-tone boxes (the 'flat olive slab' audit):
 *  depth comes from shading, not stacked geometry. White part
 *  colour in mergeParts; front is +z. */
export function gradQuadGeo(w: number, h: number, top: number, bottom: number): THREE.BufferGeometry {
  return cachedGeo(`gquad28:${w}:${h}:${top}:${bottom}`, () => {
    const geo = new THREE.PlaneGeometry(w, h, 2, 4);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
    const cT = new THREE.Color(top), cB = new THREE.Color(bottom), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / (w / 2), y = pos.getY(i) / (h / 2);
      const t = THREE.MathUtils.clamp(y * 0.5 + 0.5, 0, 1);
      tmp.copy(cB).lerp(cT, Math.pow(t, 1.35));
      const vig = 1 - 0.16 * Math.abs(x) - 0.1 * Math.max(0, -y) * Math.abs(x);
      cols.set([tmp.r * vig, tmp.g * vig, tmp.b * vig], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  });
}
/** Cached cylinder geometry (see torusGeo). */
export function cylGeo(rTop: number, rBot: number, h: number, seg = 16): THREE.BufferGeometry {
  seg = Math.min(seg, lowDetail ? 7 : 12);
  return cachedGeo(`cylg:${rTop}:${rBot}:${h}:${seg}`,
    () => new THREE.CylinderGeometry(rTop, rBot, h, seg));
}

/**
 * Continuous arch band: an annular sector (half-ring by default) extruded
 * in +z with a small machined bevel, centred on the origin in XY.
 * This replaces rows of individual voussoir blocks, which always read as
 * a checkerboard of toy bricks however close their tones are: one
 * unbroken stone/metal surface takes light and shadow as a single
 * structure, and joints become incised lines laid over it.
 */
export function archBandGeo(rInner: number, rOuter: number, depth: number,
  arc = Math.PI): THREE.BufferGeometry {
  return cachedGeo(`arch28:${rInner}:${rOuter}:${depth}:${arc}`, () => {
    const a0 = (Math.PI - arc) / 2, a1 = a0 + arc;
    const shape = new THREE.Shape();
    shape.absarc(0, 0, rOuter, a0, a1, false);
    shape.absarc(0, 0, rInner, a1, a0, true);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      // Rebuild 20: fine single chamfer only. The deep two-segment
      // bevel rounded every segment edge like a toy building block;
      // a continuous cast band wants one crisp arris highlight.
      depth, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.024,
      // Curve segments scale with arc: a short clamp band needs a
      // handful, the full half-ring stays smooth at hero distance.
      bevelSegments: 1, curveSegments: Math.max(6, Math.round(26 * arc / Math.PI)),
    });
    geo.translate(0, 0, -depth / 2);
    // Rebuild 21: baked wear so a vertex-coloured steel material
    // never reads as one flat band — soffit (inner radius) in shade,
    // outer arris and front edge worn bright where hands/weather
    // polish the steel, haunches grimed, faint radial rain streaks.
    // Materials without vertexColors ignore this entirely.
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const base = new THREE.Color(0xaebbc6), dark = new THREE.Color(0x46525e);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const r = Math.hypot(x, y), ang = Math.atan2(y, x);
      const tR = THREE.MathUtils.clamp((r - rInner) / Math.max(0.001, rOuter - rInner), 0, 1);
      const crown = Math.max(0, Math.sin(ang));
      const streak = 0.9 + 0.1 * Math.abs(Math.sin(Math.floor(ang * 16) * 12.9898));
      let f = (0.62 + 0.38 * tR) * (0.82 + 0.18 * crown) * streak;
      if (z < -depth * 0.32 && (tR > 0.86 || tR < 0.14)) f *= 1.22; // worn front arrises catch light
      tmp.copy(dark).lerp(base, Math.min(1, f));
      cols.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  });
}

/**
 * Bevelled box: rounded-rectangle profile extruded with a machined
 * chamfer on every edge. This is the antidote to the flat-sharp
 * UNIT_BOX read (paper-carton consoles, knife-edge pilasters): the
 * chamfer catches a highlight line along each edge under the key
 * light, so a part reads as cast/milled hardware with real depth.
 * Extrude UVs are in shape units, so use it with plain std()/glowMat()
 * materials, not repeating colour maps.
 */
export function roundedBoxGeo(w: number, h: number, d: number, r = 0.04, seg = 2): THREE.BufferGeometry {
  const b = Math.max(0.004, Math.min(r, Math.min(w, h, d) * 0.42));
  return cachedGeo(`rbox:${w}:${h}:${d}:${b}:${seg}`, () => {
    const hw = w / 2 - b, hh = h / 2 - b, rad = Math.min(b * 1.6, hw, hh);
    const s = new THREE.Shape();
    s.moveTo(-hw + rad, -hh);
    s.lineTo(hw - rad, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
    s.lineTo(hw, hh - rad); s.quadraticCurveTo(hw, hh, hw - rad, hh);
    s.lineTo(-hw + rad, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
    s.lineTo(-hw, -hh + rad); s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.004, d - 2 * b), bevelEnabled: true,
      bevelThickness: b, bevelSize: b * 0.92, bevelSegments: seg, curveSegments: seg >= 2 ? 2 : 1,
    });
    geo.translate(0, 0, -(d - 2 * b) / 2);
    geo.computeVertexNormals();
    return geo;
  });
}
/** Unit bevelled box, scaled like UNIT_BOX (bevel scales with the part,
 *  which suits trim/keys/housings; use roundedBoxGeo for hero parts).
 *  Single-segment bevel = machined chamfer facet that still catches the
 *  key-light highlight line. Rebuild 28: single curve segment - the
 *  corner is one machined chamfer facet (60 tris, was 124), which
 *  also kills the rounded toy-brick read the audit flagged. */
function chamferedUnitBox(): THREE.BufferGeometry {
  // Hand-built chamfered cube (rebuild 28): 6 inset faces + 12 edge
  // chamfers + 8 corner facets = 44 tris (extrude version was 60,
  // original 124) at ~1,160 Chapter I instances. Flat facets catch
  // the key light as machined arrises; baked vertex wear (crown
  // light, foot grime, side vignette) only shows under
  // vertex-coloured materials, plain materials ignore it.
  const a = 0.42, b = 0.5;
  const P = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
  const tris: [number, number, number][][] = [];
  const quad = (p1: number[], p2: number[], p3: number[], p4: number[]) => {
    tris.push([p1, p2, p3] as never, [p1, p3, p4] as never);
  };
  for (const sgn of [-1, 1]) {
    // faces: +x/-x, +y/-y, +z/-z (winding outward per sign)
    const f = (u: number, v: number, axis: number) => {
      const c = [0, 0, 0]; c[axis] = sgn * b;
      c[(axis + 1) % 3] = u; c[(axis + 2) % 3] = v; return c;
    };
    for (let axis = 0; axis < 3; axis++) {
      const [p1, p2, p3, p4] = [f(-a, -a, axis), f(a, -a, axis), f(a, a, axis), f(-a, a, axis)];
      if (sgn > 0) quad(p1, p2, p3, p4); else quad(p2, p1, p4, p3);
    }
    // 12 edge chamfers, each exactly once across the sign loop
    for (const o of [-1, 1]) {
      quad(P(sgn * b, o * a, a), P(sgn * a, o * b, a),
        P(sgn * a, o * b, -a), P(sgn * b, o * a, -a));          // z-edges
      quad(P(a, sgn * b, o * a), P(-a, sgn * b, o * a),
        P(-a, sgn * a, o * b), P(a, sgn * a, o * b));           // x-edges
      quad(P(o * b, a, sgn * a), P(o * b, -a, sgn * a),
        P(o * a, -a, sgn * b), P(o * a, a, sgn * b));           // y-edges
    }
    // corner facets (4 per sign of x, covers all 8)
    for (const sy of [-1, 1]) for (const sz of [-1, 1])
      tris.push([P(sgn * b, sy * a, sz * a), P(sgn * a, sy * b, sz * a),
        P(sgn * a, sy * a, sz * b)] as never);
  }
  // Fix winding generically: flip any triangle facing the centre.
  const pos: number[] = [], col: number[] = [];
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(),
    e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(),
    cen = new THREE.Vector3();
  for (const t of tris) {
    v1.fromArray(t[0]); v2.fromArray(t[1]); v3.fromArray(t[2]);
    e1.subVectors(v2, v1); e2.subVectors(v3, v1); n.crossVectors(e1, e2);
    cen.addVectors(v1, v2).add(v3);
    const order = n.dot(cen) < 0 ? [t[0], t[2], t[1]] : t;
    for (const v of order) {
      pos.push(v[0], v[1], v[2]);
      const tY = v[1] + 0.5;
      let wear = 0.52 + 0.52 * Math.pow(tY, 1.3);
      wear *= 1 - 0.14 * Math.abs(v[0]) * 2;
      if (v[2] > 0.49) wear *= 1.06;
      col.push(Math.min(1.15, wear), Math.min(1.15, wear) * 0.995, Math.min(1.15, wear) * 0.98);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  geo.computeVertexNormals();
  return geo;
}
export const UNIT_BEVEL_BOX = chamferedUnitBox();
/** Hard 45-degree chamfer variant (single bevel segment). */
export function chamferBoxGeo(w: number, h: number, d: number, c = 0.03): THREE.BufferGeometry {
  return roundedBoxGeo(w, h, d, c, 1);
}

/**
 * Chamfered plate: rectangular outline with one LARGE uniform
 * machined chamfer (rebuild 25), extruded with a bevel, plus baked
 * vertex wear — crown catches light, foot falls into grime, front
 * arrises worn pale. Materials without vertexColors ignore the
 * wear; vertex-coloured merges (panel inset/frame) multiply it.
 */
export function chamferPlateGeo(w: number, h: number, d: number, variant = 0): THREE.BufferGeometry {
  void variant;
  return cachedGeo(`cplate29:${w}:${h}:${d}`, () => {
    const bev = Math.min(0.03, d * 0.38);
    const hw = w / 2 - bev, hh = h / 2 - bev;
    const cut = Math.min(Math.min(w, h) * 0.11, 0.16);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + cut, hh);
    sh.lineTo(hw - cut, hh); sh.lineTo(hw, hh - cut);
    sh.lineTo(hw, -hh + cut); sh.lineTo(hw - cut, -hh);
    sh.lineTo(-hw + cut, -hh); sh.lineTo(-hw, -hh + cut);
    sh.lineTo(-hw, hh - cut); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.008, d - 2 * bev), bevelEnabled: true,
      bevelThickness: bev, bevelSize: bev, bevelSegments: 1,
    });
    geo.translate(0, 0, -(d - 2 * bev) / 2);
    geo.computeVertexNormals();
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const tY = THREE.MathUtils.clamp(y / Math.max(0.01, h) + 0.5, 0, 1);
      const edge = Math.max(Math.abs(x) / Math.max(0.01, w / 2),
        Math.abs(y) / Math.max(0.01, h / 2));
      // Rebuild 28 baked light: crown-to-foot falloff plus side
      // vignette, so the face models like sheet steel under a key
      // light instead of one flat olive tone (audit). The front
      // face interpolates between outline verts - a real gradient.
      let f = 0.46 + 0.58 * Math.pow(tY, 1.3);        // grime at foot
      f *= 1 - 0.2 * Math.abs(x) / Math.max(0.01, w / 2);
      if (z > d * 0.28 && edge > 0.82) f *= 1.34;     // worn front arris
      if (z < -d * 0.3) f *= 0.62;                    // back in shade
      f = Math.min(1.22, f);
      cols.set([f, f * 0.995, f * 0.97], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    // Rebuild 26: pressed stiffening frame ring standing proud of the
    // front face (long bevel bars, lit top edge, shadow foot) so a
    // door leaf / housing reads as formed sheet steel with a recessed
    // field, never one flat olive slab. Bars sit at the margins, clear
    // of screens/plates callers overlay in the centre.
    const ring: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      { geo, matrix: mat4(0, 0, 0), color: 0xffffff },
    ];
    if (Math.min(w, h) > 0.34) {
      const ix = w / 2 - Math.min(0.085, w * 0.09), iy = h / 2 - Math.min(0.085, h * 0.09);
      const bw = Math.min(0.045, Math.min(w, h) * 0.07), bz = d / 2 + 0.006;
      // Pressed frame as plain bars + printed light/shadow lines
      // (rebuild 28): four 60-tri bevel bars became 12-tri bars;
      // the inner highlight/shadow pair sells the pressed depth.
      ring.push(
        { geo: UNIT_BOX, color: 0xc4ccc2, matrix: mat4(0, iy, bz, ZERO, [ix * 2, bw, 0.02]) },
        { geo: UNIT_BOX, color: 0x454f48, matrix: mat4(0, -iy, bz, ZERO, [ix * 2, bw, 0.02]) },
        { geo: UNIT_BOX, color: 0x8a948a, matrix: mat4(-ix, 0, bz, ZERO, [bw, iy * 2, 0.02]) },
        { geo: UNIT_BOX, color: 0x646e64, matrix: mat4(ix, 0, bz, ZERO, [bw, iy * 2, 0.02]) },
        { geo: UNIT_PLANE, color: 0x222a26, matrix: mat4(0, iy - bw * 0.85, bz + 0.011, ZERO, [ix * 2 - bw, bw * 0.5, 1]) },
        { geo: UNIT_PLANE, color: 0xd6dcd2, matrix: mat4(0, -iy + bw * 0.85, bz + 0.011, ZERO, [ix * 2 - bw, bw * 0.4, 1]) },
      );
      // Rebuild 27 monolithic shell: a second pressed field stepped
      // DOWN inside the ring (two formed depths, baked AO at its
      // head/foot), folded return flanges wrapping the side edges
      // back toward the wall so the plate has sheet-metal thickness
      // in profile, and wear that breaks the flat face — rain
      // streaks of unequal length bleeding from the top arris, a
      // scuffed kick zone along the foot, one bright scratch.
      ring.push(
        { geo: gradQuadGeo(ix * 2 - bw, iy * 2 - bw, 0x6a767c, 0x38424a),
          color: 0xffffff, matrix: mat4(0, 0, d / 2 + 0.002) },
      );
      for (const sx of [-1, 1])
        ring.push({ geo: UNIT_BOX, color: 0x4c5652,
          matrix: mat4(sx * (w / 2 + 0.008), 0, -d * 0.55, [0, sx * 0.32, 0],
            [0.028, h * 0.94, d * 1.9]) });
      ring.push({ geo: UNIT_BOX, color: 0x3d4840,
        matrix: mat4(0, h / 2 + 0.006, -d * 0.4, [0.3, 0, 0], [w * 0.96, 0.028, d * 1.6]) });
      for (const [fx, fl] of [[-0.3, 0.42], [0.08, 0.26], [0.34, 0.55]] as const)
        ring.push({ geo: UNIT_PLANE, color: 0x333d38,
          matrix: mat4(w * fx, h / 2 - h * fl / 2, d / 2 + 0.004, ZERO,
            [Math.min(0.035, w * 0.03), h * fl, 1]) });
      // Rebuild 29: diagonal corner gussets tying the pressed ring
      // into the leaf - formed sheet steel has folded corners, a
      // flat printed rectangle does not.
      for (const gx of [-1, 1]) for (const gy of [-1, 1])
        ring.push({ geo: UNIT_BOX, color: gx * gy > 0 ? 0x707a72 : 0x4c5652,
          matrix: mat4(gx * (ix - bw * 0.7), gy * (iy - bw * 0.7), bz + 0.004,
            [0, 0, gx * gy * Math.PI / 4], [bw * 2.1, bw * 0.55, 0.016]) });
      ring.push(
        { geo: UNIT_PLANE, color: 0x262e2a, matrix: mat4(0, -h / 2 + h * 0.055, d / 2 + 0.004, ZERO, [w * 0.88, h * 0.07, 1]) },
        { geo: UNIT_PLANE, color: 0xd6dcd2, matrix: mat4(-w * 0.18, -h * 0.3, d / 2 + 0.007, [0, 0, 0.22], [w * 0.3, 0.012, 1]) },
      );
    }
    return mergeParts(ring);
  });
}

/**
 * Monolithic cabinet door frame (rebuild 25). The rebuild-24 frame
 * — corner brackets, louvre ticks in the rail, nameplate strip,
 * latch block — read as toy brickwork. This is one deep chamfered
 * carcass ring with a recessed shadow lip, a sloped hood along the
 * crown, a heavy sill ledge at the foot, two hinge barrels down one
 * stile and a lever latch on the other. Nothing small, nothing
 * repeated, nothing protruding in a grid. Variant flips hinge side.
 */
export function panelFrameGeo(w: number, h: number, depth = 0.07, rail = 0.09, variant = 0): THREE.BufferGeometry {
  if (lowDetail) return cachedGeo(`pframeLow:${w}:${h}:${depth}:${rail}`, () => mergeParts([
    // Low: one plain frame ring + sill, no hood/hinges/latch hardware.
    { geo: UNIT_BOX, color: 0x5a645c, matrix: mat4(0, h / 2 - rail / 2, 0, ZERO, [w, rail, depth]) },
    { geo: UNIT_BOX, color: 0x5a645c, matrix: mat4(0, -h / 2 + rail / 2, 0, ZERO, [w, rail, depth]) },
    { geo: UNIT_BOX, color: 0x4c5652, matrix: mat4(-w / 2 + rail / 2, 0, 0, ZERO, [rail, h, depth]) },
    { geo: UNIT_BOX, color: 0x4c5652, matrix: mat4(w / 2 - rail / 2, 0, 0, ZERO, [rail, h, depth]) },
    { geo: UNIT_BOX, color: 0x454f48, matrix: mat4(0, -h / 2 - rail * 0.3, depth * 0.5, ZERO, [w * 1.01, rail * 0.72, depth * 2.7]) },
  ]));
  return cachedGeo(`pframe30:${w}:${h}:${depth}:${rail}:${variant}`, () => {
    const frameRingGeo = (rw: number, rh: number, rRail: number, rDepth: number) => {
      const cut = Math.min(Math.min(rw, rh) * 0.11, 0.16);
      const ring = (hw: number, hh: number, c: number) => {
        const p = new THREE.Path();
        p.moveTo(-hw + c, hh);
        p.lineTo(hw - c, hh); p.lineTo(hw, hh - c);
        p.lineTo(hw, -hh + c); p.lineTo(hw - c, -hh);
        p.lineTo(-hw + c, -hh); p.lineTo(-hw, -hh + c);
        p.lineTo(-hw, hh - c); p.closePath();
        return p;
      };
      const bev = Math.min(0.028, rDepth * 0.38);
      const shape = new THREE.Shape(ring(rw / 2 - bev, rh / 2 - bev, cut).getPoints(2));
      shape.holes.push(ring(rw / 2 - rRail, rh / 2 - rRail, cut * 0.8));
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: Math.max(0.01, rDepth - 2 * bev), bevelEnabled: true,
        bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 2,
      });
      geo.translate(0, 0, -(rDepth - 2 * bev) / 2);
      geo.computeVertexNormals();
      return geo;
    };
    const SHELL = 0x4c585e, LIP = 0x242e32, STEEL = 0x96a4a8, WORN = 0xc0c8c4;
    const parts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      // Deep carcass ring, proud of the wall; shadow lip stepped back.
      { geo: frameRingGeo(w, h, rail, depth * 1.15), color: SHELL,
        matrix: mat4(0, 0, depth * 0.2) },
      { geo: frameRingGeo(w - rail * 0.7, h - rail * 0.7, rail * 0.55, depth * 0.6),
        color: LIP, matrix: mat4(0, 0, -depth * 0.28) },
      // Sloped hood shedding over the crown + heavy sill ledge: the
      // cabinet has a top and a foot, like cast machinery.
      { geo: UNIT_BEVEL_BOX, color: SHELL,
        matrix: mat4(0, h / 2 + rail * 0.32, depth * 0.42, [0.42, 0, 0],
          [w * 1.01, rail * 0.55, depth * 2.5]) },
      { geo: UNIT_BEVEL_BOX, color: 0x454f48,
        matrix: mat4(0, -h / 2 - rail * 0.3, depth * 0.5, ZERO,
          [w * 1.01, rail * 0.72, depth * 2.7]) },
      // Worn arris line along the sill front edge.
      { geo: UNIT_BOX, color: WORN,
        matrix: mat4(0, -h / 2 - rail * 0.05, depth * 1.82, ZERO,
          [w * 0.96, rail * 0.14, 0.012]) },
      // Rebuild 27 shell depth: rubber gasket ring seated inside
      // the shadow lip (the inset/glass beds against it, third
      // stepped depth), folded return walls wrapping both stiles
      // back to the wall so the carcass is one formed shell in
      // profile, a drip flashing over the hood, and a scuffed
      // kick plate on the sill face.
      // Gasket as four flat bars (rebuild 28): the third extruded
      // ring was 128 tris seated where the inset occludes it.
      { geo: UNIT_BOX, color: 0x161c1a, matrix: mat4(0, h / 2 - rail * 0.72, -depth * 0.05, ZERO, [w - rail, rail * 0.3, depth * 0.4]) },
      { geo: UNIT_BOX, color: 0x161c1a, matrix: mat4(0, -h / 2 + rail * 0.72, -depth * 0.05, ZERO, [w - rail, rail * 0.3, depth * 0.4]) },
      { geo: UNIT_BOX, color: 0x1e2622, matrix: mat4(-w / 2 + rail * 0.72, 0, -depth * 0.05, ZERO, [rail * 0.3, h - rail, depth * 0.4]) },
      { geo: UNIT_BOX, color: 0x1e2622, matrix: mat4(w / 2 - rail * 0.72, 0, -depth * 0.05, ZERO, [rail * 0.3, h - rail, depth * 0.4]) },
      { geo: UNIT_BOX, color: 0x454f48,
        matrix: mat4(-w / 2 - 0.012, 0, -depth * 0.5, [0, -0.3, 0],
          [0.03, h * 0.97, depth * 2.1]) },
      { geo: UNIT_BOX, color: 0x3d4840,
        matrix: mat4(w / 2 + 0.012, 0, -depth * 0.5, [0, 0.3, 0],
          [0.03, h * 0.97, depth * 2.1]) },
      { geo: UNIT_BOX, color: STEEL,
        matrix: mat4(0, h / 2 + rail * 0.62, depth * 0.7, [0.5, 0, 0],
          [w * 1.02, rail * 0.16, depth * 1.5]) },
      { geo: UNIT_PLANE, color: 0x262e2a,
        matrix: mat4(0, -h / 2 - rail * 0.34, depth * 1.86, ZERO,
          [w * 0.9, rail * 0.5, 1]) },
      { geo: UNIT_PLANE, color: WORN,
        matrix: mat4(-w * 0.22, -h / 2 - rail * 0.3, depth * 1.88, [0, 0, 0.16],
          [w * 0.34, rail * 0.1, 1]) },
    ];
    // Rebuild 29 shell depth: hood underside in deep shade with a
    // worn drip edge, triangular sill gussets at both ends and a
    // shadow gap where the carcass meets the wall - the cabinet
    // casts/occludes like cast machinery, not a framed print.
    parts.push({ geo: UNIT_PLANE, color: 0x141a18,
      matrix: mat4(0, h / 2 + rail * 0.18, depth * 0.95, [0.42, 0, 0], [w * 0.98, depth * 1.7, 1]) });
    parts.push({ geo: UNIT_BOX, color: WORN,
      matrix: mat4(0, h / 2 + rail * 0.02, depth * 1.62, [0.42, 0, 0], [w * 0.98, rail * 0.12, 0.014]) });
    for (const gx of [-1, 1])
      parts.push({ geo: UNIT_BOX, color: 0x39423e,
        matrix: mat4(gx * (w / 2 - rail * 0.4), -h / 2 - rail * 0.55, depth * 0.85,
          [0.7, 0, 0], [rail * 0.5, rail * 1.5, depth * 1.1]) });
    parts.push({ geo: UNIT_PLANE, color: 0x10140f,
      matrix: mat4(0, 0, -depth * 0.62, ZERO, [w * 1.04, h * 1.03, 1]) });
    if (w > 0.7) {
      const hingeSide = variant % 2 ? -1 : 1;
      // Two hinge barrels with caps, aligned on the stile.
      for (const hy of [-h * 0.28, h * 0.28]) {
        parts.push({ geo: cylGeo(rail * 0.42, rail * 0.42, h * 0.2, 8),
          color: STEEL,
          matrix: mat4(hingeSide * (w / 2 - rail * 0.28), hy, depth * 0.72) });
        for (const cy of [-h * 0.1, h * 0.1])
          parts.push({ geo: cylGeo(rail * 0.52, rail * 0.52, rail * 0.3, 8),
            color: LIP,
            matrix: mat4(hingeSide * (w / 2 - rail * 0.28), hy + cy, depth * 0.72) });
      }
      // Lever latch: long escutcheon plate + horizontal lever with
      // a downturned grip. One handle, not a block with a stud.
      const lx = -hingeSide * (w / 2 - rail * 0.5);
      parts.push({ geo: UNIT_BOX, color: STEEL,
        matrix: mat4(lx, 0, depth * 0.86, ZERO,
          [rail * 0.72, Math.min(h * 0.42, 0.42), depth * 0.42]) });
      parts.push({ geo: UNIT_PLANE, color: WORN,
        matrix: mat4(lx - rail * 0.2, 0, depth * 1.08, ZERO,
          [rail * 0.16, Math.min(h * 0.4, 0.4), 1]) });
      parts.push({ geo: cylGeo(rail * 0.3, rail * 0.3, rail * 0.8, 8),
        color: LIP, matrix: mat4(lx, 0.02, depth * 1.1, [Math.PI / 2, 0, 0]) });
      parts.push({ geo: cylGeo(rail * 0.2, rail * 0.24, Math.min(w * 0.16, 0.3), 8),
        color: STEEL,
        matrix: mat4(lx + hingeSide * Math.min(w * 0.08, 0.15), 0.02, depth * 1.32,
          [0, 0, Math.PI / 2]) });
      parts.push({ geo: cylGeo(rail * 0.18, rail * 0.22, rail * 1.1, 8),
        color: STEEL,
        matrix: mat4(lx + hingeSide * Math.min(w * 0.16, 0.3), -rail * 0.4, depth * 1.32) });
      // Rebuild 27 integrated services: key cylinder + worn grip
      // cap on the latch, grease streaks bleeding under the hinge
      // barrels, and a cable conduit that rises along the hinge
      // stile, elbows into the carcass through a hex gland, and
      // carries a small isolation valve wheel on a branch stub —
      // the cabinet is plumbed in, not pasted on.
      parts.push({ geo: cylGeo(rail * 0.2, rail * 0.2, depth * 0.5, 8),
        color: 0x9a7c34, matrix: mat4(lx, -Math.min(h * 0.16, 0.2), depth * 1.12, [Math.PI / 2, 0, 0]) });
      parts.push({ geo: cylGeo(rail * 0.24, rail * 0.18, rail * 0.5, 8), color: WORN,
        matrix: mat4(lx + hingeSide * Math.min(w * 0.16, 0.3), -rail * 0.95, depth * 1.32) });
      for (const hy of [-h * 0.28, h * 0.28])
        parts.push({ geo: UNIT_PLANE, color: 0x1c2220,
          matrix: mat4(hingeSide * (w / 2 - rail * 0.28), hy - h * 0.17, depth * 0.8,
            ZERO, [rail * 0.5, h * 0.14, 1]) });
      const cx = hingeSide * (w / 2 + rail * 0.55), cr = Math.min(0.032, rail * 0.36);
      parts.push({ geo: cylGeo(cr, cr, h * 0.86, 8), color: 0x4c5652,
        matrix: mat4(cx, -h * 0.04, depth * 0.55) });
      parts.push({ geo: ringGeo(cr * 2.4, cr, Math.PI / 2), color: 0x4c5652,
        matrix: mat4(cx - hingeSide * cr * 2.4, h * 0.39, depth * 0.55,
          [0, 0, hingeSide > 0 ? 0 : Math.PI / 2]) });
      parts.push({ geo: cylGeo(cr * 1.7, cr * 1.7, cr * 1.7, 6), color: STEEL,
        matrix: mat4(cx - hingeSide * cr * 3.4, h * 0.39 + cr * 2.4, depth * 0.55,
          [0, 0, Math.PI / 2]) });                            // gland nut
      for (const cy of [-h * 0.34, h * 0.16])                  // strap clamps
        parts.push({ geo: UNIT_BOX, color: LIP,
          matrix: mat4(cx, cy, depth * 0.55, ZERO, [cr * 2.7, cr * 1.1, cr * 2.7]) });
      // Isolation valve: branch stub + handwheel facing the room.
      parts.push({ geo: cylGeo(cr * 0.8, cr * 0.8, depth * 1.1, 8), color: 0x8a5a3c,
        matrix: mat4(cx, -h * 0.2, depth * 1.0, [Math.PI / 2, 0, 0]) });
      const vr = Math.min(0.11, rail * 1.15);
      parts.push({ geo: ringGeo(vr, vr * 0.16), color: 0x9a4636,
        matrix: mat4(cx, -h * 0.2, depth * 1.62) });
      for (let i = 0; i < 3; i++)
        parts.push({ geo: UNIT_BOX, color: 0x9a4636,
          matrix: mat4(cx, -h * 0.2, depth * 1.62, [0, 0, i * Math.PI / 3],
            [vr * 1.9, vr * 0.16, vr * 0.16]) });
      parts.push({ geo: cylGeo(vr * 0.3, vr * 0.3, depth * 0.4, 6), color: LIP,
        matrix: mat4(cx, -h * 0.2, depth * 1.55, [Math.PI / 2, 0, 0]) });
    }
    return mergeParts(parts);
  });
}

/**
 * Recessed cabinet interior as one merged geometry (rebuild 25).
 * Rebuild 24 filled this with DIN rows of equal breaker/relay boxes,
 * per-module labels, LED studs and duct slot ticks — a wall of toy
 * bricks. The replacement is a single powder-coated door slab
 * (olive-charcoal, baked grime/wear) carrying only large, unequal,
 * mostly RECESSED features: a glass screen well with long data
 * traces, one or two round gauges of different sizes, a long
 * louvre field of continuous blades, a recessed breaker channel
 * where only small toggle levers break the surface (grouped
 * irregularly, with blank cover lengths), a curved trunking pipe
 * entering through a gland, incised door seams and a worn stencil
 * band at the foot. Front is +z; pair with vertexColors.
 */
export function panelInsetGeo(w: number, h: number, depth = 0.06, variant = 0): THREE.BufferGeometry {
  const v = ((variant % 4) + 4) % 4;
  if (lowDetail) return cachedGeo(`pinsetLow:${w}:${h}:${depth}`, () => {
    // Low: door slab + recessed field + screen well + one channel
    // slot. Same silhouette/register, ~60 tris instead of ~1000.
    const parts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      { geo: UNIT_BOX, color: 0x646e64, matrix: mat4(0, 0, 0, ZERO, [w, h, depth]) },
      { geo: UNIT_BOX, color: 0x4a554c, matrix: mat4(0, 0, depth * 0.52, ZERO, [w * 0.92, h * 0.88, depth * 0.22]) },
      { geo: UNIT_BOX, color: 0x14333c, matrix: mat4(-w * 0.26, h * 0.13, depth * 0.7, ZERO, [w * 0.36, h * 0.3, depth * 0.3]) },
      { geo: UNIT_BOX, color: 0x222a26, matrix: mat4(-w * 0.14, -h * 0.26, depth * 0.66, ZERO, [w * 0.58, h * 0.18, depth * 0.25]) },
      { geo: UNIT_BOX, color: 0x9a7c34, matrix: mat4(0, -h / 2 + h * 0.045, depth * 0.66, ZERO, [w * 0.9, h * 0.05, depth * 0.18]) },
    ];
    return mergeParts(parts);
  });
  return cachedGeo(`pinset30:${w}:${h}:${depth}:${v}`, () => {
    type Part = { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number };
    // Rebuild 28 palette: blue-grey steel, not flat olive (audit).
    // Slab/field/recess separated by full value steps; warmth only
    // in ochre/copper/amber accents against the cold cabinet.
    const SLAB = 0x4e5a5e, FIELD = 0x3c484e, RECESS = 0x1a2226,
      STEEL = 0x9aa6a8, WORN = 0xc8d0c8, DIAL = 0xd8d0ba,
      GLASS = 0x0e242e, TRACE = 0x63c8bc, AMBER = 0xd89848,
      OCHRE = 0x9a7c34, COPPER = 0x8a5a3c;
    const parts: Part[] = [
      { geo: chamferPlateGeo(w, h, depth, v), color: SLAB, matrix: mat4(0, 0, 0) },
      // Recessed working fields as gradient quads (rebuild 28):
      // crown light, corner vignette, grime foot baked per-vertex,
      // upper field proud of the deeper lower register well. A dark
      // occlusion band under each top reveal + a worn light line at
      // each foot sell the pressed depth without stacked slabs.
      { geo: gradQuadGeo(w * 0.92, h * 0.5, 0x525e64, 0x2e383e), color: 0xffffff,
        matrix: mat4(0, h * 0.2, depth * 0.56) },
      { geo: gradQuadGeo(w * 0.92, h * 0.42, 0x3a464e, 0x1e262c), color: 0xffffff,
        matrix: mat4(0, -h * 0.27, depth * 0.48) },
      { geo: UNIT_PLANE, color: 0x141a16,
        matrix: mat4(0, h * 0.435, depth * 0.58, ZERO, [w * 0.92, h * 0.035, 1]) },
      { geo: UNIT_PLANE, color: 0x10140f,
        matrix: mat4(0, -h * 0.075, depth * 0.5, ZERO, [w * 0.92, h * 0.03, 1]) },
      { geo: UNIT_PLANE, color: WORN,
        matrix: mat4(0, -h * 0.055, depth * 0.6, ZERO, [w * 0.92, h * 0.014, 1]) },
      { geo: UNIT_PLANE, color: WORN,
        matrix: mat4(0, h * 0.452, depth * 0.58, ZERO, [w * 0.92, h * 0.012, 1]) },
      { geo: UNIT_PLANE, color: RECESS,
        matrix: mat4(0, -h * 0.462, depth * 0.5, ZERO, [w * 0.92, h * 0.026, 1]) },
    ];
    const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number,
      e: V3 = ZERO, color = FIELD) => parts.push({ geo: UNIT_BOX, color,
      matrix: mat4(x, y, z, e, [sx, sy, sz]) });
    // Printed/shading detail (rebuild 28): traces, ticks, glints,
    // streaks, shadow lines are ink on a face - 2-tri planes, not
    // 12-tri boxes. Only parts with a visible edge stay boxes.
    const flat = (x: number, y: number, z: number, sx: number, sy: number,
      e: V3 = ZERO, color = FIELD) => parts.push({ geo: UNIT_PLANE, color,
      matrix: mat4(x, y, z, e, [sx, sy, 1]) });
    // Incised door seam: two unequal leaves, one long shadow line.
    const seamX = w * (v % 2 ? -0.18 : 0.22);
    flat(seamX, 0, depth * 0.64, 0.016, h * 0.86, ZERO, 0x141a16);
    flat(seamX + 0.014, 0, depth * 0.635, 0.008, h * 0.86, ZERO, 0x7e8a80);
    // Rebuild 29 pressed-well reveals: angled walls stepping from
    // the door face down to each register field (shade at the head,
    // bounce at the foot, darker hinge-side wall), so the fields
    // are real recesses with parallax, not gradient stickers.
    for (const [fy, fh, fz] of [[h * 0.2, h * 0.5, depth * 0.56],
      [-h * 0.27, h * 0.42, depth * 0.48]] as const) {
      box(0, fy + fh / 2, fz + depth * 0.1, w * 0.92, h * 0.028, depth * 0.42, [0.55, 0, 0], 0x141a16);
      box(0, fy - fh / 2, fz + depth * 0.1, w * 0.92, h * 0.024, depth * 0.42, [-0.55, 0, 0], 0x707a72);
      box(-w * 0.46, fy, fz + depth * 0.1, w * 0.02, fh, depth * 0.42, [0, 0.55, 0], 0x222a26);
      box(w * 0.46, fy, fz + depth * 0.1, w * 0.02, fh, depth * 0.42, [0, -0.55, 0], 0x46524c);
    }
    // Glass screen well: deep bezel of four long bars, dark glass,
    // three long data traces of unequal length, one diagonal
    // reflection streak. No bar-chart grid, no scanline ticks.
    const screen = (cx: number, cy: number, sw: number, sh: number) => {
      // Rebuild 27 recessed glass well: deep shadow box, angled
      // inner reveal walls, bezel bars stepped in two depths with
      // a rubber gasket line, the glass itself set well back, and
      // TWO reflection layers in front of the traces — a broad
      // cool diagonal sheen and a narrow bright edge streak — so
      // the screen reads as glass over depth, not a flat sticker.
      box(cx, cy, depth * 0.52, sw, sh, depth * 0.55, ZERO, RECESS);
      const bw = Math.min(sw, sh) * 0.09;
      // angled reveal walls (top in shade, foot catching light)
      box(cx, cy + sh / 2 - bw * 0.7, depth * 0.78, sw - bw, bw * 1.5, depth * 0.3,
        [0.55, 0, 0], 0x161e1c);
      box(cx, cy - sh / 2 + bw * 0.7, depth * 0.78, sw - bw, bw * 1.5, depth * 0.3,
        [-0.55, 0, 0], 0x5c6a64);
      box(cx - sw / 2 + bw * 0.7, cy, depth * 0.78, bw * 1.5, sh - bw, depth * 0.3,
        [0, 0.55, 0], 0x2c3632);
      box(cx + sw / 2 - bw * 0.7, cy, depth * 0.78, bw * 1.5, sh - bw, depth * 0.3,
        [0, -0.55, 0], 0x46524c);
      // bezel: outer steel bars proud, gasket line stepped inside
      box(cx, cy + sh / 2 - bw / 2, depth * 0.98, sw, bw, depth * 0.4, ZERO, STEEL);
      box(cx, cy - sh / 2 + bw / 2, depth * 0.98, sw, bw, depth * 0.4, ZERO, 0x4c5652);
      box(cx - sw / 2 + bw / 2, cy, depth * 0.98, bw, sh, depth * 0.4, ZERO, 0x646e6a);
      box(cx + sw / 2 - bw / 2, cy, depth * 0.98, bw, sh, depth * 0.4, ZERO, 0x707a74);
      flat(cx, cy + sh / 2 - bw * 1.15, depth * 0.92, sw - bw * 1.4, bw * 0.34, ZERO, 0x10140f);
      flat(cx, cy - sh / 2 + bw * 1.15, depth * 0.92, sw - bw * 1.4, bw * 0.34, ZERO, 0x1c2220);
      // Glass as gradient quad set back behind the bezel (rebuild
      // 28): sky-reflection crown sinking to near-black foot, so
      // the pane has optical depth before traces/reflections layer.
      parts.push({ geo: gradQuadGeo(sw - bw * 1.7, sh - bw * 1.7, 0x24505c, 0x08161c),
        color: 0xffffff, matrix: mat4(cx, cy, depth * 0.76) }); // rebuild30 glass set deeper
      // bezel cast shadow across the glass head + foot bounce
      flat(cx, cy + sh / 2 - bw * 1.7, depth * 0.79, sw - bw * 1.8, sh * 0.1, ZERO, 0x0a1214);
      flat(cx, cy - sh / 2 + bw * 1.6, depth * 0.79, sw - bw * 1.8, sh * 0.06, ZERO, 0x2c4a4e);
      const traces: [number, number, number, number][] = [
        [0.3, 0.62, TRACE, 1.7], [0.02, 0.44, TRACE, 4.1], [-0.26, 0.55, AMBER, 2.6]];
      for (const [ty, tl, tc, seed] of traces) {
        const segs = 9, x0 = cx - sw * 0.34, len = sw * tl;
        let py = cy + sh * ty;
        for (let i = 0; i < segs; i++) {
          const ny = cy + sh * ty + Math.sin(seed + i * 1.35) * sh * 0.07
            * (i === 3 ? 1.7 : 1);
          const mx = x0 + len * (i + 0.5) / segs, my = (py + ny) / 2;
          flat(mx, my, depth * 0.82, len / segs * 1.15,
            Math.max(0.01, sh * 0.04),
            [0, 0, Math.atan2(ny - py, len / segs)], tc);
          py = ny;
        }
      }
      // reflection layers over the glass, under the bezel face
      flat(cx + sw * 0.14, cy, depth * 0.94, sw * 0.2, sh * 1.02,
        [0, 0, 0.48], 0x39525a);
      flat(cx + sw * 0.3, cy, depth * 0.96, sw * 0.045, sh * 0.98,
        [0, 0, 0.48], 0x9fc4cc);
      flat(cx - sw * 0.3, cy - sh * 0.18, depth * 0.95, sw * 0.07, sh * 0.6,
        [0, 0, 0.48], 0x2c454e);
      // status line + worn label plate under the well
      flat(cx - sw * 0.18, cy - sh / 2 - bw * 0.55, depth * 0.84, sw * 0.42, bw * 0.4,
        ZERO, TRACE);
      flat(cx + sw * 0.28, cy - sh / 2 - bw * 0.55, depth * 0.82, sw * 0.3, bw * 0.72,
        ZERO, 0x8d979c);
    };
    // Round gauge (rebuild 27): tapered rear can seated in a
    // shadow socket, stepped bezel (dark outer ring + worn steel
    // lip + inner gasket), dial recessed behind the lip with
    // major/minor ticks and a red danger arc, tapered needle with
    // counterweight tail and domed hub, two glass glints and a
    // rim highlight arc, and a copper impulse pipe dropping from
    // the can to a manifold stub — an instrument, not a disc.
    const gauge = (cx: number, cy: number, r: number, needle: number) => {
      // Rebuild 28 gauge depth by shading/occlusion, not geometry:
      // socket + dial are gradient discs (rim occlusion baked),
      // gasket/scale/danger are printed flat rings, a dark crescent
      // under the bezel crown + warm bounce at the foot fake the
      // lip's cast shadow. Only can + two bezel rings stay 3D.
      parts.push({ geo: gradDiscGeo(r * 1.2, 0x2c3430, 0x10140f, 0.55),
        color: 0xffffff, matrix: mat4(cx, cy, depth * 0.64) });                     // socket shadow
      parts.push({ geo: cylGeo(r * 0.98, r * 1.1, depth * 0.95, 12),
        color: 0x39423e, matrix: mat4(cx, cy, depth * 0.82, [Math.PI / 2, 0, 0]) }); // can
      parts.push({ geo: torusGeo(r * 1.02, r * 0.17), color: 0x20282a,
        matrix: mat4(cx, cy, depth * 1.3) });                                        // outer bezel
      parts.push({ geo: torusGeo(r * 0.93, r * 0.15), color: 0xb4c0c2,
        matrix: mat4(cx, cy, depth * 1.44) });                                       // worn lip, proud
      parts.push({ geo: torusGeo(r * 0.86, r * 0.07), color: 0x141a16,
        matrix: mat4(cx, cy, depth * 1.32) });                                       // inner shadow ring
      parts.push({ geo: flatRingGeo(r * 0.82, r * 0.9), color: 0x141a16,
        matrix: mat4(cx, cy, depth * 1.26) });                                       // gasket print
      parts.push({ geo: gradDiscGeo(r * 0.88, 0xc9bb98, 0x77694e, 0.42),
        color: 0xffffff, matrix: mat4(cx, cy, depth * 1.04) });                     // dial, deep recess (rebuild30)
      parts.push({ geo: flatRingGeo(r * 0.66, r * 0.7), color: 0x7a7260,
        matrix: mat4(cx, cy, depth * 1.08) });                                       // printed scale ring
      parts.push({ geo: flatRingGeo(r * 0.62, r * 0.87, 2.1, Math.PI / 2 - 1.05),
        color: 0x33291a, matrix: mat4(cx, cy, depth * 1.1) });                       // bezel shadow crescent
      parts.push({ geo: flatRingGeo(r * 0.74, r * 0.87, 1.5, -Math.PI / 2 - 0.75),
        color: 0xe8e0c8, matrix: mat4(cx, cy, depth * 1.065) });                     // foot bounce
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * (0.84 - i * 0.168), major = i % 5 === 0 || i === 10;
        flat(cx + Math.cos(a) * r * 0.74, cy + Math.sin(a) * r * 0.74,
          depth * 1.1, r * (major ? 0.2 : 0.11), r * (major ? 0.06 : 0.04),
          [0, 0, a], i >= 9 ? 0x9a3a2a : RECESS);
      }
      parts.push({ geo: flatRingGeo(r * 0.76, r * 0.83, 0.62, -0.28), color: 0x9a3a2a,
        matrix: mat4(cx, cy, depth * 1.09) });                                       // danger arc print
      // tapered needle + counterweight tail + domed hub
      parts.push({ geo: cylGeo(r * 0.015, r * 0.055, r * 0.82, 6), color: 0x9a3a2a,
        matrix: mat4(cx + Math.cos(needle) * r * 0.34, cy + Math.sin(needle) * r * 0.34,
          depth * 1.34, [0, 0, needle - Math.PI / 2]) });
      flat(cx - Math.cos(needle) * r * 0.16, cy - Math.sin(needle) * r * 0.16,
        depth * 1.3, r * 0.3, r * 0.11, [0, 0, needle], RECESS);
      // needle cast shadow on the dial (offset print, rebuild 28)
      flat(cx + Math.cos(needle) * r * 0.36 + r * 0.05, cy + Math.sin(needle) * r * 0.36 - r * 0.07,
        depth * 1.09, r * 0.8, r * 0.07, [0, 0, needle], 0x8a7f68);
      parts.push({ geo: cylGeo(r * 0.15, r * 0.17, depth * 0.34, 10), color: 0x22282a,
        matrix: mat4(cx, cy, depth * 1.34, [Math.PI / 2, 0, 0]) });                  // hub
      parts.push({ geo: gradDiscGeo(r * 0.13, 0x9aa6a8, 0x39423e, 0.8),
        color: 0xffffff, matrix: mat4(cx, cy, depth * 1.52) });                     // hub cap shading
      // glass: broad sheen, narrow glint, rim highlight arc (print)
      flat(cx - r * 0.34, cy + r * 0.3, depth * 1.44, r * 0.7, r * 0.2,
        [0, 0, -0.6], 0x7e949c);
      flat(cx - r * 0.12, cy + r * 0.46, depth * 1.46, r * 0.5, r * 0.07,
        [0, 0, -0.6], 0xc8d8dc);
      parts.push({ geo: flatRingGeo(r * 0.87, r * 0.92, 1.15, 0.75), color: 0xaeb8b2,
        matrix: mat4(cx, cy, depth * 1.42) });
      // Rebuild 29 convex-glass read: a second, tighter dome-edge
      // arc inside the rim, a dark refraction crescent opposite the
      // glint, three bezel screws with slots, and a printed maker
      // ring around the hub - the dial sits under curved glass in
      // a screwed bezel, never a flat disc with a sticker sheen.
      parts.push({ geo: flatRingGeo(r * 0.78, r * 0.82, 0.95, 0.85), color: 0xd8e4e6,
        matrix: mat4(cx, cy, depth * 1.47) });
      parts.push({ geo: flatRingGeo(r * 0.8, r * 0.88, 1.3, -2.2), color: 0x4a4234,
        matrix: mat4(cx, cy, depth * 1.4) });
      parts.push({ geo: flatRingGeo(r * 0.2, r * 0.24), color: 0x7a7260,
        matrix: mat4(cx, cy, depth * 1.11) });
      for (const sa of [0.5, 2.6, 4.7]) {
        const sx2 = cx + Math.cos(sa) * r * 0.97, sy2 = cy + Math.sin(sa) * r * 0.97;
        parts.push({ geo: gradDiscGeo(r * 0.085, 0xb4c0c2, 0x39423e, 0.7),
          color: 0xffffff, matrix: mat4(sx2, sy2, depth * 1.5) });
        flat(sx2, sy2, depth * 1.52, r * 0.12, r * 0.03, [0, 0, sa + 0.7], 0x141a16);
      }
      // copper impulse pipe: down from the can, elbow, manifold stub
      const pr = Math.max(0.012, r * 0.09);
      parts.push({ geo: cylGeo(pr, pr, r * 0.85, 6), color: COPPER,
        matrix: mat4(cx, cy - r * 1.32, depth * 0.95) });
      parts.push({ geo: cylGeo(pr * 1.6, pr * 1.6, pr * 1.5, 6), color: STEEL,
        matrix: mat4(cx, cy - r * 1.02, depth * 0.95) });                           // union nut
      parts.push({ geo: ringGeo(r * 0.3, pr, Math.PI / 2), color: COPPER,
        matrix: mat4(cx + r * 0.3, cy - r * 1.72, depth * 0.95, [0, 0, Math.PI]) });
      parts.push({ geo: cylGeo(pr, pr, r * 0.7, 6), color: COPPER,
        matrix: mat4(cx + r * 0.62, cy - r * 2.02, depth * 0.95, [0, 0, Math.PI / 2]) });
    };
    // Louvre register (rebuild 27): a DEEP vent well — dark
    // cavity with angled side walls, a rear stiffener visible
    // through the gaps, continuous blades each with a folded
    // front lip and dust-darkening toward the foot, steel head
    // rail, side jambs with screw heads, and a drip tray with a
    // drain at the sill. Shadow gaps carry the read.
    const louvre = (cx: number, cy: number, vw: number, vh: number) => {
      // Cavity as gradient quad (rebuild 28): near-black crown
      // occlusion sinking behind the blades, faint foot bounce -
      // the well reads deep from shading alone.
      parts.push({ geo: gradQuadGeo(vw, vh, 0x0c100e, 0x232d28), color: 0xffffff,
        matrix: mat4(cx, cy, depth * 0.52) });
      flat(cx, cy + vh * 0.44, depth * 0.56, vw * 0.94, vh * 0.1, ZERO, 0x080c0a); // head occlusion
      for (const sx of [-1, 1]) {
        box(cx + sx * (vw / 2 - 0.012), cy, depth * 0.72, 0.05, vh, depth * 0.42,
          [0, -sx * 0.5, 0], 0x39423e);                                      // angled jamb wall
        box(cx + sx * vw / 2, cy, depth * 0.88, 0.035, vh * 1.02, depth * 0.3,
          ZERO, 0x646e6a);                                                   // outer jamb
        for (const sy of [-0.38, 0.38])
          parts.push({ geo: gradDiscGeo(0.016, 0x8a948e, 0x2c3432, 0.7), color: 0xffffff,
            matrix: mat4(cx + sx * vw / 2, cy + vh * sy, depth * 1.04) });
      }
      box(cx - vw * 0.18, cy, depth * 0.7, 0.03, vh * 0.94, depth * 0.16,
        ZERO, 0x222a26);                                                     // rear stiffener
      const blades = Math.max(3, Math.round(vh / 0.1));
      for (let i = 0; i < blades; i++) {
        const by = cy + vh / 2 - (i + 0.5) * (vh / blades);
        const dust = i / Math.max(1, blades - 1);
        const tone = i === 0 ? STEEL : dust > 0.66 ? 0x565e58 : 0x707a74;
        box(cx, by, depth * 0.88, vw * 0.94, vh / blades * 0.56, 0.03,
          [0.72, 0, 0], tone);                                               // blade
        flat(cx, by - vh / blades * 0.24, depth * 0.97, vw * 0.94, 0.018,
          [0.2, 0, 0], i === 0 ? WORN : 0x8d979c);                           // folded lip highlight
        flat(cx, by - vh / blades * 0.4, depth * 0.78, vw * 0.94, vh / blades * 0.34,
          ZERO, 0x0a0e0c);                                                   // shadow gap (occlusion print)
      }
      // Rebuild 29 vent depth: a second, darker blade row offset
      // half a pitch behind the front blades (visible through the
      // shadow gaps), insect-mesh verticals behind that, and a
      // centre mullion with worn edge in front - three real layers.
      for (let i = 0; i < blades; i++) {
        const by = cy + vh / 2 - i * (vh / blades);
        box(cx, by, depth * 0.64, vw * 0.92, vh / blades * 0.5, 0.022, [0.72, 0, 0], 0x1c2420);
      }
      for (const fx of [-0.32, 0, 0.32])
        box(cx + vw * fx, cy, depth * 0.58, 0.012, vh * 0.94, 0.01, ZERO, 0x2c3632);
      box(cx, cy, depth * 0.98, 0.028, vh * 1.0, depth * 0.24, ZERO, 0x565e58);
      flat(cx - 0.012, cy, depth * 1.11, 0.008, vh * 0.96, ZERO, WORN);
      box(cx, cy + vh / 2 + 0.012, depth * 0.86, vw * 1.02, 0.035, depth * 0.42,
        [0.3, 0, 0], STEEL);                                                 // head rail / drip
      box(cx, cy - vh / 2 - 0.02, depth * 0.92, vw * 1.02, 0.04, depth * 0.55,
        ZERO, 0x4c5652);                                                     // drip tray
      parts.push({ geo: cylGeo(0.02, 0.02, depth * 0.3, 6), color: RECESS,
        matrix: mat4(cx + vw * 0.36, cy - vh / 2 - 0.05, depth * 0.92) });   // drain
    };
    // Recessed breaker channel: one long shadow slot with steel
    // rails; only toggle levers and flush indicator lines break the
    // surface, in irregular groups separated by blank cover plate.
    const channel = (cx: number, cy: number, len: number, hh: number) => {
      box(cx, cy, depth * 0.52, len, hh, depth * 0.36, ZERO, RECESS);
      parts.push({ geo: gradQuadGeo(len * 0.98, hh * 0.92, 0x121814, 0x2a332e),
        color: 0xffffff, matrix: mat4(cx, cy, depth * 0.72) }); // channel occlusion gradient
      box(cx, cy + hh / 2, depth * 0.82, len, 0.018, depth * 0.3, ZERO, STEEL);
      box(cx, cy - hh / 2, depth * 0.82, len, 0.018, depth * 0.3, ZERO, 0x4c5652);
      // Cable bundle entering the channel end (rebuild 27): three
      // unequal cables sweep in through hex glands and disappear
      // into the slot — the breakers are wired, not floating.
      for (const [dy, cr, cc] of [[0.24, 0.02, 0x22282a], [0, 0.026, 0x2c454e],
        [-0.24, 0.016, COPPER]] as const) {
        parts.push({ geo: cylGeo(cr * 1.7, cr * 1.7, cr * 1.8, 6), color: STEEL,
          matrix: mat4(cx + len / 2 + 0.015, cy + hh * dy, depth * 0.82,
            [0, 0, Math.PI / 2]) });
        parts.push({ geo: ringGeo(0.09, cr, Math.PI / 2), color: cc,
          matrix: mat4(cx + len / 2 + 0.11, cy + hh * dy - 0.09, depth * 0.82,
            [0, 0, Math.PI / 2]) });
        parts.push({ geo: cylGeo(cr, cr, hh * 0.9, 6), color: cc,
          matrix: mat4(cx + len / 2 + 0.11, cy + hh * dy - 0.09 - hh * 0.45, depth * 0.82) });
      }
      // Rebuild 29: cable loom along the channel floor (two unequal
      // runs disappearing under the blank covers) so the slot is a
      // wired raceway with depth, not a black groove.
      parts.push({ geo: cylGeo(0.017, 0.017, len * 0.92, 6), color: 0x161c1a,
        matrix: mat4(cx, cy - hh * 0.3, depth * 0.82, [0, 0, Math.PI / 2]) });
      parts.push({ geo: cylGeo(0.011, 0.011, len * 0.88, 6), color: COPPER,
        matrix: mat4(cx, cy - hh * 0.16, depth * 0.86, [0, 0, Math.PI / 2]) });
      // Continuous pivot rail the levers hang from (rebuild 30).
      parts.push({ geo: cylGeo(0.014, 0.014, len * 0.94, 8), color: STEEL,
        matrix: mat4(cx, cy, depth * 0.94, [0, 0, Math.PI / 2]) });
      const groups = [[3, 0.06], [2, 0.38], [4, 0.6], [1, 0.92]] as const;
      let gi = 0;
      for (const [count, at] of groups) {
        if ((gi + v) % 4 === 3) { // blank cover: finger recess, screws, worn arris
          const bx = cx - len / 2 + len * at;
          box(bx, cy, depth * 0.8, len * 0.13, hh * 0.78, depth * 0.22, ZERO, 0x4c5652);
          flat(bx, cy, depth * 0.92, len * 0.07, hh * 0.16, ZERO, 0x141a16);
          flat(bx, cy + hh * 0.36, depth * 0.92, len * 0.13, 0.014, ZERO, WORN);
          for (const cdx of [-0.035, 0.035])
            parts.push({ geo: gradDiscGeo(0.013, 0x8a948e, 0x222a26, 0.7),
              color: 0xffffff, matrix: mat4(bx + cdx, cy + hh * 0.26, depth * 0.92) });
        } else {
          for (let i = 0; i < count; i++) {
            const x = cx - len / 2 + len * at + i * Math.min(0.085, len * 0.055);
            const on = (i + gi + v) % 3 !== 1;
            parts.push({ geo: cylGeo(0.016, 0.016, 0.052, 6), color: STEEL,
              matrix: mat4(x, cy, depth * 0.92, [0, 0, Math.PI / 2]) }); // pivot barrel
            // Rebuild 30 tapered lever (round, unequal throw) - the
            // equal boxes read as Lego pegs in a slot.
            parts.push({ geo: cylGeo(0.011, 0.02, hh * (on ? 0.58 : 0.5), 8),
              color: 0x22282a,
              matrix: mat4(x, cy + (on ? hh * 0.1 : -hh * 0.1), depth * 1.02,
                [on ? -0.42 : 0.42, 0, 0]) });
            flat(x, cy + (on ? hh * 0.3 : -hh * 0.3), depth * 1.2,
              0.034, hh * 0.14, ZERO, WORN);                  // lever tip
            flat(x, cy + hh * 0.38, depth * 0.86, 0.04, 0.014,
              ZERO, on ? TRACE : AMBER);                      // flush indicator
          }
        }
        gi++;
      }
    };
    // Curved trunking pipe down one edge into a hex gland.
    const trunk = (x: number, yTop: number, yBot: number, r: number) => {
      parts.push({ geo: cylGeo(r, r, yTop - yBot, 8), color: 0x4c5652,
        matrix: mat4(x, (yTop + yBot) / 2, depth * 0.95) });
      parts.push({ geo: ringGeo(r * 2.6, r, Math.PI / 2), color: 0x4c5652,
        matrix: mat4(x - r * 2.6, yTop, depth * 0.95, [0, 0, 0]) });
      parts.push({ geo: cylGeo(r * 1.7, r * 1.7, r * 1.6, 6), color: STEEL,
        matrix: mat4(x, yBot + r, depth * 0.95) });           // gland nut
      parts.push({ geo: cylGeo(r * 1.35, r * 1.35, r * 0.9, 8), color: RECESS,
        matrix: mat4(x, yBot - r * 0.4, depth * 0.95) });     // cable seal
      // Rebuild 27: strap clamps bolting the trunk to the door, a
      // thinner parallel cable with a sagging service loop, and an
      // isolation valve wheel on a copper branch — integrated
      // pipework with wear, not a lone tube.
      for (const fy of [0.22, 0.62]) {
        const py = yBot + (yTop - yBot) * fy;
        parts.push({ geo: UNIT_BOX, color: RECESS,
          matrix: mat4(x, py, depth * 0.95, ZERO, [r * 2.6, r * 0.85, r * 2.6]) });
        box(x, py, depth * 0.66, r * 1.5, r * 0.9, depth * 0.4, ZERO, RECESS);
      }
      parts.push({ geo: cylGeo(r * 0.45, r * 0.45, (yTop - yBot) * 0.8, 6),
        color: 0x22282a,
        matrix: mat4(x - r * 2.1, (yTop + yBot) / 2 + r, depth * 0.8) });
      parts.push({ geo: ringGeo(r * 1.6, r * 0.42, Math.PI), color: 0x22282a,
        matrix: mat4(x - r * 2.1, yBot + (yTop - yBot) * 0.1, depth * 0.8,
          [0, 0, Math.PI]) });                                // service loop
      const vy = yBot + (yTop - yBot) * 0.42, vr = Math.max(0.045, r * 2.4);
      parts.push({ geo: cylGeo(r * 0.55, r * 0.55, depth * 0.9, 6), color: COPPER,
        matrix: mat4(x, vy, depth * 1.25, [Math.PI / 2, 0, 0]) });
      parts.push({ geo: ringGeo(vr, vr * 0.17), color: 0x9a4636,
        matrix: mat4(x, vy, depth * 1.72) });
      for (let i = 0; i < 3; i++)
        box(x, vy, depth * 1.72, vr * 1.9, vr * 0.17, vr * 0.17,
          [0, 0, i * Math.PI / 3 + 0.4], 0x9a4636);
      parts.push({ geo: cylGeo(vr * 0.3, vr * 0.3, depth * 0.4, 6), color: RECESS,
        matrix: mat4(x, vy, depth * 1.62, [Math.PI / 2, 0, 0]) });
      flat(x + r * 0.55, (yTop + yBot) / 2, depth * 0.95 + r * 0.92,
        r * 0.42, (yTop - yBot) * 0.7, ZERO, WORN);           // worn rub strip
    };
    // Filter vessel (rebuild 26): a real pressure canister proud of
    // the door — domed caps, strap bands with brackets, sight glass,
    // top outlet elbow and bottom drain — so it reads as a filter
    // tank at hero distance, not a dark toy cylinder.
    const filterCan = (cx: number, cy: number, r: number, hh: number) => {
      const z = depth * 0.62 + r * 0.72;
      parts.push({ geo: cylGeo(r, r, hh, 12), color: 0x5d6a66,
        matrix: mat4(cx, cy, z) });
      for (const sgn of [-1, 1]) {
        parts.push({ geo: UNIT_SPHERE, color: 0x525f5a,
          matrix: mat4(cx, cy + sgn * hh / 2, z, ZERO, [r, r * 0.55, r]) });
        parts.push({ geo: cylGeo(r * 1.06, r * 1.06, r * 0.34, 12), color: RECESS,
          matrix: mat4(cx, cy + sgn * hh * 0.3, z) });       // strap band
        box(cx, cy + sgn * hh * 0.3, depth * 0.62, r * 0.7, r * 0.4,
          r * 0.8, ZERO, RECESS);                            // wall bracket
      }
      parts.push({ geo: cylGeo(r * 0.34, r * 0.34, r * 0.5, 8), color: STEEL,
        matrix: mat4(cx, cy + hh / 2 + r * 0.62, z) });      // neck
      parts.push({ geo: ringGeo(r * 0.52, r * 0.11), color: 0x9a4636,
        matrix: mat4(cx, cy + hh / 2 + r * 0.95, z, [Math.PI / 2, 0, 0]) }); // valve wheel
      parts.push({ geo: ringGeo(r * 1.5, r * 0.3, Math.PI / 2), color: STEEL,
        matrix: mat4(cx + r * 1.5, cy + hh / 2 + r * 0.4, z, [0, 0, Math.PI]) }); // outlet elbow
      parts.push({ geo: cylGeo(r * 0.3, r * 0.3, r * 0.9, 8), color: STEEL,
        matrix: mat4(cx, cy - hh / 2 - r * 0.55, z) });      // drain stem
      // Rebuild 30 sight glass as a real tube: glass barrel,
      // fluid column inside, brass end fittings - not flat strips.
      parts.push({ geo: cylGeo(r * 0.17, r * 0.17, hh * 0.56, 10), color: 0x1e3a34,
        matrix: mat4(cx, cy - hh * 0.02, z + r * 1.02) });
      parts.push({ geo: cylGeo(r * 0.1, r * 0.1, hh * 0.34, 8), color: TRACE,
        matrix: mat4(cx, cy - hh * 0.12, z + r * 1.04) });
      for (const fy of [-0.32, 0.28])
        parts.push({ geo: cylGeo(r * 0.24, r * 0.24, r * 0.22, 8), color: STEEL,
          matrix: mat4(cx, cy + hh * fy, z + r * 1.02) });
      flat(cx - r * 0.42, cy, z + r * 0.92, r * 0.16, hh * 0.8,
        ZERO, WORN);                                         // worn highlight strip
      flat(cx + r * 0.55, cy, z + r * 0.84, r * 0.3, hh * 0.86,
        ZERO, 0x333d38);                                     // terminator shade
      // Rebuild 27: valve-wheel spokes + hub (was a bare ring),
      // flange bolt circle at the neck, a worn spec label band,
      // drain valve wheel, and a grime streak under the sight glass.
      for (let i = 0; i < 3; i++)
        box(cx, cy + hh / 2 + r * 0.95, z, r * 0.98, r * 0.11, r * 0.11,
          [0, i * Math.PI / 3, 0], 0x9a4636);
      parts.push({ geo: cylGeo(r * 0.16, r * 0.16, r * 0.4, 6), color: RECESS,
        matrix: mat4(cx, cy + hh / 2 + r * 0.95, z) });
      parts.push({ geo: cylGeo(r * 0.52, r * 0.52, r * 0.18, 10), color: STEEL,
        matrix: mat4(cx, cy + hh / 2 + r * 0.42, z) });      // neck flange (bolt circle dropped: invisible at scale)
      flat(cx + r * 0.34, cy + hh * 0.18, z + r * 0.94, r * 0.62, hh * 0.2,
        [0, 0.3, 0], 0xc2bda8);                              // spec label
      flat(cx + r * 0.34, cy + hh * 0.2, z + r * 0.97, r * 0.44, hh * 0.035,
        [0, 0.3, 0], RECESS);
      parts.push({ geo: ringGeo(r * 0.34, r * 0.07), color: 0x9a4636,
        matrix: mat4(cx, cy - hh / 2 - r * 1.05, z, [Math.PI / 2, 0, 0]) }); // drain wheel
      flat(cx, cy - hh * 0.34, z + r * 0.99, r * 0.2, hh * 0.3,
        ZERO, 0x39423e);                                     // grime streak
    };
    const wide = w >= h * 1.15;
    if (wide && h > 0.62) {
      // Screen well left (environment overlays the live texture
      // here), big gauge + louvre right, breaker channel low-left,
      // trunk pipe down the right edge.
      screen(-w * 0.26, h * 0.13, w * 0.4, h * 0.34);
      gauge(w * 0.13, h * 0.16, Math.min(h * 0.19, w * 0.085), 0.7 + v * 0.5);
      if (v % 2 === 0) filterCan(w * 0.36, -h * 0.13, Math.min(h * 0.15, w * 0.052), h * 0.4);
      else louvre(w * 0.36, -h * 0.14, w * 0.2, h * 0.34);
      channel(-w * 0.14, -h * 0.26, w * 0.58, h * 0.2);
      trunk(w * 0.455, h * 0.34, -h * 0.4, Math.min(0.03, h * 0.045));
      box(w * 0.13, -h * 0.3, depth * 0.7, w * 0.16, h * 0.05, depth * 0.2,
        ZERO, COPPER); // busbar stub under the gauge
    } else if (wide) {
      // Low strip: screen left, breaker channel centre, gauge right.
      screen(-w * 0.34, 0, w * 0.24, h * 0.52);
      channel(w * 0.04, 0, w * 0.46, h * 0.44);
      gauge(w * 0.38, 0, h * 0.3, 0.9 + v * 0.45);
    } else {
      // Tall cabinet: screen, unequal gauge pair, channel, louvre.
      screen(0, h * 0.3, w * 0.74, h * 0.22);
      gauge(-w * 0.18, h * 0.08, Math.min(w * 0.2, h * 0.085), 0.8 + v * 0.4);
      gauge(w * 0.24, h * 0.05, Math.min(w * 0.13, h * 0.055), 2.0 - v * 0.35);
      channel(0, -h * 0.13, w * 0.8, h * 0.11);
      if (v % 2 === 1) {
        filterCan(-w * 0.24, -h * 0.32, Math.min(w * 0.15, h * 0.07), h * 0.17);
        louvre(w * 0.2, -h * 0.32, w * 0.42, h * 0.16);
      } else louvre(0, -h * 0.32, w * 0.78, h * 0.16);
      trunk(w * 0.44, h * 0.42, -h * 0.42, Math.min(0.024, w * 0.04));
    }
    // Worn stencil band along the foot: one ochre strip, two dark
    // stencil lines. No hazard tick row.
    flat(0, -h / 2 + h * 0.045, depth * 0.68, w * 0.9, h * 0.05, ZERO, OCHRE);
    flat(-w * 0.12, -h / 2 + h * 0.045, depth * 0.7, w * 0.42, h * 0.016, ZERO, RECESS);
    // Four flush screw heads with slots + rust weep under the
    // top pair (rebuild 27 wear), dark steel — fasteners, not studs.
    const sr = Math.min(0.026, Math.min(w, h) * 0.045);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      parts.push({ geo: gradDiscGeo(sr, 0x7e8a84, 0x222a26, 0.65), color: 0xffffff,
        matrix: mat4(sx * (w / 2 - 0.06), sy * (h / 2 - 0.06), depth * 0.66) });
      flat(sx * (w / 2 - 0.06), sy * (h / 2 - 0.06), depth * 0.68,
        sr * 1.5, sr * 0.34, [0, 0, sx * sy * 0.6], 0x0c100e);
      if (sy > 0) flat(sx * (w / 2 - 0.06), h / 2 - 0.06 - h * 0.09, depth * 0.6,
        sr * 0.9, h * 0.16, ZERO, 0x5c4632);
    }
    // Unequal grime streaks + a bright scuff across the lower field.
    flat(-w * 0.36, h * 0.18, depth * 0.64, 0.028, h * 0.44, ZERO, 0x333d38);
    flat(w * 0.3, -h * 0.05, depth * 0.56, 0.02, h * 0.3, ZERO, 0x262e2a);
    flat(-w * 0.1, -h * 0.38, depth * 0.58, w * 0.4, 0.014, [0, 0, 0.1], WORN);
    return mergeParts(parts);
  });
}

/**
 * Console body from its side profile (rebuild 25): heavy plinth
 * toe, vertical front, a multi-point ergonomic curve up the key
 * deck to a raised rear spine, extruded across the width with a
 * large machined bevel on the cheeks. One cast silhouette with
 * baked wear (foot grime, worn deck arris) instead of stacked
 * slabs. Front faces +z, base at y=-h/2.
 */
export function consoleGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  if (lowDetail) return cachedGeo(`consoleLow:${w}:${h}:${d}`, () => mergeParts([
    { geo: UNIT_BOX, color: 0xffffff, matrix: mat4(0, -h * 0.08, 0, ZERO, [w, h * 0.84, d]) },
    { geo: UNIT_BOX, color: 0xd8dcd4, matrix: mat4(0, h * 0.4, d * 0.08, [-0.32, 0, 0], [w * 0.96, h * 0.16, d * 0.72]) },
  ]));
  return cachedGeo(`console30:${w}:${h}:${d}`, () => {
    const bev = Math.min(0.055, w * 0.09);
    const hd = d / 2 - bev * 0.85, hh = h / 2 - bev * 0.85;
    const s = new THREE.Shape();
    s.moveTo(-hd, -hh);
    s.lineTo(hd - 0.1, -hh);
    s.lineTo(hd - 0.1, -hh + 0.12);                 // toe-kick recess
    s.lineTo(hd, -hh + 0.2);
    s.lineTo(hd, h * 0.02);                         // vertical front
    // Ergonomic deck curve: brow rolls back and up in stages.
    s.lineTo(hd - 0.03, h * 0.14);
    s.lineTo(hd - 0.14, h * 0.26);
    s.lineTo(d * 0.24, hh - 0.09);
    s.lineTo(d * 0.14, hh - 0.02);
    s.lineTo(d * 0.08, hh);                         // rear spine lip
    s.lineTo(-hd, hh);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.05, w - 2 * bev), bevelEnabled: true,
      bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 1,
    });
    geo.translate(0, 0, -(w - 2 * bev) / 2);
    geo.rotateY(-Math.PI / 2); // extrusion axis -> x, profile front -> +z
    geo.computeVertexNormals();
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), z = pos.getZ(i);
      const tY = THREE.MathUtils.clamp(y / Math.max(0.01, h) + 0.5, 0, 1);
      let f = 0.55 + 0.45 * tY;
      if (z > d * 0.3 && tY > 0.55) f *= 1.18;      // worn deck brow
      f = Math.min(1.12, f);
      cols.set([f, f * 0.995, f * 0.97], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    // Rebuild 26 relief merged into the cast body: a pressed front
    // door frame (lit top rail, shadow foot, side stiles), recessed
    // side-cheek fields and a deck brow rail. The front face is no
    // longer one flat slab behind the caller's door plates; cheeks
    // model in side view instead of blank cast walls.
    const fz = d / 2 - bev * 0.4, ix = w / 2 - Math.min(0.11, w * 0.1);
    const parts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      { geo, matrix: mat4(0, 0, 0), color: 0xffffff },
      { geo: UNIT_BOX, color: 0xd8ded2, matrix: mat4(0, h * 0.3, fz, ZERO, [ix * 2, 0.04, 0.025]) },
      { geo: UNIT_BOX, color: 0x424a44, matrix: mat4(0, -h * 0.38, fz, ZERO, [ix * 2, 0.045, 0.025]) },
      { geo: UNIT_BOX, color: 0xa8b0a4, matrix: mat4(-ix, -h * 0.04, fz, ZERO, [0.04, h * 0.68, 0.025]) },
      { geo: UNIT_BOX, color: 0x848c82, matrix: mat4(ix, -h * 0.04, fz, ZERO, [0.04, h * 0.68, 0.025]) },
      { geo: gradQuadGeo(ix * 1.9, h * 0.62, 0x6a7468, 0x3a443c), color: 0xffffff,
        matrix: mat4(0, -h * 0.04, fz + 0.004) },
      // deck brow rail catching light along the ergonomic curve crest
      { geo: UNIT_BOX, color: 0xc2c9bc, matrix: mat4(0, h * 0.44, d * 0.16, [-0.3, 0, 0], [w * 0.94, 0.035, 0.05]) },
    ];
    for (const sx of [-1, 1]) {
      // Rebuild 30 cheek: pressed bevel field with real step, three
      // long vent slots, cable gland low at the rear - the flat
      // gradient planes read as stickers in profile.
      parts.push(
        { geo: UNIT_BEVEL_BOX, color: 0x4a544c, matrix: mat4(sx * (w / 2 + 0.002), -h * 0.05, 0, ZERO, [0.025, h * 0.58, d * 0.62]) },
        { geo: UNIT_BEVEL_BOX, color: 0x333d36, matrix: mat4(sx * (w / 2 + 0.012), -h * 0.05, 0, ZERO, [0.02, h * 0.46, d * 0.48]) },
        { geo: UNIT_BOX, color: 0xb4bcb0, matrix: mat4(sx * (w / 2 + 0.014), h * 0.26, 0, ZERO, [0.02, 0.035, d * 0.66]) },
        { geo: cylGeo(0.035, 0.042, 0.07, 8), color: 0x22282a,
          matrix: mat4(sx * (w / 2 + 0.03), -h * 0.34, -d * 0.3, [0, 0, Math.PI / 2]) },
      );
      for (let vi = 0; vi < 3; vi++)
        parts.push({ geo: UNIT_BOX, color: 0x141a16,
          matrix: mat4(sx * (w / 2 + 0.024), h * (0.08 - vi * 0.13), d * 0.02, ZERO,
            [0.012, 0.028, d * 0.4]) });
    }
    return mergeParts(parts);
  });
}

/** Louvred vent register as one merged geometry (rebuild 27):
 *  a deep cavity with angled jamb walls and a rear screen, blades
 *  with folded lips and dust-darkening, a rear stiffener seen
 *  through the gaps, bevelled head/sill with drip tray + drain,
 *  jamb screw heads. No segmented grid; shadow gaps carry it.
 *  Low keeps the same silhouette in ~70 tris. */
export function ventGeo(w: number, h: number, slats = 4): THREE.BufferGeometry {
  if (lowDetail) return cachedGeo(`ventLow:${w}:${h}:${slats}`, () => {
    const parts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      { geo: UNIT_BOX, matrix: mat4(0, 0, -0.03, ZERO, [w, h, 0.04]), color: 0x1c2220 },
      { geo: UNIT_BOX, matrix: mat4(0, h / 2, 0.01, ZERO, [w * 1.02, 0.045, 0.06]), color: 0x8d979c },
      { geo: UNIT_BOX, matrix: mat4(0, -h / 2, 0.01, ZERO, [w * 1.02, 0.045, 0.06]), color: 0x4c5652 },
    ];
    for (let i = 0; i < slats; i++)
      parts.push({ geo: UNIT_BOX, color: 0x707a74,
        matrix: mat4(0, h / 2 - (i + 0.5) * (h / slats), 0.012, [0.72, 0, 0],
          [w * 0.96, h / slats * 0.54, 0.016]) });
    return mergeParts(parts);
  });
  return cachedGeo(`vent30:${w}:${h}:${slats}`, () => {
    const parts: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; color: number }[] = [
      { geo: gradQuadGeo(w, h, 0x0a0e0c, 0x26302a), matrix: mat4(0, 0, -0.045), color: 0xffffff }, // cavity gradient
      { geo: UNIT_PLANE, matrix: mat4(0, h * 0.42, -0.03, ZERO, [w * 0.94, h * 0.14, 1]), color: 0x060806 }, // head occlusion
      { geo: UNIT_BOX, matrix: mat4(-w * 0.16, 0, -0.008, ZERO, [0.03, h * 0.94, 0.03]), color: 0x222a26 }, // stiffener
      { geo: UNIT_BEVEL_BOX, matrix: mat4(0, h / 2 + 0.01, 0.015, [0.3, 0, 0], [w * 1.04, 0.055, 0.1]), color: 0x8d979c }, // head drip
      { geo: UNIT_BEVEL_BOX, matrix: mat4(0, -h / 2 - 0.015, 0.03, ZERO, [w * 1.04, 0.05, 0.13]), color: 0x4c5652 }, // drip tray
      { geo: cylGeo(0.02, 0.02, 0.07, 6), matrix: mat4(w * 0.36, -h / 2 - 0.06, 0.03), color: 0x222a26 }, // drain
    ];
    for (const sx of [-1, 1]) {
      parts.push({ geo: UNIT_BOX, color: 0x39423e,
        matrix: mat4(sx * (w / 2 - 0.015), 0, -0.01, [0, -sx * 0.5, 0], [0.06, h, 0.09]) }); // angled jamb wall
      parts.push({ geo: UNIT_BOX, color: 0x5c6660,
        matrix: mat4(sx * w / 2, 0, 0.015, ZERO, [0.055, h * 1.02, 0.09]) });                // outer jamb
      parts.push({ geo: UNIT_PLANE, color: 0xaeb8b0,
        matrix: mat4(sx * (w / 2 - 0.02), 0, 0.062, ZERO, [0.012, h * 0.98, 1]) });          // jamb light edge
      for (const sy of [-0.36, 0.36])
        parts.push({ geo: gradDiscGeo(0.017, 0x8a948e, 0x2c3432, 0.7), color: 0xffffff,
          matrix: mat4(sx * w / 2, h * sy, 0.062) });                                        // screw head
      // rust weep under the lower jamb screw
      parts.push({ geo: UNIT_PLANE, color: 0x5c4632,
        matrix: mat4(sx * w / 2, -h * 0.44, 0.062, ZERO, [0.02, h * 0.14, 1]) });
    }
    for (let i = 0; i < slats; i++) {
      const y = h / 2 - (i + 0.5) * (h / slats);
      const dust = slats > 1 ? i / (slats - 1) : 0;
      parts.push({ geo: UNIT_BOX, color: i === 0 ? 0x9aa5a0 : dust > 0.66 ? 0x565e58 : 0x707a74,
        matrix: mat4(0, y, 0.014, [0.72, 0, 0], [w * 0.96, h / slats * 0.56, 0.018]) });     // blade
      parts.push({ geo: UNIT_PLANE, color: i === 0 ? 0xc2c9c0 : 0x8d979c,
        matrix: mat4(0, y - h / slats * 0.26, 0.034, [0.2, 0, 0], [w * 0.96, 0.018, 1]) });   // folded lip highlight
      parts.push({ geo: UNIT_PLANE, color: 0x080c0a,
        matrix: mat4(0, y - h / slats * 0.42, -0.01, ZERO, [w * 0.96, h / slats * 0.36, 1]) }); // shadow gap
    }
    return mergeParts(parts);
  });
}

/** Hex bolt head with a washer seat, axis +z, for panel corners. */
export function boltGeo(r = 0.035): THREE.BufferGeometry {
  return cachedGeo(`bolt28:${r}`, () => mergeParts([
    { geo: gradDiscGeo(r * 1.45, 0xd8dcd8, 0x8a9290), matrix: mat4(0, 0, 0), color: 0xffffff },
    { geo: cylGeo(r, r, r * 0.9, 6), matrix: mat4(0, 0, r * 0.45, [Math.PI / 2, 0, 0.3]), color: 0xffffff },
  ]));
}
