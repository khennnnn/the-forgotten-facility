import * as THREE from 'three';
import { mesh, box, cyl, cone, capsule, tube, addCollider, std, glowMat } from './kit';
import type { ChapterSet, Collider, AnimatedItem, MaterialSet } from './kit';
import { barkTexture, leafTexture, fernTexture, soilTexture, rockTexture, organicTexture, edenDeckTexture, weatheredStoneTexture, causticsTexture, deepOceanTexture, glassReflectionTexture, paintedSteelTexture } from './textures';
import { applyEdenPbr, applyEdenFern, applyEdenLeafSpray } from './eden-assets';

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

/**
 * Chapter III — EDEN and Chapter IV — ABYSS set dressing (rebuild 8).
 * Rebuild 7: Eden is planted to an explicit ecological layout — every
 * grass/flower/fern base sits inside a registered soil bed (terrace
 * step, planter, island bed, tree pit, log mulch, pond shore, puzzle
 * ring) inset from its edge, with console/trunk/partition/pond/door
 * exclusion zones, ordered colour drifts, shrub mid layer behind the
 * flower rows, clear paths and lanes, and one saturated hero bloom in
 * its own stone-ring bed beside each puzzle console. No random scatter.
 * Rebuild 6 audit fixes: Eden is daylight-bright with real-scale
 * fern/flower/grass, the black root-wall columns are clad in bark +
 * foliage and interactable consoles sit in planted timber totems;
 * Abyss creatures are dark silhouettes against a brighter water
 * column (thinner tint/reflection veils), hero mullions route around
 * the chapter sign bay, the deck sheen is diffuse (no specular blob)
 * and reef rock is displaced detail-1 stone, not chunky blocks.
 *
 * Both sets live inside the shared 36x24 room (walls x=+-17.3, z=+-11.3,
 * partition x=0 for z -11..4, door at (0,4), elevator at (0,9.8),
 * spawns at (+-13,-6.5)). Eden is a mature terraced garden: bark/leaf/
 * soil/rock procedural textures on tapered multi-segment trunks, layered
 * canopies, cracked slate-and-root paths, fallen logs with shelf fungi,
 * ferns and wet stone — no toy mushrooms, no round stepping stones.
 * Abyss is a pressure hull wrapped in panoramic pressure glass opening
 * onto real ocean volume: the perimeter glass looks metres out beyond
 * the hull (backdrop ~13 m behind the pane, creatures at several
 * depths), and the hero glass on the z=4 wall opens into a flooded
 * observation channel ~3 m deep behind the pane, walled off from the
 * north hall. Sea life is mature silhouette (no cartoon dot eyes, oval
 * toy fins or teeth) swimming well behind the glass, occluded by
 * mullions/rails and layered kelp/reef so camera movement parallaxes
 * glass -> foreground reef -> creature -> backdrop.
 *
 * Rebuild 12: tree silhouette is rebuilt, not retinted — trunks lean
 * roughly twice as far with a five-joint alternating S-curve, varied
 * heights, a lower/stronger fork, one dominant low limb per crown and
 * short counter-limbs, so no two crowns share an outline and the wall
 * row stops reading as columns; canopy lobes are thicker, more
 * displaced and layered at uneven heights (no discs, no blob balls).
 * The partition root wall loses its metronome: irregular spacing with
 * gaps, radius/height/tint variation, stronger bends and low diagonal
 * roots. Floor patches are few, huge and near the floor tint over a
 * calmer, finer soil map, so the ground reads as one surface. Console
 * totems are pale stone/timber/moss in daylight (no black slab) and
 * the Eden screen palette is sage/amber, not mint. Skylight domes+
 * sheen, ribs+rims, lily pads and log ends merge into existing draws;
 * shared petal/frond/canopy/centre segment counts drop again.
 * Layout, exclusion, API and colliders are unchanged.
 * Rebuild 11: Eden daylight lifted at the material level (brighter
 * soil/bark/leaf textures, pale ground tints instead of dark tints
 * multiplied into a dark map); trunks curve harder with low scaffold
 * branches visibly carrying flatter, layered canopy plates edged with
 * leaf sprays (no brown columns, no blob balls); floor variation is
 * few, large, low-contrast irregular-edged patches (no ellipse
 * patchwork, no additive dapple discs); console totems gain dark
 * timber/stone cheeks, back panel and hood so the machine sits in
 * shadowed carpentry; puzzle blooms are larger with a pale centre.
 * Eden one-off meshes and same-geo/same-material collectors merge
 * (mist, falls, pond bed, stem/petal/centre/leaf/root collectors),
 * shafts/inlay/dapple are removed, canopy/fern/trunk instance and
 * segment counts drop — fewer draw calls and triangles. Layout,
 * exclusion, API, colliders and Abyss are unchanged.
 * Rebuild 10: Eden is regraded for contrast — dark humus floor with
 * moss/earth patchwork, deep saturated sky glass, no mist/shaft wash;
 * trunks are S-curved, forked and slimmer with scaffold branches from
 * mid-height carrying clusters of small lobes in three tiers (no brown
 * columns, no black pancake blobs); blooms are cupped nodding bells,
 * puzzle rose is deep and cupped (no pink starburst); consoles sit in
 * dark timber/stone totems with fern fronds instead of a canopy cap.
 * Abyss keeps whale/sea placement; only deck, reef, kelp and porthole
 * tones are deepened. Shared geometry segment counts drop again.
 * Rebuild 9: Eden trunks are slimmer, greyer and more strongly fluted
 * with visible scaffold branches carrying fewer, wider, flatter canopy
 * lobes (no brown columns / blob balls); blooms lose the pink palette
 * for ochre/slate/cream/clay at smaller, more cupped heads; soil/rock/
 * bark/leaf textures are calmer. Abyss gains flat deck dressing
 * (hatches, drainage, cable runs, standing plates — no new colliders),
 * reef/kelp/coral are darker, sparser and less regular, sea fans are
 * removed, and porthole rings are thinner/darker/smaller. Static
 * one-off meshes (lily pads, lotus, skylights, arch lamps, creature
 * appendages) merge/instance into existing collectors, and shared
 * geometry segment counts drop again — fewer draw calls and triangles
 * at identical layout, whale/sea placement, colliders and API.
 * Rebuild 8: canopy/reef are smooth-shaded displaced spheres with
 * baked crown/underside value (the non-indexed icosahedra read as
 * faceted low-poly clay), trunks are fluted with a basal flare instead
 * of smooth brown columns, petals are curved blades in a desaturated
 * palette, soil/rock/bark textures are calmer and greyer, Abyss hull
 * hardware carries a painted-steel texture over a large-plate deck,
 * kelp blades are alpha-cut, sea fans are half-discs, and segment
 * counts are cut across shared geometry (set triangles roughly halved
 * in the instanced collectors; see QA metrics after screenshot pass).
 *
 * Performance: nearly everything static is pushed into global collectors
 * (hero flowers, trees, vines, baskets, window frames, hull arches,
 * mullions, tanks, pipes, valves, kelp, coral) and flushed as one
 * InstancedMesh each; tank/window glass planes are merged into single
 * geometries. A small wind vertex shader keeps instanced foliage alive
 * without per-object sway groups. Colliders and interactable positions
 * are unchanged from rebuild 4.
 */

type Rng = () => number;
type Mat = THREE.Material;

function makeRng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rr = (r: Rng, a: number, b: number): number => a + r() * (b - a);
const V3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

function noCast<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => { c.castShadow = false; });
  return o;
}
function basic(color: number, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
  });
}
function phys(color: number, opacity: number, roughness = 0.08, emissive = 0x000000, ei = 0): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color, transparent: true, opacity, roughness, metalness: 0.05,
    emissive, emissiveIntensity: ei, side: THREE.DoubleSide, depthWrite: false,
  });
}

/* ---- wind sway for instanced foliage ------------------------------- */
// One shared time uniform; instanced meshes using a wind material stamp
// it in onBeforeRender. Displacement is phased by instance position and
// grows with height, so canopy/grass/fern/kelp move without any
// per-object animation groups (and their draw calls).
const windTime = { value: 0 };
function windify<T extends THREE.Material>(mat: T, amount: number): T {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTime;
    shader.uniforms.uWindAmt = { value: amount };
    shader.vertexShader = 'uniform float uWindTime;\nuniform float uWindAmt;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#ifdef USE_INSTANCING
        vec4 wp4 = instanceMatrix * vec4(transformed, 1.0);
        float wPhase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3 + instanceMatrix[3].y * 0.9;
        float wAmt = smoothstep(0.0, 2.2, instanceMatrix[3].y) * uWindAmt;
        wp4.x += sin(uWindTime * 1.55 + wPhase) * wAmt;
        wp4.z += cos(uWindTime * 1.22 + wPhase * 1.3) * wAmt * 0.65;
        vec4 mvPosition = viewMatrix * modelMatrix * wp4;
      #else
        vec4 mvPosition = vec4(transformed, 1.0);
        mvPosition = modelViewMatrix * mvPosition;
      #endif
      gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  mat.customProgramCacheKey = () => `wind-${amount}`;
  mat.userData.wind = true;
  return mat;
}

/** Vertical three-stop gradient backdrop geometry (sky / deep water). */
function gradientGeo(w: number, h: number, top: number, mid: number, bottom: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(w, h, 1, 10);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color(top);
  const cMid = new THREE.Color(mid);
  const cBot = new THREE.Color(bottom);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / h + 0.5; // 0 bottom .. 1 top
    if (t < 0.5) tmp.copy(cBot).lerp(cMid, t * 2);
    else tmp.copy(cMid).lerp(cTop, (t - 0.5) * 2);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}
const gradientMat = (): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });

function m4(x: number, y: number, z: number, rx: number, ry: number, rz: number,
  sx: number, sy: number, sz: number): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    V3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    V3(sx, sy, sz),
  );
}

/** Matrix for a unit tapered cylinder stretched from a to b. */
function m4Between(a: THREE.Vector3, b: THREE.Vector3, rad: number): THREE.Matrix4 {
  const dir = b.clone().sub(a);
  const len = Math.max(0.001, dir.length());
  const quat = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.normalize());
  return new THREE.Matrix4().compose(a.clone(), quat, V3(rad, len, rad));
}

function instanced(geo: THREE.BufferGeometry, mat: Mat, mats: THREE.Matrix4[],
  colors?: THREE.Color[]): THREE.InstancedMesh {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, mats.length));
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  if (colors) {
    colors.forEach((c, i) => im.setColorAt(i, c));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  im.instanceMatrix.needsUpdate = true;
  im.castShadow = false;
  im.receiveShadow = true;
  im.count = mats.length;
  if (mat.userData.wind) {
    im.onBeforeRender = () => { windTime.value = performance.now() / 1000; };
  }
  return im;
}

/**
 * Global instancing collector: push world-space matrices (+ tints) from
 * anywhere in the set, flush once as a single InstancedMesh.
 */
class Collector {
  mats: THREE.Matrix4[] = [];
  colors: THREE.Color[] = [];
  /** Low LOD: keep only this fraction of instances (deterministic
   *  fractional accumulator, so thinning is evenly spread). */
  keep = 1;
  private keepAcc = 0;
  push(m: THREE.Matrix4, color = 0xffffff): void {
    if (this.keep < 1) {
      this.keepAcc += this.keep;
      if (this.keepAcc < 1) return;
      this.keepAcc -= 1;
    }
    this.mats.push(m);
    this.colors.push(new THREE.Color(color));
  }
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number, ry = 0, rx = 0, rz = 0): void {
    this.push(m4(x, y, z, rx, ry, rz, sx, sy, sz), color);
  }
  flush(group: THREE.Group, geo: THREE.BufferGeometry, mat: Mat, useColor = true): THREE.InstancedMesh | undefined {
    if (!this.mats.length) return undefined;
    const im = instanced(geo, mat, this.mats, useColor ? this.colors : undefined);
    group.add(im);
    return im;
  }
}

/** Merge transformed plane/box geometries into one static geometry. */
function mergeGeos(items: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }>): THREE.BufferGeometry {
  const pos: number[] = []; const nor: number[] = []; const uv: number[] = []; const col: number[] = [];
  let hasColor = false;
  for (const { geo, m } of items) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
    const p = g.attributes.position; const n = g.attributes.normal;
    const u = g.attributes.uv; const c = g.attributes.color;
    if (c) hasColor = true;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0);
      uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      col.push(c ? c.getX(i) : 1, c ? c.getY(i) : 1, c ? c.getZ(i) : 1);
    }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (hasColor) out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

function points(count: number, spread: [number, number, number], center: [number, number, number],
  color: number, size: number, opacity: number, r: Rng): THREE.Points {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = center[0] + (r() - 0.5) * spread[0];
    pos[i * 3 + 1] = center[1] + (r() - 0.5) * spread[1];
    pos[i * 3 + 2] = center[2] + (r() - 0.5) * spread[2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, map: dotSprite(), alphaTest: 0.01, transparent: true, opacity, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true,
  }));
  p.castShadow = false;
  return p;
}

// Shared low-poly unit geometries (scaled per mesh / per instance).
// Segment counts are deliberately modest: these are instanced thousands
// of times, and texture + silhouette carry the detail instead.
const unitSphere = new THREE.SphereGeometry(1, 9, 6);
const lowSphere = new THREE.SphereGeometry(1, 6, 5);
/**
 * Smooth-shaded displaced sphere with baked value variation (dark
 * underside/crevices, pale crown). The rebuild-7 detail-2 icosahedra
 * were non-indexed, so computeVertexNormals gave flat facets — the
 * low-poly clay-ball read — at 320 triangles each. An indexed sphere
 * keeps smooth normals at roughly half the triangles, and the baked
 * shading stops canopy/reef reading as flat single-tone blobs.
 */
function displacedSphere(w: number, h: number, amp: number, seed: number,
  flattenBelow = -2, shadeBase = 0.86, shadeSlope = 0.3): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, w, h);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 4.3 + seed + v.y * 3.1) * 0.52
      + Math.cos(v.z * 5.1 + v.x * 2.7 + seed) * 0.34
      + Math.sin(v.y * 8.3 + v.z * 6.7) * 0.2
      + Math.cos(v.x * 11.9 - v.y * 8.1 + seed * 2) * 0.11;
    v.multiplyScalar(1 + n * amp);
    if (v.y < flattenBelow) v.y = flattenBelow + (v.y - flattenBelow) * 0.32;
    pos.setXYZ(i, v.x, v.y, v.z);
    const shade = Math.max(0.52, Math.min(1.3, shadeBase + v.y * shadeSlope + n * 0.2));
    colors[i * 3] = shade * 0.96; colors[i * 3 + 1] = shade; colors[i * 3 + 2] = shade * 0.94;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
const leafBlobGeo = displacedSphere(8, 4, 0.44, 1.7, -0.58, 1.0, 0.34); // Eden only; rockGeo keeps the old shading
const rockGeo = displacedSphere(6, 4, 0.34, 4.2, -0.42);
/**
 * Curved pointed petal/leaf blade: base at z=-1, tip at z=+1, cupped
 * across its width. 12 triangles against the old squashed sphere's 36,
 * and it reads as a petal from the side instead of a pink bead.
 * DoubleSide materials only.
 */
const petalGeo = (() => {
  const rows = 3;
  const pos: number[] = []; const uv: number[] = []; const idx: number[] = [];
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);                    // 0 base .. 1 tip
    const w = Math.sin(Math.PI * Math.pow(t, 0.72)) * 0.66;
    const z = -1 + t * 2;
    const lift = Math.sin(t * Math.PI) * 0.52 - t * t * 0.62;
    pos.push(-w, lift + 0.58, z, 0, lift, z, w, lift + 0.58, z);
    uv.push(0, t, 0.5, t, 1, t);
    if (i < rows - 1) {
      const a = i * 3;
      idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
})();
const centreGeo = new THREE.SphereGeometry(1, 5, 3);
const grassGeo = new THREE.ConeGeometry(0.026, 0.72, 4, 1, true).translate(0, 0.36, 0);
const discGeo = new THREE.CircleGeometry(1, 10);
/** Irregular-edged ground patch: jittered fan, so floor variation,
 *  mulch and trodden path underlay never read as perfect ellipses. */
const groundGeo = (() => {
  const seg = 11;
  const pos: number[] = [0, 0, 0]; const uv: number[] = [0.5, 0.5]; const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const rad = 1 + Math.sin(a * 3 + 1.3) * 0.13 + Math.cos(a * 5 + 0.6) * 0.09 + Math.sin(a * 8) * 0.05;
    pos.push(Math.cos(a) * rad, Math.sin(a) * rad, 0);
    uv.push(0.5 + Math.cos(a) * rad * 0.5, 0.5 + Math.sin(a) * rad * 0.5);
    if (i < seg) idx.push(0, i + 1, i + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
})();
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
/** Tapered cylinder, base at origin, tip (0.66 radius) at +Y=1. */
const taperedCylGeo = new THREE.CylinderGeometry(0.66, 1, 1, 5, 1, true).translate(0, 0.5, 0);
const thinCylGeo = new THREE.CylinderGeometry(0.55, 1, 1, 4, 1, true).translate(0, 0.5, 0);
/**
 * Fluted trunk segment: 10 radial segments, two height bands, a
 * basal flare and longitudinal fluting, so a trunk stops reading as a
 * smooth brown column. Used only for trunkSeg (trees, logs, root wall,
 * totem posts); branches/coral keep the cheap tapered cylinder.
 */
const trunkGeo = (() => {
  const g = new THREE.CylinderGeometry(0.8, 1.16, 1, 8, 2, true).translate(0, 0.5, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); const y = pos.getY(i); const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    // Rebuild 15: gentler flute/ellipse. The old 0.6x groove minimum
    // let the shell's straight partition columns show through the
    // root-wall cladding; a rounder, less grooved profile covers the
    // shell at a slimmer scale and stops perimeter trunks reading
    // as fat blobs.
    const flute = 1 + Math.sin(a * 5 + y * 3.4) * 0.09 + Math.cos(a * 8 - y * 4.2) * 0.045
      + Math.sin(y * 11 + a * 2) * 0.025;
    const tw = y * 0.9; // spiral grain: the silhouette twists as it rises
    const cx = x * flute * 1.06; const cz = z * flute * 0.94;
    pos.setXYZ(i, cx * Math.cos(tw) - cz * Math.sin(tw), y, cx * Math.sin(tw) + cz * Math.cos(tw));
  }
  g.computeVertexNormals();
  return g;
})();

/**
 * Arched frond: base at origin, extends +Z, folded along the centre rib,
 * width tapering to a point. 16 triangles, DoubleSide materials only.
 * Used for fern fronds, kelp blades, basal leaves and sepals.
 */
function makeFrondGeo(rows: number): THREE.BufferGeometry {
  const pos: number[] = []; const uv: number[] = []; const idx: number[] = [];
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const w = 0.155 * Math.sin(Math.PI * Math.pow(t, 0.72));
    const y = 0.5 * Math.sin(t * 2.3) - 0.42 * t * t;
    pos.push(-w, y, t, 0, y + 0.05, t, w, y, t);
    uv.push(0, t, 0.5, t, 1, t);
    if (i < rows - 1) {
      const a = i * 3;
      idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const frondGeo = makeFrondGeo(4); // Abyss kelp + Eden Low keep 12 tris
/** Ellipsoid blob from the shared unit sphere. */
function blob(mat: Mat, x: number, y: number, z: number, sx: number, sy: number, sz: number): THREE.Mesh {
  return mesh(unitSphere, mat, x, y, z, sx, sy, sz);
}

/** Flat ellipse lying on the floor (pond, puddle...). */
function groundEllipse(mat: Mat, x: number, y: number, z: number, rx: number, rz: number, rot = 0): THREE.Mesh {
  const m = mesh(discGeo, mat, x, y, z, rx, rz, 1);
  m.rotation.set(-Math.PI / 2, 0, rot);
  m.castShadow = false;
  return m;
}

interface Spot { x: number; y: number; z: number; s: number; c: number }

/* ==================================================================== */
/* EDEN — terraced ecological garden                                    */
/* ==================================================================== */

// Mature bloom colours — ochre, slate, cream, mauve-grey, clay, sage.
// No pink: the rebuild-8 dusty-rose drifts read as toy flowers.
// Rebuild 22: ochre/slate/ivory/plum-grey/clay/teal at garden value —
// no saturated toy primaries anywhere in the planting.
const FLOWER_COLORS = [0xa8733c, 0x5a7186, 0xd8c8a4, 0x77617e, 0x9c5a44, 0x4e7a6c];
// Pale tints: the leaf texture now carries the colour; dark tints
// multiplied it down to near-black clay in rebuild 5.
// Deep multi-hue tints multiply the alpha leaf-cluster texture: shadow
// blue-green, mid sage, sunlit yellow-green and a few warm crowns.
// Rebuild 18: instance tint MULTIPLIES the leaf-cluster texture, so
// mid-green tints over a mid-green texture squared down to near-black
// cards. Tints are now pale sage variations (hue/value jitter only);
// the texture layers below carry the actual leaf colour, and the
// shade layer stays one clear step darker for canopy depth.
const LEAF_TINTS = [0xd2e4a8, 0xaed29a, 0xe4e8ae, 0x9fc698, 0xd6da9c, 0xb6d4a6, 0xc2dc9e]; // rebuild 30: one step deeper
const LEAF_SHADE = [0x7fa184, 0x6f9478, 0x89a68a, 0x76967c]; // blue-green under-layer, one clear step down
const FERN_TINTS = [0xd4e2ac, 0xb8d096, 0xe0e6b6, 0xa4c48e];

export function buildEdenSet(mats: MaterialSet, accent: number, quality: string): ChapterSet {
  const group = new THREE.Group();
  const colliders: Collider[] = [];
  const animated: AnimatedItem[] = [];
  const r = makeRng(0xEDE11);
  const q = quality === 'low' ? 0.3 : quality === 'medium' ? 0.75 : 1;
  const low = quality === 'low';

  // Rebuild 22 (Eden audit, kho 50): mature garden, not a toy set.
  // Puzzle flora are smaller nodding biological blooms — narrow
  // veined petals (procedural vein map), deep desaturated sequence
  // hues (plum, not pink), recessed amber heart, thin stamens and a
  // faint warm bioluminescent halo instead of a saturated rosette
  // on an octagon. Open deck is cleaned: far fewer, smaller, near-
  // deck-value patches, no wet mud streaks on paths, litter/damp/
  // glow-strip scatter cut hard so lanes and beds read clean.
  // Walls gain real depth: layered relief panels at varied offsets,
  // ledges, pilasters on side/perimeter walls, moss-footed panel
  // map, double-depth window tree lines. Canopy core shrinks and
  // blades multiply/narrow/lengthen with wider value range; lobes
  // and shrubs gain a fourth offset fringe cluster (flattened,
  // non-uniform) so no crown reads as one green block. Consoles
  // lose the rectangular silhouette: uneven back louvres, offset
  // canopy slats, angled glass fins, top braces, smaller plinth.
  // A landmark mother tree grows through the central root wall
  // (partition collider already covers it; limbs/canopy above head
  // height over both wings) as Eden's focal point. Console/tree/
  // bed spots, colliders, interactables, puzzle sequence, API and
  // the whole Abyss set are untouched.
  // Rebuild 21 (Eden audit): rebuild 20 overshot dark — open-deck
  // patches up to 4.6m across, triple-multiplied (soil map x ground
  // material x dark tint) into oil stains, and the canopy sat too
  // dark. Patches shrink ~45% and drop in count, deck/ground/puddle
  // tints move near the deck value, the deck itself gains an even
  // damp sheen, and canopy fill rises (ambient, emissive, paler
  // shade tints, brighter blade tips/fringe, lifted leaf map).
  // Gameplay, layout, colliders, lights count and Abyss unchanged.
  // Rebuild 20 (Eden audit): canopy is card-free but was sparse on
  // skinny wood over a pale patchy floor, with detached path slabs
  // and a black-box right planter. Leaf clusters gain blades and a
  // fuller core, lobe/shrub/root-wall masses scale up in overlapping
  // layers (sign sightlines untouched), trunks/forks/branches/roots
  // thicken ~20%, the deck drops to deep damp green-charcoal with
  // quieter moss/puddle variation, paths become a continuous worn
  // ribbon (underlay + near-flush plates + unbroken edging), and
  // planters gain mature stone/metal banding, straps and caps with
  // equalised face tints. Skylight warms against a greener fill and
  // puzzle blooms saturate/enlarge. Same collectors, lights,
  // layout, colliders and Abyss — no new draw calls.
  // Rebuild 19 (Eden audit, khó 50): alpha-card canopy is DELETED.
  // Every canopy/shrub/root-wall cluster is now one volumetric
  // instanced geometry — a displaced leaf-textured core wrapped in
  // 26 real 3D ridge-folded leaf blades at offset shell radii,
  // swept tangentially at independent angles, dark under-layer to
  // sunlit fringe — so close range shows leaf depth/parallax and an
  // irregular silhouette, never a printed plane. Lobe/shrub cluster
  // counts drop to pay for the richer geometry (same single canopy
  // draw call, comparable triangles). The tile-grid deck, continuous
  // path rails/glow centreline, straight soil ridges, rectangular
  // moss aprons and solid console slab/canopy are likewise deleted:
  // seam-free damp mineral deck with moss/wet/litter patches and
  // puddle sheen, worn twin-track path plates with broken edging,
  // terraces/planters with segmented coping, piers, damp moss fronts
  // and humus soil (mounds, fallen leaves, pebbles), consoles built
  // from slats/braces/collars. Layout, colliders, interactable ids
  // and positions, puzzle sequence and Abyss are unchanged; every
  // new detail rides an existing collector (no new draw calls).
  // Rebuild 17 (Eden audit): the shell root wall is now built properly
  // in environment.ts (irregular S-curve stems, taper, cross-roots),
  // so this set NO LONGER clads it — the double striped colonnade is
  // gone; Eden only hangs foliage/moss against the shell roots.
  // Canopy cards are smaller, offset, UV-shifted clusters with ragged
  // alpha fringe and per-card tint/scale jitter; deck is lifted with
  // plate joints/inlay; wall panels, planters and console frames drop
  // the pale cream/sage for graphite-sage metal and deep concrete;
  // puzzle blooms are larger and more saturated with a bright heart.
  // Layout, colliders, puzzle/multiplayer positions unchanged.
  // Rebuild 15 (Eden audit): root-wall cladding rebuilt onto the
  // shell partition columns themselves (exact axis, thicker, dark
  // grey-brown, tapered, leaning tips in vertical canopy, eye-level
  // limbs) so the bare straight shell colonnade no longer shows;
  // puzzle blooms deepened with a readable centre/stamen heart and
  // real stem leaves. Layout/colliders/draw calls unchanged.
  // Rebuild 14 (Eden audit): dark desaturated tapered trunks with low
  // limbs + buttress roots, multi-axis layered canopy cards with a
  // dense core, local blue-grey concrete wall panels over the shell
  // rock, dim warm-sage seams, soft two-ended god-rays and larger
  // deep-toned puzzle blooms. Layout/colliders unchanged; +1 draw
  // (merged wall panels), everything else reuses existing collectors.
  // Rebuild 13 (Eden overhaul): alpha-card canopy instead of green blob
  // spheres, facility deck + large joined path plates instead of mud
  // patchwork / stepping-stone rubble, sci-fi metal/concrete terraces
  // with light seams, metal/glass console frames (no timber totems),
  // ordered puzzle planters and controlled skylight god-rays. Layout,
  // colliders, interactable/puzzle positions and Abyss are unchanged.
  //
  // Volumetric leaf cluster (rebuild 19): a displaced, leaf-textured
  // core (dark heart, so gaps between blades read as shadowed inner
  // foliage) wrapped in 26 ridge-folded 3D leaf blades. Blades sit
  // on three shell radii (inner shade / mid / protruding fringe),
  // sweep tangentially instead of spiking radially, and each carries
  // its own size, width, droop and value (dark underside -> sunlit
  // top, a few senescent warm blades). One instanced geometry for
  // every canopy/shrub/window/root-wall cluster; ~140 triangles
  // against the old 7-plane card's 56, paid for by pushing 3
  // clusters per lobe instead of 7 cards.
  // Rebuild 24 (Eden audit, kho 50): the volumetric blade cluster
  // still read as a solid green blob — 40 fat procedural blades over
  // a 0.6-radius core merge into one mottled mass at gameplay range,
  // no individual leaf ever resolves. The cluster is now built from
  // REAL scanned foliage: bent alpha cards sampling the CC0 leaf-
  // spray atlas (eden-assets.ts: jacaranda bipinnate fronds, pachira
  // palmate cluster, island-tree broad leaves), sprayed tangentially
  // on three shell radii — dark inner layer, mid body, protruding
  // fringe — around a small dark heart (UV pinned to one opaque leaf
  // texel, so gaps read as shadowed inner foliage, never a printed
  // ball and never see-through hollow). Alpha-cut leaflets give the
  // ragged silhouette and per-leaf detail the blob never had; cards
  // are bent + V-folded and independently angled so no two share a
  // plane. Same single canopy collector/material (wind sway kept),
  // ~28 cards x 12 tris + heart at High.
  // Rebuild 27 (Eden audit, kho 50): rebuild-26 shot still showed a
  // vast empty grey deck, murk blank right wall, skinny dark trunks,
  // sparse silhouette canopy and a blank grey console screen. Fixes
  // ride existing collectors (zero new draw calls, Low keep-fractions
  // untouched): ordered moss/soil ground-cover carpets with fern/
  // grass/flower drifts flank the paths, path kerbs gain recessed
  // warm edge lights, bays/window walls gain denser living-wall/ivy/
  // mid tree-line depth plus a foliage cornice, trunks/forks/roots/
  // branches thicken ~35% with warmer bark, canopy coverage grows
  // via larger cards + bigger heart + lower alphaTest (eden-assets),
  // god-rays/pollen/ambient warm up, puzzle blooms enlarge/saturate,
  // and a botanical telemetry overlay covers the decorative console
  // screens. Layout, colliders, puzzle and Abyss unchanged.
  // Rebuild 26 (Eden audit, kho 50): near canopy still read sparse —
  // small sprays on a wide shell around a tiny heart left see-through
  // gaps at gameplay range. Density now comes from COVERAGE, not
  // count: fewer but ~22% longer / ~18% wider cards pulled onto a
  // tighter shell around a ~30% larger dark heart, so clusters close
  // up into a continuous leaf mass with a ragged fringe. Cluster
  // triangles DROP (24 cards + 5x3 heart vs 26 + 6x4); Low keeps its
  // 10-card cluster and every keep-fraction untouched.
  // Rebuild 27 perf pass: Eden High measured 369 dc / 661,957 tris
  // (0.21: 576k) — the 196-tri cluster x ~1,431 instances alone was
  // ~280k. Cluster drops to 122 tris at High (16 cards: inner shade
  // layer flat 2-row, body/fringe bent 3-row, 5x2 heart) with cards
  // ~22% longer / ~18% wider anchored deeper so tip reach and the
  // clearance radius are unchanged; heart scales up to fill gaps.
  // Medium 164 -> 110. Low cluster is byte-identical (10 flat cards
  // + 5x3 heart = 60 tris, same sizes).
  // Rebuild 30 (Eden audit, kho 50): contrast pass, no new draws.
  // God-ray wash cut ~45% and cones narrowed, ambient becomes a
  // hemisphere (warm sky / deep-green ground) so shade models
  // instead of flattening olive; skylight keys fall off harder.
  // Leaf/fern/bark tints deepen one step and card values clamp
  // tighter (fringe stops blowing pale, heart reads as shadow).
  // Path foot-worn ellipses shrink/darken/split so plates stop
  // showing pale blobs; deck deepens with a damp sheen step;
  // grass cones widen from needles to blades (4/tuft); puzzle
  // blooms grow ~12% with brighter hearts/halo/markers; FLORA
  // canvas gains vignette+scanlines and the screen pulse dims
  // so panes sit in their housings. Layout/colliders/puzzle/API
  // and Abyss unchanged; alphaTest crisps in eden-assets.ts.
  // Rebuild 29 (Eden audit, kho 50): floor/path order, FLORA
  // billboard and canopy/light contrast. Telemetry becomes a
  // recessed triptych in a deep planted housing (merged UV-subrect
  // panes, same single screen draw); path plates gain flush
  // drainage grates, alternating tread pads, wet edges and joint
  // grooves; carpets gain stone edging/fringe and three non-Low
  // void carpets; planting vetoes widen (path/console/trunk);
  // lobes/cluster values go more eccentric/contrasty and god-rays
  // soften into leaf-broken shafts. Layout, colliders, puzzle,
  // API and Abyss unchanged; all detail rides existing collectors.
  const leafClusterGeo = ((): THREE.BufferGeometry => {
    const lr = makeRng(0x24EDE);
    // Atlas rects [u0, v0, u1, v1] (leaf-spray.webp, flipY UVs):
    // A/B jacaranda fronds, C pachira cluster, D/E/F broad leaves.
    const RECTS: Array<[number, number, number, number]> = [
      [0.008, 0.546, 0.992, 0.996], [0.008, 0.198, 0.633, 0.533],
      [0.641, 0.152, 0.992, 0.533], [0.008, 0.008, 0.301, 0.137],
      [0.318, 0.008, 0.611, 0.137], [0.629, 0.008, 0.922, 0.137],
    ];
    const heart = displacedSphere(5, low ? 3 : 2, 0.34, 1.7, -0.72, 0.8, 0.3);
    { // pin heart UVs to one dark opaque leaf texel + crush its value
      const uv = heart.attributes.uv; const col = heart.attributes.color;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, 0.78, 0.34);
        col.setXYZ(i, col.getX(i) * 0.2, col.getY(i) * 0.27, col.getZ(i) * 0.2); // rebuild 30: heart = shadow
      }
    }
    const parts: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [{
      geo: heart,
      m: low ? m4(0, -0.04, 0, 0.3, 0.7, 0.12, 0.69, 0.6, 0.69)
        : m4(0, -0.04, 0, 0.3, 0.7, 0.12, 0.82, 0.68, 0.82),
    }];
    // Bent alpha card: base at origin, tip at +Z (length 1), width 1
    // across X, arch + tip droop in Y, shallow V-fold. Vertex colour
    // grades dark base -> lit tip; UVs address one atlas rect (the
    // frond/leaf runs base->tip along +Z, so u is across, v along).
    const cardGeo = (rect: [number, number, number, number], val: number,
      warm: boolean, flip: boolean, rows: number): THREE.BufferGeometry => {
      const pos: number[] = []; const uv: number[] = []; const col: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i < rows; i++) {
        const t = i / (rows - 1);
        const arch = Math.sin(t * Math.PI * 0.82) * 0.16 - t * t * 0.3;
        for (const sx of [-0.5, 0, 0.5]) {
          pos.push(sx, arch + Math.abs(sx) * 0.22, t);
          const u = flip ? rect[2] - (sx + 0.5) * (rect[2] - rect[0])
            : rect[0] + (sx + 0.5) * (rect[2] - rect[0]);
          // Atlas sprays run stem-left -> tip-right, so the card's
          // length axis reads u and its width reads v.
          uv.push(rect[0] + t * (rect[2] - rect[0]),
            rect[1] + (flip ? 0.5 - sx : sx + 0.5) * (rect[3] - rect[1]));
          void u;
          const v = val * (0.68 + t * 0.5);
          col.push(warm ? v * 1.1 : v * 0.94, v, warm ? v * 0.68 : v * 0.84);
        }
        if (i < rows - 1) {
          const a = i * 3;
          idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const COUNT = quality === 'low' ? 10 : quality === 'medium' ? 14 : 16; // rebuild 27 perf: coverage, not count
    for (let i = 0; i < COUNT; i++) {
      const t = i / (COUNT - 1);
      const yy = 1 - t * 2;
      const ring = Math.sqrt(Math.max(0, 1 - yy * yy));
      const theta = i * 2.39996 + rr(lr, -0.5, 0.5);
      const dir = V3(Math.cos(theta) * ring, yy + rr(lr, -0.18, 0.18),
        Math.sin(theta) * ring).normalize();
      const layer = i % 5; // 0 inner shade, 1-3 body, 4 fringe
      const shell = layer === 0 ? rr(lr, 0.08, 0.26)
        : layer === 4 ? rr(lr, 0.52, 0.68) : rr(lr, 0.28, 0.54);
      const pos = dir.clone().multiplyScalar(shell);
      pos.y *= 0.8;
      const arb = Math.abs(dir.y) > 0.82 ? V3(1, 0, 0) : V3(0, 1, 0);
      const tangent = new THREE.Vector3().crossVectors(dir, arb).normalize()
        .applyAxisAngle(dir, lr() * Math.PI * 2);
      const sweep = dir.clone().multiplyScalar(layer === 4 ? 0.85 : 0.55)
        .add(tangent.multiplyScalar(rr(lr, 0.45, 0.9)))
        .add(V3(0, rr(lr, -0.16, 0.2), 0)).normalize();
      const face = dir.clone().add(sweep.clone().multiplyScalar(-dir.dot(sweep))).normalize();
      const side = new THREE.Vector3().crossVectors(face, sweep).normalize();
      // Card kind: fronds carry the mass, pachira breaks the texture
      // rhythm, broad leaves spike the fringe silhouette.
      const kind = layer === 4 && lr() < 0.55 ? 3 + Math.floor(lr() * 3)
        : lr() < 0.62 ? Math.floor(lr() * 2) : 2;
      // Non-Low cards grow ~22% long / ~18% wide to pay for the cut
      // count (canopy read dense but spindly); Low sizes unchanged.
      const grow = low ? 1 : 1.22;
      const len = (kind < 2 ? rr(lr, 1.3, 1.74)
        : kind === 2 ? rr(lr, 0.9, 1.2) : rr(lr, 0.78, 1.08)) * grow;
      const wid = (kind < 2 ? len * rr(lr, 0.66, 0.8)
        : kind === 2 ? len * rr(lr, 1.05, 1.24) : len * rr(lr, 0.54, 0.66))
        * (low ? 1 : 1.18 / 1.22);
      const val = Math.max(0.36, Math.min(1.5,
        0.76 + dir.y * 0.38 + (shell - 0.4) * 0.85 + rr(lr, -0.15, 0.15))); // rebuild 30
      const m = new THREE.Matrix4().makeBasis(
        side.multiplyScalar(wid), face.multiplyScalar(len), sweep.multiplyScalar(len));
      // Anchor the card base inside the heart so sprays grow out of
      // the mass instead of floating at shell radius. Bigger non-Low
      // cards anchor deeper (0.44 vs 0.32) so tip reach — and the
      // canopy clearance radius — stays where rebuild 27 put it.
      m.setPosition(pos.add(sweep.clone().multiplyScalar(-len * (low ? 0.32 : 0.44))));
      // Inner shade cards are buried in the mass: flat 2-row cards
      // there, bent 3-row only on the visible body/fringe.
      const rows = low || layer === 0 ? 2 : 3;
      parts.push({ geo: cardGeo(RECTS[kind], val, lr() < 0.07, lr() < 0.5, rows), m });
    }
    return mergeGeos(parts);
  })();
  // Botanical telemetry canvas, laid out as a triptych so the
  // decorative bank can show three recessed panes (chart / FLORA /
  // gauge) from UV sub-rects of one texture, and the side wing a
  // portrait crop of the centre. Baked inner borders + a diagonal
  // glass band keep it seated in its housing, never a poster.
  const screenTex = ((): THREE.Texture => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 576;
    const x = c.getContext('2d')!;
    const bg = x.createLinearGradient(0, 0, 0, 576);
    bg.addColorStop(0, '#122c20'); bg.addColorStop(0.55, '#0d231a'); bg.addColorStop(1, '#081a12'); // rebuild 30
    x.fillStyle = bg; x.fillRect(0, 0, 1024, 576);
    x.strokeStyle = 'rgba(140,220,165,.13)'; x.lineWidth = 1;
    for (let gx = 0; gx <= 1024; gx += 64) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, 576); x.stroke(); }
    for (let gy = 0; gy <= 576; gy += 64) { x.beginPath(); x.moveTo(0, gy); x.lineTo(1024, gy); x.stroke(); }
    const chart = (ox: number, oy: number, w: number, seed: number): void => {
      x.strokeStyle = '#86c493'; x.lineWidth = 5; x.beginPath();
      for (let i = 0; i <= 48; i++) {
        const px = ox + (i / 48) * w;
        const py = oy - Math.sin(i * 0.42 + seed) * 52 - Math.sin(i * 0.13 + seed * 2) * 38;
        if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.stroke();
      x.strokeStyle = '#c8a86e'; x.lineWidth = 3.4; x.beginPath();
      for (let i = 0; i <= 48; i++) {
        const px = ox + (i / 48) * w;
        const py = oy + 44 - Math.cos(i * 0.3 + seed) * 28 - i * 0.9;
        if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.stroke();
    };
    const bars = (ox: number, oy: number, n: number, seed: number): void => {
      for (let i = 0; i < n; i++) {
        const h = 22 + ((i * 53 + seed * 29) % 74);
        x.fillStyle = i % 2 ? 'rgba(143,212,154,.8)' : 'rgba(216,184,120,.8)';
        x.fillRect(ox + i * 46, oy - h, 30, h);
      }
    };
    // Left pane: canopy chart.
    x.fillStyle = '#cfe8c2'; x.font = '700 34px monospace';
    x.fillText('CANOPY', 36, 62);
    x.font = '700 27px monospace'; x.fillStyle = 'rgba(159,216,168,.92)';
    x.fillText('LUX 12.4k', 36, 106);
    chart(36, 300, 292, 0.7);
    bars(36, 520, 6, 3);
    // Centre pane: FLORA identity + sequence state (the readable core).
    x.fillStyle = '#eef6da'; x.font = '700 40px monospace';
    x.fillText('EDEN', 392, 78);
    x.fillText('// FLORA', 392, 126);
    x.font = '700 30px monospace'; x.fillStyle = 'rgba(226,242,210,.95)';
    x.fillText('HUM 81%', 392, 190);
    x.fillText('SEQ READY', 392, 236);
    x.strokeStyle = '#9fd8a8'; x.lineWidth = 5;
    x.beginPath(); x.moveTo(468, 392);
    x.quadraticCurveTo(452, 292, 548, 256);
    x.quadraticCurveTo(566, 364, 468, 392); x.stroke();
    x.beginPath(); x.moveTo(468, 392); x.quadraticCurveTo(506, 330, 540, 268); x.stroke();
    bars(392, 530, 5, 7);
    // Right pane: soil gauge + gas rows.
    x.strokeStyle = '#d8b878'; x.lineWidth = 13;
    x.beginPath(); x.arc(812, 150, 76, -0.6, 3.9); x.stroke();
    x.strokeStyle = 'rgba(216,184,120,.32)'; x.lineWidth = 6;
    x.beginPath(); x.arc(812, 150, 76, 3.9, 5.7); x.stroke();
    x.fillStyle = '#f0e6c8'; x.font = '700 46px monospace';
    x.fillText('81%', 762, 166);
    x.font = '700 29px monospace'; x.fillStyle = 'rgba(226,242,210,.94)';
    x.fillText('SOIL 64%', 692, 300);
    x.fillText('CO2  812', 692, 350);
    x.fillText('FLOW OK', 692, 400);
    chart(692, 492, 292, 2.9);
    // Per-pane inner shadow borders (match the UV sub-rects below).
    x.strokeStyle = 'rgba(4,14,10,.85)'; x.lineWidth = 14;
    for (const [bx, bw] of [[8, 352], [376, 272], [664, 352]] as Array<[number, number]>) {
      x.strokeRect(bx, 8, bw, 560);
    }
    // Diagonal glass sheen baked across the whole bank.
    const sheen = x.createLinearGradient(0, 576, 1024, 0);
    sheen.addColorStop(0.32, 'rgba(220,240,210,0)');
    sheen.addColorStop(0.47, 'rgba(220,240,210,.10)');
    sheen.addColorStop(0.58, 'rgba(220,240,210,0)');
    x.fillStyle = sheen; x.fillRect(0, 0, 1024, 576);
    // Rebuild 30: vignette + scanlines seat the panes in glass —
    // a flat bright rectangle was the billboard read.
    const vig = x.createRadialGradient(512, 288, 240, 512, 288, 720);
    vig.addColorStop(0, 'rgba(2,10,6,0)'); vig.addColorStop(1, 'rgba(2,10,6,.46)');
    x.fillStyle = vig; x.fillRect(0, 0, 1024, 576);
    x.fillStyle = 'rgba(0,0,0,.07)';
    for (let sy = 0; sy < 576; sy += 4) x.fillRect(0, sy, 1024, 1);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  })();

  // Textured materials; instance tints multiply the maps. Bark carries
  // bump + roughness variation from the same fissured plate map.
  const barkTex = barkTexture();
  // Dark, desaturated grey-brown bark with deep fissure bump: trunks
  // sit in shade against the daylight canopy, never pale tan columns.
  // Grey-sage bark at low bump: the old warm tan tint + 0.34 bump
  // turned every trunk into a black-brown striped column.
  // Rebuild 18: material colour lifted across Eden — map x material
  // colour x instance tint were triple-multiplying every surface
  // toward black. Material colour is now near-neutral pale; instance
  // tints carry the per-part variation.
  const bark = new THREE.MeshStandardMaterial({
    map: barkTex, bumpMap: barkTex, bumpScale: 0.13, roughnessMap: barkTex,
    color: 0xe8dec4, roughness: 0.98, metalness: 0, // rebuild 30: bark stops washing pale
  });
  const barkDark = new THREE.MeshStandardMaterial({
    map: barkTex, bumpMap: barkTex, bumpScale: 0.11, roughnessMap: barkTex,
    color: 0xc9c9a6, roughness: 0.98, metalness: 0,
  });
  const canopyMat = windify(new THREE.MeshStandardMaterial({
    // Rebuild 24: alpha-cut scanned leaf sprays (atlas swaps in via
    // eden-assets; the procedural leaf map is only the pre-load
    // fallback and is opaque, so alphaTest is inert until then).
    // Vertex colour grades inner shade -> sunlit fringe, instance
    // tint hues the cluster; a whisper of green emissive lifts the
    // shadow side only.
    map: leafTexture(), alphaTest: 0.45, vertexColors: true,
    side: THREE.DoubleSide, roughness: 0.95, metalness: 0, color: 0xe2ecc6,
    emissive: 0x1e3410, emissiveIntensity: 0.045, // rebuild 30: shade stays shade
  }), 0.035);
  const soilTex = soilTexture();
  // Wet soil/moss discs: damp sheen, clear-edged beds only.
  // Rebuild 21: colour near-neutral pale — soil map x 0x8fa184 x dark
  // instance tint triple-multiplied patches into oil stains. Tints
  // now carry the value; lower roughness = even damp sheen.
  const groundMat = new THREE.MeshStandardMaterial({
    map: soilTex, bumpMap: soilTex, bumpScale: 0.012, color: 0xc4ceb4,
    roughness: 0.8, metalness: 0, envMapIntensity: 0.22,
  });
  const soilSolidMat = new THREE.MeshStandardMaterial({
    map: soilTex, bumpMap: soilTex, bumpScale: 0.03, color: 0xdcd2ba,
    roughness: 0.86, metalness: 0.02, envMapIntensity: 0.3,
  });
  const rockTex = rockTexture('#6d7268');
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, bumpMap: rockTex, bumpScale: 0.08, color: 0xe2e6d8, roughness: 0.88, vertexColors: true });
  // Terrace/path architecture: weathered moss-stained stone with a
  // damp sheen. Seam-free map (rebuild 19) so long planter walls and
  // path plates carry no tile/formwork grid; instance tints separate
  // wall/plate tones.
  const stoneTex = weatheredStoneTexture('#4d5a50');
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex, bumpMap: stoneTex, bumpScale: 0.035, color: 0xe9edde,
    roughness: 0.74, metalness: 0.03, envMapIntensity: 0.28,
  });
  const steelTex = paintedSteelTexture();
  const frameMat = new THREE.MeshStandardMaterial({
    map: steelTex, bumpMap: steelTex, bumpScale: 0.01, color: 0x9aa79c,
    roughness: 0.46, metalness: 0.72, envMapIntensity: 0.85,
  });
  const mossTex = organicTexture();
  const mossMat = new THREE.MeshStandardMaterial({ map: mossTex, color: 0x7e9a72, roughness: 0.97 });
  const fernTex = fernTexture();
  const fernMat = windify(new THREE.MeshStandardMaterial({
    map: fernTex, alphaTest: 0.38, roughness: 0.96, side: THREE.DoubleSide,
    emissive: 0x1e3816, emissiveIntensity: 0.06, // rebuild 30
  }), 0.03);
  // Rebuild 23: CC0 Poly Haven PBR (eden-assets.ts) swaps over the
  // procedural maps above once loaded — bark, forest-floor soil,
  // moss concrete, moss rock, scanned fern frond. Same materials,
  // same collectors, zero new draw calls; tints lifted above so
  // photo map x colour x instance tint does not triple-darken.
  applyEdenPbr(bark, 'bark', 2, 1.5, 1.0);
  applyEdenPbr(barkDark, 'bark', 2, 1.5, 0.9);
  applyEdenPbr(groundMat, 'soil', 2, 2, 0.7);
  applyEdenPbr(soilSolidMat, 'soil', 3, 1.5, 0.8);
  applyEdenPbr(rockMat, 'rock', 1.5, 1.5, 0.9);
  applyEdenPbr(stoneMat, 'concrete', 1.5, 1, 0.75);
  applyEdenFern(fernMat);
  applyEdenLeafSpray(canopyMat);
  // Rebuild 27 perf: Eden-only coarser frond/rock geometry at
  // Medium/High (frond 12 -> 8 tris x ~3,074 instances, rock 36 ->
  // 24 x ~340). Abyss keeps the shared module geometry; Low keeps
  // both originals so its triangle count is unchanged.
  const edenFrondGeo = low ? frondGeo : makeFrondGeo(3);
  const edenRockGeo = low ? rockGeo : displacedSphere(6, 3, 0.34, 4.2, -0.42);
  const grassMat = windify(std(0xffffff, 0.97, 0, 0x1a2e12, 0.04), 0.04);
  // Veined petal map: pale throat at the base, central + side veins,
  // speckled throat and shaded edges, so a petal reads as grown
  // tissue at close range instead of a flat coloured blade. UV v=0
  // is the petal base (canvas bottom under flipY).
  const petalTex = ((): THREE.Texture => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const x = c.getContext('2d')!;
    const grad = x.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0, '#cbb99e'); grad.addColorStop(0.32, '#e8dfd2');
    grad.addColorStop(1, '#f4f0e8');
    x.fillStyle = grad; x.fillRect(0, 0, 128, 128);
    const edge = x.createLinearGradient(0, 0, 128, 0);
    edge.addColorStop(0, 'rgba(70,58,48,.42)'); edge.addColorStop(0.28, 'rgba(70,58,48,0)');
    edge.addColorStop(0.72, 'rgba(70,58,48,0)'); edge.addColorStop(1, 'rgba(70,58,48,.42)');
    x.fillStyle = edge; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = 'rgba(84,66,54,.5)'; x.lineWidth = 2.4;
    x.beginPath(); x.moveTo(64, 128); x.quadraticCurveTo(61, 64, 64, 4); x.stroke();
    x.lineWidth = 1.1; x.strokeStyle = 'rgba(84,66,54,.32)';
    for (let i = 0; i < 7; i++) {
      const y0 = 116 - i * 15;
      for (const sd of [-1, 1]) {
        x.beginPath(); x.moveTo(64, y0);
        x.quadraticCurveTo(64 + sd * 26, y0 - 12, 64 + sd * (44 - i * 3), y0 - 30);
        x.stroke();
      }
    }
    const pr = makeRng(0x9E7A1);
    x.fillStyle = 'rgba(96,72,52,.4)';
    for (let i = 0; i < 90; i++) {
      const yy = 128 - Math.pow(pr(), 1.8) * 52;
      x.fillRect(64 + (pr() * 2 - 1) * (10 + (128 - yy) * 0.5), yy, 1.6, 1.6);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  })();
  const petalMat = windify(new THREE.MeshStandardMaterial({
    map: petalTex, color: 0xffffff, roughness: 0.82, side: THREE.DoubleSide,
    emissive: 0x20140e, emissiveIntensity: 0.05, // rebuild 30: blooms lift in shade
  }), 0.024);
  const centreMat = glowMat(0x8a6a42, 0.12);
  const stemMat = std(0x435f42, 0.95, 0);
  const berryMat = glowMat(0xb08a52, 0.16);
  const shelfMat = std(0xffffff, 0.9, 0);
  void accent; // Eden glow is warm amber/sage, never the mint accent
  const waterMat = phys(0x1c4a54, 0.86, 0.06, 0x08262c, 0.14);
  const fallMat = phys(0x93b4ba, 0.26, 0.06, 0x22444c, 0.16);
  const glassMat = phys(0xc4d4c2, 0.1, 0.05);
  glassMat.envMapIntensity = 1.25; // skylight/bay glass catches the env
  const mistMat = basic(0xcfdcc8, 0.008);
  const foamMat = basic(0xc8d4c8, 0.12);
  // Light seams + puzzle centres: unlit instance-coloured, kept below
  // bloom by muted instance colours (controlled glow, no white burn).
  const glowStripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const puzzleCentreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.DoubleSide });

  // Global collectors — one draw call each at flush time (unchanged set).
  const groundDisc = new Collector();
  const stoneSolid = new Collector();
  const soilSolid = new Collector();
  const frame = new Collector();
  const rocks = new Collector();
  const canopy = new Collector();
  const trunkSeg = new Collector();
  const branchSeg = new Collector();
  const mossStrand = new Collector();
  const heroPetal = new Collector();
  const heroCentre = new Collector();
  const heroLeaf = new Collector();
  const heroStem = new Collector();
  const vineLeaf = new Collector();
  const buds = new Collector();
  const basketChain = new Collector();
  const basketBowl = new Collector();
  const shelfFungi = new Collector();
  const berries = new Collector();
  const foam = new Collector();
  const glowStrip = new Collector();
  // Screen panes merge into ONE mesh (same draw as the old instanced
  // plane) so each pane can crop its own region of the triptych.
  const screenGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  const pushScreen = (m: THREE.Matrix4, u0: number, u1: number): void => {
    const g = new THREE.PlaneGeometry(1, 1);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), 0.03 + uv.getY(i) * 0.94);
    }
    screenGeos.push({ geo: g, m });
  };
  const puzzleCentre = new Collector();
  if (low) {
    // Low LOD density: foliage/scatter collectors thin out; stone,
    // frame, trunk and puzzle collectors keep every instance.
    canopy.keep = 0.55; heroPetal.keep = 0.6; heroLeaf.keep = 0.6;
    vineLeaf.keep = 0.5; buds.keep = 0.5; berries.keep = 0.5;
    mossStrand.keep = 0.5; shelfFungi.keep = 0.6; branchSeg.keep = 0.7;
    groundDisc.keep = 0.7;
  }
  const puzzleGlowPts: THREE.Vector3[] = []; // subtle bioluminescent halos
  const skyGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  const sheenGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];

  const pushRock = (x: number, y: number, z: number, sx: number, sy: number, sz: number, wet: boolean): void => {
    // One deliberate wet boulder per call — no rubble companion rocks.
    rocks.push(m4(x, y, z, rr(r, -0.24, 0.24), r() * 3, rr(r, -0.24, 0.24), sx, sy, sz),
      wet ? 0x7e8c80 : [0x9aa294, 0x8b9284, 0xa6aa9a][Math.floor(r() * 3)]);
  };
  const groundPatch = (x: number, y: number, z: number, rx: number, rz: number, color: number, rot = 0): void => {
    groundDisc.push(m4(x, y, z, -Math.PI / 2, 0, rot, rx, rz, 1), color);
  };

  /* ---- rebuild 19 surface detail helpers (existing collectors) --- */
  // Separate RNG so new scatter never reshuffles the planted layout.
  const detailR = makeRng(0x19DE7);
  const LITTER = [0x8a6c42, 0x6f5638, 0x9a7c4e, 0x626e42, 0x7a5a3e, 0xa8905e];
  /** Fallen leaves lying flat (petal geometry, autumn/olive tints). */
  const fallenLeaves = (cx: number, cy: number, cz: number,
    hw: number, hd: number, count: number): void => {
    for (let i = 0; i < count; i++) {
      heroPetal.push(m4(
        cx + (detailR() * 2 - 1) * hw, cy + detailR() * 0.014,
        cz + (detailR() * 2 - 1) * hd,
        rr(detailR, -0.22, 0.22), detailR() * Math.PI * 2, rr(detailR, -0.22, 0.22),
        rr(detailR, 0.032, 0.055), 0.012, rr(detailR, 0.055, 0.085)),
      LITTER[Math.floor(detailR() * LITTER.length)]);
    }
  };
  /**
   * Humus bed top: overlapping irregular mounds (wet dark / moss /
   * litter-brown), fallen leaves and half-buried pebbles. Replaces
   * the straight tilled ridges that made every planter floor read
   * as a ruled strip. `cy` is the soil top; planting bases unchanged.
   */
  const soilDetail = (cx: number, cy: number, cz: number,
    hw: number, hd: number, mounds: number): void => {
    const moundTints = [0x6a5f4c, 0x707a58, 0x7a6f5c, 0x647258, 0x83745c];
    for (let i = 0; i < mounds; i++) {
      const rx = Math.min(rr(detailR, 0.16, 0.36), Math.max(0.2, Math.min(hw, hd) * 1.5));
      groundPatch(
        cx + (detailR() * 2 - 1) * Math.max(0, hw - rx * 0.4),
        cy + 0.004 + detailR() * 0.014,
        cz + (detailR() * 2 - 1) * Math.max(0, hd - rx * 0.3),
        rx, Math.min(rx * rr(detailR, 0.55, 0.92), hd + 0.1),
        moundTints[Math.floor(detailR() * moundTints.length)],
        detailR() * Math.PI);
    }
    fallenLeaves(cx, cy + 0.012, cz, hw, hd, Math.round(mounds * 0.8));
    for (let i = 0; i < Math.round(mounds * 0.32); i++) {
      const ps = rr(detailR, 0.025, 0.06);
      rocks.push(m4(
        cx + (detailR() * 2 - 1) * hw, cy + ps * 0.32,
        cz + (detailR() * 2 - 1) * hd,
        rr(detailR, -0.3, 0.3), detailR() * Math.PI, rr(detailR, -0.3, 0.3),
        ps, ps * rr(detailR, 0.55, 0.8), ps * rr(detailR, 0.75, 1.1)),
      [0x8b9284, 0x9aa294, 0x7e8c80][Math.floor(detailR() * 3)]);
    }
  };
  /** Damp moss/wet streak patch standing on a vertical planter face. */
  const dampFront = (x: number, y: number, z: number,
    w: number, h: number, faceRy: number, tint: number): void => {
    groundDisc.push(m4(x, y, z, 0, faceRy, 0, w / 2, h / 2, 1), tint);
  };
  const DAMP = [0x6d8a64, 0x5f7f5c, 0x78936e, 0x67855f]; // rebuild 27: one clear step darker than deck, still no smear


  /* ---- Eden wall cladding: muted blue-grey concrete panels -------- */
  // The shell wall map is horizontal-streak rock (reads as plywood).
  // Eden gets its own local panel material + one merged cladding mesh
  // laid flush over every solid wall face (window/sky bands, door
  // swing and sign plates stay clear/proud). +1 draw call total.
  {
    const wr = makeRng(0x9A11);
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d')!;
    x.fillStyle = '#71806e'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 22; i++) { // large mineral mottling, no flat fill
      const gx = wr() * 256; const gy = wr() * 256; const gr = 26 + wr() * 70;
      const rg = x.createRadialGradient(gx, gy, 0, gx, gy, gr);
      const dark = wr() < 0.55;
      rg.addColorStop(0, dark ? 'rgba(42,52,48,.20)' : 'rgba(168,178,164,.16)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = rg; x.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    const mossFoot = x.createLinearGradient(0, 256, 0, 168); // damp moss foot
    mossFoot.addColorStop(0, 'rgba(58,92,52,.62)');
    mossFoot.addColorStop(1, 'rgba(52,72,52,0)');
    x.fillStyle = mossFoot; x.fillRect(0, 168, 256, 88);
    for (let i = 0; i < 5200; i++) { // fine concrete aggregate, no streaks
      const v = 78 + Math.floor(wr() * 52);
      x.fillStyle = `rgba(${v - 8},${v + 4},${v},${0.16 + wr() * 0.3})`;
      x.fillRect(wr() * 256, wr() * 256, 1 + wr() * 2.2, 1 + wr() * 2.2);
    }
    for (let i = 0; i < 26; i++) { // faint vertical damp weep, never bands
      const gx = wr() * 256;
      const grad = x.createLinearGradient(gx, 0, gx + 7, 0);
      grad.addColorStop(0, 'rgba(38,48,46,0)');
      grad.addColorStop(0.5, `rgba(38,48,46,${0.05 + wr() * 0.07})`);
      grad.addColorStop(1, 'rgba(38,48,46,0)');
      x.fillStyle = grad; x.fillRect(gx, wr() * 90, 7, 120 + wr() * 136);
    }
    // Rebuild 26: NO panel joint border, NO formwork tie holes — the
    // ruled rectangle on every panel was half the office-grid read.
    // The map is now pure mineral mottle + moss foot; panel rhythm
    // comes only from irregular geometry splits below.
    for (let i = 0; i < 9; i++) { // broad tonal drift, breaks tiling
      const gx = wr() * 256; const gy = wr() * 256; const gr = 60 + wr() * 110;
      const rg = x.createRadialGradient(gx, gy, 0, gx, gy, gr);
      rg.addColorStop(0, wr() < 0.5 ? 'rgba(120,134,112,.13)' : 'rgba(52,64,58,.13)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = rg; x.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    const wallTex = new THREE.CanvasTexture(c);
    wallTex.colorSpace = THREE.SRGBColorSpace; wallTex.anisotropy = 8;
    wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
    const wallPanelMat = new THREE.MeshStandardMaterial({
      map: wallTex, bumpMap: wallTex, bumpScale: 0.02, color: 0xc6d0ba,
      roughness: 0.88, metalness: 0.04, envMapIntensity: 0.25, vertexColors: true,
    });
    const parts: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
    const tintedBox = (tint: number): THREE.BufferGeometry => {
      const g = boxGeo.clone();
      const col = new THREE.Color(tint);
      const arr = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < g.attributes.position.count; i++) {
        arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      return g;
    };
    // axis: wall runs along 'x' or 'z'; face: sign toward the room.
    const clad = (cx: number, cz: number, len: number, y0: number, y1: number,
      axis: 'x' | 'z', face: number): void => {
      const h = y1 - y0; const cy = (y0 + y1) / 2;
      parts.push({
        geo: tintedBox(0x7e8c7c),
        m: axis === 'x' ? m4(cx, cy, cz, 0, 0, 0, len, h, 0.05)
          : m4(cx, cy, cz, 0, 0, 0, 0.05, h, len),
      });
      // Rebuild 26 (kho 50): irregular seeded splits — column widths
      // and row heights vary per run, depths jitter continuously, no
      // inset rectangle, no checker tint cycle. The wall reads as
      // weathered mineral slabs behind planting, never office panels.
      const colW: number[] = [];
      { let rem = len;
        while (rem > 0.01) {
          const wdt = Math.min(rem, rr(wr, 1.7, 3.9));
          colW.push(wdt); rem -= wdt;
        }
        const tot = colW.reduce((a, b) => a + b, 0);
        for (let i = 0; i < colW.length; i++) colW[i] *= len / tot;
      }
      const rowH: number[] = [];
      { let rem = h;
        while (rem > 0.01) {
          const hgt = Math.min(rem, h > 3.4 ? rr(wr, 1.5, 2.7) : rem);
          rowH.push(hgt); rem -= hgt;
        }
        const tot = rowH.reduce((a, b) => a + b, 0);
        for (let i = 0; i < rowH.length; i++) rowH[i] *= h / tot;
      }
      let uEdge = -len / 2;
      for (const cw of colW) {
        let yEdge = y0;
        for (const rh of rowH) {
          const u = uEdge + cw / 2;
          const py = yEdge + rh / 2;
          const tint = [0xbcc8b2, 0xafc0aa, 0xc4d0ba, 0xa6b8a2, 0xb6c6ac][Math.floor(wr() * 5)];
          const off = face * rr(wr, 0.03, 0.085);
          const thick = rr(wr, 0.03, 0.075);
          parts.push({
            geo: tintedBox(tint),
            m: axis === 'x' ? m4(cx + u, py, cz + off, 0, 0, 0, cw - 0.035, rh - 0.035, thick)
              : m4(cx + off, py, cz + u, 0, 0, 0, thick, rh - 0.035, cw - 0.035),
          });
          yEdge += rh;
        }
        uEdge += cw;
      }
      // Foot skirting only: one shadow line at the floor. The old
      // matching top ledge completed the ruled rectangle.
      if (h > 1.7) {
        const lOff = face * 0.055;
        parts.push({
          geo: tintedBox(0x76847a),
          m: axis === 'x' ? m4(cx, y0 + 0.07, cz + lOff, 0, 0, 0, len, 0.13, 0.11)
            : m4(cx + lOff, y0 + 0.07, cz, 0, 0, 0, 0.11, 0.13, len),
        });
      }
      // Pilasters at irregular seeded stations (side + perimeter
      // walls only), no capital cap: quiet verticals, not a colonnade.
      if (h > 3.4 && (axis === 'z' || Math.abs(cz) > 10)) {
        let u = -len / 2 + rr(wr, 1.6, 3.2);
        while (u < len / 2 - 1.2) {
          const pOff = face * 0.06;
          parts.push({
            geo: tintedBox(0x7c8a7e),
            m: axis === 'x' ? m4(cx + u, cy, cz + pOff, 0, 0, 0, 0.22, h, 0.12)
              : m4(cx + pOff, cy, cz + u, 0, 0, 0, 0.12, h, 0.22),
          });
          u += rr(wr, 3.8, 6.4);
        }
      }
    };
    for (const side of [-1, 1]) {
      clad(side * 9.35, 3.72, 15.1, 0, 6, 'x', -1);   // north wall, spawn side
      clad(side * 9.35, 4.28, 15.1, 0, 6, 'x', 1);    // north wall, hall side
      clad(side * 9.85, 10.97, 14.1, 0, 6, 'x', -1);  // perimeter north
      clad(side * 16.97, 7.85, 6.3, 0.9, 5.4, 'z', -side); // side wall, solid north run
      clad(side * 16.97, 0, 22.6, 0, 0.9, 'z', -side);     // side sill band
      clad(side * 16.97, 0, 22.6, 5.4, 6, 'z', -side);     // side header band
    }
    clad(0, 3.72, 3.6, 4.55, 6, 'x', -1);             // door header, spawn side
    clad(0, 4.28, 3.6, 4.55, 6, 'x', 1);              // door header, hall side
    clad(0, -10.97, 34.6, 0, 1.05, 'x', 1);           // south sill band
    clad(0, -10.97, 34.6, 5.35, 6, 'x', 1);           // south header band
    clad(0, -10.97, 3.7, 1.05, 5.35, 'x', 1);         // south centre pillar
    const cladding = new THREE.Mesh(mergeGeos(parts), wallPanelMat);
    cladding.castShadow = false;
    cladding.receiveShadow = true;
    group.add(cladding);
  }

  /* ================================================================== */
  /* ECOLOGICAL LAYOUT — placement rules (rebuild 7)                     */
  /*                                                                     */
  /* Eden is planted like a designed garden, never scattered:            */
  /*  1. Every grass tuft / flower / fern base must sit INSIDE a         */
  /*     registered soil bed (terrace step, planter, island bed, tree    */
  /*     pit, log mulch, pond shore, puzzle ring) at that bed's soil     */
  /*     height, inset from the bed edge. Open floor grows nothing.      */
  /*  2. Exclusion zones are never planted, even inside a bed: console   */
  /*     footprints (r 0.62), tree trunks (r 0.66 x scale), the root     */
  /*     partition core, the pond water, the door/elevator lane.         */
  /*  3. Beds themselves keep clear of the walking paths, spawns and     */
  /*     console approach space, so lanes and clearings stay readable.   */
  /*  4. Planting is ordered: colour drifts in pairs along rows, ferns   */
  /*     on a fixed rhythm, shrubs as a mid layer behind the flower      */
  /*     row, tree canopies as the top layer. Frond/blade reach is       */
  /*     sized to the bed so nothing spears through trunks, planter      */
  /*     walls, consoles or path slabs.                                  */
  /*  5. Puzzle flora each get one saturated hero bloom in their own     */
  /*     stone-ring bed beside their console — findable, in sequence     */
  /*     colours, never lost in the general planting.                    */
  /* ================================================================== */
  const flowerSpots: Spot[] = [];
  const grassSpots: Spot[] = [];
  const fernSpots: Spot[] = [];

  // Walking routes spawn -> door; beds and props keep clear of them.
  const pathWest: Array<[number, number]> = [[-13, -6.5], [-8.5, -5.7], [-4.5, -3.6], [-2.2, 0.2], [-1, 3.1], [0, 4]];
  const pathEast = pathWest.map(([x, z]): [number, number] => [-x, z]);
  const distSeg = (x: number, z: number, a: [number, number], b: [number, number]): number => {
    const dx = b[0] - a[0]; const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
  };
  const nearPath = (x: number, z: number, d: number): boolean => {
    for (const path of [pathWest, pathEast]) {
      for (let i = 0; i < path.length - 1; i++) if (distSeg(x, z, path[i], path[i + 1]) < d) return true;
    }
    if (Math.hypot(x, z - 4) < d + 0.6 || Math.hypot(x, z - 9.8) < d + 0.8) return true;
    if (Math.hypot(Math.abs(x) - 13, z + 6.5) < d + 0.5) return true;
    return false;
  };

  /* ---- canopy clearance: no leaf plane in the player's face ------- */
  // Rebuild 22 audit: a low scaffold lobe of the south-west corner
  // tree (and the mother tree's low fringe) sat ~1 m from the hero
  // camera / spawn eye line, so one volumetric blade filled half the
  // frame as a giant leaf-textured plane. Every canopy cluster now
  // passes a clearance test against the hero cameras (both wings),
  // the spawn eye points and the walking-path corridor: small fringe
  // clusters inside the zone are dropped outright, larger masses are
  // shrunk and nudged/lifted clear. Tree limbs additionally pull
  // their ends back toward the trunk (below) so wood and foliage
  // stay connected instead of the guard tearing them apart.
  const HERO_EYES: Array<{ p: THREE.Vector3; clear: number }> = [
    { p: V3(-11, 2.7, -8.5), clear: 1.85 }, { p: V3(11, 2.7, -8.5), clear: 1.85 },
    { p: V3(-13, 1.7, -6.5), clear: 1.55 }, { p: V3(13, 1.7, -6.5), clear: 1.55 },
    // Chapter-intro cutscene camera starts over the spawn corner and
    // flies to (-+5, 2.1, -3.5): keep its corridor out of the corner
    // crowns too (smaller clear — a flythrough may brush foliage,
    // but must never start inside a leaf plane).
    { p: V3(-13, 3.4, -9.5), clear: 0.95 }, { p: V3(13, 3.4, -9.5), clear: 0.95 },
    { p: V3(-9, 2.75, -6.5), clear: 0.95 }, { p: V3(9, 2.75, -6.5), clear: 0.95 },
    { p: V3(-5, 2.1, -3.5), clear: 0.95 }, { p: V3(5, 2.1, -3.5), clear: 0.95 },
  ];
  // Nearest point on either walking path (for nudge direction).
  const nearestLane = (x: number, z: number): { d: number; px: number; pz: number } => {
    let best = { d: Infinity, px: x, pz: z };
    for (const path of [pathWest, pathEast]) {
      for (let i = 0; i < path.length - 1; i++) {
        const [ax, az] = path[i]; const [bx, bz] = path[i + 1];
        const dx = bx - ax; const dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        const px = ax + dx * t; const pz = az + dz * t;
        const d = Math.hypot(x - px, z - pz);
        if (d < best.d) best = { d, px, pz };
      }
    }
    return best;
  };
  // Blade tips reach ~1.55x the instance scale from the cluster
  // centre (shell 1.0 + fringe blade 0.62, flattened), so that is
  // the radius every clearance test must respect.
  const canopyRadius = (sx: number, sy: number, sz: number): number =>
    1.55 * Math.max(sx, sy, sz);
  const canopyViolates = (x: number, y: number, z: number, radius: number): boolean => {
    for (const eye of HERO_EYES) {
      if (Math.hypot(x - eye.p.x, y - eye.p.y, z - eye.p.z) < radius + eye.clear) return true;
    }
    // Path corridor: foliage may overhang the lane only with real
    // headroom (cluster underside above 2.62 m); below that it must
    // stand clear of the centreline by its full radius + 0.75 m.
    if (y - radius < 2.62 && nearestLane(x, z).d < radius + 0.75) return true;
    return false;
  };
  const canopyPush = (m: THREE.Matrix4, color: number): void => {
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    m.decompose(pos, quat, scl);
    let radius = canopyRadius(scl.x, scl.y, scl.z);
    if (!canopyViolates(pos.x, pos.y, pos.z, radius)) {
      canopy.push(m, color);
      return;
    }
    // Fringe/twig/shrub clusters are pure outline detail: inside the
    // clearance zone they are deleted, never relocated as floaters.
    if (Math.max(scl.x, scl.y, scl.z) <= 0.45) return;
    // Larger masses: shrink, nudge away from the lane/eye line, then
    // lift whatever still overhangs the path below headroom. Repeat
    // until clear; a mass that still cannot clear an eye point is
    // dropped rather than left as a leaf plane in the player's face
    // (the rebuild-22 hero shot had a blade vertex 0.12 m from the
    // camera). Source limbs pull back first (tree/mother below), so
    // this drop is a safety net, not the composition mechanism.
    for (let iter = 0; iter < 3 && canopyViolates(pos.x, pos.y, pos.z, radius); iter++) {
      scl.multiplyScalar(0.82);
      radius = canopyRadius(scl.x, scl.y, scl.z);
      const lane = nearestLane(pos.x, pos.z);
      if (pos.y - radius < 2.62 && lane.d < radius + 0.75) {
        const deficit = radius + 0.75 - lane.d;
        const nx = pos.x - lane.px; const nz = pos.z - lane.pz;
        const nl = Math.hypot(nx, nz) || 1;
        const move = Math.min(deficit, 0.55);
        pos.x += (nx / nl) * move;
        pos.z += (nz / nl) * move;
        if (nearestLane(pos.x, pos.z).d < radius + 0.75) {
          pos.y = Math.min(5.45, Math.max(pos.y, 2.62 + radius));
        }
      }
      for (const eye of HERO_EYES) {
        const d = pos.distanceTo(eye.p);
        if (d < radius + eye.clear) {
          const away = pos.clone().sub(eye.p);
          away.y = Math.abs(away.y) + 0.35; // bias up, out of the eye line
          away.normalize().multiplyScalar(Math.min(radius + eye.clear - d, 0.6));
          pos.add(away);
        }
      }
    }
    if (canopyViolates(pos.x, pos.y, pos.z, radius)) return;
    canopy.push(new THREE.Matrix4().compose(pos, quat, scl), color);
  };

  const pondX = -9.1; const pondZ = 7.7;
  // Eden interactable consoles (positions mirror game/content; the seed
  // pedestal and elevator keep their own dressing). Puzzle flora carry
  // their sequence colour index into PUZZLE_COLORS.
  const PUZZLE_COLORS = [0xa8382c, 0x38699c, 0xc78c2c, 0x6d548f, 0xe8d8ae, 0x8f3d5c, 0x35806c];
  // Same sequence hues at seam brightness: a muted echo, never neon.
  const PUZZLE_DIM = [0xb85a48, 0x5a7ea0, 0xc89450, 0x7d6c9c, 0xcdbb96, 0x9c5870, 0x589078]; // rebuild 30: markers read at range
  interface ConsoleSpot { x: number; z: number; puzzle?: number; bedDx?: number; bedDz?: number }
  const consoleSpots: ConsoleSpot[] = [
    { x: -13, z: -9.2 }, { x: 13, z: -9.2 },
    { x: 9, z: -6, puzzle: 0, bedDx: 1.18, bedDz: 0.85 },     // red flora (NE: east bed would sit on the path)
    { x: 13, z: -3, puzzle: 1, bedDx: 1.18, bedDz: 0 },       // blue flora
    { x: 9, z: 0, puzzle: 2, bedDx: 1.18, bedDz: 0 },         // gold flora
    { x: 13, z: 2.7, puzzle: 3, bedDx: 1.18, bedDz: -0.34 },  // violet flora
    { x: 14, z: -8, puzzle: 4, bedDx: -1.18, bedDz: 0 },      // white flora
    { x: 15.4, z: -9.4, puzzle: 5, bedDx: -1.18, bedDz: 0.38 },// hidden flower
    { x: -10, z: -4 }, { x: -13, z: -1 }, { x: -10, z: 2 }, { x: -14, z: 2.7 }, { x: -14, z: -7 },
    { x: -6, z: 7, puzzle: 6, bedDx: 0, bedDz: -1.18 },       // west growth
    { x: 6, z: 7, puzzle: 6, bedDx: 0, bedDz: -1.18 },        // east growth
    { x: 14, z: 8 },
    { x: -15.4, z: 5.5 },
    { x: -15.2, z: -2 }, { x: 15.2, z: 8 }, { x: 15.2, z: -2 },
    { x: -4.5, z: -6.5, puzzle: 5, bedDx: -1.18, bedDz: 0 },  // echo choice flower
  ];
  const treeSpots: Array<{ x: number; z: number; s: number; leanX: number; leanZ: number; phase: number }> = [
    { x: -14.4, z: -9.5, s: 1.12, leanX: 0.55, leanZ: 0.3, phase: 0.4 },
    { x: 14.6, z: -9.6, s: 1.02, leanX: -0.5, leanZ: 0.35, phase: 2.1 },
    { x: -15.3, z: 1.6, s: 0.88, leanX: 0.65, leanZ: -0.2, phase: 4.0 },
    { x: 15.3, z: 1.9, s: 0.94, leanX: -0.6, leanZ: -0.25, phase: 5.3 },
    { x: -14.7, z: 9.5, s: 0.98, leanX: 0.5, leanZ: -0.4, phase: 1.2 },
    { x: 14.7, z: 9.5, s: 1.04, leanX: -0.55, leanZ: -0.35, phase: 3.4 },
    { x: -6.4, z: -9.75, s: 0.72, leanX: 0.35, leanZ: 0.45, phase: 6.1 },
    { x: 6.9, z: -9.8, s: 0.68, leanX: -0.3, leanZ: 0.4, phase: 0.9 },
    { x: -13.9, z: 5.6, s: 0.8, leanX: 0.85, leanZ: 0.55, phase: 2.8 },
  ];

  interface Bed { x: number; z: number; hw: number; hd: number; y: number; ellipse: boolean }
  const beds: Bed[] = [];
  const registerBed = (x: number, z: number, hw: number, hd: number, y: number, ellipse = false): void => {
    beds.push({ x, z, hw, hd, y, ellipse });
  };
  const inBed = (s: Spot): boolean => beds.some((b) => {
    if (Math.abs(s.y - b.y) > 0.08) return false;
    const dx = (s.x - b.x) / b.hw; const dz = (s.z - b.z) / b.hd;
    return b.ellipse ? dx * dx + dz * dz <= 1 : Math.abs(dx) <= 1 && Math.abs(dz) <= 1;
  });
  const plantable = (s: Spot): boolean => {
    if (!inBed(s)) return false;
    for (const c of consoleSpots) if (Math.hypot(s.x - c.x, s.z - c.z) < 0.82) return false;
    for (const t of treeSpots) if (Math.hypot(s.x - t.x, s.z - t.z) < 0.84 * t.s) return false;
    if (nearPath(s.x, s.z, 0.98)) return false; // fronds never spear the lane
    if (Math.abs(s.x) < 0.55 && s.z < 3.6) return false;              // root partition core
    if (Math.hypot((s.x - pondX) / 3.95, (s.z - pondZ) / 2.5) < 1) return false; // pond water
    if (s.z > 4 && Math.abs(s.x) < 2.6) return false;                 // door -> elevator lane
    if (Math.hypot(s.x, s.z - 4) < 1.7) return false;                 // door swing
    return true;
  };
  // Ordered row planting: colour drifts in pairs, a fern on a fixed
  // rhythm, grass tufts inset between slots. `along` runs down the row,
  // `cross` is the bed's narrow axis (kept well inside the soil).
  const plantSlot = (x: number, y: number, z: number, i: number, drift: number,
    alongX: boolean): void => {
    if (i % 5 === 4) {
      fernSpots.push({ x, y, z, s: rr(r, 0.56, 0.7), c: 0 });
    } else {
      flowerSpots.push({
        x, y, z, s: rr(r, 0.8, 0.98),
        c: (Math.floor(i / 2) + drift) % FLOWER_COLORS.length,
      });
    }
    // One grass tuft per slot, alternating sides: ordered groundcover,
    // not a chaotic double row spearing through the bed edges.
    const off = i % 2 ? 0.26 : -0.26;
    grassSpots.push({
      x: x + (alongX ? off : rr(r, -0.05, 0.05)), y,
      z: z + (alongX ? rr(r, -0.05, 0.05) : off),
      s: rr(r, 0.5, 0.72), c: 0,
    });
  };
  const plantRow = (x0: number, x1: number, y: number, z: number, drift = 0): void => {
    const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 1.12));
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
      plantSlot(x, y, z + rr(r, -0.04, 0.04), i, drift, true);
    }
  };
  const plantCol = (z0: number, z1: number, y: number, x: number, drift = 0): void => {
    const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 1.12));
    for (let i = 0; i < n; i++) {
      const z = z0 + ((z1 - z0) * (i + 0.5)) / n;
      plantSlot(x + rr(r, -0.04, 0.04), y, z, i, drift, false);
    }
  };
  // Mid-layer shrub: two canopy lobes on a short stem, planted in a bed
  // behind the flower row (never floating, never on open floor).
  const shrub = (x: number, y: number, z: number, s: number, phase: number): void => {
    branchSeg.push(m4Between(V3(x, y, z), V3(x + 0.08 * s, y + 0.4 * s, z), 0.058 * s));
    branchSeg.push(m4Between(V3(x, y + 0.16 * s, z), V3(x - 0.34 * s, y + 0.44 * s, z + 0.1 * s), 0.038 * s));
    branchSeg.push(m4Between(V3(x + 0.04 * s, y + 0.22 * s, z), V3(x + 0.4 * s, y + 0.58 * s, z - 0.06 * s), 0.038 * s));
    branchSeg.push(m4Between(V3(x + 0.05 * s, y + 0.34 * s, z), V3(x + 0.02 * s, y + 0.62 * s, z - 0.04 * s), 0.028 * s));
    // Three volumetric clusters at the twig ends (rebuild 19):
    // dark under-cluster, lit main mass, small sunlit cap — offset
    // so the shrub silhouette is broken, never a card stack.
    canopyPush(m4(x - 0.3 * s, y + 0.5 * s, z + 0.09 * s, 0.4, phase, 0.3, 0.55 * s, 0.56 * s, 0.53 * s),
      LEAF_SHADE[Math.floor(r() * LEAF_SHADE.length)]);
    canopyPush(m4(x + 0.12 * s, y + 0.66 * s, z - 0.05 * s, -0.3, phase * 2, 0.24, 0.7 * s, 0.71 * s, 0.66 * s),
      LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
    canopyPush(m4(x + 0.02 * s, y + 0.98 * s, z + 0.04 * s, -0.5, phase * 1.4, 0.18, 0.47 * s, 0.45 * s, 0.45 * s),
      LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
    if (quality !== 'low') { // offset fringe breaks the shrub outline
      canopyPush(m4(x - 0.46 * s, y + 0.78 * s, z - 0.22 * s, 0.62, phase * 2.7, -0.4,
        0.34 * s, 0.3 * s, 0.36 * s), LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
    }
  };


  /* ---- greenhouse wall bays: forest glass / living wall / service - */
  // Rebuild 26 (Eden audit, kho 50): rebuild 24's bays were five
  // IDENTICAL glazed rectangles per wall at a uniform 2.8 m pitch,
  // each ruled by two mullions, two transoms, four louvre slats, a
  // grow-light bar and three irrigation drops — an office curtain
  // wall with plants behind it. The grid is deleted. Bays now come
  // in three kinds at irregular stations/widths/heights, mirrored
  // differently on each face so no two walls repeat:
  //   kind 0 forest glass — one undivided daylight opening, foliage
  //     masses overlapping its edges, ivy climbing diagonally across
  //     a corner, at most one diagonal brace / offset grow bar;
  //   kind 1 living wall — no glass at all: soil backing carrying
  //     layered canopy, fern sprays and hanging moss;
  //   kind 2 service slit — cladding stays visible, one narrow
  //     vertical light slit, pipe runs and a telemetry screen.
  // Everything rides existing collectors / merged sky+sheen geos:
  // zero new draw calls, canopy instance count held at rebuild-24
  // level (80 vs 78) while cluster triangles drop, no collider
  // change (bays sit above the planter, flush to the wall line).
  {
    const wr2 = makeRng(0x26AA11);
    const ivyClimb = (x0: number, y0: number, x1: number, y1: number,
      z: number, face: number, nodes: number): void => {
      let px = x0; let py = y0;
      for (let i = 1; i <= nodes; i++) {
        const t = i / nodes;
        const nx = x0 + (x1 - x0) * t + Math.sin(i * 1.9 + x0) * 0.14;
        const ny = y0 + (y1 - y0) * t;
        heroStem.push(m4Between(V3(px, py, z), V3(nx, ny, z), 0.034));
        for (let k = 0; k < 6; k++) {
          vineLeaf.push(m4(nx + rr(wr2, -0.3, 0.3), ny - k * 0.13 + rr(wr2, -0.05, 0.05),
            z + face * rr(wr2, 0.03, 0.22),
            rr(wr2, -0.85, 0.15), face < 0 ? Math.PI : 0, rr(wr2, -0.6, 0.6),
            rr(wr2, 0.28, 0.42), 0.1, rr(wr2, 0.44, 0.62)),
          LEAF_TINTS[(i + k) % LEAF_TINTS.length]);
        }
        px = nx; py = ny;
      }
    };
    const bay = (cx: number, wallZ: number, face: number, kind: number,
      w: number, y0: number, y1: number, variant: number): void => {
      const zGlass = wallZ + face * 0.09;
      const zFrame = wallZ + face * 0.16;
      const cy = (y0 + y1) / 2;
      const h = y1 - y0;
      const flip = variant % 2 ? 1 : -1; // asymmetry handedness
      if (kind === 0) {
        // Forest glass: bright daylight gradient, NO internal ruling.
        skyGeos.push({
          geo: gradientGeo(w, h, 0xe6eabe, 0x74985e, 0x2c4a32), // rebuild 30: forest depth, no pale wash
          m: m4(cx, cy, zGlass, 0, face < 0 ? Math.PI : 0, 0, 1, 1, 1),
        });
        sheenGeos.push({
          geo: new THREE.PlaneGeometry(w, h),
          m: m4(cx, cy, zFrame - face * 0.02, 0, face < 0 ? Math.PI : 0, 0, 1, 1, 1),
        });
        for (const sx of [-1, 1]) {
          frame.box(cx + sx * (w / 2 + 0.06), cy, zFrame, 0.16, h + 0.2, 0.18, 0x4e5e52);
        }
        frame.box(cx, y1 + 0.07, zFrame, w + 0.28, 0.16, 0.18, 0x46564a);
        if (variant === 1) { // one diagonal brace breaks the rectangle
          frame.box(cx, cy, zFrame - face * 0.02, Math.hypot(w, h) * 0.94, 0.075, 0.09,
            0x55665a, 0, 0, flip * Math.atan2(h, w));
        }
        if (variant === 3 || variant === 0) { // single offset grow bar, never a full row
          frame.box(cx + flip * w * 0.16, y1 - 0.16, zFrame + face * 0.12,
            w * 0.52, 0.07, 0.16, 0x46544a);
          glowStrip.box(cx + flip * w * 0.16, y1 - 0.21, zFrame + face * 0.12,
            w * 0.48, 0.028, 0.11, 0xd8a860);
        }
        // Foliage masses overlap the opening edges at uneven heights:
        // rising from the sill, hanging from the head corner, and one
        // mid mass pressed to a jamb — a forest edge, not panes.
        canopyPush(m4(cx - flip * w * 0.3, y0 + h * 0.3, zGlass + face * 0.16,
          0.2, cx, 0.15, w * 0.5, h * 0.52, 0.34), LEAF_SHADE[1]);
        canopyPush(m4(cx + flip * w * 0.34, y1 - h * 0.24, zGlass + face * 0.2,
          -0.15, cx * 2, -0.1, w * 0.46, h * 0.44, 0.34), LEAF_TINTS[variant % LEAF_TINTS.length]);
        canopyPush(m4(cx + flip * w * 0.05, cy - h * 0.08, zGlass + face * 0.12,
          0.1, cx * 3, 0.2, w * 0.44, h * 0.5, 0.3), LEAF_SHADE[0]);
        // Sill mass spilling into the room + head-corner fringe: the
        // opening reads as a forest edge with real depth, not a pane.
        canopyPush(m4(cx + flip * w * 0.18, y0 + h * 0.12, zFrame + face * 0.3,
          0.35, cx * 4, -0.2, w * 0.4, h * 0.3, 0.42), LEAF_TINTS[(variant + 3) % LEAF_TINTS.length]);
        canopyPush(m4(cx - flip * w * 0.42, y1 - h * 0.1, zFrame + face * 0.26,
          -0.3, cx * 5, 0.25, w * 0.3, h * 0.28, 0.38), LEAF_SHADE[2]);
        ivyClimb(cx - flip * (w / 2 - 0.1), y0 - 0.15,
          cx + flip * w * 0.28, y1 - 0.25, zFrame + face * 0.14, face, 8);
        ivyClimb(cx + flip * (w / 2 - 0.05), y0 - 0.1,
          cx - flip * w * 0.12, y0 + h * 0.62, zFrame + face * 0.18, face, 5);
      } else if (kind === 1) {
        // Living wall: soil backing + layered planting, zero glass.
        soilSolid.box(cx, cy, wallZ + face * 0.1, w, h, 0.14, 0x47563f); // rebuild 30: gaps read as shadow soil
        frame.box(cx - (w / 2 + 0.05), cy, zFrame, 0.13, h + 0.14, 0.16, 0x4e5e52);
        frame.box(cx, y1 + 0.06, zFrame, w + 0.2, 0.14, 0.16, 0x46564a);
        canopyPush(m4(cx - w * 0.26, y0 + h * 0.34, zFrame + face * rr(wr2, 0.22, 0.36),
          0.25, cx, 0.2, w * 0.48, h * 0.5, 0.52), LEAF_SHADE[2]);
        canopyPush(m4(cx + w * 0.24, cy + h * 0.1, zFrame + face * rr(wr2, 0.34, 0.52),
          -0.2, cx * 2, -0.15, w * 0.5, h * 0.54, 0.56), LEAF_TINTS[(variant + 2) % LEAF_TINTS.length]);
        canopyPush(m4(cx - flip * w * 0.08, y1 - h * 0.2, zFrame + face * rr(wr2, 0.2, 0.34),
          0.15, cx * 3, 0.1, w * 0.44, h * 0.42, 0.48), LEAF_TINTS[variant % LEAF_TINTS.length]);
        canopyPush(m4(cx + flip * w * 0.38, y0 + h * 0.18, zFrame + face * rr(wr2, 0.28, 0.44),
          -0.3, cx * 4, 0.25, w * 0.38, h * 0.4, 0.5), LEAF_SHADE[0]);
        canopyPush(m4(cx - flip * w * 0.4, cy + h * 0.28, zFrame + face * rr(wr2, 0.36, 0.56),
          0.3, cx * 6, -0.3, w * 0.32, h * 0.34, 0.46), LEAF_TINTS[(variant + 4) % LEAF_TINTS.length]);
        glowStrip.box(cx, y1 - 0.12, zFrame + face * 0.3, w * 0.72, 0.026, 0.05, 0xd8a860);
        for (let i = 0; i < 9; i++) { // fern sprays out of the soil face
          heroLeaf.push(m4(cx + (i / 8 - 0.5) * w * 0.86, y0 + 0.3 + (i % 3) * h * 0.27,
            zFrame + face * 0.24, face < 0 ? 0.5 : -0.5, face < 0 ? Math.PI : 0,
            rr(wr2, -0.4, 0.4), 0.78, 0.72, 0.82),
          FERN_TINTS[(i + variant) % FERN_TINTS.length]);
        }
        for (let i = 0; i < 5; i++) { // hanging moss, uneven lengths
          const mx = cx + (i - 2) * w * 0.2 + rr(wr2, -0.15, 0.15);
          mossStrand.push(m4Between(V3(mx, y1 - 0.1, zFrame + face * 0.38),
            V3(mx + rr(wr2, -0.12, 0.12), y1 - rr(wr2, 0.7, 1.5), zFrame + face * 0.46), 0.045));
        }
        ivyClimb(cx + flip * (w / 2 - 0.05), y0 - 0.1,
          cx + flip * w * 0.1, y1 - 0.4, zFrame + face * 0.34, face, 5);
      } else {
        // Service slit: cladding visible, one narrow light slit offset
        // to one side, pipe runs + telemetry on the solid remainder.
        const slitX = cx - flip * w * 0.3;
        skyGeos.push({
          geo: gradientGeo(w * 0.26, h * 0.92, 0xe2e4b2, 0x6d9258, 0x26422c),
          m: m4(slitX, cy, zGlass, 0, face < 0 ? Math.PI : 0, 0, 1, 1, 1),
        });
        for (const sx of [-1, 1]) {
          frame.box(slitX + sx * (w * 0.13 + 0.04), cy, zFrame, 0.09, h * 0.96, 0.13, 0x4e5e52);
        }
        canopyPush(m4(slitX + flip * 0.18, y1 - h * 0.22, zGlass + face * 0.2,
          0.2, cx, 0.15, 0.66, h * 0.44, 0.36), LEAF_SHADE[1]);
        canopyPush(m4(cx + flip * w * 0.3, y0 + h * 0.16, zFrame + face * 0.3,
          0.3, cx * 2, -0.2, w * 0.36, h * 0.3, 0.42), LEAF_TINTS[variant % LEAF_TINTS.length]);
        for (const px of [cx + flip * w * 0.18, cx + flip * w * 0.34]) {
          basketChain.push(m4Between(V3(px, y0 + 0.15, zFrame + face * 0.1),
            V3(px, y1 - 0.2, zFrame + face * 0.1), 0.032));
        }
        basketChain.push(m4Between(V3(cx + flip * w * 0.18, y1 - 0.55, zFrame + face * 0.1),
          V3(cx + flip * w * 0.34, y1 - 0.55, zFrame + face * 0.1), 0.024));
        buds.push(m4(cx + flip * w * 0.26, y0 + h * 0.42, zFrame + face * 0.16,
          Math.PI / 2, 0, 0, 0.09, 0.09, 0.09), 0x8a6a42); // valve wheel boss
        // Recessed telemetry in a deep housing (rebuild 29):
        // cabinet, tilted pane cropping FLORA+gauge, bezel, hood.
        frame.box(cx + flip * w * 0.26, cy + h * 0.16, zFrame + face * 0.05,
          0.7, 0.54, 0.16, 0x2f3a34);
        frame.box(cx + flip * w * 0.26, cy + h * 0.16, zFrame + face * 0.115,
          0.62, 0.46, 0.04, 0x16211b);
        pushScreen(m4(cx + flip * w * 0.26, cy + h * 0.16,
          zFrame + face * 0.14, face * -0.05, face < 0 ? Math.PI : 0, 0, 0.56, 0.41, 1), 0.3, 0.98);
        frame.box(cx + flip * w * 0.26, cy + h * 0.16 + 0.29, zFrame + face * 0.15,
          0.74, 0.06, 0.2, 0x46544c, 0, face * 0.4);
        frame.box(cx + flip * w * 0.26, cy + h * 0.16 - 0.28, zFrame + face * 0.14,
          0.72, 0.05, 0.16, 0x3e4c44, 0, face * -0.18);
        sheenGeos.push({ geo: boxGeo, m: m4(cx + flip * w * 0.26 - 0.1, cy + h * 0.16 + 0.03,
          zFrame + face * 0.165, 0, face < 0 ? Math.PI : 0, 0.48, 0.08, 0.4, 0.006) });
        if (!low) { // foliage overlaps the screen corner: no flat billboard
          canopyPush(m4(cx + flip * (w * 0.26 - 0.34), cy + h * 0.16 + 0.3,
            zFrame + face * 0.34, 0.3, cx, -0.2, 0.36, 0.32, 0.32),
          LEAF_SHADE[variant % LEAF_SHADE.length]);
          heroLeaf.push(m4(cx + flip * (w * 0.26 + 0.24), cy + h * 0.16 - 0.34,
            zFrame + face * 0.3, face < 0 ? 0.55 : -0.55, face < 0 ? Math.PI : 0,
            0.3, 0.62, 0.58, 0.66), FERN_TINTS[variant % FERN_TINTS.length]);
        }
        glowStrip.box(cx + flip * w * 0.26, cy + h * 0.16 - 0.32,
          zFrame + face * 0.08, 0.44, 0.022, 0.03, 0x7fae8c);
        ivyClimb(cx + flip * (w / 2 - 0.08), y0 - 0.1,
          cx + flip * w * 0.3, y0 + h * 0.55, zFrame + face * 0.12, face, 4);
      }
      // Shared sill: stone ledge + soil lip the planting grows from.
      stoneSolid.box(cx, y0 - 0.09, zFrame + face * 0.05, w + 0.3, 0.13, 0.3, 0x8b9a8c);
      soilSolid.box(cx, y0 - 0.015, zFrame + face * 0.05, w + 0.1, 0.035, 0.22, 0x687a58);
    };
    // Irregular stations per face; kind/width/height sequences differ
    // spawn vs hall vs perimeter and mirror differently per wing, so
    // the eye never finds a repeating module. Spawn-face heads stay
    // below the chapter sign (|x| 6.5..11.1).
    const FACES: Array<{
      z: number; face: number;
      bays: Array<[number, number, number, number, number]>; // cx, kind, w, y0, y1
    }> = [
      { z: 3.72, face: -1, bays: [
        [3.35, 1, 2.5, 0.95, 4.55], [6.15, 0, 3.1, 1.15, 4.3],
        [9.55, 2, 2.2, 0.9, 4.35], [12.35, 0, 3.3, 1.05, 4.25],
        [15.05, 1, 2.0, 1.25, 4.5]] },
      { z: 4.28, face: 1, bays: [
        [3.7, 0, 3.0, 1.1, 4.4], [6.6, 1, 2.4, 0.95, 4.6],
        [9.9, 0, 3.2, 1.2, 4.3], [12.8, 2, 2.1, 0.9, 4.45],
        [15.2, 1, 1.9, 1.3, 4.35]] },
      { z: 10.97, face: -1, bays: [
        [4.6, 0, 3.4, 1.05, 4.5], [8.8, 1, 2.6, 0.95, 4.65],
        [13.2, 0, 3.0, 1.15, 4.35]] },
    ];
    for (const side of [-1, 1]) {
      for (const f of FACES) {
        f.bays.forEach(([bx, kind, w, y0, y1], i) => {
          bay(side * bx, f.z, f.face, kind, w, y0, y1,
            i + (side > 0 ? 2 : 0) + (f.face > 0 ? 1 : 0));
        });
        // Foliage cornice along the header band + masses in the gaps
        // between bays: no blank murk strip above/between openings.
        // Spawn face keeps the chapter sign (|x| 6.5..11.1) clear.
        for (let k = 0; k < 9; k++) {
          const gx = side * (2.6 + k * 1.62 + rr(wr2, -0.3, 0.3));
          if (f.z === 3.72 && Math.abs(gx) > 6.1 && Math.abs(gx) < 11.6) continue;
          canopyPush(m4(gx, rr(wr2, 4.78, 5.25), f.z + f.face * rr(wr2, 0.34, 0.55),
            rr(wr2, -0.6, 0.6), gx * 1.3, rr(wr2, -0.5, 0.5),
            rr(wr2, 0.62, 0.88), rr(wr2, 0.48, 0.66), 0.44),
          k % 2 ? LEAF_TINTS[k % LEAF_TINTS.length] : LEAF_SHADE[k % LEAF_SHADE.length]);
          if (k % 2 === 0) {
            mossStrand.push(m4Between(
              V3(gx, 4.85, f.z + f.face * 0.5),
              V3(gx + rr(wr2, -0.14, 0.14), rr(wr2, 3.9, 4.35), f.z + f.face * 0.58), 0.04));
          }
        }
        for (const gx of [4.85, 7.95, 11.05, 13.85]) {
          canopyPush(m4(side * gx, rr(wr2, 2.5, 3.4), f.z + f.face * 0.42,
            rr(wr2, -0.55, 0.55), gx, rr(wr2, -0.45, 0.45), 0.58, 0.78, 0.46),
          LEAF_SHADE[Math.floor(wr2() * LEAF_SHADE.length)]);
        }
      }
    }
  }

  /* ---- ground: damp mineral deck, worn wet paths (rebuild 19) ---- */
  // The deck is one seam-free damp mineral surface (edenDeckTexture:
  // moss colonies, root cracks, litter, wet pools — no tile grid, no
  // plate joints, no bolt studs, no work-zone rectangles). Irregular
  // moss/wet/dry patches creep over it, puddles catch a sheen, and
  // litter drifts gather at bed feet. Paths are worn stone plates:
  // jittered alignment, twin foot-worn tracks, wet streaks, broken
  // edging with moss — no centre glow line, no continuous rails.
  {
    const deckTex = edenDeckTexture();
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(34.6, 22.6),
      (() => {
        const m = new THREE.MeshStandardMaterial({
          map: deckTex, bumpMap: deckTex, bumpScale: 0.006, color: 0x879873,
          roughness: 0.74, metalness: 0.02, envMapIntensity: 0.34, // rebuild 30: deeper damp deck
        }); // rebuild 27: deck a step deeper so planting/path separate
        applyEdenPbr(m, 'concrete', 13, 9, 0.6); // moss concrete deck, finer repeat = less blotch
        return m;
      })(),
    );
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = 0.015;
    deck.castShadow = false;
    deck.receiveShadow = true;
    group.add(deck);
    // Moss creep spilling from the terrace feet onto the deck:
    // overlapping irregular tongues, never a straight apron strip.
    for (const side of [-1, 1]) {
      // Sparse moss tongues only where beds actually shed water.
      for (let k = 0; k < 9; k++) {
        const mx = side * (2.2 + k * 1.72) + rr(detailR, -0.35, 0.35);
        groundPatch(mx, 0.026 + detailR() * 0.006, -9.38 + rr(detailR, -0.14, 0.14),
          rr(detailR, 0.55, 0.85), rr(detailR, 0.24, 0.4),
          DAMP[Math.floor(detailR() * DAMP.length)], detailR() * 0.7);
        if (k < 8) {
          groundPatch(side * (3.4 + k * 1.72) + rr(detailR, -0.35, 0.35),
            0.026 + detailR() * 0.006, 9.62 + rr(detailR, -0.14, 0.14),
            rr(detailR, 0.55, 0.85), rr(detailR, 0.24, 0.4),
            DAMP[Math.floor(detailR() * DAMP.length)], detailR() * 0.7);
        }
      }
      // Drainage slots clustered at the bed feet only, jittered.
      for (let k = 0; k < 7; k++) {
        frame.box(side * (3.2 + k * 1.95) + rr(detailR, -0.24, 0.24), 0.026, -9.02,
          rr(detailR, 0.42, 0.66), 0.016, 0.09, 0x46544a, rr(detailR, -0.05, 0.05));
        frame.box(side * (4.1 + k * 1.7) + rr(detailR, -0.24, 0.24), 0.026, 9.18,
          rr(detailR, 0.42, 0.66), 0.016, 0.09, 0x46544a, rr(detailR, -0.05, 0.05));
      }
    }
    // Scattered damp/moss/dry variation over the open deck. Tints stay
    // near the deck value so patches melt in; edges are the irregular
    // ground geometry, never ellipses or rectangles.
    const deckTints = [0x55704a, 0x49663e, 0x618052, 0x526644, 0x5d7a4a, 0x4f6c44]; // rebuild 30: saturated moss
    for (let i = 0; i < 30; i++) { // rebuild 30: fewer bare voids
      const px = rr(detailR, -16.2, 16.2);
      const pz = rr(detailR, -10.4, 10.4);
      if (Math.hypot((px - pondX) / 4.1, (pz - pondZ) / 2.65) < 1) continue;
      if (Math.abs(px) < 0.8 && pz < 3.6) continue; // root partition
      if (nearPath(px, pz, 0.95) && detailR() < 0.35) continue;
      groundPatch(px, 0.022 + detailR() * 0.008, pz,
        rr(detailR, 0.5, 0.92), rr(detailR, 0.34, 0.64),
        deckTints[Math.floor(detailR() * deckTints.length)], detailR() * Math.PI);
      if (i % 3 === 0) { // overlapping second tongue, melt the edge
        groundPatch(px + rr(detailR, -0.5, 0.5), 0.028, pz + rr(detailR, -0.4, 0.4),
          rr(detailR, 0.35, 0.6), rr(detailR, 0.24, 0.42),
          deckTints[Math.floor(detailR() * deckTints.length)], detailR() * Math.PI);
      }
    }
    // Standing puddles in the low spots: dark wet patch + glass-sheen
    // ellipse riding the existing sheen merge (no new draw).
    for (const [px, pz, pr] of [[-6.2, -1.1, 0.44], [11.6, 5.7, 0.4],
      [-3.3, 8.7, 0.36]] as Array<[number, number, number]>) {
      groundPatch(px, 0.034, pz, pr, pr * 0.68, 0x6d8478, detailR() * Math.PI);
      sheenGeos.push({
        geo: groundGeo,
        m: m4(px, 0.042, pz, -Math.PI / 2, 0, detailR() * Math.PI, pr * 0.68, pr * 0.46, 1),
      });
    }
    // A few short, offset expansion joints — broken segments at
    // irregular places, never a full grid ruling the floor.
    for (let i = 0; i < 3; i++) {
      const px = rr(detailR, -15, 15);
      const pz = rr(detailR, -9.5, 9.5);
      if (nearPath(px, pz, 1.1)) continue;
      frame.box(px, 0.025, pz, rr(detailR, 0.8, 1.9), 0.014, 0.045, 0x3e4c42,
        (detailR() < 0.5 ? 0 : Math.PI / 2) + rr(detailR, -0.06, 0.06));
    }
    // Litter drifts where the garden sheds: bed feet, wall corners,
    // partition base. The walking lanes stay comparatively clear.
    for (const [lx, lz] of [[-8, -9.05], [8, -9.05], [-15.2, -4.2], [15.2, -4.2],
      [-8, 9.15], [9.5, 9.15], [-1.9, -1.2], [1.9, -1.2], [-12.5, 4.6], [13.5, 3.2]] as Array<[number, number]>) {
      fallenLeaves(lx, 0.032, lz, 0.95, 0.36, 12); // rebuild 30
    }
    // Door->elevator lane stays completely clean: no guide dashes,
    // no glow line — the threshold plate and skylight pool mark it.
  }
  // Path = one continuous worn ribbon (rebuild 20): a dark stone
  // underlay runs the full segment under near-flush plates with
  // hairline seams, a broad foot-worn centre, unbroken low edging
  // and only occasional wet streaks — no detached slabs floating on
  // the deck. Junctions overlap the ribbons under a worn plate.
  for (const path of [pathWest, pathEast]) {
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, az] = path[i]; const [bx, bz] = path[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const ang = Math.atan2(bz - az, bx - ax);
      const ux = Math.cos(ang); const uz = Math.sin(ang);
      const vx = -uz; const vz = ux;
      const plates = Math.max(1, Math.round(len / 1.52));
      const baseW = i === path.length - 2 ? 1.34 : 1.74; // door approach narrows
      // Continuous ribbon underlay: plates sit on one joined bed, so
      // seams read as joints in a pavement, never gaps between slabs.
      stoneSolid.box((ax + bx) / 2, 0.032, (az + bz) / 2,
        len + 0.34, 0.05, baseW * 0.97, 0x4f5f4c, -ang); // dark shadow gap under plates
      // Wet soil/moss creep spilling past the ribbon edges only.
      const under = Math.max(2, Math.round(len / 1.3));
      for (let k = 0; k < under; k++) {
        const t = (k + 0.5) / under;
        const off = (detailR() < 0.5 ? -1 : 1) * rr(detailR, 0.72, 1.0);
        groundPatch(ax + (bx - ax) * t + vx * off, 0.03, az + (bz - az) * t + vz * off,
          rr(detailR, 0.38, 0.62), rr(detailR, 0.26, 0.4),
          DAMP[Math.floor(detailR() * DAMP.length)], -ang + rr(detailR, -0.4, 0.4));
      }
      for (let sIdx = 0; sIdx < plates; sIdx++) {
        const t = (sIdx + 0.5) / plates;
        const plateW = baseW + rr(detailR, -0.025, 0.025);
        const perp = rr(detailR, -0.014, 0.014);
        const pcx = ax + (bx - ax) * t + vx * perp;
        const pcz = az + (bz - az) * t + vz * perp;
        const plen = len / plates - 0.02; // hairline joint only
        const yaw = -ang + rr(detailR, -0.007, 0.007);
        stoneSolid.box(pcx, 0.052 + rr(detailR, -0.002, 0.003), pcz, plen, 0.072, plateW,
          [0x8a9a84, 0x75856e, 0x97a78d, 0x6d7d68][Math.floor(detailR() * 4)], yaw);
        // Broad foot-worn centre running plate to plate (irregular
        // ground geometry, so wear melts in instead of striping).
        // Pale warm wear against the darker plates: the lane reads
        // as a walked route, not a blank grey ribbon.
        // Rebuild 30: two smaller, darker, offset wear patches —
        // one big pale ellipse per plate read as a puddle decal.
        for (const wo of [-0.24, 0.26]) {
          groundPatch(pcx + ux * plen * wo + vx * rr(detailR, -0.14, 0.14), 0.094,
            pcz + uz * plen * wo + vz * rr(detailR, -0.14, 0.14),
            plen * 0.27, plateW * 0.17,
            detailR() < 0.6 ? 0x9cab8c : 0x8fa07e, -ang + rr(detailR, -0.16, 0.16));
        }
        // Rare damp sheen only — no dark wet streak painted across
        // the plate (that was the mud-smear read).
        if (detailR() < 0.1) {
          const along = rr(detailR, -0.3, 0.3);
          sheenGeos.push({
            geo: groundGeo,
            m: m4(pcx + ux * along, 0.1, pcz + uz * along,
              -Math.PI / 2, 0, -ang, plen * 0.18, plateW * 0.13, 1),
          });
        }
        // Unbroken low edging kerb, segment to segment, with only
        // sparse moss/litter softening its outer foot.
        for (const es of [-1, 1]) {
          if (i === path.length - 2 && es === (pcx < 0 ? 1 : -1)) continue;
          const ex = pcx + vx * es * (plateW / 2 + 0.055);
          const ez = pcz + vz * es * (plateW / 2 + 0.055);
          frame.box(ex, 0.058, ez, plen * 0.99, 0.085, 0.075,
            detailR() < 0.5 ? 0x4c5c50 : 0x43544a, yaw);
          // Recessed warm edge light in the kerb, alternating sides
          // every other plate: the lane reads at a glance, no neon line.
          if ((sIdx + (es > 0 ? 1 : 0)) % 2 === 0) {
            glowStrip.box(ex - vx * es * 0.045, 0.082, ez - vz * es * 0.045,
              0.42, 0.024, 0.03, 0xe2ac5e, yaw);
            frame.box(ex - vx * es * 0.045, 0.1, ez - vz * es * 0.045,
              0.4, 0.018, 0.045, 0x46544a, yaw);
          }
          if (detailR() < 0.28) { // fern tuft softening the kerb foot (rebuild 30)
            heroLeaf.push(m4(ex + vx * es * 0.16, 0.03, ez + vz * es * 0.16,
              rr(detailR, -0.4, 0.1), detailR() * Math.PI * 2, rr(detailR, -0.2, 0.2),
              0.5, 0.44, 0.52), FERN_TINTS[Math.floor(detailR() * FERN_TINTS.length)]);
          }
          if (detailR() < 0.34) { // rebuild 30: moss hugs the kerb line
            groundPatch(ex, 0.04, ez, rr(detailR, 0.2, 0.32), rr(detailR, 0.13, 0.22),
              DAMP[Math.floor(detailR() * DAMP.length)], detailR() * Math.PI);
          }
          if (detailR() < 0.1) fallenLeaves(ex, 0.045, ez, 0.3, 0.18, 2);
        }
        // Rebuild 29 stepping detail, all flush in existing
        // collectors: a drainage grate recessed at alternating
        // plate edges (dark slot + three slats), an alternating
        // worn tread pad, damp wet bands hugging both edges and a
        // hairline joint groove — the ribbon reads maintained and
        // walked, not blank. Low keeps the plain plate.
        if (!low) {
          const gs = sIdx % 2 ? 1 : -1;
          const gx = pcx + vx * gs * (plateW / 2 - 0.17);
          const gz = pcz + vz * gs * (plateW / 2 - 0.17);
          frame.box(gx, 0.091, gz, 0.62, 0.014, 0.2, 0x2c3830, yaw);
          for (const so of [-0.18, 0.18]) {
            frame.box(gx + ux * so, 0.1, gz + uz * so, 0.07, 0.012, 0.17, 0x5d6f63, yaw);
          }
          const ts2 = sIdx % 2 ? -0.3 : 0.3;
          stoneSolid.box(pcx + vx * ts2, 0.091, pcz + vz * ts2,
            plen * 0.44, 0.012, 0.34, 0x9dab92, yaw + (sIdx % 2 ? 0.05 : -0.05)); // rebuild 30
          for (const es3 of [-1, 1]) {
            groundPatch(pcx + vx * es3 * (plateW / 2 - 0.1), 0.09,
              pcz + vz * es3 * (plateW / 2 - 0.1), plen * 0.42, 0.11,
              0x4c6046, -ang + rr(detailR, -0.06, 0.06));
          }
          frame.box(pcx + ux * (plen / 2 - 0.015), 0.09, pcz + uz * (plen / 2 - 0.015),
            0.03, 0.012, plateW * 0.92, 0x3c4a3e, yaw);
        }
        // Moss creep + litter ON the plate edges (Medium/High only,
        // Low scatter untouched): breaks the blank ribbon surface.
        if (!low && detailR() < 0.55) {
          const es2 = detailR() < 0.5 ? -1 : 1;
          groundPatch(pcx + vx * es2 * plateW * rr(detailR, 0.3, 0.44), 0.096,
            pcz + vz * es2 * plateW * rr(detailR, 0.3, 0.44),
            rr(detailR, 0.2, 0.34), rr(detailR, 0.12, 0.2),
            DAMP[Math.floor(detailR() * DAMP.length)], -ang + rr(detailR, -0.5, 0.5));
          fallenLeaves(pcx + vx * es2 * plateW * 0.36, 0.098,
            pcz + vz * es2 * plateW * 0.36, 0.34, 0.2, 3);
        }
      }
    }
    for (let i = 1; i < path.length - 1; i++) {
      stoneSolid.box(path[i][0], 0.052, path[i][1], 1.66, 0.072, 1.66, 0x87988a,
        Math.PI / 4 + rr(detailR, -0.015, 0.015));
      groundPatch(path[i][0], 0.092, path[i][1], 0.36, 0.26, 0x87987c, detailR() * Math.PI); // rebuild 30
      if (!low) { // junction drain grate + damp moss corners
        frame.box(path[i][0], 0.091, path[i][1], 0.52, 0.014, 0.52, 0x2c3830, Math.PI / 4);
        for (const so of [-0.16, 0, 0.16]) {
          frame.box(path[i][0] + so, 0.1, path[i][1], 0.06, 0.012, 0.44, 0x5d6f63, Math.PI / 4);
        }
        for (const [ox, oz] of [[-0.72, -0.72], [0.72, 0.72]] as Array<[number, number]>) {
          groundPatch(path[i][0] + ox, 0.04, path[i][1] + oz, 0.34, 0.24,
            DAMP[i % DAMP.length], detailR() * Math.PI);
        }
      }
    }
  }
  for (const side of [-1, 1]) { // spawn pads, worn like the path
    stoneSolid.box(side * 13, 0.052, -6.5, 2.5, 0.072, 2.5, 0x82927f, rr(detailR, -0.015, 0.015));
    for (const ts of [-0.42, 0.42]) {
      stoneSolid.box(side * 13 + rr(detailR, -0.2, 0.2), 0.09, -6.5 + ts,
        rr(detailR, 1.1, 1.7), 0.008, rr(detailR, 0.18, 0.26), 0x9dab98, rr(detailR, -0.04, 0.04));
    }
    groundPatch(side * 12.4, 0.1, -7.15, 0.42, 0.3, 0x8a9c84, detailR() * Math.PI);
    fallenLeaves(side * 13.6, 0.045, -7.5, 0.5, 0.28, 4);
    for (let k = 0; k < 3; k++) { // segmented edging, gaps left open
      frame.box(side * 13 - 0.82 + k * 0.82, 0.07, -7.8, 0.62, 0.1, 0.09, 0x7d8f80, rr(detailR, -0.04, 0.04));
      if (k !== 1) frame.box(side * 13 - 0.82 + k * 0.82, 0.07, -5.2, 0.62, 0.1, 0.09, 0x718374, rr(detailR, -0.04, 0.04));
    }
  }
  stoneSolid.box(0, 0.052, 4, 2.9, 0.072, 2.1, 0x87988a); // door threshold plate
  for (const ts of [-0.4, 0.4]) {
    stoneSolid.box(rr(detailR, -0.25, 0.25), 0.09, 4 + ts,
      rr(detailR, 1.3, 1.9), 0.008, 0.22, 0x9dab98, rr(detailR, -0.03, 0.03));
  }
  groundPatch(-0.85, 0.1, 4.55, 0.42, 0.28, 0x8a9c84, detailR() * Math.PI);
  fallenLeaves(1.05, 0.045, 3.35, 0.45, 0.26, 4);
  for (let k = 0; k < 3; k++) {
    frame.box(-0.98 + k * 0.98, 0.07, 3.0, 0.78, 0.1, 0.09, 0x7d8f80, rr(detailR, -0.04, 0.04));
  }

  /* ---- terraces: stepped soil beds against the walls -------------- */
  // Rebuild 19 mature architecture: each step is jittered stone
  // chunks (face/height/depth vary), protruding piers at intervals,
  // segmented coping with moss caps, a battered toe at the foot,
  // damp moss fronts and humus soil — no continuous lip, chamfer,
  // glow line or tilled ridge ruling the whole run.
  const terraceRun = (cx: number, cz: number, len: number, dirX: number, dirZ: number,
    drift: number, shrubs: boolean): void => {
    // Three steps rising toward the wall; (dirX,dirZ) points at the wall.
    const faceRy = Math.atan2(-dirX, -dirZ);
    for (let i = 0; i < 3; i++) {
      const h = 0.34 + i * 0.31;
      const off = (i - 1) * 0.46;
      const x = cx + dirX * off;
      const z = cz + dirZ * off;
      const alongX = Math.abs(dirZ) > 0.5;
      const chunks = Math.max(1, Math.round(len / 2.6));
      const chunkLen = len / chunks;
      for (let cIdx = 0; cIdx < chunks; cIdx++) {
        const t = -len / 2 + ((cIdx + 0.5) / chunks) * len;
        const tint = [0xa4b2a2, 0x96a696, 0xb0bca8, 0x9aa894][(cIdx + i) % 4];
        const faceJ = ((cIdx * 37 + i * 17) % 5 - 2) * 0.016;
        const depth = 0.5 + ((cIdx * 23 + i * 11) % 4 - 1.5) * 0.018;
        const ch = h + ((cIdx + i) % 3 - 1) * 0.014;
        const bx = x + (alongX ? t : dirX * faceJ);
        const bz = z + (alongX ? dirZ * faceJ : t);
        if (alongX) stoneSolid.box(bx, ch / 2, bz, chunkLen - 0.05, ch, depth, tint);
        else stoneSolid.box(bx, ch / 2, bz, depth, ch, chunkLen - 0.05, tint);
        // Segmented coping stone on the lip, yawed a touch, some
        // carrying a moss cap; chamfer segment under it.
        const lipX = bx - dirX * 0.24;
        const lipZ = bz - dirZ * 0.24;
        const copeYaw = rr(detailR, -0.02, 0.02);
        if (alongX) {
          frame.box(lipX, h + 0.028, lipZ, chunkLen - 0.1, 0.075, 0.15,
            cIdx % 2 ? 0x7d8f80 : 0x8a9a8c, copeYaw);
          frame.box(lipX, h - 0.055, lipZ - dirZ * 0.055, chunkLen - 0.14, 0.15, 0.04,
            0x93a494, 0, dirZ * 0.62);
          if (detailR() < 0.55) {
            soilSolid.box(lipX + rr(detailR, -0.5, 0.5), h + 0.072, lipZ,
              rr(detailR, 0.5, 1.1), 0.02, 0.12, 0x687a58, copeYaw);
          }
        } else {
          frame.box(lipX, h + 0.028, lipZ, 0.15, 0.075, chunkLen - 0.1,
            cIdx % 2 ? 0x7d8f80 : 0x8a9a8c, copeYaw);
          frame.box(lipX - dirX * 0.055, h - 0.055, lipZ, 0.04, 0.15, chunkLen - 0.14,
            0x93a494, 0, 0, -dirX * 0.62);
          if (detailR() < 0.55) {
            soilSolid.box(lipX, h + 0.072, lipZ + rr(detailR, -0.5, 0.5),
              0.12, 0.02, rr(detailR, 0.5, 1.1), 0x687a58, copeYaw);
          }
        }
        // Damp moss front creeping up the stone face.
        dampFront(bx - dirX * (depth / 2 + 0.014), i === 0 ? h * 0.4 : h - 0.16,
          bz - dirZ * (depth / 2 + 0.014), chunkLen * rr(detailR, 0.4, 0.65),
          i === 0 ? h * 0.58 : 0.26, faceRy,
          DAMP[Math.floor(detailR() * DAMP.length)]);
        // Battered toe slab leaning at the foot of the lowest step.
        if (i === 0 && detailR() < 0.8) {
          if (alongX) {
            stoneSolid.box(bx, 0.07, bz - dirZ * 0.34, chunkLen * rr(detailR, 0.6, 0.92),
              0.16, 0.05, 0x8a988c, copeYaw, dirZ * 0.5);
          } else {
            stoneSolid.box(bx - dirX * 0.34, 0.07, bz, 0.05, 0.16,
              chunkLen * rr(detailR, 0.6, 0.92), 0x8a988c, copeYaw, 0, -dirX * 0.5);
          }
        }
        // Protruding pier at alternate seams, capped with moss.
        const seamT = -len / 2 + (cIdx / chunks) * len;
        if (cIdx > 0 && cIdx % 2 === 0) {
          const px = x + (alongX ? seamT : -dirX * 0.3);
          const pz = z + (alongX ? -dirZ * 0.3 : seamT);
          if (alongX) stoneSolid.box(px, (h + 0.08) / 2, pz, 0.2, h + 0.08, 0.14, 0x8b9a8c);
          else stoneSolid.box(px, (h + 0.08) / 2, pz, 0.14, h + 0.08, 0.2, 0x8b9a8c);
          soilSolid.box(px, h + 0.09, pz, alongX ? 0.24 : 0.16, 0.025,
            alongX ? 0.16 : 0.24, 0x687a58);
        }
        // No light seam on garden architecture: glow belongs to
        // consoles and puzzle flora only, so beds read as stone/soil.
      }
      // Humus soil inset from the coping; planting grows only from
      // this soil, inset from every edge (bed registration unchanged).
      soilSolid.box(x, h + 0.035, z, alongX ? len - 0.12 : 0.42, 0.07, alongX ? 0.42 : len - 0.12, 0x6e5c46);
      soilDetail(x, h + 0.072, z,
        alongX ? len / 2 - 0.35 : 0.15, alongX ? 0.15 : len / 2 - 0.35,
        Math.round(len * 1.15));
      // Broken moss strip along the back of the soil.
      for (let k = 0; k < Math.round(len / 1.7); k++) {
        const t = -len / 2 + 0.7 + k * 1.7 + rr(detailR, -0.3, 0.3);
        soilSolid.box(x + dirX * 0.15 + (alongX ? t : 0), h + 0.078,
          z + dirZ * 0.15 + (alongX ? 0 : t),
          alongX ? rr(detailR, 0.7, 1.3) : 0.13, 0.024,
          alongX ? 0.13 : rr(detailR, 0.7, 1.3), 0x687a58, rr(detailR, -0.03, 0.03));
      }
      registerBed(x, z, alongX ? len / 2 - 0.35 : 0.15, alongX ? 0.15 : len / 2 - 0.35, h + 0.07);
      if (alongX) plantRow(x - len / 2 + 0.65, x + len / 2 - 0.65, h + 0.07, z, drift + i);
      else plantCol(z - len / 2 + 0.65, z + len / 2 - 0.65, h + 0.07, x, drift + i);
      // Mid layer: shrubs on the middle step, spaced, behind the row.
      if (shrubs && i === 1) {
        const n = Math.max(2, Math.round(len / 3.4));
        for (let k = 0; k < n; k++) {
          const t = -len / 2 + ((k + 0.5) / n) * len + 0.55;
          if (alongX) shrub(x + t, h + 0.07, z + dirZ * 0.1, rr(r, 0.85, 1.05), k * 1.7 + cx);
          else shrub(x + dirX * 0.1, h + 0.07, z + t, rr(r, 0.8, 0.95), k * 1.7 + cz);
        }
      }
    }
  };
  for (const side of [-1, 1]) {
    terraceRun(side * 8.6, -10.42, 15, 0, -1, side > 0 ? 0 : 3, false); // south beds
    addCollider(colliders, side * 8.6, -10.42, 15, 1.5, 'eden-terrace-s');
    terraceRun(side * 9.4, 10.5, 11.4, 0, 1, side > 0 ? 2 : 5, true);   // north beds
    addCollider(colliders, side * 9.4, 10.55, 11.4, 1.45, 'eden-terrace-n');
    for (const [zc, len] of [[-8.6, 2.2], [-3.4, 2.4], [1.2, 2.6]] as Array<[number, number]>) {
      terraceRun(side * 16.42, zc, len, side, 0, 1, false);            // side-wall beds
      addCollider(colliders, side * 16.42, zc, 1.35, len, 'eden-terrace-side');
    }
    // Low weathered-stone planter along the north wall (z=4), door
    // gap kept: jittered chunks, piers, segmented coping, damp front.
    for (let cIdx = 0; cIdx < 5; cIdx++) {
      const px = side * (3.94 + cIdx * 2.48);
      const depth = 0.58 + ((cIdx * 19) % 3 - 1) * 0.025;
      stoneSolid.box(px, 0.26, 3.42 + ((cIdx % 3) - 1) * 0.014, 2.43, 0.52, depth,
        [0xa4b2a2, 0x96a696, 0xb0bca8][cIdx % 3]);
      frame.box(px, 0.55, 3.42, 2.34, 0.07, 0.68, cIdx % 2 ? 0x7d8f80 : 0x8a9a8c,
        rr(detailR, -0.015, 0.015));
      frame.box(px, 0.47, 3.42 - depth / 2 - 0.02, 2.3, 0.15, 0.04, 0x93a494, 0, -0.62);
      if (detailR() < 0.7) {
        soilSolid.box(px + rr(detailR, -0.6, 0.6), 0.592, 3.2,
          rr(detailR, 0.6, 1.2), 0.02, 0.13, 0x687a58);
      }
      dampFront(px + rr(detailR, -0.4, 0.4), 0.2, 3.42 - depth / 2 - 0.014,
        rr(detailR, 0.9, 1.5), 0.3, Math.PI, DAMP[Math.floor(detailR() * DAMP.length)]);
      // Mature metalwork: a continuous band + vertical straps over
      // the stone face, so the run reads as built planter, not boxes.
      frame.box(px, 0.42, 3.42 - depth / 2 - 0.016, 2.4, 0.055, 0.032, 0x5d6f63);
      frame.box(px, 0.1, 3.42 - depth / 2 - 0.016, 2.4, 0.04, 0.032, 0x52645a);
      for (const strapOff of [-0.8, 0, 0.8]) {
        frame.box(px + strapOff, 0.26, 3.42 - depth / 2 - 0.018, 0.07, 0.46, 0.034, 0x52645a);
      }
      if (cIdx > 0 && cIdx % 2 === 0) {
        stoneSolid.box(side * (2.7 + cIdx * 2.48), 0.3, 3.08, 0.2, 0.6, 0.14, 0x8b9a8c);
        soilSolid.box(side * (2.7 + cIdx * 2.48), 0.61, 3.08, 0.24, 0.025, 0.16, 0x687a58);
      }
    }
    soilSolid.box(side * 8.9, 0.56, 3.42, 12.2, 0.06, 0.48, 0x6e5c46);
    soilDetail(side * 8.9, 0.592, 3.42, 5.85, 0.16, 15);
    addCollider(colliders, side * 8.9, 3.45, 12.4, 0.62, 'eden-planter');
    registerBed(side * 8.9, 3.42, 5.9, 0.16, 0.59);
    plantRow(side * 3.3, side * 14.5, 0.59, 3.42, side > 0 ? 1 : 4);
    shrub(side * 3.45, 0.59, 3.42, 0.8, side * 2.2);
    shrub(side * 14.35, 0.59, 3.42, 0.85, side * 3.1);
    // Planters flanking the partition, with gaps at the path bend:
    // segmented wall/coping, outer piers, damp face, humus top.
    for (const [zc, len] of [[-7.8, 3.2], [-3.4, 3.4], [1.4, 3.2]] as Array<[number, number]>) {
      for (let k = 0; k < 3; k++) {
        const pz = zc - len / 2 + ((k + 0.5) / 3) * len;
        stoneSolid.box(side * (0.88 + ((k % 3) - 1) * 0.016), 0.24, pz,
          0.72, 0.48, len / 3 - 0.05, [0x9cab9c, 0x8fa294, 0xa8b6a4][k % 3]);
        frame.box(side * 0.88, 0.505, pz, 0.82, 0.065, len / 3 - 0.09,
          k % 2 ? 0x7d8f80 : 0x8a9a8c, rr(detailR, -0.02, 0.02));
        frame.box(side * 1.262, 0.38, pz, 0.032, 0.055, len / 3 - 0.08, 0x5d6f63);
        frame.box(side * 1.262, 0.24, pz, 0.034, 0.42, 0.07, 0x52645a);
        dampFront(side * 1.255, 0.18, pz, len / 3 * rr(detailR, 0.4, 0.65), 0.28,
          side * Math.PI / 2, DAMP[Math.floor(detailR() * DAMP.length)]);
      }
      for (const pz of [zc - len / 2 + 0.12, zc + len / 2 - 0.12]) {
        stoneSolid.box(side * 1.22, 0.29, pz, 0.14, 0.58, 0.2, 0x8b9a8c);
        soilSolid.box(side * 1.22, 0.59, pz, 0.16, 0.025, 0.24, 0x687a58);
      }
      soilSolid.box(side * 0.88, 0.52, zc, 0.6, 0.05, len - 0.12, 0x6e5c46);
      soilDetail(side * 0.88, 0.547, zc, 0.18, len / 2 - 0.35, 5);
      addCollider(colliders, side * 0.88, zc, 0.78, len, 'eden-partition-planter');
      registerBed(side * 0.88, zc, 0.18, len / 2 - 0.35, 0.55);
      plantCol(zc - len / 2 + 0.45, zc + len / 2 - 0.45, 0.55, side * 0.88, side > 0 ? 2 : 5);
    }
  }

  /* ---- island beds: the mid-room clusters, lanes kept around them -- */
  // Rebuild 19: segmented stone walls with jittered faces, corner
  // piers with moss caps, segmented coping, damp moss fronts on all
  // faces, humus soil and an irregular moss/litter apron creeping
  // onto the deck — the rectangular moss mat and ruled light rim
  // that made these read as boxes are gone. Collider/bed unchanged.
  const islandBed = (cx: number, cz: number, w: number, d: number, drift: number): void => {
    const h = 0.36;
    // Long walls in jittered chunks; short walls single stones.
    for (const fz of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const px = cx - w / 2 + ((k + 0.5) / 4) * w;
        stoneSolid.box(px, h / 2, cz + fz * (d / 2 - 0.09) + ((k % 3) - 1) * 0.012,
          w / 4 - 0.045, h + ((k % 3) - 1) * 0.012, 0.19,
          [0xa8b6a4, 0x9cab9c, 0xb2bda9, 0x93a492][(k + (fz > 0 ? 1 : 0)) % 4]);
        frame.box(px, h + 0.03, cz + fz * (d / 2 - 0.09), w / 4 - 0.09, 0.075, 0.3,
          k % 2 ? 0x7d8f80 : 0x8a9a8c, rr(detailR, -0.02, 0.02));
        // Metal band + strap over each stone chunk: built planter
        // hardware catching light on the shaded faces too.
        frame.box(px, h - 0.08, cz + fz * (d / 2 + 0.014), w / 4 - 0.06, 0.055, 0.03, 0x5d6f63);
        frame.box(px, 0.08, cz + fz * (d / 2 + 0.014), w / 4 - 0.06, 0.04, 0.03, 0x52645a);
        frame.box(px + w / 8 - 0.02, h / 2, cz + fz * (d / 2 + 0.016), 0.07, h - 0.05, 0.032, 0x52645a);
        if (detailR() < 0.6) {
          soilSolid.box(px + rr(detailR, -0.22, 0.22), h + 0.065, cz + fz * (d / 2 - 0.09),
            rr(detailR, 0.3, 0.55), 0.02, 0.18, 0x687a58);
        }
        dampFront(px + rr(detailR, -0.18, 0.18), h * 0.36, cz + fz * (d / 2 + 0.014),
          w / 4 * rr(detailR, 0.42, 0.68), h * 0.52, fz > 0 ? 0 : Math.PI,
          DAMP[Math.floor(detailR() * DAMP.length)]);
      }
      // Battered toe stones leaning at the foot, intermittent.
      for (let k = 0; k < 3; k++) {
        if (detailR() < 0.25) continue;
        stoneSolid.box(cx - w / 2 + ((k + 0.5) / 3) * w + rr(detailR, -0.2, 0.2),
          0.06, cz + fz * (d / 2 + 0.09), rr(detailR, 0.55, 0.85), 0.14, 0.05,
          0x8a988c, rr(detailR, -0.04, 0.04), -fz * 0.48);
      }
    }
    for (const fx of [-1, 1]) {
      // Both short faces share the long-face stone values: the east
      // face no longer drops to a black slab in shade.
      stoneSolid.box(cx + fx * (w / 2 - 0.09), h / 2, cz, 0.19, h, d - 0.36,
        fx < 0 ? 0xa8b6a4 : 0x9cab9c);
      for (let k = 0; k < 2; k++) {
        const pz = cz - d / 4 + k * (d / 2);
        frame.box(cx + fx * (w / 2 - 0.09), h + 0.03, pz, 0.3, 0.075, d / 2 - 0.09,
          k % 2 ? 0x718374 : 0x7d8f80, rr(detailR, -0.02, 0.02));
        frame.box(cx + fx * (w / 2 + 0.014), h - 0.08, pz, 0.03, 0.055, d / 2 - 0.08, 0x5d6f63);
        frame.box(cx + fx * (w / 2 + 0.016), h / 2, pz + d / 8 - 0.02, 0.032, h - 0.05, 0.07, 0x52645a);
        dampFront(cx + fx * (w / 2 + 0.014), h * 0.36, pz,
          d / 2 * rr(detailR, 0.4, 0.62), h * 0.5, fx * Math.PI / 2,
          DAMP[Math.floor(detailR() * DAMP.length)]);
      }
    }
    // Corner piers, proud of the walls, moss-capped.
    for (const px of [-1, 1]) for (const pz of [-1, 1]) {
      stoneSolid.box(cx + px * (w / 2 - 0.03), (h + 0.16) / 2, cz + pz * (d / 2 - 0.03),
        0.17, h + 0.16, 0.17, 0x8b9a8c);
      frame.box(cx + px * (w / 2 - 0.03), h + 0.155, cz + pz * (d / 2 - 0.03),
        0.22, 0.045, 0.22, 0x5d6f63, rr(detailR, -0.03, 0.03));
      soilSolid.box(cx + px * (w / 2 - 0.03), h + 0.19, cz + pz * (d / 2 - 0.03),
        0.17, 0.025, 0.17, 0x687a58, rr(detailR, -0.06, 0.06));
    }
    soilSolid.box(cx, h - 0.02, cz, w - 0.3, 0.08, d - 0.3, 0x6e5c46);
    soilDetail(cx, h + 0.022, cz, w / 2 - 0.36, d / 2 - 0.36, 9);
    // Irregular moss/litter apron creeping onto the deck.
    for (let k = 0; k < 5; k++) {
      const px = cx - w / 2 + (k / 4) * w + rr(detailR, -0.24, 0.24);
      for (const fz of [-1, 1]) {
        groundPatch(px, 0.03 + detailR() * 0.006, cz + fz * (d / 2 + rr(detailR, 0.12, 0.26)),
          rr(detailR, 0.32, 0.5), rr(detailR, 0.18, 0.3),
          DAMP[Math.floor(detailR() * DAMP.length)], detailR() * Math.PI);
      }
    }
    fallenLeaves(cx, 0.04, cz - d / 2 - 0.3, w / 2, 0.2, 5);
    fallenLeaves(cx, 0.04, cz + d / 2 + 0.3, w / 2, 0.2, 4);
    addCollider(colliders, cx, cz, w, d, 'eden-island-bed');
    registerBed(cx, cz, w / 2 - 0.34, d / 2 - 0.34, h + 0.02);
    // South row: flower drifts facing the approach lane. North row:
    // shrubs and ferns as the mid layer behind them.
    plantRow(cx - w / 2 + 0.55, cx + w / 2 - 0.55, h + 0.02, cz - d / 2 + 0.44, drift);
    const n = Math.max(3, Math.round(w / 1.05));
    for (let i = 0; i < n; i++) {
      const x = cx - w / 2 + 0.55 + ((w - 1.1) * (i + 0.5)) / n;
      if (i % 2 === 0) shrub(x, h + 0.02, cz + d / 2 - 0.46, rr(r, 0.95, 1.15), i * 1.9 + cx);
      else fernSpots.push({ x, y: h + 0.02, z: cz + d / 2 - 0.46, s: rr(r, 0.85, 1.0), c: 0 });
    }
  };
  islandBed(-8.8, -2.6, 3.2, 1.5, 4);
  islandBed(8.8, -2.6, 3.2, 1.5, 1);
  islandBed(9.5, 7.6, 3.6, 1.7, 2); // east north hall, balancing the pond

  /* ---- ground-cover carpets: ordered moss/soil drifts (rebuild 27) - */
  // The open deck between path, beds and consoles was bare grey. Low
  // planted carpets now flank the lanes: layered soil/moss ground,
  // humus detail, moss boulders, and ordered fern/grass/flower drifts
  // registered as beds (plantable() still vetoes console/trunk/pond/
  // door spots). Height stays under ~0.4 m and centres keep >1.6 m
  // from the path centreline, so no collider and no lane blockage.
  {
    const carpet = (cx: number, cz: number, rx: number, rz: number,
      drift: number): void => {
      // Deep humus -> saturated moss layers: a clear value/hue step
      // from the pale deck (rebuild-27 carpets melted into it).
      groundPatch(cx, 0.032, cz, rx, rz, 0x4e4230, cx * 0.4);
      groundPatch(cx + rx * 0.24, 0.04, cz - rz * 0.2, rx * 0.78, rz * 0.8,
        0x4f7040, cz * 0.5);
      groundPatch(cx - rx * 0.3, 0.047, cz + rz * 0.24, rx * 0.62, rz * 0.66,
        0x61854e, cx + cz);
      soilDetail(cx, 0.052, cz, rx * 0.82, rz * 0.8, 9);
      registerBed(cx, cz, rx * 0.98, rz * 0.98, 0.04, true);
      for (let i = 0; i < 3; i++) { // moss boulders anchoring the drift
        const a = drift + i * 2.2;
        const bx = cx + Math.cos(a) * rx * 0.62;
        const bz = cz + Math.sin(a) * rz * 0.6;
        const bs = rr(detailR, 0.2, 0.34);
        rocks.push(m4(bx, bs * 0.42, bz, rr(detailR, -0.25, 0.25),
          detailR() * Math.PI, rr(detailR, -0.25, 0.25),
          bs, bs * 0.62, bs * 0.85), i % 2 ? 0x7e9478 : 0x8b9a80);
      }
      // Ordered drifts: fern row down the middle, grass grid around,
      // flower colour pairs along the front edge.
      const fernN = Math.max(3, Math.round(rx * (low ? 1.7 : 2.3)));
      for (let i = 0; i < fernN; i++) {
        const fx = cx - rx * 0.66 + (i / Math.max(1, fernN - 1)) * rx * 1.32;
        fernSpots.push({
          x: fx + rr(detailR, -0.12, 0.12), y: 0.04,
          z: cz + ((i % 2) - 0.5) * rz * 0.55 + rr(detailR, -0.1, 0.1),
          s: rr(detailR, 0.95, 1.22), c: 0,
        });
      }
      const gxMax = low ? 2 : 3;
      for (let gx = -gxMax; gx <= gxMax; gx++) {
        for (let gz = -1; gz <= 1; gz++) {
          grassSpots.push({
            x: cx + gx * rx * (low ? 0.36 : 0.27) + rr(detailR, -0.16, 0.16), y: 0.04,
            z: cz + gz * rz * 0.52 + rr(detailR, -0.14, 0.14),
            s: rr(detailR, 1.1, 1.55), c: 0,
          });
        }
      }
      const flowerN = low ? 6 : 8;
      for (let i = 0; i < flowerN; i++) {
        const fx = cx - rx * 0.72 + (i / (flowerN - 1)) * rx * 1.44;
        flowerSpots.push({
          x: fx + rr(detailR, -0.1, 0.1), y: 0.04,
          z: cz + rz * 0.62 + rr(detailR, -0.08, 0.08),
          s: rr(detailR, 1.05, 1.3),
          c: (Math.floor(i / 2) + drift) % FLOWER_COLORS.length,
        });
      }
      fallenLeaves(cx, 0.058, cz, rx * 0.85, rz * 0.8, 8);
      // Rebuild 29 ordered edge: tangential stone edging segments
      // with root gaps, a moss/litter fringe melting into the deck
      // and an inset grass ring — the carpet reads planted and
      // bounded, and nothing grows past its edge onto path/deck.
      const edgeN = low ? 6 : 10;
      for (let i = 0; i < edgeN; i++) {
        if (i % 5 === 4) continue; // gap where roots/litter spill
        const a = (i / edgeN) * Math.PI * 2 + drift * 0.35;
        const ex = cx + Math.cos(a) * rx * 1.02;
        const ez = cz + Math.sin(a) * rz * 1.04;
        frame.box(ex, 0.055, ez, rr(detailR, 0.42, 0.62), 0.09, 0.11,
          i % 2 ? 0x718374 : 0x7d8f80, -a + Math.PI / 2 + rr(detailR, -0.05, 0.05));
        if (i % 2 === 0) {
          groundPatch(cx + Math.cos(a) * rx * 1.14, 0.03, cz + Math.sin(a) * rz * 1.18,
            rr(detailR, 0.3, 0.44), rr(detailR, 0.18, 0.28),
            DAMP[(i + drift) % DAMP.length], detailR() * Math.PI);
          const ps = i % 4 === 0 ? rr(detailR, 0.1, 0.16) : 0;
          if (ps > 0) rocks.push(m4(cx + Math.cos(a + 0.3) * rx * 1.1, ps * 0.4,
            cz + Math.sin(a + 0.3) * rz * 1.12, rr(detailR, -0.25, 0.25),
            detailR() * Math.PI, rr(detailR, -0.25, 0.25), ps, ps * 0.6, ps * 0.85),
          0x8b9a80);
        }
        if (i % 2 === 0) grassSpots.push({
          x: cx + Math.cos(a) * rx * 0.8, y: 0.04,
          z: cz + Math.sin(a) * rz * 0.78, s: rr(detailR, 0.85, 1.15), c: 0,
        });
      }
    };
    for (const side of [-1, 1]) {
      carpet(side * 5.3, -7.7, 2.15, 1.05, side > 0 ? 1 : 4);   // south clearing
      carpet(side * 11.9, -4.35, 1.7, 0.95, side > 0 ? 3 : 0);  // spawn-path flank
      carpet(side * 6.3, -0.7, 1.95, 1.0, side > 0 ? 2 : 5);    // mid-room west/east
      carpet(side * 12.3, 0.75, 1.65, 1.05, side > 0 ? 4 : 1);  // console field
      carpet(side * 4.7, 1.95, 1.55, 0.9, side > 0 ? 0 : 3);    // door approach flank
      if (!low) { // rebuild-27 audit voids: grey deck right/left of path
        carpet(side * 14.9, -4.9, 0.95, 0.85, side > 0 ? 5 : 2); // spawn-side wall foot, clear of pad/terrace
        carpet(side * 3.3, -5.4, 1.15, 0.85, side > 0 ? 0 : 3); // partition flank, clear of path bend
      }
    }
    carpet(4.3, 6.5, 1.7, 1.0, 2); // east north hall (pond balances west)
    if (!low) { // rebuild-29 voids: north terrace feet + east hall
      carpet(-4.7, 8.95, 1.25, 0.72, 1);
      carpet(4.7, 8.95, 1.25, 0.72, 4);
      carpet(12.9, 5.65, 1.3, 0.8, 3);
    }
  }

  /* ---- hero flowers: only in beds, in ordered rows ----------------- */
  const heroFlower = (x: number, y: number, z: number, h: number, headRIn: number,
    color: number, tilt: number, phase: number, centreColor = 0x8a6a3e,
    puzzle = false): void => {
    const headR = headRIn * 0.36; // mature landmark bloom, readable at range
    const lean = rr(r, -0.07, 0.07);
    const base = V3(x, y, z);
    const mid = V3(x + lean * 0.4, y + h * 0.55, z + rr(r, -0.04, 0.04));
    const headPos = V3(x + lean, y + h, z);
    heroStem.push(m4Between(base, mid, puzzle ? 0.042 : 0.03));
    heroStem.push(m4Between(mid, headPos, puzzle ? 0.028 : 0.021));
    buds.push(m4(mid.x, mid.y, mid.z, 0, phase, 0, 0.038, 0.05, 0.038), 0x5d7a52); // stem node
    // Basal leaves kept short so they stay over the soil, not sprawling
    // through the planter lip or a neighbouring trunk.
    for (let i = 0; i < 3; i++) {
      const a = phase + i * 2.1;
      heroLeaf.push(m4(x, y + 0.04, z, 0.3, a, 0,
        puzzle ? 0.62 : 0.5, puzzle ? 0.42 : 0.34, puzzle ? 0.52 : 0.36),
      puzzle ? [0x546e50, 0x465e44, 0x5d7856][i % 3] : FERN_TINTS[i % FERN_TINTS.length]);
    }
    heroLeaf.push(m4(mid.x, mid.y, mid.z, 0.3, phase * 1.7, 0, 0.54, 0.36, 0.33), FERN_TINTS[1]);
    if (puzzle) {
      // Two broad stem leaves at staggered heights: a planted bloom
      // with foliage mass, not a plastic tulip on a bare stick.
      for (const [ly, la] of [[0.38, phase + 0.9], [0.68, phase + 3.4]] as Array<[number, number]>) {
        heroLeaf.push(m4(x + lean * ly, y + h * ly, z, 0.48, la, 0,
          0.72, 0.46, 0.66), ly < 0.5 ? 0x4e684a : 0x587452);
      }
    }
    const headM = new THREE.Matrix4().compose(
      headPos, new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, phase * 1.7, 0)), V3(1, 1, 1));
    // Cupped bell: petals stand up and overlap around a recessed
    // centre, tips curling out — a nodding bloom, never a flat
    // starburst disc seen from above.
    // Rebuild 15: puzzle petals are deepened toward a grey-brown
    // shadow and varied per petal/ring (flat saturated pink read as
    // plastic tulip); sequence hue stays readable, value drops.
    // Puzzle petals are pulled toward grey-green shadow so the
    // sequence hue reads deep and grown, never saturated plastic.
    const petalCol = (f: number): number => puzzle
      ? new THREE.Color(color).lerp(new THREE.Color(0x3a4038), 0.03)
        .multiplyScalar(f).getHex()
      : new THREE.Color(color).lerp(new THREE.Color(0x44483e), 0.1)
        .multiplyScalar(f).getHex();
    const ring = (n: number, rad: number, len: number, lift: number, cup: number, col: number): void => {
      for (let i = 0; i < n; i++) {
        // Per-petal jitter (rebuild 19): angle, radius, length, cup
        // and value all vary, so the bloom is a grown flower with a
        // broken outline, not a stamped rosette. Puzzle blooms stay
        // saturated/readable; only the regularity goes.
        const a = (i / n) * Math.PI * 2 + phase + (i % 2) * 0.14 + rr(detailR, -0.09, 0.09);
        const plen = len * rr(detailR, 0.86, 1.14);
        const local = m4(Math.sin(a) * rad * rr(detailR, 0.9, 1.1),
          lift + rr(detailR, -0.14, 0.14) * headR, Math.cos(a) * rad * rr(detailR, 0.9, 1.1),
          cup + rr(detailR, -0.16, 0.16), a, (i % 2 ? 0.16 : -0.16) + rr(detailR, -0.12, 0.12),
          plen * (puzzle ? 0.25 : 0.27) * rr(detailR, 0.82, 1.1), plen * 0.15, plen * 0.86);
        heroPetal.push(headM.clone().multiply(local),
          new THREE.Color(col).multiplyScalar(rr(detailR, 0.82, 1.16)).getHex());
      }
    };
    // More, narrower petals in three cupped whorls with a drooping
    // outer ring: a nodding bell silhouette, not a rosette disc.
    ring(9, headR * 0.44, headR * 1.18, -headR * 0.16, puzzle ? -0.78 : -1.0, petalCol(puzzle ? 1.16 : 0.84)); // rebuild 30
    ring(7, headR * 0.26, headR * 0.86, headR * 0.08, puzzle ? -1.08 : -1.24, petalCol(puzzle ? 1.32 : 0.96));
    ring(5, headR * 0.1, headR * 0.52, headR * 0.28, puzzle ? -1.34 : -1.44, petalCol(puzzle ? 1.48 : 1.04)); // inner cup
    // Two closed side buds on short stalks: cluster, not single disc.
    for (const bs of [-1, 1]) {
      const budPos = V3(x + lean + bs * headR * 1.15, y + h - headR * 0.85, z + bs * headR * 0.4);
      heroStem.push(m4Between(mid, budPos, 0.011));
      buds.push(m4(budPos.x, budPos.y + headR * 0.3, budPos.z, bs * 0.42, phase, bs * 0.36,
        headR * 0.26, headR * 0.52, headR * 0.26), petalCol(0.72));
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + phase + 0.3;
      const local = m4(Math.sin(a) * headR * 0.2, -headR * 0.2, Math.cos(a) * headR * 0.2,
        0.68, a, 0, headR * 1.05, headR * 0.85, headR * 1.35);
      heroLeaf.push(headM.clone().multiply(local), puzzle ? 0x4e684a : FERN_TINTS[0]);
    }
    // Domed centre + stamen ring. Puzzle blooms route centre/stamens
    // through the unlit collector in their sequence colour (controlled
    // glow, findable without burning to white); ordinary blooms keep
    // the warm emissive centre.
    const centreSink = puzzle ? puzzleCentre : heroCentre;
    centreSink.push(headM.clone().multiply(
      m4(0, headR * (puzzle ? 0.02 : 0.04), 0, 0, 0, 0,
        headR * (puzzle ? 0.4 : 0.3), headR * (puzzle ? 0.31 : 0.24),
        headR * (puzzle ? 0.4 : 0.3))),
    puzzle ? 0xffc978 : centreColor); // rebuild 30: heart reads at range
    if (puzzle) { // faint halo + drifting motes, one Points draw total
      puzzleGlowPts.push(headPos.clone().add(V3(0, headR * 0.15, 0)));
      for (let i = 0; i < 3; i++) {
        const a = phase + i * 2.2;
        puzzleGlowPts.push(headPos.clone().add(V3(
          Math.cos(a) * headR * 1.5, headR * (0.3 + i * 0.28), Math.sin(a) * headR * 1.5)));
      }
    }
    // Stamens: elongated filaments leaning outward with amber anther
    // tips, two staggered rings on puzzle blooms so the heart reads
    // at gameplay distance instead of a flat pale dot.
    const stamenRings: Array<[number, number, number, number]> = puzzle
      ? [[7, 0.34, 0.3, 0xe8cf9a], [5, 0.2, 0.44, 0xc99a52]]
      : [[6, 0.3, 0.26, 0xcbb27e]];
    for (const [n, radK, liftK, col] of stamenRings) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + phase + radK * 3;
        centreSink.push(headM.clone().multiply(m4(
          Math.sin(a) * headR * radK, headR * liftK, Math.cos(a) * headR * radK,
          Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55,
          headR * 0.05, headR * (puzzle ? 0.18 : 0.11), headR * 0.05)), col);
      }
    }
  };
  // Ordered hero rows on the middle south step and the north planter:
  // even spacing, colour sequence running along the bed.
  for (const side of [-1, 1]) {
    [4.4, 7.2, 10.0, 12.8].forEach((ax, i) => {
      heroFlower(side * ax, 0.72, -10.42, rr(r, 0.85, 1.0), 0.42,
        FLOWER_COLORS[(i + (side > 0 ? 0 : 3)) % FLOWER_COLORS.length], rr(r, 0.3, 0.5), i * 1.31 + side);
    });
    [5.6, 8.9, 12.2].forEach((ax, i) => {
      heroFlower(side * ax, 0.59, 3.42, rr(r, 0.8, 0.95), 0.4,
        FLOWER_COLORS[(i + (side > 0 ? 2 : 5)) % FLOWER_COLORS.length], rr(r, 0.3, 0.5), i * 1.7 + side * 2);
    });
    [6.8, 11.8].forEach((ax, i) => {
      heroFlower(side * ax, 0.72, 10.5, rr(r, 0.8, 0.95), 0.4,
        FLOWER_COLORS[(i + (side > 0 ? 4 : 1)) % FLOWER_COLORS.length], rr(r, 0.3, 0.5), i * 2.1 + side);
    });
  }
  // Puzzle flora: one saturated hero bloom in its own stone-ring bed
  // beside its console, ringed by four small blooms of the same colour.
  // The bed is offset clear of the console footprint and approach lane.
  for (const c of consoleSpots) {
    if (c.puzzle === undefined) continue;
    const bx = c.x + (c.bedDx ?? 1.18);
    const bz = c.z + (c.bedDz ?? 0);
    // Dedicated bed (rebuild 19): low octagonal plinth buried under
    // an irregular ring of weathered stones with moss in the joints,
    // humus soil with litter, and only alternate dim sequence-glow
    // segments — findable by the bloom, not by a neon octagon.
    // Layered soil mound inside a weathered stone ring: no rotated
    // square slabs, no octagonal plinth read.
    groundPatch(bx, 0.05, bz, 0.68, 0.62, 0x6a5f4c, c.x);
    groundPatch(bx, 0.1, bz, 0.54, 0.49, 0x716452, c.x + 0.7);
    groundPatch(bx, 0.14, bz, 0.42, 0.38, 0x776a54, c.x + 1.4);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + rr(detailR, -0.09, 0.09);
      const rad = rr(detailR, 0.52, 0.62);
      const rs = rr(detailR, 0.13, 0.21);
      rocks.push(m4(bx + Math.cos(a) * rad, rr(detailR, 0.1, 0.17), bz + Math.sin(a) * rad,
        rr(detailR, -0.3, 0.3), detailR() * Math.PI, rr(detailR, -0.3, 0.3),
        rs, rs * rr(detailR, 0.62, 0.9), rs * rr(detailR, 0.8, 1.15)),
      [0x8b9284, 0x7e8c80, 0x9aa294][i % 3]);
      if (i % 2 === 0) { // low tangential kerb stones between rocks
        frame.box(bx + Math.cos(a) * 0.66, 0.035, bz + Math.sin(a) * 0.66,
          0.34, 0.07, 0.09, 0x66766a, -a + Math.PI / 2);
      }
      if (i % 3 === 0) { // sequence markers, readable not neon
        glowStrip.box(bx + Math.cos(a) * 0.7, 0.05, bz + Math.sin(a) * 0.7,
          0.26, 0.02, 0.03, PUZZLE_DIM[c.puzzle], -a + Math.PI / 2); // rebuild 30
      }
      if (i % 3 === 0) {
        groundPatch(bx + Math.cos(a) * rr(detailR, 0.72, 0.86), 0.03,
          bz + Math.sin(a) * rr(detailR, 0.72, 0.86),
          rr(detailR, 0.18, 0.28), rr(detailR, 0.13, 0.2),
          DAMP[i % DAMP.length], detailR() * Math.PI);
      }
    }
    soilDetail(bx, 0.152, bz, 0.36, 0.36, 5);
    registerBed(bx, bz, 0.5, 0.5, 0.14, true);
    // Smaller, taller, nodding landmark bloom: readable by hue and
    // halo, proportioned like a plant instead of a parade float.
    heroFlower(bx, 0.14, bz, 1.58, 1.34, PUZZLE_COLORS[c.puzzle], 0.44, c.x * 0.7 + c.z, 0xd9c9a3, true); // rebuild 30: landmark scale
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.6 + rr(detailR, -0.2, 0.2);
      const rad = rr(detailR, 0.34, 0.46);
      flowerSpots.push({
        x: bx + Math.cos(a) * rad, y: 0.14, z: bz + Math.sin(a) * rad,
        s: rr(detailR, 0.95, 1.18), c: 100 + c.puzzle,
      });
      if (i % 2 === 0) grassSpots.push({
        x: bx + Math.cos(a + 0.7) * 0.44, y: 0.14, z: bz + Math.sin(a + 0.7) * 0.44,
        s: 0.55, c: 0,
      });
    }
  }

  /* ---- trees in stone-edged pits, layered crowns ------------------- */
  const tree = (t: typeof treeSpots[number]): void => {
    const { x, z, s, leanX, leanZ, phase } = t;
    // Rebuild 12: lean roughly doubles (~16-20 degrees, into the room)
    // and height varies per tree, so the wall row is a set of leaning
    // individuals at different heights, never a colonnade. Base pit,
    // collider and exclusion are untouched; only the crown moves.
    const topX = x + leanX * 1.95 * s;
    const topZ = z + leanZ * 1.6 * s;
    const topY = (3.5 + Math.abs(Math.sin(phase * 1.93)) * 0.85) * s;
    // Pit: mulch disc + stone edging on the open side (edging stones
    // that would land inside a terrace or wall are simply omitted, so
    // the pit reads as a crescent where the tree fronts a bed).
    groundPatch(x, 0.05, z, 1.02 * s, 1.02 * s, 0x716452);
    groundPatch(x, 0.06, z, 0.66 * s, 0.66 * s, 0x7d8c72, phase);
    soilDetail(x, 0.062, z, 1.0 * s, 1.0 * s, 6); // humus, litter, pebbles
    registerBed(x, z, 1.28 * s, 1.28 * s, 0.04, true);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + phase * 0.3 + rr(detailR, -0.05, 0.05);
      const rad = rr(detailR, 1.4, 1.56) * s;
      const ex = x + Math.cos(a) * rad;
      const ez = z + Math.sin(a) * rad;
      if (ez < -9.62 || ez > 9.72 || Math.abs(ex) > 15.85) continue;
      if (Math.hypot((ex - pondX) / 4.0, (ez - pondZ) / 2.55) < 1) continue;
      if (i % 6 === 5) continue; // gaps where roots/litter spill out
      frame.box(ex, rr(detailR, 0.07, 0.11), ez, rr(detailR, 0.52, 0.78) * s,
        rr(detailR, 0.14, 0.22), 0.2, i % 2 ? 0x7d8f80 : 0x93a494,
        -a + rr(detailR, -0.07, 0.07));
      if (detailR() < 0.55) {
        soilSolid.box(ex, 0.185, ez, rr(detailR, 0.3, 0.55) * s, 0.02, 0.15,
          0x687a58, -a + rr(detailR, -0.1, 0.1));
      }
    }
    // Understory ring inside the pit: ferns, grass and one colour of
    // small flowers, all clear of the trunk and the pit edge.
    const pitClear = (px: number, pz: number): boolean =>
      pz > -9.55 && pz < 9.75 && Math.abs(px) < 15.8
      && Math.hypot((px - pondX) / 4.0, (pz - pondZ) / 2.55) >= 1;
    for (let i = 0; i < 3; i++) {
      const a = phase + i * 2.15 + 0.5;
      const px = x + Math.cos(a) * 1.02 * s;
      const pz = z + Math.sin(a) * 1.02 * s;
      if (pitClear(px, pz)) fernSpots.push({ x: px, y: 0.04, z: pz, s: 0.68 * s, c: 0 });
    }
    for (let i = 0; i < 8; i++) {
      const a = phase + (i / 8) * Math.PI * 2 + 0.35;
      const rad = (i % 2 ? 1.16 : 0.88) * s;
      const px = x + Math.cos(a) * rad;
      const pz = z + Math.sin(a) * rad;
      if (pitClear(px, pz)) grassSpots.push({ x: px, y: 0.04, z: pz, s: rr(r, 0.55, 0.85), c: 0 });
    }
    const drift = Math.floor(phase) % FLOWER_COLORS.length;
    for (let i = 0; i < 3; i++) {
      const a = phase + 1.1 + i * 0.55;
      const px = x + Math.cos(a) * 1.18 * s;
      const pz = z + Math.sin(a) * 1.18 * s;
      if (pitClear(px, pz)) flowerSpots.push({ x: px, y: 0.04, z: pz, s: 0.9, c: drift });
    }
    // Hard S-curve trunk: mid points swing well off the base->top axis
    // in a per-tree direction, so no two trunks share a silhouette and
    // none reads as a straight brown column in a row. Base and top
    // stay put (layout/collider/canopy unchanged); taper is continuous
    // with the trunk geometry profile (0.8 top / 1.16 base).
    const bendA = phase * 1.7 + 0.6;
    // Bend biased across the view axis: a swing aimed at the camera
    // foreshortens to a straight column, so |bx| never drops low.
    let bx = Math.cos(bendA);
    if (Math.abs(bx) < 0.62) bx = (bx < 0 ? -0.62 : 0.62);
    const bz = Math.sin(bendA) * 0.72;
    const swing = (0.58 + Math.abs(Math.sin(phase * 2.7)) * 0.42) * s;
    // Five joints, alternating swing decaying upward, lean ramping
    // late: a clear S at eye level that resolves into the lean.
    const trunkPts = [
      V3(x, -0.12, z),
      V3(x + leanX * 0.16 * s + bx * swing, 0.78 * s, z + leanZ * 0.12 * s + bz * swing * 0.8),
      V3(x + leanX * 0.5 * s - bx * swing * 0.78, 1.58 * s, z + leanZ * 0.38 * s - bz * swing * 0.66),
      V3(x + leanX * 1.02 * s + bx * swing * 0.42, 2.34 * s, z + leanZ * 0.78 * s + bz * swing * 0.36),
      V3(x + leanX * 1.55 * s - bx * swing * 0.16, topY - 0.72 * s, z + leanZ * 1.24 * s - bz * swing * 0.14),
      V3(topX, topY, topZ),
    ];
    const radii = [0.66, 0.48, 0.34, 0.23, 0.14]; // basal flare -> strong taper (rebuild 27: still spindly, +10% more)
    // Per-tree bark tint (grey-brown to mossy) + per-joint radius jitter:
    // no two trunks share tone or taper, none is a uniform column.
    const barkTint = [0xaaa486, 0x99a27e, 0xb4ae92, 0x8d9a7a, 0xa49e84][Math.floor(phase * 2.3) % 5];
    for (let i = 0; i < 5; i++) {
      const jitter = 1 + Math.sin(phase * 3.1 + i * 2.4) * 0.14;
      trunkSeg.push(m4Between(trunkPts[i], trunkPts[i + 1], radii[i] * s * jitter), barkTint);
    }
    // Forked second leader splitting low (first/second joint) and
    // reaching well clear of the main crown: twin-leader silhouette.
    const forkA = phase + 2.2;
    const forkBase = trunkPts[phase % 2 < 1 ? 1 : 2];
    const forkMid = forkBase.clone().add(V3(Math.cos(forkA) * 0.78 * s, 0.85 * s, Math.sin(forkA) * 0.62 * s));
    const forkTop = forkMid.clone().add(V3(Math.cos(forkA) * 0.72 * s, 1.05 * s, Math.sin(forkA) * 0.55 * s));
    trunkSeg.push(m4Between(forkBase, forkMid, 0.31 * s), barkTint);
    trunkSeg.push(m4Between(forkMid, forkTop, 0.17 * s), barkTint);
    // Second-order fork limb splitting off the fork leader, plus a
    // counter-limb off the main trunk: three-level branching.
    const fork2End = forkMid.clone().add(V3(
      Math.cos(forkA + 1.9) * 0.95 * s, 0.78 * s, Math.sin(forkA + 1.9) * 0.76 * s));
    branchSeg.push(m4Between(forkMid, forkMid.clone().lerp(fork2End, 0.55).add(V3(0, 0.1 * s, 0)), 0.11 * s));
    branchSeg.push(m4Between(forkMid.clone().lerp(fork2End, 0.55).add(V3(0, 0.1 * s, 0)), fork2End, 0.062 * s));
    const counterEnd = trunkPts[2].clone().add(V3(
      Math.cos(forkA - 2.4) * 1.05 * s, 0.62 * s, Math.sin(forkA - 2.4) * 0.84 * s));
    branchSeg.push(m4Between(trunkPts[2], trunkPts[2].clone().lerp(counterEnd, 0.5).add(V3(0, -0.05 * s, 0)), 0.125 * s));
    branchSeg.push(m4Between(trunkPts[2].clone().lerp(counterEnd, 0.5).add(V3(0, -0.05 * s, 0)), counterEnd, 0.065 * s));
    // Buttress roots ending inside the pit, never crossing the edging.
    const rootCount = 6 + (Math.floor(phase * 3) % 3); // 6-8, uneven
    for (let i = 0; i < rootCount; i++) {
      const a = (i / rootCount) * Math.PI * 2 + phase + rr(r, -0.3, 0.3);
      const kneeH = rr(r, 0.34, 0.72) * s;
      const knee = V3(x + Math.cos(a) * rr(r, 0.5, 0.72) * s, kneeH, z + Math.sin(a) * rr(r, 0.5, 0.72) * s);
      const toe = V3(x + Math.cos(a) * rr(r, 1.02, 1.34) * s, -0.04, z + Math.sin(a) * rr(r, 1.02, 1.34) * s);
      // Fluted trunk geometry for the buttress itself: a finned root
      // plate gripping the pit, readable from the hero angle.
      trunkSeg.push(m4Between(V3(x + Math.cos(a) * 0.14 * s, (kneeH / s + rr(r, 0.42, 0.78)) * s, z + Math.sin(a) * 0.14 * s), knee, rr(r, 0.23, 0.32) * s), barkTint);
      trunkSeg.push(m4Between(knee, toe, rr(r, 0.11, 0.16) * s), barkTint);
      // Rootlets splitting from each toe, gripping the pit soil.
      for (const rs of [-1, 1]) {
        const ra = a + rs * rr(r, 0.35, 0.6);
        branchSeg.push(m4Between(toe.clone().add(V3(0, 0.05 * s, 0)),
          V3(x + Math.cos(ra) * rr(r, 1.2, 1.42) * s, -0.05, z + Math.sin(ra) * rr(r, 1.2, 1.42) * s),
          0.045 * s));
      }
    }
    for (let i = 0; i < 2; i++) {
      const a = phase + 2.4 + i * 0.55;
      shelfFungi.push(m4(
        trunkPts[1].x + Math.cos(a) * 0.27 * s, (1.05 + i * 0.55) * s,
        trunkPts[1].z + Math.sin(a) * 0.27 * s,
        0.25, -a, 0, 0.26 * s, 0.05 * s, 0.19 * s),
      [0xa89880, 0x8a6e52][i % 2]);
    }
    // Epicormic shoots + knots on the trunk joints: living bark at
    // eye level, not a clean pole between pit and crown.
    for (let i = 1; i <= 3; i++) {
      const a = phase + i * 2.3;
      const jp = trunkPts[i];
      buds.push(m4(jp.x + Math.cos(a) * 0.16 * s, jp.y + 0.12 * s,
        jp.z + Math.sin(a) * 0.16 * s, 0.4, -a, 0.3,
        0.09 * s, 0.13 * s, 0.09 * s), barkTint);
      for (let k = 0; k < 3; k++) {
        vineLeaf.push(m4(jp.x + Math.cos(a + k * 0.5) * 0.24 * s,
          jp.y + (0.18 + k * 0.09) * s, jp.z + Math.sin(a + k * 0.5) * 0.24 * s,
          rr(r, -0.7, -0.1), -a + k * 0.5, rr(r, -0.3, 0.3),
          0.3 * s, 0.11 * s, 0.46 * s),
        LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
      }
    }
    // Scaffold branches from mid-height in three tiers; each curves
    // out-up in three tapering segments and ends in volumetric
    // lobes along its outer half — foliage mass with gaps and
    // visible wood, not one flattened blob perched on a pole.
    const lobe = (cx: number, cy: number, cz: number, sc: number, shade = false): void => {
      // Crown stays inside the room and above head height, however far
      // the dominant limb reaches from a wall tree.
      cx = Math.max(-16, Math.min(16, cx));
      cz = Math.max(-10.5, Math.min(10.5, cz));
      cy = Math.max(1.3, cy);
      // Clearance pull-back: a lobe that would hang in the hero
      // camera / spawn eye line or over the walking lane retreats
      // toward its own trunk, rises and shrinks until clear, so the
      // crown stays over its pit instead of filling the frame. The
      // south-west corner tree's low lobe was the rebuild-22 culprit
      // (cluster centre 0.86 m from the hero camera).
      for (let iter = 0; iter < 8
        && canopyViolates(cx, cy, cz, canopyRadius(sc * 1.3, sc * 1.16, sc * 1.24)); iter++) {
        cx += (x - cx) * 0.22;
        cz += (z - cz) * 0.22;
        cy += 0.16;
        sc *= 0.9;
      }
      // Three volumetric clusters per lobe (rebuild 19): dark
      // under-mass offset low/back, the main lit body, and a smaller
      // sunlit cap offset high/forward. Each cluster is itself 26
      // 3D blades around a core, so the lobe has leaf depth at every
      // range and an outline broken by sub-clumps — no card, no disc,
      // no blob ball. Non-uniform scale keeps crowns un-spherical.
      const yaw = r() * Math.PI;
      const ox = Math.cos(yaw) * sc * 0.38;
      const oz = Math.sin(yaw) * sc * 0.34;
      // Eccentric tiers (rebuild 29): shade mass low/back, body
      // wide and flatter, cap high/forward and smaller, fringe
      // trailing — a grown crown silhouette, never a centred ball.
      canopyPush(m4(cx - ox, cy - sc * 0.42, cz - oz,
        rr(r, -0.5, 0.5), yaw + 0.9, rr(r, -0.45, 0.45),
        sc * rr(r, 1.18, 1.38), sc * rr(r, 0.88, 1.04), sc * rr(r, 1.1, 1.3)),
      LEAF_SHADE[Math.floor(r() * LEAF_SHADE.length)]);
      canopyPush(m4(cx + ox * 0.3, cy + sc * 0.1, cz + oz * 0.3,
        rr(r, -0.45, 0.45), yaw, rr(r, -0.4, 0.4),
        sc * rr(r, 1.46, 1.68), sc * rr(r, 1.06, 1.26), sc * rr(r, 1.34, 1.56)),
      shade ? LEAF_SHADE[Math.floor(r() * LEAF_SHADE.length)]
        : LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
      canopyPush(m4(cx + ox * 1.45, cy + sc * 0.62, cz + oz * 1.45,
        rr(r, -0.6, 0.3), yaw + 2.1, rr(r, -0.45, 0.45),
        sc * rr(r, 0.76, 0.94), sc * rr(r, 0.58, 0.74), sc * rr(r, 0.72, 0.92)),
      LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
      if (quality !== 'low') { // trailing fringe cluster, low and out
        canopyPush(m4(cx - ox * 2.1, cy - sc * 0.66, cz - oz * 2.1,
          rr(r, -0.7, 0.7), yaw + 4.0, rr(r, -0.6, 0.6),
          sc * rr(r, 0.5, 0.64), sc * rr(r, 0.38, 0.5), sc * rr(r, 0.48, 0.62)),
        LEAF_SHADE[Math.floor(r() * LEAF_SHADE.length)]);
      }
    };
    const branchCount = quality === 'low' ? 4 : 6;
    const domA = phase * 2.3 + 0.8; // one dominant-limb direction per tree
    for (let i = 0; i < branchCount; i++) {
      const tier = i % 3; // 0 low/wide, 1 mid, 2 high/narrow
      const a = (i / branchCount) * Math.PI * 2 + phase + tier * 0.55 + rr(r, -0.34, 0.34);
      // Asymmetry: limbs toward domA reach far and droop, counter-limbs
      // stay short and climb — an uneven crown, never a parasol disc.
      const asym = 0.68 + 0.62 * Math.max(0, Math.cos(a - domA)) - 0.16 * Math.max(0, -Math.cos(a - domA));
      const basePt = trunkPts[tier === 0 ? 1 : tier === 1 ? 2 : 3].clone();
      basePt.y += (tier === 0 ? rr(r, 0.1, 0.55) : tier === 1 ? rr(r, 0.05, 0.5) : rr(r, 0, 0.4)) * s;
      const reach = (tier === 0 ? rr(r, 1.6, 2.15) : tier === 1 ? rr(r, 1.3, 1.85) : rr(r, 0.85, 1.35)) * asym * s;
      const rise = (tier === 0 ? rr(r, -0.2, 0.55) : tier === 1 ? rr(r, 0.45, 1.05) : rr(r, 0.8, 1.3)) * s;
      const end = V3(
        Math.max(-16.1, Math.min(16.1, basePt.x + Math.cos(a) * reach)),
        Math.max(basePt.y + rise, 1.45 * s + 0.35),
        Math.max(-10.6, Math.min(10.6, basePt.z + Math.sin(a) * reach * 0.84)));
      // Shorten the limb itself (not just its foliage) when its tip
      // would carry clusters/sprays into the camera/spawn/lane zone,
      // so wood, twigs and leaf sprays all stay connected and clear.
      for (let iter = 0; iter < 6 && canopyViolates(end.x, end.y, end.z, 1.0 * s); iter++) {
        end.lerp(basePt, 0.18);
        end.y += 0.12;
      }
      const m1 = basePt.clone().lerp(end, 0.38); m1.y += (tier === 0 ? -0.06 : 0.1) * s;
      const m2 = basePt.clone().lerp(end, 0.72); m2.y += 0.18 * s;
      branchSeg.push(m4Between(basePt, m1, 0.2 * s));
      branchSeg.push(m4Between(m1, m2, 0.11 * s));
      branchSeg.push(m4Between(m2, end, 0.058 * s));
      // Branch collar knot where the limb leaves the trunk.
      buds.push(m4(basePt.x, basePt.y, basePt.z, 0.3, -a, 0.2,
        0.16 * s, 0.13 * s, 0.16 * s), barkTint);
      // Secondary twigs forking off the outer branch, each ending in
      // its own small card cluster (third branching level).
      for (const ts of [-1, 1]) {
        const twigBase = m2.clone().lerp(end, ts < 0 ? 0.25 : 0.6);
        const twigEnd = twigBase.clone().add(V3(
          Math.cos(a + ts * 0.85) * 0.52 * s, rr(r, 0.18, 0.42) * s,
          Math.sin(a + ts * 0.85) * 0.44 * s));
        branchSeg.push(m4Between(twigBase, twigEnd, 0.04 * s));
        canopyPush(m4(
          Math.max(-16, Math.min(16, twigEnd.x)), Math.max(1.35, twigEnd.y + 0.14 * s),
          Math.max(-10.5, Math.min(10.5, twigEnd.z)),
          rr(r, -0.65, 0.65), r() * Math.PI, rr(r, -0.55, 0.55),
          0.42 * s, 0.45 * s, 0.4 * s),
        LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
      }
      // Two volumetric lobes per branch (rebuild 19): a dark lower
      // mass the branch visibly carries and a lit upper mass offset
      // along it, each tied in by forked twiglets so foliage never
      // floats off the wood.
      const lobes = 2;
      for (let b = 0; b < lobes; b++) {
        const t = 0.6 + b * 0.48;
        const bp = basePt.clone().lerp(end, t);
        const off = (b % 2 ? 1 : -1) * rr(r, 0.16, 0.42) * s;
        const lx = bp.x - Math.sin(a) * off + rr(r, -0.12, 0.12) * s;
        const ly = bp.y + (b === 0 ? rr(r, -0.1, 0.14) : rr(r, 0.2, 0.55)) * s;
        const lz = bp.z + Math.cos(a) * off * 0.84 + rr(r, -0.12, 0.12) * s;
        branchSeg.push(m4Between(bp, V3(lx, ly - 0.16 * s, lz), 0.03 * s));
        for (const ts of [-1, 1]) {
          branchSeg.push(m4Between(bp.clone().lerp(V3(lx, ly, lz), 0.55),
            V3(lx + Math.cos(a + ts * 0.9) * 0.3 * s, ly + rr(r, -0.05, 0.22) * s,
              lz + Math.sin(a + ts * 0.9) * 0.26 * s), 0.017 * s));
        }
        lobe(lx, ly, lz, rr(r, 0.46, 0.72) * s, b === 0);
      }
      // Leaf sprays at the branch tip break the plate silhouette.
      for (let sp = 0; sp < 4; sp++) {
        const sa = a + (sp - 1) * 0.55;
        vineLeaf.push(m4(end.x + Math.cos(sa) * 0.34 * s, end.y + rr(r, -0.08, 0.34) * s,
          end.z + Math.sin(sa) * 0.3 * s, rr(r, -0.75, 0.15), -sa + Math.PI / 2, rr(r, -0.4, 0.4),
          0.4 * s, 0.14 * s, 0.62 * s),
        LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
      }
      if (i % 2 === 0) {
        const strandLen = rr(r, 0.45, 0.8) * s;
        mossStrand.push(m4Between(
          V3(end.x, end.y - 0.2 * s, end.z),
          V3(end.x + rr(r, -0.16, 0.16) * s, end.y - 0.2 * s - strandLen, end.z + rr(r, -0.14, 0.14) * s),
          0.035 * s));
        berries.push(m4(end.x + rr(r, -0.45, 0.45) * s, end.y - rr(r, 0.35, 0.65) * s,
          end.z + rr(r, -0.36, 0.36) * s, 0, 0, 0, 0.05 * s, 0.078 * s, 0.05 * s));
      }
    }
    // Two low scaffold limbs reaching into the room, carrying their
    // own layered cluster below the crown (no bare pole + parasol).
    // They now end above head height and pull back toward the trunk
    // if the tip would enter the hero-camera/spawn/lane clearance
    // zone — the old eye-level (1.95 m) reach put the corner tree's
    // lobe centre 0.86 m from the hero camera, filling half the
    // rebuild-22 frame with one leaf plane.
    for (const ls of [-1, 1]) {
      const la = Math.atan2(-z, -x) + ls * rr(r, 0.55, 1.05) + phase * 0.12;
      const lBase = trunkPts[ls < 0 ? 1 : 2].clone();
      lBase.y += rr(r, 0.05, 0.3) * s;
      const lEnd = V3(
        Math.max(-16, Math.min(16, lBase.x + Math.cos(la) * rr(r, 1.35, 1.8) * s)),
        Math.max(2.45, lBase.y + rr(r, 0.85, 1.25) * s),
        Math.max(-10.5, Math.min(10.5, lBase.z + Math.sin(la) * rr(r, 1.1, 1.5) * s)));
      for (let iter = 0; iter < 6 && canopyViolates(lEnd.x, lEnd.y, lEnd.z, 0.95 * s); iter++) {
        lEnd.lerp(lBase, 0.2);
        lEnd.y += 0.14;
      }
      const lMid = lBase.clone().lerp(lEnd, 0.45); lMid.y -= 0.1 * s; // slight sag, then rise
      trunkSeg.push(m4Between(lBase, lMid, 0.215 * s), barkTint);
      branchSeg.push(m4Between(lMid, lEnd, 0.1 * s));
      const lTwig = lMid.clone().lerp(lEnd, 0.55)
        .add(V3(Math.cos(la + ls * 0.9) * 0.55 * s, 0.38 * s, Math.sin(la + ls * 0.9) * 0.45 * s));
      branchSeg.push(m4Between(lMid.clone().lerp(lEnd, 0.55), lTwig, 0.034 * s));
      lobe(lEnd.x, lEnd.y + 0.28 * s, lEnd.z, rr(r, 0.48, 0.6) * s, ls < 0);
      lobe(lTwig.x, lTwig.y + 0.2 * s, lTwig.z, 0.4 * s, true);
    }
    // Crown fill: small lobes around both leaders, gaps left open.
    for (let i = 0; i < 4; i++) {
      const a = domA + i * 1.85 + rr(r, -0.3, 0.3);
      const rad = (i === 0 ? rr(r, 0.75, 1.05) : rr(r, 0.25, 0.7)) * s;
      lobe(topX + Math.cos(a) * rad, topY + rr(r, 0.05, 0.55) * s,
        topZ + Math.sin(a) * rad * 0.84, rr(r, 0.46, 0.68) * s, i === 3);
    }
    lobe(forkTop.x, forkTop.y + 0.3 * s, forkTop.z, 0.62 * s);
    lobe(forkTop.x + Math.cos(forkA) * 0.55 * s, forkTop.y + 0.58 * s,
      forkTop.z + Math.sin(forkA) * 0.44 * s, 0.5 * s);
    lobe(forkMid.x + Math.cos(forkA + 1.2) * 0.5 * s, forkMid.y + 0.42 * s,
      forkMid.z + Math.sin(forkA + 1.2) * 0.4 * s, 0.46 * s, true);
    lobe(fork2End.x, fork2End.y + 0.22 * s, fork2End.z, 0.52 * s);
    lobe(counterEnd.x, counterEnd.y + 0.2 * s, counterEnd.z, 0.48 * s, true);
    addCollider(colliders, x, z, 0.95 * s, 0.95 * s, 'eden-tree');
  };
  treeSpots.forEach(tree);

  /* ---- landmark: mother tree through the central root wall ------- */
  // One great tree woven into the partition at z~-4: massive fluted
  // trunk, buttress roots gripping both faces, limbs spreading over
  // BOTH wings above head height, layered canopy, hanging moss and
  // sparse amber fruit. The partition collider already blocks the
  // trunk line, so no new collider and no gameplay change; canopy
  // stays south of the sign wall and clear of the door lane.
  // Rebuild 22 fix: limbs start higher, reach less far over the
  // wings and carry smaller clusters, so the landmark crown reads
  // from spawn/hero angles without its fringe hanging into the
  // walking lane or looming as a leaf plane over the path bend.
  {
    const barkTint = 0x99a27e;
    const trunkPts = [
      V3(0, -0.15, -4.3), V3(0.34, 0.9, -4.05), V3(-0.28, 1.95, -3.85),
      V3(0.22, 3.0, -3.95), V3(-0.12, 4.0, -3.8), V3(0.08, 4.85, -3.9),
    ];
    const radii = [0.88, 0.66, 0.48, 0.34, 0.22]; // mother trunk +8%: landmark mass
    for (let i = 0; i < 5; i++) {
      trunkSeg.push(m4Between(trunkPts[i], trunkPts[i + 1], radii[i]), barkTint);
    }
    for (let i = 0; i < 8; i++) { // buttresses along both partition faces
      const sd = i % 2 ? 1 : -1;
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const knee = V3(sd * rr(r, 0.3, 0.44), rr(r, 0.55, 0.95),
        -4.15 + Math.sin(a) * rr(r, 0.9, 1.5));
      const toe = V3(sd * rr(r, 0.38, 0.5), -0.04, -4.15 + Math.sin(a) * rr(r, 1.6, 2.3));
      trunkSeg.push(m4Between(V3(sd * 0.12, rr(r, 1.0, 1.45), -4.15 + Math.sin(a) * 0.35), knee, 0.27), barkTint);
      trunkSeg.push(m4Between(knee, toe, 0.13), barkTint);
    }
    const limbs: Array<[number, number, number, number]> = [
      // [dirX, dirZ, baseY, reach] — over both wings, never the lane;
      // raised + shortened so cluster undersides keep lane headroom
      [-1, -0.35, 3.45, 2.45], [1, -0.3, 3.65, 2.55], [-0.85, 0.55, 3.95, 2.15],
      [0.9, 0.5, 4.1, 2.25], [-0.45, -0.9, 4.3, 1.9], [0.5, -0.85, 4.45, 2.0],
    ];
    for (const [dx, dz, baseY, reach] of limbs) {
      const base = V3(dx * 0.14, baseY, -3.92 + dz * 0.14);
      const mid = V3(dx * reach * 0.52, baseY + 0.42, -3.92 + dz * reach * 0.52);
      const end = V3(dx * reach, baseY + rr(r, 0.42, 0.68), -3.92 + dz * reach);
      trunkSeg.push(m4Between(base, mid, 0.24), barkTint);
      branchSeg.push(m4Between(mid, end, 0.12));
      for (const ts of [-1, 1]) { // forked twigs carrying fringe
        const twigEnd = mid.clone().lerp(end, 0.62).add(V3(
          -dz * ts * 0.62, rr(r, 0.3, 0.55), dx * ts * 0.62));
        branchSeg.push(m4Between(mid.clone().lerp(end, 0.62), twigEnd, 0.04));
        canopyPush(m4(twigEnd.x, twigEnd.y + 0.3, twigEnd.z,
          rr(r, -0.6, 0.6), r() * Math.PI, rr(r, -0.5, 0.5), 0.46, 0.38, 0.44),
        LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
      }
      // Three-layer lobe at the limb end: shade / body / sunlit cap,
      // sized so the underside stays above lane headroom (2.62 m).
      canopyPush(m4(end.x - dx * 0.3, end.y + 0.18, end.z - dz * 0.3,
        rr(r, -0.5, 0.5), r() * Math.PI, rr(r, -0.4, 0.4), 0.92, 0.7, 0.88),
      LEAF_SHADE[Math.floor(r() * LEAF_SHADE.length)]);
      canopyPush(m4(end.x, end.y + 0.55, end.z,
        rr(r, -0.45, 0.45), r() * Math.PI, rr(r, -0.4, 0.4), 1.08, 0.82, 1.02),
      LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
      canopyPush(m4(end.x + dx * 0.36, end.y + 0.78, end.z + dz * 0.36,
        rr(r, -0.6, 0.3), r() * Math.PI, rr(r, -0.45, 0.45), 0.6, 0.47, 0.57),
      LEAF_TINTS[Math.floor(r() * LEAF_TINTS.length)]);
      mossStrand.push(m4Between(
        V3(end.x, end.y - 0.25, end.z),
        V3(end.x + rr(r, -0.18, 0.18), end.y - rr(r, 0.6, 0.9), end.z + rr(r, -0.15, 0.15)), 0.04));
      berries.push(m4(end.x + rr(r, -0.5, 0.5), end.y - rr(r, 0.45, 0.75),
        end.z + rr(r, -0.45, 0.45), 0, 0, 0, 0.065, 0.1, 0.065));
    }
    for (let i = 0; i < 5; i++) { // crown cap over the trunk head
      const a = i * 1.35 + 0.5;
      canopyPush(m4(Math.cos(a) * rr(r, 0.3, 0.9), 5.0 + rr(r, 0, 0.28),
        -3.9 + Math.sin(a) * rr(r, 0.3, 0.82),
        rr(r, -0.55, 0.55), r() * Math.PI, rr(r, -0.5, 0.5),
        rr(r, 0.66, 0.88), rr(r, 0.44, 0.58), rr(r, 0.62, 0.85)),
      i % 2 ? LEAF_TINTS[i % LEAF_TINTS.length] : LEAF_SHADE[i % LEAF_SHADE.length]);
    }
    for (let i = 0; i < 7; i++) { // epicormic leaf sprays on the trunk
      const a = i * 0.95 + 0.3;
      const jp = trunkPts[1 + (i % 3)];
      vineLeaf.push(m4(jp.x + Math.cos(a) * 0.42, jp.y + rr(r, 0.1, 0.5),
        jp.z + Math.sin(a) * 0.42, rr(r, -0.7, -0.1), -a, rr(r, -0.3, 0.3),
        0.42, 0.15, 0.62), LEAF_TINTS[i % LEAF_TINTS.length]);
    }
  }

  /* ---- pond, waterfall, lilies, planted shore ---------------------- */
  const pond = groundEllipse(waterMat, pondX, 0.07, pondZ, 3.7, 2.25);
  pond.renderOrder = 2;
  group.add(pond);
  groundPatch(pondX, 0.045, pondZ, 3.85, 2.4, 0x54685c); // pond bed under the water
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + rr(r, -0.05, 0.05);
    const x = pondX + Math.cos(a) * 3.8;
    const z = pondZ + Math.sin(a) * 2.35;
    if (x < -15.6 || x > -5.6) continue; // boardwalk shore stays open
    pushRock(x, rr(r, 0.14, 0.3), z, rr(r, 0.52, 0.8), rr(r, 0.34, 0.55), rr(r, 0.5, 0.76), true);
  }
  for (let i = 0; i < 7; i++) {
    pushRock(-13.35 + rr(r, -0.45, 0.45), 0.45 + i * 0.42, pondZ + rr(r, -0.85, 0.85),
      rr(r, 0.8, 1.2), rr(r, 0.55, 0.8), rr(r, 0.8, 1.15), i % 2 === 1);
  }
  addCollider(colliders, -13.35, pondZ, 1.9, 2.6, 'eden-waterfall-rocks');
  // Shore planting in two defined beds: a fern/flower row along the
  // south shore and fern clumps at the waterfall foot — nothing grows
  // out of the wet rocks themselves.
  registerBed(pondX - 0.4, 4.92, 3.1, 0.3, 0.04);
  groundPatch(pondX - 0.4, 0.045, 4.92, 3.3, 0.42, 0x6a5f4c);
  soilDetail(pondX - 0.4, 0.052, 4.92, 3.0, 0.28, 7); // wet shore humus
  plantRow(pondX - 3.3, pondX + 2.5, 0.04, 4.92, 3);
  for (const fz of [5.85, 9.55]) {
    registerBed(-12.25, fz, 0.42, 0.42, 0.04, true);
    groundPatch(-12.25, 0.045, fz, 0.55, 0.55, 0x776a54);
    fernSpots.push({ x: -12.25, y: 0.04, z: fz, s: 0.95, c: 0 });
    grassSpots.push({ x: -11.95, y: 0.04, z: fz + 0.3, s: 0.75, c: 0 });
    grassSpots.push({ x: -12.55, y: 0.04, z: fz - 0.3, s: 0.7, c: 0 });
  }
  const fall = new THREE.Mesh(mergeGeos([
    { geo: new THREE.PlaneGeometry(1.7, 2.9, 1, 6), m: m4(-12.35, 1.55, pondZ, 0, Math.PI / 2, 0, 1, 1, 1) },
    { geo: new THREE.PlaneGeometry(0.9, 2.2), m: m4(-12.5, 1.2, pondZ + 1.05, 0, Math.PI / 2, 0, 1, 1, 1) },
  ]), fallMat);
  fall.castShadow = false;
  fall.renderOrder = 3;
  group.add(fall);
  animated.push({ obj: fall, kind: 'flow', phase: 0.7, baseY: 0 });
  for (let i = 0; i < 5; i++) {
    foam.push(m4(-12.1 + rr(r, -0.3, 0.45), 0.09, pondZ + rr(r, -0.85, 1.2),
      -Math.PI / 2, 0, r() * 3, rr(r, 0.32, 0.62), rr(r, 0.22, 0.4), 1));
  }
  // Lily pads ride the ground collector (soil map under a deep green
  // tint reads as wet leaf) instead of their own instanced draw.
  for (let i = 0; i < 8; i++) {
    const x = pondX + rr(r, -2.8, 2.8);
    const z = pondZ + rr(r, -1.5, 1.5);
    const pr = rr(r, 0.3, 0.5);
    groundPatch(x, 0.1, z, pr, pr * rr(r, 0.8, 1), i % 2 ? 0x5f8562 : 0x6d9470, r() * 3);
  }
  const lotus = (x: number, z: number, colorIdx: number, phase: number): void => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + phase + (i % 2) * 0.15;
      heroPetal.push(m4(x + Math.sin(a) * 0.11, 0.22, z + Math.cos(a) * 0.11, -1.12, a, i % 2 ? 0.16 : -0.16, 0.095, 0.06, 0.27),
        FLOWER_COLORS[colorIdx % FLOWER_COLORS.length]);
    }
    heroCentre.push(m4(x, 0.26, z, 0, 0, 0, 0.11, 0.09, 0.11), 0x9a7c50);
  };
  lotus(-10.6, 8.5, 5, 0.4);
  lotus(-7.8, 6.9, 4, 2.2);
  lotus(-8.9, 8.7, 5, 4.0);
  // Worn stone walkway along the pond's east shore (rebuild 19):
  // jittered wet plates, twin wear tracks, broken edging — matching
  // the main paths, no continuous rails or light conduit.
  for (let i = 0; i < 4; i++) {
    const pz = 6.05 + i * 1.28;
    stoneSolid.box(-4.85 + rr(detailR, -0.035, 0.035), 0.07, pz,
      rr(detailR, 1.24, 1.34), 0.09, rr(detailR, 1.1, 1.2),
      i % 2 ? 0x8a988c : 0x7d8c7e, rr(detailR, -0.025, 0.025));
    for (const ts of [-0.26, 0.26]) {
      stoneSolid.box(-4.85 + ts, 0.118, pz + rr(detailR, -0.18, 0.18),
        rr(detailR, 0.16, 0.24), 0.008, rr(detailR, 0.55, 0.85), 0xaebba6,
        rr(detailR, -0.04, 0.04));
    }
    groundPatch(-4.85 + rr(detailR, -0.3, 0.3), 0.127, pz + rr(detailR, -0.3, 0.3),
      rr(detailR, 0.28, 0.42), rr(detailR, 0.24, 0.38), 0x71806e, detailR() * Math.PI);
    for (const es of [-1, 1]) {
      if (detailR() < 0.78) {
        frame.box(-4.85 + es * 0.71, 0.075, pz + rr(detailR, -0.2, 0.2),
          0.085, 0.11, rr(detailR, 0.6, 1.0), 0x718374, rr(detailR, -0.05, 0.05));
      }
      groundPatch(-4.85 + es * 0.82, 0.04, pz, rr(detailR, 0.24, 0.4),
        rr(detailR, 0.36, 0.55), DAMP[i % DAMP.length], detailR() * Math.PI);
    }
  }

  /* ---- fallen logs with mulch beds, deliberate rock clusters ------- */
  const logSpots: Array<[number, number, number]> = [
    [-13.1, -8.15, 0.12], [13.3, -8.25, -0.08], [-14.7, -0.7, 1.48],
    [14.7, -0.5, 1.62], [-5.4, -9.0, 0.05], [13.6, 6.3, 0.35],
  ];
  for (const [cx, cz, ang] of logSpots) {
    const len = rr(r, 1.8, 2.4);
    const rad = rr(r, 0.2, 0.27);
    const dir = V3(Math.cos(ang), 0.03, Math.sin(ang));
    const a = V3(cx - dir.x * len / 2, rad * 0.82, cz - dir.z * len / 2);
    const b = V3(cx + dir.x * len / 2, rad * 0.95, cz + dir.z * len / 2);
    trunkSeg.push(m4Between(a, b, rad));
    for (const [end, flip] of [[a, Math.PI], [b, 0]] as Array<[THREE.Vector3, number]>) {
      const ry = Math.atan2(dir.x, dir.z) + flip;
      shelfFungi.push(m4(end.x, end.y, end.z, 0, ry, 0, rad * 0.98, rad * 0.98, rad * 0.3), 0xb8ab92);
      shelfFungi.push(m4(end.x + dir.x * (flip ? -0.02 : 0.02), end.y, end.z + dir.z * (flip ? -0.02 : 0.02),
        0, ry, 0, rad * 0.55, rad * 0.55, rad * 0.34), 0x9a8468);
    }
    for (let i = 0; i < 4; i++) {
      const t = 0.16 + (i / 4) * 0.68;
      const p = a.clone().lerp(b, t);
      const sideA = ang + Math.PI / 2;
      shelfFungi.push(m4(p.x + Math.cos(sideA) * rad * 0.92, p.y + rr(r, -0.03, 0.08),
        p.z + Math.sin(sideA) * rad * 0.92, 0.3, -sideA, 0, rr(r, 0.18, 0.3), 0.045, rr(r, 0.14, 0.22)),
      [0xa89880, 0x8a6e52, 0x9a8a72, 0xb8ac94][i % 4]);
    }
    // Mulch bed on the open side of the log; fern and grass grow from
    // the mulch beside the log, never out of the log itself.
    const openSign = cz < -5 ? 1 : cz > 5 ? -1 : cx < 0 ? 1 : -1;
    const alongX = Math.abs(Math.sin(ang)) < 0.5;
    const bedX = alongX ? cx : cx + openSign * 0.62;
    const bedZ = alongX ? cz + openSign * 0.62 : cz;
    groundPatch(bedX, 0.045, bedZ, alongX ? len * 0.58 : 0.5, alongX ? 0.5 : len * 0.58, 0x6a5f4c, alongX ? 0 : Math.PI / 2);
    soilDetail(bedX, 0.052, bedZ, alongX ? len / 2 - 0.2 : 0.34,
      alongX ? 0.34 : len / 2 - 0.2, 6);
    registerBed(bedX, bedZ, alongX ? len / 2 - 0.2 : 0.34, alongX ? 0.34 : len / 2 - 0.2, 0.04);
    fernSpots.push({ x: bedX, y: 0.04, z: bedZ, s: 0.85, c: 0 });
    for (const off of [-0.62, 0.62]) {
      grassSpots.push({
        x: bedX + (alongX ? off : rr(r, -0.12, 0.12)), y: 0.04,
        z: bedZ + (alongX ? rr(r, -0.12, 0.12) : off), s: rr(r, 0.6, 0.85), c: 0,
      });
    }
  }
  // Three deliberate rock clusters in corners, each with its own moss
  // patch and one fern in the soil beside the stone.
  for (const [cx, cz] of [[-15.7, -9.05], [15.7, -9.05], [15.8, 4.6]] as Array<[number, number]>) {
    groundPatch(cx, 0.045, cz, 0.64, 0.52, 0x849c80, cx * 0.2);
    pushRock(cx, 0.22, cz, 0.55, 0.42, 0.5, false);
    pushRock(cx + (cx < 0 ? 0.62 : -0.62), 0.14, cz + 0.42, 0.36, 0.28, 0.34, true);
    registerBed(cx + (cx < 0 ? 0.55 : -0.55), cz - 0.45, 0.34, 0.34, 0.04, true);
    fernSpots.push({ x: cx + (cx < 0 ? 0.55 : -0.55), y: 0.04, z: cz - 0.45, s: 0.8, c: 0 });
  }

  /* ---- glass skylight domes + warm sun shafts ---------------------- */
  const ribGeo = (() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * Math.PI;
      pts.push(V3(Math.cos(t), -Math.sin(t), 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),
      low ? 9 : 7, 0.02, low ? 5 : 4);
  })();
  const rimGeo = new THREE.TorusGeometry(1, 0.055, 4, low ? 24 : 18);
  const ribCollector = new Collector();
  const rimCollector = new Collector();
  const domeGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  // Fake volumetrics: open gradient cones (bright at the dome, fading
  // to nothing at the floor) tilted with the key light, plus a faint
  // warm pool where each shaft lands. One additive merged mesh,
  // opacity kept low so nothing burns out.
  const rayGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  const rayConeGeo = ((): THREE.BufferGeometry => {
    const g = new THREE.CylinderGeometry(0.46, 0.92, 1,
      low ? 24 : 16, low ? 8 : 5, true); // additive gradient: segments invisible
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getY(i) + 0.5; // 0 floor .. 1 dome
      // Soft at BOTH ends (no hard rim on ceiling or floor), peak in
      // the upper-middle where the shaft leaves the dome.
      const ang = Math.atan2(pos.getZ(i), pos.getX(i));
      // Leaf-broken shaft: angular bands + softer end falloff, so
      // no hard cone silhouette or ceiling/floor rim survives.
      const v = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 2.1)
        * (0.26 + 0.74 * t)
        * (0.72 + 0.28 * Math.sin(ang * 3 + t * 5.2) * Math.sin(ang * 2 - t * 3.1));
      colors[i * 3] = v; colors[i * 3 + 1] = v * 0.9; colors[i * 3 + 2] = v * 0.68;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  })();
  // Landing pool with a radial falloff baked into vertex colour, so
  // it melts into the deck instead of a hard-edged disc.
  const rayPoolGeo = ((): THREE.BufferGeometry => {
    const g = groundGeo.clone();
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const rad = Math.min(1, Math.hypot(pos.getX(i), pos.getY(i)));
      const v = Math.pow(1 - rad, 2.0) * 0.38; // rebuild 30: pool melts, no disc
      colors[i * 3] = v; colors[i * 3 + 1] = v * 0.9; colors[i * 3 + 2] = v * 0.68;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  })();
  const skylight = (cx: number, cz: number, rx: number, rz: number, pool = true): void => {
    domeGeos.push({ geo: unitSphere, m: m4(cx, 6.18, cz, 0, 0, 0, rx, 0.62, rz) });
    rimCollector.push(m4(cx, 5.9, cz, Math.PI / 2, 0, 0, rx, rz, 1));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      ribCollector.push(m4(cx, 5.92, cz, 0, -a, 0, rx, 0.34, rz));
    }
    rayGeos.push({
      geo: rayConeGeo,
      m: m4(cx - 0.55, 3.0, cz - 1.05, 0.19, 0, 0.1, rx * 0.82, 5.9, rz * 0.82), // rebuild 30: narrower shaft
    });
    if (pool) {
      rayGeos.push({
        geo: rayPoolGeo,
        m: m4(cx - 1.15, 0.11, cz - 2.15, -Math.PI / 2, 0, 0.3, rx * 0.95, rz * 0.95, 1),
      });
      // Dapple: broken leaf-light pools around the main landing, so
      // the floor light reads filtered through canopy, not one disc.
      for (let i = 0; i < 8; i++) { // rebuild 30: sparser dapple
        const a = i * 2.4 + cx;
        const rad = 1.1 + (i % 3) * 0.95;
        rayGeos.push({
          geo: rayPoolGeo,
          m: m4(cx - 1.15 + Math.cos(a) * rad, 0.115, cz - 2.15 + Math.sin(a) * rad * 0.72,
            -Math.PI / 2, 0, a, 0.34 + (i % 4) * 0.13, 0.24 + (i % 3) * 0.1, 1),
        });
      }
      // Second, narrower shaft core offset inside the main cone.
      rayGeos.push({
        geo: rayConeGeo,
        m: m4(cx - 0.15, 3.1, cz - 0.7, 0.16, 0, 0.08, rx * 0.3, 5.7, rz * 0.3),
      });
    }
    // Low: one skylight point light total (hemi/key carry the rest).
    if (!low || cx === 0) {
      const light = new THREE.PointLight(0xffe0a8, low ? 34 : 38, 20, 1.65); // rebuild 30: harder falloff, real pools
      light.position.set(cx, 5.1, cz);
      group.add(light);
    }
  };
  skylight(-8.5, -3.4, 4.6, 3.2);
  skylight(8.5, -3.4, 4.6, 3.2);
  skylight(0, 7.4, 3.6, 2.7, false); // no pool across the door lane
  // Domes merge with the window sheen below (same glass material).
  const godRays = new THREE.Mesh(mergeGeos(rayGeos), new THREE.MeshBasicMaterial({
    color: 0xffe2ae, vertexColors: true, transparent: true, opacity: 0.042, // rebuild 30: no centre wash
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  godRays.castShadow = false;
  godRays.receiveShadow = false;
  godRays.renderOrder = 5;
  group.add(godRays);
  animated.push({ obj: godRays, kind: 'flow', phase: 2.6, baseY: 0 });
  const pondLight = new THREE.PointLight(0x8ec8ae, 6, 11, 1.7);
  group.add(new THREE.HemisphereLight(0xd8e4c0, 0x2e4028, 0.3)); // rebuild 30: sky/ground modelling, no flat olive ambient
  pondLight.position.set(pondX, 2.4, pondZ);
  if (!low) group.add(pondLight);

  /* ---- greenhouse windows: sky backdrop, tidy top silhouettes ------ */
  const windowWall = (side: number): void => {
    skyGeos.push({
      geo: gradientGeo(15.5, 4.4, 0xeceabd, 0x82a86c, 0x2e4e36), // rebuild 30
      m: m4(side * 16.98, 3.15, -3.2, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 1, 1, 1),
    });
    sheenGeos.push({
      geo: new THREE.PlaneGeometry(15.5, 4.4),
      m: m4(side * 16.88, 3.15, -3.2, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 1, 1, 1),
    });
    // Rebuild 26: four irregular structural posts, NO mid rail and no
    // twin-frame ruling — the old 2.47 m mullion pitch + mid rail was
    // the side wall's office grid. Tree line carries the rhythm.
    for (const pz of [-9.9, -6.2, -1.9, 2.1]) {
      frame.box(side * 16.9, 3.15, pz, 0.2, 4.5, 0.2, 0x55665a);
    }
    frame.box(side * 16.9, 5.38, -3.2, 0.15, 0.17, 15.7, 0x5f6e62);
    frame.box(side * 16.78, 0.92, -3.2, 0.42, 0.15, 15.7, 0x7d8f80);
    // Canopy silhouettes only along the top of the glass, evenly spaced:
    // a tree line outside, not blobs pressed at random heights.
    for (let i = 0; i < 8; i++) {
      canopyPush(m4(side * 16.42, 4.55 + (i % 3) * 0.34, -9.9 + i * 1.85, 0.18, 0.12, 0.12,
        0.3, rr(r, 0.72, 0.92), rr(r, 0.9, 1.16)), LEAF_SHADE[i % 3]);
      if (i % 2 === 0) {
        canopyPush(m4(side * 16.44, 5.2 - (i % 3) * 0.18, -9.35 + i * 1.85, 0.3, -0.1, 0,
          0.26, rr(r, 0.42, 0.56), rr(r, 0.72, 0.96)), LEAF_TINTS[(i + 1) % LEAF_TINTS.length]);
      }
      // Far tree line pressed to the glass: parallax depth layer.
      canopyPush(m4(side * 16.74, 4.2 + (i % 4) * 0.36, -9.55 + i * 1.85, 0.24, 0.2, 0.1,
        0.18, rr(r, 0.58, 0.78), rr(r, 0.78, 1.02)), LEAF_SHADE[(i + 1) % LEAF_SHADE.length]);
      // Mid tree line + trunk silhouettes (rebuild 27): the glass
      // lower half was blank murk; layered crowns/trunks give depth.
      canopyPush(m4(side * 16.55, 2.85 + (i % 3) * 0.42, -9.65 + i * 1.85, 0.2, 0.16, 0.14,
        0.3, rr(r, 0.78, 1.0), rr(r, 0.95, 1.25)), LEAF_SHADE[(i + 2) % LEAF_SHADE.length]);
      if (i % 2 === 0) {
        canopyPush(m4(side * 16.38, 3.55 + (i % 3) * 0.3, -9.1 + i * 1.85, -0.2, 0.1, -0.12,
          0.34, rr(r, 0.62, 0.8), rr(r, 0.85, 1.1)), LEAF_TINTS[i % LEAF_TINTS.length]);
        branchSeg.push(m4Between(
          V3(side * 16.72, 0.95, -9.65 + i * 1.85),
          V3(side * 16.66, 3.1 + (i % 3) * 0.4, -9.5 + i * 1.85), 0.1));
      }
    }
    if (!low) { // foreground depth: sill ferns + header moss in the room
      for (let i = 0; i < 7; i++) {
        const pz = -9.4 + i * 2.05 + rr(r, -0.3, 0.3);
        heroLeaf.push(m4(side * 16.45, 1.02, pz, -0.35, side > 0 ? -Math.PI / 2 : Math.PI / 2,
          rr(r, -0.3, 0.3), 0.85, 0.8, 0.95), FERN_TINTS[i % FERN_TINTS.length]);
        if (i % 2 === 0) {
          mossStrand.push(m4Between(V3(side * 16.55, 5.3, pz + 0.7),
            V3(side * 16.42, rr(r, 4.3, 4.75), pz + rr(r, 0.55, 0.85)), 0.04));
        }
      }
    }
  };
  windowWall(-1);
  windowWall(1);
  for (const side of [-1, 1]) {
    skyGeos.push({
      geo: gradientGeo(13.5, 4.2, 0xf8f2ca, 0x9cbc80, 0x3e6044),
      m: m4(side * 8.6, 3.2, -11.0, 0, 0, 0, 1, 1, 1),
    });
    // Rebuild 26: irregular posts only, mid rail deleted (see side wall).
    for (const off of [-6.1, -2.6, 1.0, 4.9]) {
      frame.box(side * 8.6 + off * side, 3.2, -10.9, 0.2, 4.3, 0.2, 0x55665a);
    }
    frame.box(side * 8.6, 5.32, -10.9, 13.6, 0.17, 0.15, 0x5f6e62);
    for (let i = 0; i < 6; i++) { // south tree-line silhouettes, two depths
      canopyPush(m4(side * 8.6 - 5.6 + i * 2.25, 4.55 + (i % 3) * 0.3, -10.66,
        0.2, 0.14, 0.12, rr(r, 1.05, 1.35), rr(r, 0.76, 1.0), 0.34), LEAF_SHADE[i % LEAF_SHADE.length]);
      if (i % 2 === 0) canopyPush(m4(side * 8.6 - 4.5 + i * 2.25, 5.14, -10.6,
        0.3, -0.1, 0, rr(r, 0.8, 1.05), rr(r, 0.52, 0.68), 0.3), LEAF_TINTS[(i + 1) % LEAF_TINTS.length]);
      // Mid crowns + trunks so the south glass lower half has depth.
      canopyPush(m4(side * 8.6 - 5.2 + i * 2.25, 2.9 + (i % 3) * 0.4, -10.62,
        0.22, 0.12, 0.1, rr(r, 1.0, 1.3), rr(r, 0.8, 1.05), 0.32),
      LEAF_SHADE[(i + 1) % LEAF_SHADE.length]);
      if (i % 2 === 1) {
        branchSeg.push(m4Between(
          V3(side * 8.6 - 5.2 + i * 2.25, 1.05, -10.78),
          V3(side * 8.6 - 5.0 + i * 2.25, 3.2 + (i % 3) * 0.35, -10.72), 0.1));
      }
    }
  }

  /* ---- hanging vines + baskets over beds, never over lanes --------- */
  const vine = (x: number, z: number, len: number, phase: number): void => {
    const sway = rr(r, 0.18, 0.34);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      pts.push(V3(x + Math.sin(t * 4.2 + phase) * sway * t, 5.88 - len * t,
        z + Math.cos(t * 3.4 + phase) * sway * 0.7 * t));
    }
    for (let i = 0; i < 5; i++) heroStem.push(m4Between(pts[i], pts[i + 1], 0.036));
    const leaves = Math.round(8 * q) + 4;
    for (let i = 0; i < leaves; i++) {
      const t = 0.15 + (i / leaves) * 0.85;
      vineLeaf.push(m4(
        x + Math.sin(t * 4.2 + phase) * sway * t + rr(r, -0.12, 0.12),
        5.88 - len * t,
        z + Math.cos(t * 3.4 + phase) * sway * 0.7 * t + rr(r, -0.12, 0.12),
        rr(r, -0.7, 0.7), r() * Math.PI, rr(r, -0.5, 0.5), 0.16, 0.06, 0.24),
      LEAF_TINTS[i % LEAF_TINTS.length]);
    }
    if (r() < 0.5) {
      buds.push(m4(pts[5].x, 5.88 - len - 0.1, pts[5].z, 0, 0, 0, 0.08, 0.13, 0.08),
        FLOWER_COLORS[Math.floor(r() * FLOWER_COLORS.length)]);
    }
  };
  // Vines hang over the south terrace, side beds and planter corners —
  // clear of the paths, the door lane and the chapter-sign sightline
  // (sign plates at |x| 6.5..11.1 on the north wall).
  const vineSpots: Array<[number, number]> = [
    [-12, -9.9], [-4, -9.9], [4, -9.9], [12, -9.9],
    [-15.9, -5.6], [15.9, -5.6], [-14.9, 2.6], [14.9, 2.6],
  ];
  vineSpots.forEach(([x, z], i) => vine(x, z, rr(r, 1.3, 2.0), i * 1.13));
  for (const [x, z] of [[-8.5, -8.9], [8.5, -8.9], [-13.8, 2.45], [13.8, 2.45]] as Array<[number, number]>) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      basketChain.push(m4Between(V3(x, 5.88, z), V3(x + Math.cos(a) * 0.48, 4.74, z + Math.sin(a) * 0.48), 0.018));
    }
    basketBowl.push(m4(x, 4.68, z, 0, 0, 0, 0.48, 0.26, 0.48));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      canopyPush(m4(x + Math.cos(a) * 0.3, 4.92 + (i % 2) * 0.12, z + Math.sin(a) * 0.3, 0.55, a, 0.35, 0.38, 0.34, 0.36),
        LEAF_TINTS[i % LEAF_TINTS.length]);
      if (i % 2 === 0) {
        mossStrand.push(m4Between(
          V3(x + Math.cos(a) * 0.52, 4.8, z + Math.sin(a) * 0.52),
          V3(x + Math.cos(a) * 0.6, rr(r, 4.15, 4.4), z + Math.sin(a) * 0.6), 0.032));
      }
    }
    canopyPush(m4(x + 0.1, 5.1, z - 0.06, 0.5, x, 0.3, 0.42, 0.36, 0.4), LEAF_TINTS[2]);
  }

  /* ---- root-wall foliage + console frames ------------------------ */
  // Rebuild 17: NO cladding. The shell partition (environment.ts) is
  // now a real woven root wall — irregular S-curve stems, taper,
  // cross-roots, buttresses — so this set only hangs foliage and moss
  // against it at uneven heights/faces, leaving wood visible between
  // leaf masses. The old rebuild-15 cladding (a second, fatter
  // colonnade hiding the shell columns) is deleted outright: that
  // double layer of striped trunks was the audit's brown columns.
  {
    let fz = -10.35;
    for (let idx = 0; fz < 3.3; idx++) {
      const nearDoor = fz > 1.55;
      const cs = nearDoor ? 0.62 : 1;
      // Crown mass near the stem tips (shell tips land ~2.8-5.0 m,
      // lower near the door): two offset layers, dark under / lit top.
      const crownY = nearDoor ? rr(r, 2.6, 3.3) : rr(r, 3.5, 4.7);
      canopyPush(m4(rr(r, -0.3, 0.3), crownY, fz + rr(r, -0.25, 0.25),
        rr(r, -0.6, 0.6), r() * Math.PI, rr(r, -0.55, 0.55),
        0.76 * cs, 0.92 * cs, 0.68 * cs),
      LEAF_SHADE[idx % LEAF_SHADE.length]);
      canopyPush(m4(rr(r, -0.45, 0.45), crownY + rr(r, 0.35, 0.7), fz + rr(r, -0.4, 0.4),
        rr(r, -0.7, 0.45), r() * Math.PI, rr(r, -0.6, 0.6),
        0.59 * cs, 0.63 * cs, 0.55 * cs),
      LEAF_TINTS[idx % LEAF_TINTS.length]);
      // Woody connector from the partition stems into the crown mass,
      // so foliage is carried, never floating in front of the wall.
      branchSeg.push(m4Between(V3(0, crownY - 0.85, fz),
        V3(rr(r, -0.25, 0.25), crownY - 0.1, fz + rr(r, -0.2, 0.2)), 0.055));
      // Leaf mass on alternating faces, on a broken rhythm, where
      // the shell limbs reach out — wood and leaf interleave. It
      // hugs the partition (front fringe pulled in from x~1.1 to
      // x~0.85, base raised) so it never hangs over the walking
      // lane that bends past the wall; canopyPush drops any fringe
      // that still lands in the lane clearance zone.
      if (idx % 5 !== 4 && !nearDoor) {
        const side = idx % 2 ? 1 : -1;
        const ly = rr(r, 2.1, 2.7);
        canopyPush(m4(side * rr(r, 0.6, 0.82), ly, fz + rr(r, -0.35, 0.35),
          rr(r, -0.65, 0.65), r() * Math.PI, rr(r, -0.55, 0.55),
          0.44, 0.5, 0.4),
        LEAF_SHADE[(idx + 1) % LEAF_SHADE.length]);
        canopyPush(m4(side * rr(r, 0.44, 0.66), ly + rr(r, 0.3, 0.55), fz + rr(r, -0.45, 0.45),
          rr(r, -0.7, 0.4), r() * Math.PI, rr(r, -0.5, 0.5),
          0.36, 0.4, 0.34),
        LEAF_TINTS[(idx + 2) % LEAF_TINTS.length]);
        branchSeg.push(m4Between(V3(0, ly + 0.6, fz),
          V3(side * 0.62, ly + 0.18, fz + rr(r, -0.2, 0.2)), 0.045));
        if (quality !== 'low') { // small front fringe, third depth layer
          canopyPush(m4(side * rr(r, 0.78, 0.92), ly - rr(r, 0.0, 0.22), fz + rr(r, -0.5, 0.5),
            rr(r, -0.7, 0.7), r() * Math.PI, rr(r, -0.6, 0.6), 0.26, 0.3, 0.24),
          LEAF_TINTS[(idx + 4) % LEAF_TINTS.length]);
        }
        mossStrand.push(m4Between(
          V3(side * 0.72, ly - 0.25, fz),
          V3(side * rr(r, 0.66, 0.82), ly - rr(r, 0.55, 0.85), fz + rr(r, -0.15, 0.15)), 0.028));
      }
      // Hanging moss from the cross-roots, sparse.
      if (idx % 3 === 1) {
        const my = rr(r, 2.2, 3.1);
        mossStrand.push(m4Between(
          V3(rr(r, -0.2, 0.2), my, fz + 0.3),
          V3(rr(r, -0.28, 0.28), my - rr(r, 0.55, 0.9), fz + rr(r, 0.15, 0.45)), 0.026));
      }
      fz += 0.92 + rr(r, 0, 0.55); // uneven rhythm, gaps stay open
    }
    // Console frames (rebuild 19, hết hộp): stepped plinth with a
    // bevelled toe, collared pylons with diagonal gusset braces, a
    // slatted canopy (gaps, not a solid slab), a slatted back with
    // vent gaps instead of a flat panel, a floor cable run, glass
    // side fins, live telemetry wing and a planted trough. The
    // interactable body/screen (environment.ts) sits inside
    // untouched; footprint, position and colliders are unchanged.
    consoleSpots.forEach((c, ci) => {
      const ry = c.x < -14 ? Math.PI / 2 : c.x > 14 ? -Math.PI / 2 : Math.PI;
      const base = new THREE.Matrix4().compose(V3(c.x, 0, c.z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V3(1, 1, 1));
      const local = (m: THREE.Matrix4): THREE.Matrix4 => base.clone().multiply(m);
      const status = c.puzzle !== undefined ? PUZZLE_DIM[c.puzzle] : 0x8fa87e;
      // Stepped plinth: broad foot, offset upper slab, bevelled toe,
      // moss creeping over the corners and litter against the base.
      stoneSolid.push(local(m4(0, 0.04, -0.04, 0, 0, 0, 1.44, 0.08, 0.98)), 0x55645a);
      stoneSolid.push(local(m4(0.07, 0.105, -0.09, 0, 0.03, 0, 1.3, 0.055, 0.84)), 0x647468);
      stoneSolid.push(local(m4(-0.05, 0.05, 0.48, 0.58, 0, 0, 1.28, 0.12, 0.04)), 0x718374);
      glowStrip.push(local(m4(-0.3, 0.14, 0.42, 0, 0, 0, 0.52, 0.02, 0.024)), status);
      for (const mx of [-0.62, 0.58]) {
        groundDisc.push(local(m4(mx, 0.148, 0.34, -Math.PI / 2, 0, ci + mx,
          0.3, 0.2, 1)), DAMP[ci % DAMP.length]);
      }
      for (let k = 0; k < 5; k++) {
        heroPetal.push(local(m4(rr(detailR, -0.7, 0.7), 0.152, rr(detailR, 0.18, 0.44),
          rr(detailR, -0.2, 0.2), detailR() * Math.PI * 2, 0,
          rr(detailR, 0.04, 0.065), 0.014, rr(detailR, 0.065, 0.1))),
        LITTER[Math.floor(detailR() * LITTER.length)]);
      }
      // Collared pylons + diagonal gussets (front and side planes).
      for (const sx of [-0.64, 0.64]) {
        frame.push(local(m4(sx, 1.16, -0.3, 0, 0, 0, 0.09, 2.32, 0.09)), 0x46544c);
        for (const cy of [0.34, 1.14, 2.02]) {
          frame.push(local(m4(sx, cy, -0.3, 0, 0, 0, 0.15, 0.07, 0.15)), 0x5c6e62);
        }
        frame.push(local(m4(sx, 0.34, -0.13, 0.62, 0, 0, 0.055, 0.78, 0.055)), 0x3e4c44);
        frame.push(local(m4(sx * 0.82, 0.36, -0.3, 0, 0, sx > 0 ? 0.52 : -0.52,
          0.055, 0.82, 0.055)), 0x3e4c44);
        glowStrip.push(local(m4(sx, 1.52, -0.24, 0, 0, 0, 0.026, 0.86, 0.026)), status);
      }
      frame.push(local(m4(0, 2.3, -0.3, 0, 0, 0, 1.37, 0.09, 0.09)), 0x3e4c44);
      // Diagonal top braces to the canopy front corners: triangulated
      // structure instead of a rectangular portal frame.
      for (const sx of [-0.64, 0.64]) {
        frame.push(local(m4(sx, 2.08, -0.02, 0.72, 0, 0, 0.05, 0.78, 0.05)), 0x46544c);
      }
      // Offset canopy slats of uneven length/depth, pergola-like.
      for (let k = 0; k < 4; k++) {
        frame.push(local(m4((k % 2 ? 0.09 : -0.07), 2.38 - k * 0.03, -0.46 + k * 0.26,
          -0.16 - k * 0.04, (k % 2 ? 0.035 : -0.03), 0,
          1.34 + (k % 2) * 0.22, 0.045, 0.16)), k % 2 ? 0x7d8f80 : 0x6d7f70);
      }
      glowStrip.push(local(m4(-0.3, 2.26, 0.28, 0, 0, 0, 0.46, 0.018, 0.028)), 0x7d8f6e);
      // Angled glass side fins, shorter than the pylons (sheen merge).
      for (const sx of [-0.68, 0.68]) {
        sheenGeos.push({
          geo: boxGeo,
          m: local(m4(sx, 1.24, -0.16, 0, sx > 0 ? -0.2 : 0.2, 0, 0.03, 1.78, 0.44)),
        });
      }
      // Slatted back: five vertical louvres at staggered depths with
      // vent gaps and two rails — the partner sees built machinery,
      // not a flat slab. Status light leaks through two gaps.
      const louvreH = [1.42, 1.74, 1.58, 1.8, 1.36]; // uneven skyline
      for (let k = 0; k < 5; k++) {
        const sx = -0.48 + k * 0.24;
        frame.push(local(m4(sx, 0.14 + louvreH[k] / 2, -0.42 - (k % 2) * 0.045, 0, (k % 2 ? 0.045 : -0.04), 0,
          0.14, louvreH[k], 0.05)), k % 2 ? 0x35423a : 0x2f3a34);
        for (let v = 0; v < 3; v++) {
          frame.push(local(m4(sx, 0.42 + v * 0.16, -0.455 - (k % 2) * 0.035, 0, 0, 0,
            0.11, 0.028, 0.02)), 0x1e2822);
        }
      }
      for (const ry2 of [0.24, 1.52]) {
        frame.push(local(m4(0, ry2, -0.47, 0, 0, 0, 1.24, 0.07, 0.045)), 0x46544c);
      }
      for (const sx of [-0.36, 0.36]) {
        glowStrip.push(local(m4(sx, 0.95, -0.475, 0, 0, 0, 0.03, 1.1, 0.018)), status);
      }
      // Floor cable: down the back pylon and away across the deck
      // behind the console (never across the approach lane).
      const cablePts = [V3(0.64, 1.5, -0.38), V3(0.66, 0.5, -0.42),
        V3(0.72, 0.07, -0.54), V3(0.92, 0.04, -0.68)]
        .map((pt) => pt.applyMatrix4(base));
      frame.push(local(m4(0.95, 0.045, -0.7, 0, 0.5, 0, 0.16, 0.09, 0.16)), 0x3e4c44);
      for (let k = 0; k < cablePts.length - 1; k++) {
        branchSeg.push(m4Between(cablePts[k], cablePts[k + 1], 0.026), 0x2f3a34);
      }
      // Live telemetry side screen in a deep braced housing
      // (rebuild 29): cabinet shell, recessed back-tilted pane
      // cropping the FLORA centre, proud bezel/hood/sill, glass
      // sheen strip and status LEDs — a machine part, not a card.
      const wing = local(m4(0.82, 1.42, -0.06, -0.07, -0.58, 0, 1, 1, 1));
      const wLocal = (m: THREE.Matrix4): THREE.Matrix4 => wing.clone().multiply(m);
      frame.push(wLocal(m4(0, 0, -0.045, 0, 0, 0, 0.54, 0.7, 0.09)), 0x2f3a34);
      frame.push(wLocal(m4(0, 0, -0.005, 0, 0, 0, 0.48, 0.64, 0.03)), 0x1e2822);
      pushScreen(wLocal(m4(0, 0.01, 0.012, 0, 0, 0, 0.42, 0.57, 1)), 0.3, 0.7);
      frame.push(wLocal(m4(0, 0.335, 0.03, 0.34, 0, 0, 0.56, 0.07, 0.16)), 0x46544c); // hood
      frame.push(wLocal(m4(0, -0.335, 0.035, -0.2, 0, 0, 0.56, 0.06, 0.14)), 0x3e4c44); // sill
      for (const sx of [-0.26, 0.26]) {
        frame.push(wLocal(m4(sx, 0, 0.025, 0, sx > 0 ? -0.18 : 0.18, 0, 0.055, 0.68, 0.1)), 0x46544c);
      }
      sheenGeos.push({ geo: boxGeo, m: wLocal(m4(-0.08, 0.05, 0.028, 0, 0, 0.5, 0.09, 0.62, 0.006)) });
      for (let k = 0; k < 3; k++) {
        glowStrip.push(wLocal(m4(-0.14 + k * 0.14, -0.3, 0.045, 0, 0, 0, 0.07, 0.02, 0.02)),
          k === 1 ? status : 0x7fae8c);
      }
      frame.push(local(m4(0.7, 0.95, -0.18, 0, 0, 0.5, 0.06, 0.85, 0.06)), 0x46544c);
      frame.push(local(m4(0.78, 1.86, -0.16, 0, -0.52, 0.4, 0.05, 0.5, 0.05)), 0x46544c);
      // Planted trough over the back louvres: soil, fern fronds,
      // moss cap and a hanging strand. Nothing blocks the approach.
      frame.push(local(m4(-0.08, 2.44, -0.38, 0, 0.02, 0, 0.94, 0.12, 0.28)), 0x3e4c44);
      soilSolid.push(local(m4(-0.08, 2.51, -0.38, 0, 0.02, 0, 0.86, 0.04, 0.2)), 0x5f4e3a);
      soilSolid.push(local(m4(-0.32, 2.535, -0.38, 0, 0.05, 0, 0.44, 0.02, 0.16)), 0x687a58);
      for (const sx of [-0.44, -0.18, 0.1, 0.34]) {
        heroLeaf.push(local(m4(sx, 2.53, -0.38, 0.62, ci * 1.3 + sx * 4, 0,
          0.34, 0.36, 0.48)), FERN_TINTS[(ci + (sx > 0 ? 1 : 0)) % FERN_TINTS.length]);
      }
      const strandTop = V3(0.5, 2.4, -0.24).applyMatrix4(base);
      mossStrand.push(m4Between(strandTop,
        strandTop.clone().add(V3(rr(r, -0.06, 0.06), -rr(r, 0.34, 0.5), rr(r, -0.05, 0.05))), 0.024));
    });
    // Botanical telemetry over the decorative console screens
    // (environment.ts bodies at (+-11,-2)/(+-11,8)). Rebuild 29:
    // the flat overlay is DELETED. Three recessed panes (chart /
    // FLORA / gauge UV sub-rects) sit at staggered depths and
    // angles inside a deep cabinet with sloped hood, angled
    // cheeks, mullion posts, glass sheen, LED row, cable conduit
    // and a fern trough — parallax from every approach angle.
    for (const [dx, dz, dry] of [[-11, -2, -2.55], [11, -2, 2.55],
      [-11, 8, 1.95], [11, 8, -1.95]] as Array<[number, number, number]>) {
      const dBase = new THREE.Matrix4().compose(V3(dx, 0, dz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, dry, 0)), V3(1, 1, 1));
      const dLocal = (m: THREE.Matrix4): THREE.Matrix4 => dBase.clone().multiply(m);
      // Cabinet shell + dark inner cavity the panes recess into.
      frame.push(dLocal(m4(0, 1.92, -0.02, 0, 0, 0, 1.86, 1.06, 0.2)), 0x2f3a34);
      frame.push(dLocal(m4(0, 1.92, 0.055, 0, 0, 0, 1.74, 0.94, 0.05)), 0x16211b);
      // Triptych panes: side panes yawed in, centre proud + tilted.
      pushScreen(dLocal(m4(-0.575, 1.92, 0.085, -0.03, 0.22, 0, 0.53, 0.86, 1)), 0.015, 0.355); // rebuild 30
      pushScreen(dLocal(m4(0, 1.93, 0.115, -0.09, 0, 0, 0.56, 0.88, 1)), 0.372, 0.628);
      pushScreen(dLocal(m4(0.575, 1.92, 0.085, -0.03, -0.22, 0, 0.53, 0.86, 1)), 0.645, 0.985);
      // Mullion posts + outer cheeks proud of the glass.
      for (const sx of [-0.295, 0.295]) {
        frame.push(dLocal(m4(sx, 1.92, 0.13, 0, 0, 0, 0.055, 0.96, 0.09)), 0x35423a);
      }
      for (const sx of [-0.9, 0.9]) {
        frame.push(dLocal(m4(sx, 1.92, 0.06, 0, sx > 0 ? -0.3 : 0.3, 0,
          0.11, 1.1, 0.26)), 0x46544c);
      }
      // Sloped hood with slat gaps + deep sill.
      frame.push(dLocal(m4(0, 2.47, 0.1, 0.42, 0, 0, 1.92, 0.07, 0.34)), 0x3e4c44);
      for (const sx of [-0.6, 0, 0.6]) {
        frame.push(dLocal(m4(sx, 2.52, 0.16, 0.42, 0, 0, 0.34, 0.035, 0.3)), 0x55665a);
      }
      frame.push(dLocal(m4(0, 1.38, 0.12, -0.16, 0, 0, 1.9, 0.09, 0.3)), 0x3e4c44);
      // Glass sheen strips at pane depth + LED row on the sill.
      sheenGeos.push({ geo: boxGeo, m: dLocal(m4(-0.62, 1.98, 0.13, 0, 0.17, 0.48, 0.1, 0.8, 0.006)) });
      sheenGeos.push({ geo: boxGeo, m: dLocal(m4(0.1, 2.0, 0.16, 0, 0, 0.48, 0.12, 0.82, 0.006)) });
      for (let k = 0; k < 5; k++) {
        glowStrip.push(dLocal(m4(-0.56 + k * 0.28, 1.42, 0.24, 0, 0, 0, 0.13, 0.022, 0.02)),
          k % 2 ? 0x7fae8c : 0xd8b878);
      }
      if (!low) {
        // Cheek vents, cable conduit down to the deck, fern trough
        // along the sill foot, moss strand + canopy over one corner.
        for (const sx of [-0.93, 0.93]) {
          for (let v = 0; v < 3; v++) {
            frame.push(dLocal(m4(sx, 1.68 + v * 0.2, 0.1, 0, sx > 0 ? -0.3 : 0.3, 0,
              0.04, 0.05, 0.18)), 0x1e2822);
          }
        }
        const conduit = [V3(0.86, 1.5, -0.04), V3(0.92, 0.8, -0.1), V3(0.98, 0.06, -0.22)]
          .map((pt) => pt.applyMatrix4(dBase));
        for (let k = 0; k < conduit.length - 1; k++) {
          branchSeg.push(m4Between(conduit[k], conduit[k + 1], 0.032), 0x2f3a34);
        }
        soilSolid.push(dLocal(m4(0, 1.3, 0.22, 0, 0, 0, 1.66, 0.08, 0.26)), 0x5f4e3a);
        soilSolid.push(dLocal(m4(-0.3, 1.345, 0.22, 0, 0.04, 0, 0.8, 0.025, 0.18)), 0x687a58);
        for (const sx of [-0.66, -0.26, 0.14, 0.58]) {
          heroLeaf.push(dLocal(m4(sx, 1.34, 0.24, 0.55, sx * 3.1, 0,
            0.5, 0.48, 0.6)), FERN_TINTS[Math.abs(Math.round(sx * 10)) % FERN_TINTS.length]);
        }
        const strandTop = V3(0.88, 2.42, 0.16).applyMatrix4(dBase);
        mossStrand.push(m4Between(strandTop,
          strandTop.clone().add(V3(0.05, -0.55, 0.06)), 0.028));
        const corner = V3(-0.84, 2.5, 0.36).applyMatrix4(dBase);
        canopyPush(m4(corner.x, corner.y, corner.z, 0.3, dry, -0.25,
          0.5, 0.42, 0.46), LEAF_SHADE[1]);
      }
    }
  }

  /* ---- instanced planting: bed-validated, reach sized to the bed --- */
  // Final safety net for the layout rules: any spot that is not inside
  // a registered bed at soil height, or that falls in an exclusion
  // zone, is dropped rather than rendered growing from the wrong place.
  const flowers = flowerSpots.filter(plantable);
  const grasses = grassSpots.filter(plantable);
  const ferns = fernSpots.filter(plantable);
  // Small-flower parts share geo+material with the hero collectors:
  // one instanced draw each instead of a parallel set.
  for (const s of flowers) {
    const h = 0.4 * s.s;
    const headR = (s.c >= 100 ? 0.092 : 0.08) * s.s;
    const tilt = rr(r, 0.15, 0.45);
    const yaw = r() * Math.PI * 2;
    const color = s.c >= 100 ? PUZZLE_DIM[s.c - 100] : FLOWER_COLORS[s.c % FLOWER_COLORS.length];
    heroStem.push(m4(s.x, s.y, s.z, rr(r, -0.06, 0.06), 0, rr(r, -0.06, 0.06), 0.032, h, 0.032));
    heroLeaf.push(m4(s.x, s.y + 0.03, s.z, 0.32, yaw, 0, 0.42 * s.s, 0.32 * s.s, 0.4 * s.s),
      FERN_TINTS[Math.floor(r() * FERN_TINTS.length)]);
    for (let p = 0; p < 7; p++) {
      const a = yaw + (p / 7) * Math.PI * 2 + (p % 2) * 0.12;
      heroPetal.push(m4(
        s.x + Math.sin(a) * headR * 0.4, s.y + h + Math.cos(a) * tilt * headR * 0.35,
        s.z + Math.cos(a) * headR * 0.4,
        -1.16 + tilt * Math.cos(a), a, tilt * Math.sin(a) + (p % 2 ? 0.15 : -0.15),
        headR * 0.26, headR * 0.16, headR * 0.94,
      ), color);
    }
    heroCentre.push(m4(s.x, s.y + h + 0.01, s.z, 0, 0, 0, headR * 0.26, headR * 0.2, headR * 0.26),
      s.c >= 100 ? 0xc99a52 : 0x8a6a42);
  }
  const grassCollector = new Collector();
  if (low) grassCollector.keep = 0.45;
  const grassPalette = [0x33573a, 0x3d653f, 0x466f44, 0x38603e, 0x4c7448]; // rebuild 30
  for (const s of grasses) {
    // Four short, near-upright blades per tuft (rebuild 30 widened:
    // cone radius x 0.36 scale was a 9 mm needle spike)
    // groundcover): reads as living soil cover, not spikes spearing
    // sideways through a planter wall.
    for (let b = 0; b < 4; b++) {
      grassCollector.push(m4(s.x + rr(r, -0.09, 0.09), s.y, s.z + rr(r, -0.09, 0.09),
        rr(r, -0.26, 0.26), r() * Math.PI, rr(r, -0.26, 0.26),
        s.s * 1.35, s.s * rr(r, 0.3, 0.5), s.s * 1.35), // rebuild 30: blade, not needle
      grassPalette[Math.floor(r() * grassPalette.length)]);
    }
  }
  for (const s of ferns) {
    // Frond reach ~0.55 x scale: sized so a fern centred in its bed
    // arches over its own soil instead of through trunks and consoles.
    for (let f = 0; f < 7; f++) {
      const a = (f / 7) * Math.PI * 2 + (s.x * 1.7 + s.z) % 0.6 + rr(r, -0.18, 0.18);
      const lift = (f % 4 === 0 ? -0.5 : f % 4 === 2 ? 0.2 : -0.12) + rr(r, -0.1, 0.1);
      const len = (f % 4 === 0 ? 0.48 : 0.64) * s.s * rr(r, 0.8, 1.12);
      heroLeaf.push(m4(s.x, s.y + 0.02, s.z, lift, a, rr(r, -0.14, 0.14),
        0.64 * s.s, 0.68 * s.s, len),
      FERN_TINTS[Math.floor(r() * FERN_TINTS.length)]);
    }
  }

  /* ---- mist, pollen, fireflies (kept low and local) ---------------- */
  const mist = new THREE.Mesh(mergeGeos(
    [[pondX - 1.2, pondZ], [pondX + 1.4, pondZ + 0.6]].map(([mx, mz]) => ({
      geo: lowSphere, m: m4(mx, 0.45, mz, 0, 0, 0, 2.3, 0.28, 1.3),
    }))), mistMat);
  mist.castShadow = false;
  mist.renderOrder = 6;
  group.add(mist);
  animated.push({ obj: mist, kind: 'flow', phase: 0.4, baseY: 0 });
  const pollen = points(Math.round(110 * q), [28, 4.2, 17], [0, 2.9, 0], 0xe8d49e, 0.038, 0.17, r);
  group.add(pollen);
  animated.push({ obj: pollen, kind: 'flow', phase: 1.2, baseY: 0 });
  const fireflies = points(10, [26, 1.8, 16], [0, 1.7, 0], 0xd0aa6e, 0.045, 0.3, r);
  group.add(fireflies);
  animated.push({ obj: fireflies, kind: 'bob', phase: 0.83, baseY: 0 });

  if (puzzleGlowPts.length) {
    const glowGeo = new THREE.BufferGeometry();
    const gp = new Float32Array(puzzleGlowPts.length * 3);
    puzzleGlowPts.forEach((pt, i) => { gp[i * 3] = pt.x; gp[i * 3 + 1] = pt.y; gp[i * 3 + 2] = pt.z; });
    glowGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
    const halo = new THREE.Points(glowGeo, new THREE.PointsMaterial({
      color: 0xffd9a0, size: 0.85, map: dotSprite(), alphaTest: 0.01, // rebuild 30
      transparent: true, opacity: 0.27, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true,
    }));
    halo.castShadow = false; halo.renderOrder = 6;
    group.add(halo);
    animated.push({ obj: halo, kind: 'bob', phase: 1.7, baseY: 0 });
  }

  /* ---- flush global collectors (one draw call each) ---------------- */
  groundDisc.flush(group, groundGeo, groundMat);
  stoneSolid.flush(group, boxGeo, stoneMat);
  soilSolid.flush(group, boxGeo, soilSolidMat);
  frame.flush(group, boxGeo, frameMat);
  rocks.flush(group, edenRockGeo, rockMat);
  canopy.flush(group, leafClusterGeo, canopyMat);
  trunkSeg.flush(group, trunkGeo, bark);
  branchSeg.flush(group, taperedCylGeo, barkDark);
  mossStrand.flush(group, thinCylGeo, mossMat);
  heroPetal.flush(group, petalGeo, petalMat);
  heroCentre.flush(group, centreGeo, centreMat);
  heroLeaf.flush(group, edenFrondGeo, fernMat);
  heroStem.flush(group, taperedCylGeo, stemMat, false);
  vineLeaf.flush(group, edenFrondGeo, fernMat);
  buds.flush(group, centreGeo, petalMat);
  basketChain.flush(group, taperedCylGeo, frameMat, false);
  basketBowl.flush(group, lowSphere, frameMat, false);
  shelfFungi.flush(group, centreGeo, shelfMat);
  berries.flush(group, centreGeo, berryMat, false);
  const foamMesh = foam.flush(group, discGeo, foamMat, false);
  if (foamMesh) foamMesh.renderOrder = 3;
  const skylightFrame = new THREE.Mesh(mergeGeos([
    ...ribCollector.mats.map((m) => ({ geo: ribGeo, m })),
    ...rimCollector.mats.map((m) => ({ geo: rimGeo, m })),
  ]), mats.metal);
  skylightFrame.castShadow = false;
  skylightFrame.receiveShadow = true;
  group.add(skylightFrame);
  grassCollector.flush(group, grassGeo, grassMat);
  glowStrip.flush(group, boxGeo, glowStripMat);
  puzzleCentre.flush(group, centreGeo, puzzleCentreMat);
  const screenMesh = new THREE.Mesh(mergeGeos(screenGeos), screenMat);
  screenMesh.castShadow = false; screenMesh.receiveShadow = false;
  group.add(screenMesh);
  // Telemetry breathing only — the header must stay readable, so
  // no scroll; a faint brightness pulse sells the live screen.
  screenMesh.onBeforeRender = () => {
    const t = performance.now() / 1000;
    const v = 0.74 + Math.sin(t * 2.2) * 0.04; // rebuild 30: seated in housing, not poster-bright
    screenMat.color.setRGB(v, v, v);
  };
  const skyMesh = new THREE.Mesh(mergeGeos(skyGeos), gradientMat());
  skyMesh.castShadow = false; skyMesh.receiveShadow = false;
  group.add(skyMesh);
  const sheenMesh = new THREE.Mesh(mergeGeos([...domeGeos, ...sheenGeos]), glassMat);
  sheenMesh.castShadow = false; sheenMesh.renderOrder = 4;
  group.add(sheenMesh);

  return { group, colliders, animated };
}


/* ==================================================================== */
/* ABYSS — deep-sea observation deck                                    */
/* ==================================================================== */

export function buildAbyssSet(mats: MaterialSet, accent: number, quality: string): ChapterSet {
  const group = new THREE.Group();
  const colliders: Collider[] = [];
  const animated: AnimatedItem[] = [];
  const r = makeRng(0xAB155);
  const q = quality === 'low' ? 0.3 : quality === 'medium' ? 0.75 : 1;
  const low = quality === 'low';

  // Cold pressure-hull palette, lifted off pure black so foreground
  // hardware reads as painted steel instead of silhouette blocks.
  const hullTex = paintedSteelTexture();
  const hullMat = new THREE.MeshStandardMaterial({
    map: hullTex, bumpMap: hullTex, bumpScale: 0.012, roughness: 0.58,
    metalness: 0.52, envMapIntensity: 0.55,
  });
  const brassMat = std(0x574e3e, 0.6, 0.72);
  const kelpStemMat = std(0x334f3e, 0.9, 0, 0x0e2c1e, 0.08);
  // Alpha-cut pinnate blades (same frond texture as Eden ferns, tinted
  // deep olive) instead of solid green paddles.
  const kelpLeafMat = windify(new THREE.MeshStandardMaterial({
    map: fernTexture(), alphaTest: 0.34, roughness: 0.92,
    emissive: 0x081e14, emissiveIntensity: 0.04, side: THREE.DoubleSide,
  }), 0.05);
  const coralMat = std(0xffffff, 0.92, 0, 0x181014, 0.04);
  const accentGlow = glowMat(accent, 0.85);
  const warmGlow = glowMat(0xffb454, 0.95);
  // Pressure glass: barely-there tint, hard clearcoat sheen; the visible
  // pane comes from the reflection-streak overlay merged over it.
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe6f4, transparent: true, opacity: 0.07, roughness: 0.04,
    metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08,
    envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false,
  });
  // Water column: three merged tint veils at increasing depth stand in
  // for blue absorption/scattering between glass and backdrop.
  const tintMats = [0.028, 0.048, 0.075].map((o) => phys(0x1a6a94, o, 0.04, 0x0e4266, 0.16));
  const rayMat = basic(0xaee2f4, 0.026);
  const rockTex = rockTexture('#46545e');
  const seabedMat = new THREE.MeshStandardMaterial({ map: rockTex, bumpMap: rockTex, bumpScale: 0.06, roughness: 0.96, vertexColors: true });

  // Global collectors — one draw call each at flush time.
  const solid = new Collector();        // mullions, sills, sonar, grates, feet
  const cylCol = new Collector();       // pipes, joints, drops, mast, gauges
  const torusBrass = new Collector();   // portholes, hatches, valve rims, bands
  const rivets = new Collector();
  const seabedCol = new Collector();
  const kelpStem = new Collector();
  const kelpLeaf = new Collector();
  const kelpBulb = new Collector();
  const coralCol = new Collector();
  const anemoneCol = new Collector();
  const puddleCol = new Collector();
  const guideCol = new Collector();
  const screenCol = new Collector();
  const tankBody = new Collector();
  const valveSpoke = new Collector();
  const oceanDisc = new Collector();
  const glassDisc = new Collector();
  if (low) {
    kelpLeaf.keep = 0.55; kelpStem.keep = 0.7; coralCol.keep = 0.6;
    anemoneCol.keep = 0.6; rivets.keep = 0.5; seabedCol.keep = 0.7;
  }
  const backGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  const tintGeos: Array<Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }>> = [[], [], []];
  const glassGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  const reflGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  const rayGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  const oceanFloorGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  const causticGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];

  const HULL = 0x5d7688;
  const HULL_DARK = 0x465e6e;
  const HULL_PALE = 0x849aa8;

  /* ---- wet reflective floor, puddles, guide lights ----------------- */
  const wet = mesh(new THREE.PlaneGeometry(33.5, 21.5), phys(0x102a40, 0.05, 0.26, 0x04121e, 0.015), 0, 0.028, 0);
  wet.rotation.x = -Math.PI / 2;
  wet.castShadow = false;
  wet.renderOrder = 1;
  group.add(wet);
  // Refracted tank light: broken caustic streaks hugging the glass
  // walls and fading into the deck — never solid glowing ovals.
  for (let i = 0; i < 30; i++) {
    const wall = i % 3;
    const along = rr(r, -14.5, 14.5);
    const fade = rr(r, 0.5, 2.6);
    if (wall === 0) {          // hero glass (z=3.42), streaks run along x
      puddleCol.push(m4(along, 0.04, 3.42 - fade, -Math.PI / 2, 0, rr(r, -0.16, 0.16), rr(r, 1.2, 2.2), rr(r, 0.18, 0.34), 1));
    } else if (wall === 1) {   // south glass
      puddleCol.push(m4(along, 0.04, -10.68 + fade, -Math.PI / 2, 0, rr(r, -0.16, 0.16), rr(r, 1.2, 2.2), rr(r, 0.18, 0.34), 1));
    } else {                   // side glass, streaks run along z
      const sideSign = i % 2 ? 1 : -1;
      puddleCol.push(m4(sideSign * (16.4 - fade), 0.04, rr(r, -9.5, 9.5), -Math.PI / 2, 0, Math.PI / 2 + rr(r, -0.16, 0.16), rr(r, 1.2, 2.2), rr(r, 0.18, 0.34), 1));
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      solid.box(side * (3.5 + i * 2.9), 0.045, -2.2 + (i % 2) * 4.4, 1.3, 0.05, 0.55, 0x425c70);
      for (let sIdx = 0; sIdx < 5; sIdx++) {
        solid.box(side * (3.5 + i * 2.9) - 0.48 + sIdx * 0.24, 0.075, -2.2 + (i % 2) * 4.4, 0.09, 0.03, 0.42, 0x2c4254);
      }
    }
    guideCol.box(side * 1.7, 0.05, 6.9, 0.09, 0.03, 5.4, 0xffffff);
    guideCol.box(side * 6.4, 0.05, -6.5, 10.5, 0.03, 0.09, 0xffffff);
    // Deck plate seams + observation border in front of the hero glass:
    // flat inlay only, so the open floor reads as maintained deck plate
    // with a standing line, not an empty polished slab.
    solid.box(side * 8.8, 0.032, 2.55, 12.6, 0.022, 0.16, 0x2e4658);
    solid.box(side * 8.8, 0.032, 2.38, 12.6, 0.022, 0.05, 0x4c6272);
    solid.box(side * 8.6, 0.032, -9.55, 14.6, 0.022, 0.16, 0x2e4658);
    for (const seamZ of [-6.4, -1.8, 1.2]) {
      solid.box(side * 8.6, 0.028, seamZ, 14.8, 0.016, 0.07, 0x243a4a);
    }
    for (const seamX of [4.4, 8.6, 12.8]) {
      solid.box(side * seamX, 0.028, -4.6, 0.07, 0.016, 11.4, 0x243a4a);
    }
    solid.box(side * 2.35, 0.032, 7.4, 0.14, 0.022, 6.2, 0x2e4658);
  }
  // Rebuild 9 deck dressing, all flat inlay in existing collectors
  // (zero new draw calls, zero new colliders, lanes unchanged):
  // maintenance hatches, drainage channels with slats, a cable run
  // with junction boxes, worn walkway paint and standing plates in
  // front of the hero glass, so the deck reads as worked pressure
  // hull instead of an empty polished slab.
  for (const side of [-1, 1]) {
    for (const [hx, hz] of [[6.2, -4.6], [11.4, 0.4], [8.8, -8.6]] as Array<[number, number]>) {
      solid.box(side * hx, 0.032, hz, 1.7, 0.03, 1.15, 0x2a3f50);
      solid.box(side * hx, 0.04, hz, 1.5, 0.025, 0.95, 0x2a3f50);
      solid.box(side * hx, 0.062, hz, 0.52, 0.03, 0.08, HULL_PALE);
      for (const [ox, oz] of [[-0.72, -0.45], [0.72, -0.45], [-0.72, 0.45], [0.72, 0.45]] as Array<[number, number]>) {
        rivets.push(m4(side * hx + ox, 0.055, hz + oz, 0, 0, 0, 0.04, 0.04, 0.04));
      }
    }
    for (const dz of [-7.9, 1.9]) {
      solid.box(side * 8.6, 0.03, dz, 13.2, 0.02, 0.24, 0x223645);
      for (let i = 0; i < 20; i++) {
        solid.box(side * (2.3 + i * 0.66), 0.045, dz, 0.09, 0.03, 0.32, 0x3a5266);
      }
    }
    solid.box(side * 8.5, 0.035, -3.25, 13.0, 0.025, 0.15, 0x1f2f3e);
    for (const jx of [4.5, 8.5, 12.5]) {
      solid.box(side * jx, 0.055, -3.25, 0.52, 0.07, 0.36, HULL_DARK);
      guideCol.box(side * jx, 0.095, -3.25, 0.14, 0.02, 0.06, 0xffffff);
    }
    solid.box(side * 8.6, 0.03, -5.9, 13.4, 0.018, 0.09, 0x5c5342);
    solid.box(side * 8.6, 0.03, 6.1, 13.4, 0.018, 0.09, 0x5c5342);
    for (let i = 0; i < 3; i++) {
      solid.box(side * (5.5 + i * 3.4), 0.035, 2.02, 2.7, 0.025, 0.74,
        i % 2 ? 0x2e4658 : 0x354f62);
    }
  }

  /* ---- hull arches + rivets: the room becomes a pressure hull ------ */
  const archGeo = new THREE.TorusGeometry(8, 0.17, 6, 20, Math.PI);
  const archTrimGeo = new THREE.TorusGeometry(8, 0.05, 5, 20, Math.PI);
  const archCol = new Collector();
  const archTrimCol = new Collector();
  const lampMats4: THREE.Matrix4[] = [];
  for (const z of [-8.2, -4.1, 0, 6.4, 9.6]) {
    archCol.push(m4(0, 0.35, z, 0, 0, 0, 2.04, 0.7, 1));
    archTrimCol.push(m4(0, 0.35, z + 0.24, 0, 0, 0, 2.04, 0.7, 1));
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      rivets.push(m4(Math.cos(a) * 16.32, 0.35 + Math.sin(a) * 5.6, z + 0.2, 0, 0, 0, 0.05, 0.05, 0.05));
    }
    for (const side of [-1, 1]) {
      solid.box(side * 16.35, 0.42, z, 0.55, 0.85, 0.55, HULL_DARK);
      solid.box(side * 16.35, 0.92, z, 0.66, 0.14, 0.66, HULL_PALE);
      lampMats4.push(m4(side * 16.08, 2.1, z, 0, 0, 0, 0.09, 0.09, 0.09));
    }
  }

  const archLamps = instanced(lowSphere, warmGlow, lampMats4);
  archLamps.castShadow = false;
  group.add(archLamps);

  /* ---- panoramic pressure glass onto real ocean volume ------------- */
  // Every pane opens onto metres of water: backdrop far behind the
  // glass, three blue absorption veils, seabed/kelp layers at several
  // depths, god-ray shafts and a reflection overlay on the pane itself.
  // `facing` points from ocean to viewer; ocean lies at
  // zGlass - facing * depth. Hero panes (z=4 wall) open into the flooded
  // observation channel (backdrop z=6.38, walled off from the north
  // hall below); perimeter panes open out beyond the hull (~13 m).
  const kelpTints = [0x36503e, 0x2f4638, 0x3d5844, 0x334c3c];
  const kelpPlant = (kx: number, kz: number, h: number, phase: number, baseY = 0.55): void => {
    const pts: THREE.Vector3[] = [];
    for (let sIdx = 0; sIdx <= 4; sIdx++) {
      const t = sIdx / 4;
      pts.push(V3(kx + Math.sin(t * 5 + phase) * 0.14 * t, baseY + h * t,
        kz + Math.cos(t * 4 + phase) * 0.26 * t));
    }
    for (let sIdx = 0; sIdx < 4; sIdx++) kelpStem.push(m4Between(pts[sIdx], pts[sIdx + 1], 0.022));
    const leaves = Math.round(4 * q) + 3;
    for (let l = 0; l < leaves; l++) {
      const t = 0.18 + (l / leaves) * 0.82;
      kelpLeaf.push(m4(
        kx + Math.sin(t * 5 + phase) * 0.14 * t, baseY + h * t,
        kz + Math.cos(t * 4 + phase) * 0.26 * t,
        rr(r, -0.9, -0.3), r() * Math.PI * 2, 0,
        rr(r, 0.48, 0.66), rr(r, 0.4, 0.58), rr(r, 0.46, 0.64)),
      kelpTints[l % kelpTints.length]);
      if (l % 4 === 0) {
        const bp = pts[Math.min(4, Math.round(t * 4))];
        kelpBulb.push(m4(bp.x, baseY + h * t, bp.z, 0, 0, 0, 0.036, 0.058, 0.036));
      }
    }
  };
  const uvScaled = (geo: THREE.BufferGeometry, sx: number, sy: number): THREE.BufferGeometry => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
    return geo;
  };
  const seabedRow = (cx: number, cz: number, len: number, alongX: boolean,
    scale: number, tintNear: number, tintFar: number): void => {
    const n = Math.max(4, Math.round(len / 1.58));
    for (let i = 0; i < n; i++) {
      if (i % 7 === 3) continue; // irregular gaps, not a boulder row
      const t = -len / 2 + ((i + 0.5) / n) * len;
      const x = alongX ? cx + t : cx + rr(r, -0.35, 0.35) * scale;
      const z = alongX ? cz + rr(r, -0.35, 0.35) * scale : cz + t;
      seabedCol.push(m4(x, rr(r, 0.34, 0.6) * scale, z, rr(r, -0.3, 0.3), r() * 3, rr(r, -0.3, 0.3),
        rr(r, 0.75, 1.35) * scale, rr(r, 0.32, 0.58) * scale, rr(r, 0.55, 1.05) * scale),
      i % 3 ? tintNear : tintFar);
      if (i % 4 === 0) { // taller reef silhouette behind the row
        seabedCol.push(m4(x + rr(r, -0.4, 0.4), rr(r, 0.6, 0.95) * scale, z + rr(r, -0.4, 0.4),
          rr(r, -0.35, 0.35), r() * 3, rr(r, -0.35, 0.35),
          rr(r, 0.9, 1.45) * scale, rr(r, 0.6, 0.95) * scale, rr(r, 0.6, 1.0) * scale), tintFar);
      }
    }
  };
  const oceanFloor = (cx: number, cz: number, w: number, d: number): void => {
    oceanFloorGeos.push({ geo: uvScaled(new THREE.PlaneGeometry(w, d), w / 4, d / 4),
      m: m4(cx, 0.5, cz, -Math.PI / 2, 0, 0, 1, 1, 1) });
    causticGeos.push({ geo: uvScaled(new THREE.PlaneGeometry(w, d), w / 3, d / 3),
      m: m4(cx, 0.56, cz, -Math.PI / 2, 0, 0, 1, 1, 1) });
  };
  const tankWallX = (cx: number, zGlass: number, len: number, facing: number,
    hero: boolean, backDist: number): void => {
    const backZ = zGlass - facing * backDist;
    const rotY = facing < 0 ? Math.PI : 0;
    backGeos.push({
      geo: new THREE.PlaneGeometry(len * (hero ? 1.3 : 2.15), hero ? 6.6 : 13.5),
      m: m4(cx, hero ? 3.1 : 3.7, backZ, 0, rotY, 0, 1, 1, 1),
    });
    [0.24, 0.55, 0.86].forEach((f, i) => {
      tintGeos[i].push({
        geo: new THREE.PlaneGeometry(len * (1 + f * (hero ? 0.25 : 1.0)), 4.9 + f * (hero ? 1.4 : 7)),
        m: m4(cx, 3.05 + f * 0.5, zGlass - facing * backDist * f, 0, rotY, 0, 1, 1, 1),
      });
    });
    glassGeos.push({ geo: new THREE.PlaneGeometry(len, 4.9), m: m4(cx, 3.05, zGlass, 0, rotY, 0, 1, 1, 1) });
    reflGeos.push({ geo: new THREE.PlaneGeometry(len, 4.9),
      m: m4(cx, 3.05, zGlass + facing * 0.035, 0, rotY, 0, 1, 1, 1) });
    oceanFloor(cx, (zGlass + backZ) / 2 - facing * 0.25, len * 1.7, backDist + 0.5);
    // Seabed + kelp layers: foreground reef just behind the pane (it
    // occludes creatures), mid reef, far reef against the backdrop.
    // Hero foreground reef stays low (scale 0.62) so it parallaxes in
    // front of the whale's belly without swallowing the silhouette.
    const layers: Array<[number, number, number, number]> = hero
      ? [[0.45, 0.62, 0x6e8078, 0x50645e], [1.35, 0.9, 0x5f7672, 0x465c60], [2.55, 1.15, 0x52686e, 0x3a5058]]
      : [[1.5, 0.9, 0x6e8078, 0x50645e], [5.2, 1.55, 0x5a7072, 0x40565c], [10.5, 2.4, 0x48626e, 0x304650]];
    for (const [d, sc, tn, tf] of layers) {
      seabedRow(cx, zGlass - facing * d, hero ? 9.2 : len * 1.25, true, sc, tn, tf);
    }
    const kelpNear = hero ? 0.55 : 1.7;
    const kelpFar = hero ? 2.6 : 9.5;
    const kelpN = hero ? 5 : 7;
    const kelpSpan = hero ? 8.6 : len;
    for (let i = 0; i < kelpN; i++) {
      const kx = cx - kelpSpan / 2 + ((i + 0.5) / kelpN) * kelpSpan + rr(r, -0.5, 0.5);
      kelpPlant(kx, zGlass - facing * (kelpNear + rr(r, 0, 0.4)), rr(r, hero ? 1.9 : 2.4, hero ? 3.0 : 3.9), i * 1.31 + cx);
      kelpPlant(kx + rr(r, -1.4, 1.4), zGlass - facing * (kelpFar + rr(r, 0, 1.2)),
        rr(r, 3.2, hero ? 4.4 : 6.2), i * 2.17 + cx, 0.5);
    }
    // God-ray shafts slanting through the water column.
    for (let i = 0; i < 3; i++) {
      rayGeos.push({ geo: new THREE.PlaneGeometry(rr(r, 1.3, 2.3), hero ? 5.6 : 9.5),
        m: m4(cx - len / 3 + i * (len / 3) + rr(r, -0.8, 0.8), 3.6,
          zGlass - facing * backDist * 0.52, 0, rotY, 0.38, 1, 1, 1) });
    }
    // Frame: mullions + a mid rail (creatures pass behind both), sill,
    // header, and a deep reveal jamb so the pane reads as thick hull
    // glass rather than a picture on the wall.
    if (hero) {
      // Mullions route around the chapter-sign bay (plate centred
      // x=+-4.7, 4.15 wide, proud of the glass): rebuild 5 put a
      // mullion at x=+-5.5 straight through the sign text. The wide
      // sign-bay pane also opens the whale's head to view.
      const sgn = Math.sign(cx);
      const offsets = [-len / 2, sgn > 0 ? -1.75 : -2.4, sgn > 0 ? 2.4 : 1.75, len / 2];
      for (const off of offsets) {
        solid.box(cx + off, 3.05, zGlass + facing * 0.05, 0.14, 5.0, 0.3, HULL);
      }
    } else {
      const mullions = Math.max(2, Math.round(len / 2.6));
      for (let i = 0; i <= mullions; i++) {
        solid.box(cx - len / 2 + (i / mullions) * len, 3.05, zGlass + facing * 0.05,
          0.19, 5.0, 0.3, HULL);
      }
    }
    solid.box(cx, 3.02, zGlass + facing * 0.04, len, 0.08, 0.24, HULL);
    const sillChunks = Math.max(2, Math.round(len / 3.1));
    for (let cIdx = 0; cIdx < sillChunks; cIdx++) {
      const t = -len / 2 + ((cIdx + 0.5) / sillChunks) * len;
      solid.box(cx + t, 5.55, zGlass + facing * 0.06, len / sillChunks - 0.05, hero ? 0.24 : 0.3, 0.26,
        cIdx % 2 ? HULL : 0x567084);
      solid.box(cx + t, 0.39, zGlass + facing * 0.1, len / sillChunks - 0.05, 0.78, 0.44,
        cIdx % 2 ? HULL_DARK : 0x425c70);
    }
    solid.box(cx, 0.82, zGlass + facing * 0.1, len + 0.34, 0.09, 0.5, HULL_PALE);
    guideCol.box(cx, 0.9, zGlass + facing * 0.28, len, 0.05, 0.05, 0xffffff);
    const jambZ = zGlass - facing * 0.32;
    solid.box(cx, 5.52, jambZ, len, 0.3, 0.72, HULL_DARK);
    solid.box(cx, 0.66, jambZ, len, 0.26, 0.72, HULL_DARK);
    solid.box(cx - len / 2, 3.05, jambZ, 0.3, 5.0, 0.72, HULL_DARK);
    solid.box(cx + len / 2, 3.05, jambZ, 0.3, 5.0, 0.72, HULL_DARK);
  };
  // North wall of the south wings (z=4): whale east, turtle west — hero
  // glass into the flooded channel (glass z=3.42, backdrop z=6.38).
  tankWallX(-8.8, 3.42, 13.2, -1, true, 2.96);
  tankWallX(8.8, 3.42, 13.2, -1, true, 2.96);
  addCollider(colliders, -8.8, 3.6, 13.2, 0.55, 'abyss-glass-nw');
  addCollider(colliders, 8.8, 3.6, 13.2, 0.55, 'abyss-glass-ne');
  // Channel back + end walls: the flooded volume is sealed from the
  // north hall (observation stations/sonar/tanks stay dry and reachable
  // around the channel ends). Portholes on the dry face.
  for (const side of [-1, 1]) {
    for (let cIdx = 0; cIdx < 5; cIdx++) {
      solid.box(side * (5.18 + cIdx * 1.96), 3.0, 6.45, 1.92, 6.0, 0.36,
        cIdx % 2 ? HULL : 0x567084);
    }
    solid.box(side * 9.1, 5.62, 6.45, 9.9, 0.34, 0.44, HULL_DARK);
    solid.box(side * 9.1, 0.42, 6.45, 9.9, 0.84, 0.44, HULL_DARK);
    solid.box(side * 4.2, 3.0, 4.94, 0.36, 6.0, 3.1, HULL);
    solid.box(side * 14.0, 3.0, 4.94, 0.36, 6.0, 3.1, HULL);
    guideCol.box(side * 9.1, 0.92, 6.7, 9.6, 0.05, 0.05, 0xffffff);
    for (const px of [6.4, 9.1, 11.8]) {
      oceanDisc.push(m4(side * px, 3.45, 6.66, 0, Math.PI, 0, 0.5, 0.5, 1));
      torusBrass.push(m4(side * px, 3.45, 6.68, 0, 0, 0, 0.56, 0.56, 0.56));
      glassDisc.push(m4(side * px, 3.45, 6.72, 0, Math.PI, 0, 0.48, 0.48, 1));
    }
    addCollider(colliders, side * 9.1, 6.45, 9.9, 0.55, 'abyss-channel-back');
    addCollider(colliders, side * 4.2, 4.94, 0.55, 3.1, 'abyss-channel-end');
    addCollider(colliders, side * 14.0, 4.94, 0.55, 3.1, 'abyss-channel-end');
  }
  // South walls: open ocean beyond the hull.
  tankWallX(-8.6, -10.68, 15.4, 1, false, 13);
  tankWallX(8.6, -10.68, 15.4, 1, false, 13);
  addCollider(colliders, -8.6, -10.82, 15.4, 0.55, 'abyss-glass-sw');
  addCollider(colliders, 8.6, -10.82, 15.4, 0.55, 'abyss-glass-se');
  // North wall flanking the elevator.
  tankWallX(-9.3, 10.68, 12.6, -1, false, 13);
  tankWallX(9.3, 10.68, 12.6, -1, false, 13);
  addCollider(colliders, -9.3, 10.82, 12.6, 0.55, 'abyss-glass-north-w');
  addCollider(colliders, 9.3, 10.82, 12.6, 0.55, 'abyss-glass-north-e');

  // Faceted bay glass on east/west walls; same deep ocean beyond.
  const facetTank = (side: number): void => {
    const facets: Array<[number, number, number]> = [
      [-8.9, 16.7, 0.1], [-5.2, 16.48, 0.03], [-1.5, 16.42, -0.02],
      [2.1, 16.54, -0.08], [6.6, 16.48, 0.02], [9.7, 16.68, 0.09],
    ];
    const rotY = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    backGeos.push({ geo: new THREE.PlaneGeometry(36, 13.5), m: m4(side * 28.6, 3.7, 0, 0, rotY, 0, 1, 1, 1) });
    [19.6, 23.2, 26.4].forEach((d, i) => {
      tintGeos[i].push({ geo: new THREE.PlaneGeometry(28, 10.5), m: m4(side * d, 3.4, 0, 0, rotY, 0, 1, 1, 1) });
    });
    for (const [zc, xOff, ang] of facets) {
      const fRotY = side > 0 ? -Math.PI / 2 + ang : Math.PI / 2 - ang;
      glassGeos.push({ geo: new THREE.PlaneGeometry(3.9, 4.9), m: m4(side * xOff, 3.05, zc, 0, fRotY, 0, 1, 1, 1) });
      reflGeos.push({ geo: new THREE.PlaneGeometry(3.9, 4.9), m: m4(side * (xOff - 0.04), 3.05, zc, 0, fRotY, 0, 1, 1, 1) });
    }
    oceanFloor(side * 23.15, 0, 13.3, 25);
    seabedRow(side * 18.3, 0, 21, false, 0.9, 0x6e8078, 0x50645e);
    seabedRow(side * 21.4, 0, 23, false, 1.55, 0x5a7072, 0x40565c);
    seabedRow(side * 25.2, 0, 25, false, 2.4, 0x48626e, 0x304650);
    for (let i = 0; i < 8; i++) {
      const kz = -9.8 + i * 2.8 + rr(r, -0.6, 0.6);
      kelpPlant(side * rr(r, 17.9, 18.6), kz, rr(r, 2.6, 4.2), i * 1.21 + side);
      kelpPlant(side * rr(r, 23.5, 25.5), kz + rr(r, -1.2, 1.2), rr(r, 3.6, 6.4), i * 2.03 + side, 0.5);
    }
    for (let i = 0; i < 3; i++) {
      rayGeos.push({ geo: new THREE.PlaneGeometry(rr(r, 1.5, 2.5), 9.5),
        m: m4(side * 22.5, 3.6, -6.5 + i * 6.5, 0, rotY, side * 0.38, 1, 1, 1) });
    }
    for (const z of [-10.75, -7.05, -3.35, 0.3, 3.95, 8.15, 10.9]) {
      solid.box(side * 16.5, 3.05, z, 0.24, 5.0, 0.24, HULL);
    }
    solid.box(side * 16.46, 3.02, 0.2, 0.24, 0.1, 21.6, HULL);
    for (let cIdx = 0; cIdx < 7; cIdx++) {
      const zc = -10.6 + (cIdx + 0.5) * (21.6 / 7);
      solid.box(side * 16.5, 5.55, zc, 0.28, 0.3, 21.6 / 7 - 0.05, cIdx % 2 ? HULL : 0x567084);
      solid.box(side * 16.56, 0.39, zc, 0.46, 0.78, 21.6 / 7 - 0.05, cIdx % 2 ? HULL_DARK : 0x425c70);
    }
    solid.box(side * 16.56, 0.82, 0.2, 0.5, 0.09, 21.6, HULL_PALE);
    guideCol.box(side * 16.3, 0.9, 0.2, 0.05, 0.05, 21.4, 0xffffff);
    solid.box(side * 16.92, 5.52, 0.2, 0.72, 0.3, 21.6, HULL_DARK);
    solid.box(side * 16.92, 0.66, 0.2, 0.72, 0.26, 21.6, HULL_DARK);
    addCollider(colliders, side * 16.65, -3.4, 0.75, 14.8, 'abyss-glass-side');
    addCollider(colliders, side * 16.65, 7.8, 0.75, 6.6, 'abyss-glass-side-n');
  };
  facetTank(-1);
  facetTank(1);

  // Portholes in the partition, ocean disc behind each brass ring.
  for (const z of [-8, -4, 0]) {
    for (const side of [-1, 1]) {
      oceanDisc.push(m4(side * 0.3, 3.45, z, 0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0.52, 0.52, 1));
      torusBrass.push(m4(side * 0.34, 3.45, z, 0, Math.PI / 2, 0, 0.58, 0.58, 0.58));
      glassDisc.push(m4(side * 0.42, 3.45, z, 0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0.5, 0.5, 1));
    }
  }

  /* ---- coral, anemones, sea fans on the reef outside the glass ---- */
  const coralPalette = [0x5a5046, 0x64584a, 0x4a564e, 0x564a48, 0x665c50];
  for (const side of [-1, 1]) {
    // Branching coral at reef depth (1.5-4.5 m beyond the side glass),
    // dusty tones, larger with distance so parallax separates layers.
    const coralN = Math.round(44 * q);
    for (let i = 0; i < coralN; i++) {
      const depth = rr(r, 17.9, 21.5);
      const bx = side * depth;
      const bz = rr(r, -10.4, 10.6);
      const sc = 0.9 + (depth - 17.9) * 0.35;
      const baseY = rr(r, 0.75, 1.15) * sc;
      const color = coralPalette[Math.floor(r() * coralPalette.length)];
      const branches = 2;
      for (let b = 0; b < branches; b++) {
        const lean = rr(r, -0.4, 0.4) * sc;
        const mid = V3(bx + rr(r, -0.08, 0.08), baseY + rr(r, 0.22, 0.4) * sc, bz + lean * 0.5);
        const tip = V3(mid.x + rr(r, -0.08, 0.08), mid.y + rr(r, 0.2, 0.4) * sc, mid.z + lean);
        coralCol.push(m4Between(V3(bx, baseY - 0.1, bz), mid, rr(r, 0.045, 0.062) * sc), color);
        coralCol.push(m4Between(mid, tip, rr(r, 0.028, 0.042) * sc), color);
      }
      if (i % 3 === 0) {
        for (let tIdx = 0; tIdx < 2; tIdx++) {
          const ax = side * rr(r, 17.9, 20.5);
          const az = bz + rr(r, -0.35, 0.35);
          anemoneCol.push(m4Between(
            V3(ax, baseY + 0.05, az),
            V3(ax + rr(r, -0.1, 0.1), baseY + rr(r, 0.3, 0.46) * sc, az + rr(r, -0.16, 0.16)),
            0.045 * sc));
        }
      }
    }
    // Coral heads in the hero channels, foreground + background layers.
    for (let i = 0; i < Math.round(13 * q); i++) {
      const bx = side * rr(r, 4.8, 13.4);
      const bz = i % 2 ? rr(r, 3.85, 4.3) : rr(r, 5.7, 6.1);
      const baseY = rr(r, 0.62, 0.92);
      const color = coralPalette[Math.floor(r() * coralPalette.length)];
      for (let b = 0; b < 2; b++) {
        const lean = rr(r, -0.3, 0.3);
        const mid = V3(bx + rr(r, -0.06, 0.06), baseY + rr(r, 0.22, 0.42), bz + rr(r, -0.08, 0.08));
        const tip = V3(mid.x + lean, mid.y + rr(r, 0.2, 0.44), mid.z + rr(r, -0.08, 0.08));
        coralCol.push(m4Between(V3(bx, baseY - 0.08, bz), mid, rr(r, 0.042, 0.056)), color);
        coralCol.push(m4Between(mid, tip, rr(r, 0.026, 0.038)), color);
      }
    }
  }

  /* ---- sea life: mature silhouettes in open water ------------------ */
  // Every creature swims metres behind its pane (hero channel z~5.2,
  // perimeter ocean 4-9 m out), sized for that distance, tinted toward
  // deep blue with depth. No dot eyes, no oval toy fins: bodies are
  // extruded adult profiles with tapered fins/flukes.
  const seaMat = (color: number, emissive: number, opacity = 1): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({
      color, roughness: 0.62, metalness: 0.05, emissive, emissiveIntensity: 0.2,
      transparent: opacity < 1, opacity,
    });
  const fishSilver = seaMat(0x46687e, 0x102a3e);
  const fishBlue = seaMat(0x2c4e6c, 0x0e2a44, 0.94);
  const fishGold = seaMat(0x6e5c3e, 0x34260f, 0.95);
  const silhouette = (pts: Array<[number, number]>, depth: number, mat: Mat, bevel = 0.04): THREE.Mesh => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    shape.splineThru(pts.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.85,
      bevelSegments: 1, curveSegments: 5,
    });
    geo.translate(0, 0, -depth / 2);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = false;
    return m;
  };
  // Fish profile geometry (body + forked tail in one silhouette).
  const fishGeo = (() => {
    const shape = new THREE.Shape();
    const pts: Array<[number, number]> = [
      [0.46, 0], [0.3, 0.09], [0.02, 0.13], [-0.24, 0.08], [-0.52, 0.24],
      [-0.42, 0.02], [-0.52, -0.24], [-0.24, -0.08], [0.04, -0.12], [0.3, -0.09],
    ];
    shape.moveTo(pts[0][0], pts[0][1]);
    shape.splineThru(pts.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.05, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012,
      bevelSegments: 1, curveSegments: 4,
    });
    geo.translate(0, 0, -0.025);
    return geo;
  })();
  const school = (x: number, y: number, z: number, n: number, mat: Mat,
    phase: number, heading = 0, spread = 2.6): void => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const mats4: THREE.Matrix4[] = [];
    const cosH = Math.cos(heading); const sinH = Math.sin(heading);
    for (let i = 0; i < n; i++) {
      const along = rr(r, -spread, spread);
      const fy = rr(r, -0.8, 0.8) - Math.abs(along) * 0.14;
      const lat = rr(r, -0.9, 0.9);
      const sc = rr(r, 1.05, 1.75);
      mats4.push(m4(along * cosH + lat * sinH, fy, -along * sinH + lat * cosH,
        0, heading + rr(r, -0.12, 0.12), rr(r, -0.09, 0.09), sc, sc, sc));
    }
    g.add(instanced(fishGeo, mat, mats4));
    group.add(g);
    animated.push({ obj: g, kind: 'bob', phase, baseY: y });
  };
  const schoolN = quality === 'low' ? 12 : 22;
  school(-8.6, 4.15, -15.2, schoolN, fishSilver, 0.4);
  school(7.5, 3.1, -19.5, schoolN, fishBlue, 2.2, 0, 3.4);
  school(-9.3, 4.35, 15.4, schoolN, fishGold, 4.1);
  school(9.3, 2.7, 19.8, Math.round(schoolN * 0.8), fishSilver, 5.6, 0, 3.2);
  school(-20.6, 3.9, -4.5, schoolN, fishBlue, 1.3, Math.PI / 2, 3.2);
  school(20.6, 3.4, 5.5, schoolN, fishGold, 3.8, Math.PI / 2, 3.2);
  school(-9.1, 4.55, 5.9, Math.round(schoolN * 0.55), fishSilver, 5.1, 0, 2.2);
  school(9.1, 1.7, 4.7, Math.round(schoolN * 0.4), fishBlue, 2.9, 0, 2.0);

  // Whale: adult side profile — blunt rostrum, melon, long tapered
  // body, narrow peduncle with keel, crescent flukes, falcate dorsal,
  // long swept pectoral. Rounded extrude gives real body thickness.
  const makeWhale = (mat: Mat, bellyMat: Mat, grooveMat: Mat): THREE.Group => {
    const g = new THREE.Group();
    g.add(silhouette([
      [3.02, -0.14], [2.9, 0.18], [2.52, 0.44], [1.9, 0.6], [0.9, 0.7],
      [-0.2, 0.7], [-1.3, 0.6], [-2.2, 0.44], [-2.86, 0.28], [-3.18, 0.18],
      [-3.18, -0.04], [-2.84, -0.1], [-2.15, -0.26], [-1.25, -0.46],
      [-0.15, -0.6], [1.05, -0.64], [2.05, -0.54], [2.66, -0.36],
    ], 0.5, mat, 0.3));
    // Countershading strip following the ventral line (not an oval).
    g.add(silhouette([
      [2.66, -0.36], [2.05, -0.54], [1.05, -0.64], [-0.15, -0.6],
      [-1.25, -0.46], [-1.95, -0.32], [-1.2, -0.34], [-0.1, -0.44],
      [1.05, -0.46], [2.0, -0.38], [2.48, -0.24],
    ], 0.54, bellyMat, 0.28));
    // Crescent flukes: swept pointed lobes with a centre notch.
    g.add(silhouette([
      [-3.08, 0.14], [-3.78, 0.5], [-4.22, 0.86], [-4.02, 0.32], [-3.7, 0.08],
      [-4.0, -0.22], [-4.16, -0.62], [-3.76, -0.36], [-3.08, -0.06],
    ], 0.16, mat, 0.07));
    // Falcate dorsal fin, set well back.
    g.add(silhouette([[-1.78, 0.46], [-2.06, 0.8], [-2.28, 0.82], [-2.16, 0.42]], 0.1, mat, 0.04));
    // Long pectoral fin sweeping down-back; far fin darker, behind.
    const finPts: Array<[number, number]> = [
      [1.42, -0.38], [0.78, -0.98], [0.1, -1.44], [0.42, -0.86], [0.98, -0.4],
    ];
    const farFin = silhouette(finPts, 0.08, grooveMat, 0.035);
    farFin.position.set(-0.4, 0.12, -0.34);
    farFin.scale.setScalar(0.84);
    g.add(farFin);
    const nearFin = silhouette(finPts, 0.1, mat, 0.04);
    nearFin.position.z = 0.3;
    g.add(nearFin);
    // Ventral throat grooves + mouth line, front face only, merged
    // into one mesh. No eye dot: at ocean distance the head reads by
    // profile, not cartoon detail.
    const grooveGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
    for (let i = 0; i < 3; i++) {
      const gy = -0.36 - i * 0.09;
      grooveGeos.push({ geo: tube(grooveMat, [
        V3(2.5, gy + 0.1, 0.52), V3(1.75, gy - 0.04, 0.55), V3(0.95, gy - 0.08, 0.53),
      ], 0.012, 8).geometry, m: m4(0, 0, 0, 0, 0, 0, 1, 1, 1) });
    }
    grooveGeos.push({ geo: tube(grooveMat, [
      V3(2.96, -0.2, 0.42), V3(2.55, -0.27, 0.52), V3(2.1, -0.3, 0.54),
    ], 0.014, 8).geometry, m: m4(0, 0, 0, 0, 0, 0, 1, 1, 1) });
    const grooves = new THREE.Mesh(mergeGeos(grooveGeos), grooveMat);
    grooves.castShadow = false;
    g.add(grooves);
    return g;
  };
  // Dark slate silhouette against the brightened water column: the
  // rebuild-5 mid-blue whale matched the backdrop and vanished.
  const whaleMat = seaMat(0x1d3d56, 0x0a2438);
  const whaleBelly = seaMat(0x496d84, 0x16344a);
  const whaleGroove = seaMat(0x0e2233, 0x06141f);
  // Hero whale: ~9.1 m animal centred 1.6 m behind the east hero pane
  // (glass z=3.42, whale z=5.02, channel backdrop z=6.38) — clearly
  // outside the room, foregrounded by reef/kelp/mullions, but large
  // and dark enough to read at a glance. Scale/drift are sized so
  // head (x<=13.78) and flukes (x>=4.41) never reach the channel end
  // walls (inner faces x=4.38 / 13.82) even at drift extremes.
  const whale = makeWhale(whaleMat, whaleBelly, whaleGroove);
  whale.position.set(9.85, 3.5, 5.02);
  whale.scale.setScalar(1.26);
  whale.userData = { amp: 0.12, baseZ: 5.02, heading: 0 };
  group.add(noCast(whale));
  animated.push({ obj: whale, kind: 'whale', phase: 0.8, baseX: 9.85, baseY: 3.5 });
  // Far whale in the open south ocean: ~16 m, ~8 m beyond the glass,
  // bluer and softer with distance.
  const whaleFar = makeWhale(seaMat(0x14304a, 0x081e32, 0.94),
    seaMat(0x33566e, 0x0e2a40, 0.94), whaleGroove);
  whaleFar.position.set(1.5, 4.35, -18.6);
  whaleFar.scale.setScalar(2.25);
  whaleFar.userData = { amp: 3.6, baseZ: -18.6, heading: 0 };
  group.add(noCast(whaleFar));
  animated.push({ obj: whaleFar, kind: 'whale', phase: 3.4, baseX: 1.5, baseY: 4.35 });

  // Sea turtle in the west hero channel: textured carapace, tapered
  // front flippers (silhouette, not ovals), no cartoon face.
  const turtle = new THREE.Group();
  const shellTex = organicTexture();
  const shellMat = new THREE.MeshStandardMaterial({
    map: shellTex, color: 0x4c644e, roughness: 0.85, emissive: 0x0a1c10, emissiveIntensity: 0.2,
  });
  const turtleSkin = seaMat(0x2e4436, 0x0c1e14);
  turtle.add(blob(shellMat, 0, 0.02, 0, 1.08, 0.42, 0.78));
  turtle.add(blob(turtleSkin, -0.06, -0.3, 0, 0.9, 0.2, 0.64)); // plastron shadow
  const tHead = capsule(turtleSkin, 1.28, -0.02, 0, 0.14, 0.34);
  tHead.rotation.z = Math.PI / 2 - 0.14;
  turtle.add(tHead);
  const flipperPts: Array<[number, number]> = [
    [0.34, 0.1], [-0.1, -0.34], [-0.62, -0.78], [-0.28, -0.3], [0.02, 0.06],
  ];
  const flipperGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  for (const [fx, fy, fz, big, sweep] of [
    [0.62, -0.3, 0.34, 1.15, -0.25], [0.5, -0.22, -0.36, 0.95, -0.1],
    [-0.72, -0.28, 0.3, 0.72, 0.55], [-0.78, -0.22, -0.3, 0.62, 0.65],
  ] as Array<[number, number, number, number, number]>) {
    flipperGeos.push({
      geo: silhouette(flipperPts, 0.07, turtleSkin, 0.03).geometry,
      m: m4(fx, fy, fz, 0, 0, sweep, big, big, big),
    });
  }
  const flippers = new THREE.Mesh(mergeGeos(flipperGeos), turtleSkin);
  flippers.castShadow = false;
  turtle.add(flippers);
  turtle.position.set(-9.1, 3.35, 4.95);
  turtle.scale.setScalar(1.5);
  turtle.userData = { amp: 0.65, baseZ: 4.95, heading: 0 };
  group.add(noCast(turtle));
  animated.push({ obj: turtle, kind: 'whale', phase: 3.1, baseX: -9.1, baseY: 3.35 });

  // Manta gliding the north-east ocean, swept wing silhouette + whip tail.
  const ray = new THREE.Group();
  const raySkin = seaMat(0x1c364c, 0x0a2438);
  const rayGeos2: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [{
    geo: silhouette([
      [0, 0.95], [0.55, 0.72], [1.5, 0.78], [2.45, 1.05], [1.85, 0.28],
      [1.0, -0.18], [0.42, -0.52], [0, -0.62], [-0.42, -0.52], [-1.0, -0.18],
      [-1.85, 0.28], [-2.45, 1.05], [-1.5, 0.78], [-0.55, 0.72],
    ], 0.16, raySkin, 0.09).geometry, m: m4(0, 0, 0, 0, 0, 0, 1, 1, 1),
  }];
  for (const sd of [-1, 1]) {
    rayGeos2.push({
      geo: silhouette([[0, 0], [0.16, 0.42], [0.3, 0.5], [0.24, 0.02]], 0.08, raySkin, 0.03).geometry,
      m: m4(sd * 0.34, 0.82, 0, 0, 0, 0, sd, 1, 1),
    });
  }
  rayGeos2.push({ geo: tube(raySkin, [V3(0, -0.6, 0), V3(0.3, -1.6, 0), V3(0.78, -2.5, 0)], 0.03, 12).geometry, m: m4(0, 0, 0, 0, 0, 0, 1, 1, 1) });
  const rayBody = new THREE.Mesh(mergeGeos(rayGeos2), raySkin);
  rayBody.castShadow = false;
  ray.add(rayBody);
  ray.position.set(9.3, 4.1, 17.2);
  ray.scale.setScalar(2.0);
  group.add(noCast(ray));
  animated.push({ obj: ray, kind: 'bob', phase: 1.9, baseY: 4.1 });

  // Anglerfish in the south-west ocean, lure blinking. Hunched adult
  // profile; the jaw reads without toy teeth.
  const angler = new THREE.Group();
  const anglerMat = seaMat(0x182c3e, 0x0a1e30);
  const anglerGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [
    { geo: silhouette([
      [0.95, -0.28], [0.88, 0.12], [0.55, 0.48], [0.05, 0.62], [-0.5, 0.5],
      [-0.85, 0.22], [-0.92, -0.08], [-0.6, -0.38], [-0.05, -0.52], [0.5, -0.5],
    ], 0.42, anglerMat, 0.2).geometry, m: m4(0, 0, 0, 0, 0, 0, 1, 1, 1) },
    { geo: silhouette([[-0.8, 0.18], [-1.35, 0.48], [-1.28, 0], [-1.35, -0.48], [-0.8, -0.2]],
      0.1, anglerMat, 0.04).geometry, m: m4(0, 0, 0, 0, 0, 0, 1, 1, 1) },
    { geo: silhouette([[-0.35, 0.5], [-0.62, 0.95], [-0.78, 0.92], [-0.62, 0.44]],
      0.08, anglerMat, 0.03).geometry, m: m4(0, 0, 0, 0, 0, 0, 1, 1, 1) },
    { geo: tube(anglerMat, [V3(0.3, 0.52, 0), V3(0.72, 0.95, 0), V3(1.12, 0.86, 0)], 0.028, 10).geometry, m: m4(0, 0, 0, 0, 0, 0, 1, 1, 1) },
  ];
  const anglerBody = new THREE.Mesh(mergeGeos(anglerGeos), anglerMat);
  anglerBody.castShadow = false;
  angler.add(anglerBody);
  const lure = mesh(lowSphere, glowMat(0x8fc2cc, 0.85), 1.16, 0.84, 0, 0.065, 0.065, 0.065);
  lure.castShadow = false;
  angler.add(lure);
  animated.push({ obj: lure, kind: 'blink', phase: 0.6 });
  angler.position.set(-11.5, 2.35, -15.8);
  angler.scale.setScalar(1.85);
  group.add(noCast(angler));
  animated.push({ obj: angler, kind: 'bob', phase: 5.2, baseY: 2.35 });

  // Jellyfish drifting in the side ocean, desaturated and translucent.
  const jellyMat = phys(0x8a7a94, 0.3, 0.16, 0x443852, 0.3);
  const jellyMat2 = phys(0x7494a4, 0.3, 0.16, 0x1e4256, 0.28);
  const jellyTentacleGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    V3(0.2, -0.05, 0), V3(0.26, -0.55, 0), V3(0.16, -1.05, 0),
  ]), 6, 0.02, 4);
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    const jelly = new THREE.Group();
    const dome = mesh(new THREE.SphereGeometry(0.36, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
      i % 2 ? jellyMat : jellyMat2, 0, 0, 0, 1, 0.85, 1);
    dome.castShadow = false;
    dome.renderOrder = 3;
    jelly.add(dome);
    const tentacleMats4: THREE.Matrix4[] = [];
    for (let tIdx = 0; tIdx < 5; tIdx++) {
      tentacleMats4.push(m4(0, 0, 0, 0, (tIdx / 5) * Math.PI * 2, 0, 1, 1, 1));
    }
    const tentacles = instanced(jellyTentacleGeo, i % 2 ? jellyMat : jellyMat2, tentacleMats4);
    tentacles.renderOrder = 3;
    jelly.add(tentacles);
    const jy = rr(r, 2.7, 4.5);
    jelly.position.set(side * rr(r, 19.5, 22), jy, rr(r, -9, 9.5));
    jelly.scale.setScalar(1.7);
    group.add(jelly);
    animated.push({ obj: jelly, kind: 'bob', phase: i * 1.47, baseY: jy });
    animated.push({ obj: jelly, kind: 'pulse', phase: i * 1.47 });
  }
  // Octopus on the east reef, mantle and arms only.
  const octo = new THREE.Group();
  const octoMat = seaMat(0x4c323c, 0x20141a);
  octo.add(blob(octoMat, 0, 0.48, 0, 0.38, 0.52, 0.36));
  const armGeos: Array<{ geo: THREE.BufferGeometry; m: THREE.Matrix4 }> = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    armGeos.push({ geo: tube(octoMat, [
      V3(Math.cos(a) * 0.24, 0.2, Math.sin(a) * 0.22),
      V3(Math.cos(a) * 0.62, 0.02, Math.sin(a) * 0.56),
      V3(Math.cos(a) * 0.95, 0.14, Math.sin(a) * 0.85),
    ], 0.058, 8).geometry, m: m4(0, 0, 0, 0, 0, 0, 1, 1, 1) });
  }
  const arms = new THREE.Mesh(mergeGeos(armGeos), octoMat);
  arms.castShadow = false;
  octo.add(arms);
  octo.position.set(19.8, 0.85, -7.6);
  octo.rotation.y = -Math.PI / 2;
  octo.scale.setScalar(1.9);
  group.add(octo);
  animated.push({ obj: octo, kind: 'sway', phase: 2.6 });

  // Bubble columns + plankton motes in the water volumes (never in the
  // dry room): hero channels, perimeter ocean at several depths.
  for (const side of [-1, 1]) {
    const bubbles = points(Math.round(70 * q), [0.5, 4.6, 19], [side * 18.4, 3.1, 0], 0xcfeef8, 0.06, 0.45, r);
    group.add(bubbles);
    animated.push({ obj: bubbles, kind: 'flow', phase: side * 1.8, baseY: 0 });
    const channelSnow = points(Math.round(90 * q), [9, 4.2, 2.4], [side * 9.1, 3.2, 5.0], 0xbfe2f2, 0.045, 0.4, r);
    group.add(channelSnow);
    animated.push({ obj: channelSnow, kind: 'flow', phase: side * 2.6, baseY: 0 });
  }
  for (const [cx, cz, sx, sz] of [[0, -17.5, 32, 11], [0, 17.5, 32, 11],
    [-21.5, 0, 9, 21], [21.5, 0, 9, 21]] as Array<[number, number, number, number]>) {
    const snow = points(Math.round(150 * q), [sx, 6.5, sz], [cx, 3.6, cz], 0x9fd4ee, 0.055, 0.34, r);
    group.add(snow);
    animated.push({ obj: snow, kind: 'flow', phase: cx + cz, baseY: 0 });
  }
  // Underwater light: blue wash inside each hero channel (rim/top light
  // on whale + turtle) and a broad wash in the south/north ocean.
  for (const side of [-1, 1]) {
    const channelLight = new THREE.PointLight(0x8fd8f4, 32, 15, 1.5);
    channelLight.position.set(side * 9.1, 5.7, 4.55);
    group.add(channelLight);
  }
  const southOceanLight = new THREE.PointLight(0x6fc0e4, 30, 30, 1.5);
  southOceanLight.position.set(0, 6.2, -16.5);
  group.add(southOceanLight);
  const northOceanLight = new THREE.PointLight(0x6fc0e4, 24, 28, 1.5);
  northOceanLight.position.set(0, 6.2, 16.5);
  group.add(northOceanLight);

  /* ---- sonar station (north-west) ----------------------------------- */
  // Local frame: group at (-15.55,0,6.9) rotated y=+90deg, so local
  // (x,y,z) -> world (-15.55 + z, y, 6.9 - x). Static parts join the
  // collectors in world space; dish/beacon/blip stay animated.
  const sonarBox = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number): void => {
    solid.box(-15.55 + z, y, 6.9 - x, sz, sy, sx, color);
  };
  sonarBox(0, 0.5, 0, 2.6, 1.0, 0.85, HULL_DARK);
  sonarBox(0, 1.06, 0.06, 2.7, 0.1, 1.0, HULL);
  sonarBox(0, 0.16, 0.44, 2.62, 0.1, 0.06, 0x8a7a5c);
  for (let i = -1; i <= 1; i++) {
    screenCol.box(-15.55 - 0.28, 1.62, 6.9 - i * 0.82, 0.07, 0.62, 0.74, 0xffffff);
    sonarBox(i * 0.82, 1.62, -0.33, 0.82, 0.7, 0.05, HULL);
    sonarBox(i * 0.82, 1.24, -0.3, 0.12, 0.14, 0.1, HULL_DARK);
  }
  for (let ringI = 1; ringI <= 3; ringI++) {
    torusBrass.push(m4(-15.55 - 0.23, 1.62, 6.9, 0, Math.PI / 2, 0,
      ringI * 0.09, ringI * 0.09, ringI * 0.09));
  }
  const blip = mesh(lowSphere, warmGlow, -15.55 - 0.22, 1.78, 6.9 - 0.14, 0.035, 0.035, 0.035);
  blip.castShadow = false;
  group.add(blip);
  animated.push({ obj: blip, kind: 'blink', phase: 1.1 });
  for (let i = 0; i < 8; i++) {
    sonarBox(-0.95 + i * 0.27, 1.14, 0.28, 0.17, 0.045, 0.17, i % 3 ? 0x22303e : accent);
  }
  cylCol.push(m4Between(V3(-15.55 - 0.2, 0, 6.9 + 1.75), V3(-15.55 - 0.2, 3.0, 6.9 + 1.75), 0.07), HULL_PALE);
  const dishPivot = new THREE.Group();
  dishPivot.position.set(-15.75, 3.15, 8.65);
  const dish = mesh(new THREE.SphereGeometry(0.85, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
    mats.metal, 0, 0, 0, 1, 0.55, 1);
  dish.rotation.x = Math.PI * 0.72;
  dishPivot.add(dish);
  const feedArm = cyl(brassMat, 0, 0.18, 0.42, 0.03, 0.85, 8);
  feedArm.rotation.x = Math.PI / 2.6;
  dishPivot.add(feedArm);
  const feedTip = mesh(lowSphere, accentGlow, 0, 0.34, 0.78, 0.07, 0.07, 0.07);
  feedTip.castShadow = false;
  dishPivot.add(feedTip);
  group.add(dishPivot);
  animated.push({ obj: dishPivot, kind: 'spin', phase: 0.4 });
  const beacon = mesh(lowSphere, glowMat(0xd84a3e, 1.2), -15.75, 3.62, 8.65, 0.09, 0.09, 0.09);
  beacon.castShadow = false;
  group.add(beacon);
  animated.push({ obj: beacon, kind: 'blink', phase: 2.2 });
  cylCol.push(m4Between(V3(-15.55 + 1.05, 0, 6.9 - 0.3), V3(-15.55 + 1.05, 0.7, 6.9 - 0.3), 0.09), HULL_DARK);
  sonarBox(0.3, 0.76, 1.05, 0.62, 0.12, 0.58, 0x5a7082);
  sonarBox(0.3, 1.22, 1.32, 0.6, 0.85, 0.1, 0x5a7082);
  const cable = tube(mats.dark, [
    V3(-15.85, 0.5, 5.7), V3(-15.05, 0.08, 5.2), V3(-13.95, 0.05, 5.7), V3(-13.45, 0.05, 6.7),
  ], 0.045, 16);
  cable.castShadow = false;
  group.add(cable);
  addCollider(colliders, -15.55, 6.9, 1.5, 3.1, 'abyss-sonar');
  const sonarLight = new THREE.PointLight(0xffc98a, 10, 10, 1.65);
  sonarLight.position.set(-14.2, 2.6, 6.9);
  group.add(sonarLight);

  /* ---- pressure tanks, pipes, valves (east + wall runs) ------------- */
  const valveWheel = (x: number, y: number, z: number, rotY: number): void => {
    torusBrass.push(m4(x, y, z, 0, rotY, 0, 0.34, 0.34, 0.34));
    for (let i = 0; i < 3; i++) {
      valveSpoke.push(m4(x, y, z, 0, rotY, (i / 3) * Math.PI, 0.032, 0.66, 0.032));
    }
    rivets.push(m4(x, y, z, 0, 0, 0, 0.09, 0.09, 0.09));
  };
  const tankGeo = new THREE.CapsuleGeometry(0.68, 2.5, 4, 10);
  for (const z of [6.1, 8.7]) {
    tankBody.push(m4(16.0, 2.15, z, 0, 0, 0, 1, 1, 1), HULL);
    for (const y of [1.15, 2.15, 3.15]) {
      torusBrass.push(m4(16.0, y, z, Math.PI / 2, 0, 0, 0.7, 0.7, 0.7));
    }
    cylCol.push(m4Between(V3(16.0, 3.9, z), V3(16.0, 4.4, z), 0.14), HULL_PALE);
    cylCol.push(m4(15.28, 2.9, z, 0, 0, Math.PI / 2, 0.19, 0.07, 0.19), 0xd8d2c2);
    solid.box(15.22, 2.97, z, 0.03, 0.15, 0.035, 0xa84a3a, 0, 0.7);
    valveWheel(15.25, 1.9, z + 0.55, Math.PI / 2);
  }
  addCollider(colliders, 16.0, 7.4, 1.55, 4.3, 'abyss-pressure-tanks');
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const px = side * (16.15 - i * 0.34);
      const py = 5.28 - i * 0.3;
      cylCol.push(m4Between(V3(px, py, -10.5), V3(px, py, 10.5), 0.13 - i * 0.025),
        i === 1 ? 0x8a7a5c : HULL);
    }
    for (const z of [-7, -1, 5, 9.5]) {
      cylCol.push(m4(side * 16.15, 5.28, z, Math.PI / 2, 0, 0, 0.19, 0.3, 0.19), HULL_DARK);
      cylCol.push(m4Between(V3(side * 16.3, 3.5, z), V3(side * 16.3, 5.2, z), 0.09), HULL);
    }
    valveWheel(side * 16.25, 3.35, -7, Math.PI / 2);
    valveWheel(side * 16.25, 3.35, 5, Math.PI / 2);
  }
  const tankPipe = tube(std(HULL, 0.52, 0.62), [V3(16.0, 4.4, 6.1), V3(16.25, 5.1, 7.4), V3(16.0, 4.4, 8.7)], 0.11, 14);
  group.add(tankPipe);
  // Airlock hatch rings on the south glass sills.
  for (const side of [-1, 1]) {
    torusBrass.push(m4(side * 14.9, 2.5, -10.56, 0, 0, 0, 0.82, 0.82, 0.82));
    glassDisc.push(m4(side * 14.9, 2.5, -10.66, 0, 0, 0, 0.76, 0.76, 1));
    valveWheel(side * 14.9, 2.5, -10.45, 0);
  }

  /* ---- light -------------------------------------------------------- */
  for (const side of [-1, 1]) {
    const light = new THREE.PointLight(0x7fc8e8, 15, 19, 1.6);
    light.position.set(side * 9, 4.6, -3.2);
    group.add(light);
  }
  const northLight = new THREE.PointLight(0x6fb8d8, 14, 17, 1.6);
  northLight.position.set(0, 4.8, 7.6);
  group.add(northLight);
  group.add(new THREE.AmbientLight(0x8fc4dc, 0.16));

  /* ---- flush global collectors (one draw call each) ---------------- */
  solid.flush(group, boxGeo, hullMat);
  cylCol.flush(group, unitCylGeo, hullMat);
  archCol.flush(group, archGeo, std(HULL, 0.55, 0.62), false);
  archTrimCol.flush(group, archTrimGeo, brassMat, false);
  torusBrass.flush(group, new THREE.TorusGeometry(1, 0.062, 5, 16), brassMat, false);
  rivets.flush(group, centreGeo, brassMat, false);
  seabedCol.flush(group, rockGeo, seabedMat);
  kelpStem.flush(group, taperedCylGeo, kelpStemMat, false);
  kelpLeaf.flush(group, frondGeo, kelpLeafMat);
  kelpBulb.flush(group, centreGeo, std(0x5a6a4c, 0.86, 0), false);
  coralCol.flush(group, taperedCylGeo, coralMat);
  anemoneCol.flush(group, taperedCylGeo, std(0x54464e, 0.88, 0, 0x2c1e26, 0.04), false);
  const causticsTex = causticsTexture();
  const puddleMesh = puddleCol.flush(group, new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: causticsTex, transparent: true, opacity: 0.042,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }), false);
  if (puddleMesh) puddleMesh.renderOrder = 2;
  guideCol.flush(group, boxGeo, glowMat(accent, 0.27), false);
  screenCol.flush(group, boxGeo, std(0x06283e, 0.25, 0.1, 0x1b7d9c, 0.9), false);
  tankBody.flush(group, tankGeo, hullMat);
  valveSpoke.flush(group, unitCylGeo, brassMat, false);
  oceanDisc.flush(group, discGeo, std(0x123244, 0.36, 0, 0x16425a, 0.26), false);
  glassDisc.flush(group, discGeo, glassMat, false);
  const backMesh = new THREE.Mesh(mergeGeos(backGeos),
    new THREE.MeshBasicMaterial({ map: deepOceanTexture(), side: THREE.DoubleSide }));
  backMesh.castShadow = false; backMesh.receiveShadow = false;
  group.add(backMesh);
  const floorMesh = new THREE.Mesh(mergeGeos(oceanFloorGeos),
    new THREE.MeshStandardMaterial({
      map: rockTex, bumpMap: rockTex, bumpScale: 0.08, color: 0x74868a, roughness: 0.97,
      side: THREE.DoubleSide,
    }));
  floorMesh.castShadow = false; floorMesh.receiveShadow = true;
  group.add(floorMesh);
  const causticMesh = new THREE.Mesh(mergeGeos(causticGeos),
    new THREE.MeshBasicMaterial({
      map: causticsTex, transparent: true, opacity: 0.05, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
  causticMesh.castShadow = false; causticMesh.renderOrder = 1;
  group.add(causticMesh);
  const rayMesh = new THREE.Mesh(mergeGeos(rayGeos), rayMat);
  rayMesh.castShadow = false; rayMesh.renderOrder = 2;
  group.add(rayMesh);
  tintGeos.forEach((geos, i) => {
    const tintMesh = new THREE.Mesh(mergeGeos(geos), tintMats[i]);
    tintMesh.castShadow = false; tintMesh.renderOrder = 3;
    group.add(tintMesh);
  });
  const glassMesh = new THREE.Mesh(mergeGeos(glassGeos), glassMat);
  glassMesh.castShadow = false; glassMesh.renderOrder = 4;
  group.add(glassMesh);
  const reflMesh = new THREE.Mesh(mergeGeos(reflGeos),
    new THREE.MeshBasicMaterial({
      map: glassReflectionTexture(), transparent: true, opacity: 0.15,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
  reflMesh.castShadow = false; reflMesh.renderOrder = 5;
  group.add(reflMesh);

  return { group, colliders, animated };
}
