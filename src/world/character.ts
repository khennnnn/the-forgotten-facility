import * as THREE from 'three';
import { cyl as kitCyl, glowMat, mesh, sphere as kitSphere, tube as kitTube } from './kit';

// Rebuild 28 perf caps: kit helpers default to segment counts sized for
// hero props; on a 1.8 m character smooth normals carry the silhouette
// at far fewer segments. Every call site in this file routes through
// these caps (character was 64.9k tris / 168 meshes at rebuild 27).
const tube = (mat: THREE.Material, pts: THREE.Vector3[], r = 0.05, seg = 12): THREE.Mesh =>
  kitTube(mat, pts, r, Math.min(seg, 9));
const cyl = (mat: THREE.Material, x: number, y: number, z: number, r: number, h: number, seg = 12): THREE.Mesh =>
  kitCyl(mat, x, y, z, r, h, Math.min(seg, 12));
const sphere = (mat: THREE.Material, x: number, y: number, z: number, r: number, w = 12, h = 8): THREE.Mesh =>
  kitSphere(mat, x, y, z, r, Math.min(w, 12), Math.min(h, 8));
const capsule = (mat: THREE.Material, x: number, y: number, z: number, r: number, len: number): THREE.Mesh =>
  mesh(new THREE.CapsuleGeometry(r, len, 1, 7), mat, x, y, z);
const torus = (mat: THREE.Material, x: number, y: number, z: number, r: number, tubeR: number): THREE.Mesh =>
  mesh(new THREE.TorusGeometry(r, tubeR, 5, 14), mat, x, y, z);

/**
 * Partner character for THE FORGOTTEN FACILITY — average-build adult field technician
 * (~1.80 m with helmet, head+helmet ≈ 1/6.8 of height) in a layered fabric
 * suit with a compact pack.
 *
 * Rebuild 30 (audit rebuild29 code / rebuild28 shots: all-brown taupe
 * risk, narrow shoulder line, straight parallel limbs, helmet small
 * against torso): cool slate jacket against warm tan helmet / brown
 * leather / warm gunmetal armour for real hue+value separation;
 * bideltoid and chest widen with the waist held (adult V-taper, not
 * bulk), helmet/visor grow ~5% and wrap further, upper-arm/forearm/
 * thigh/calf gain cloth volume with the joint dips kept, pauldron
 * becomes a formed armour plate over a cloth margin, stance widens
 * to hip width. Animation: stronger contrapposto weight shift,
 * asymmetric idle arms (left bent forward, right straighter), walk
 * arm cross-body swing, run elbow pump, crouch arms counterbalance
 * forward, interact left hand braces while the right works.
 * Rebuild 29 (audit rebuild28: tube arms, light mannequin): loft rings
 * gain front/back/inner/outer shaping, so limbs are anatomical
 * cross-sections (deltoid/biceps out, inner arm and inner thigh flat,
 * quad forward, calf behind a flat shin) instead of ellipses; hands
 * lengthen with tapered fingers; palette moves to warm charcoal/taupe
 * cloth, cool dark trousers, warm gunmetal, worn tan helmet and real
 * leather (clearcoat grain) for harness/gloves/boots; visor reflection
 * is smoked bronze, pack/harness slim down, pelvis front panel seats
 * on the trousers instead of floating as an apron. Segment caps drop
 * (shell 12x8, visor 16x8) to pay for the added seams/straps.
 * Rebuild 28 (front audit rebuild27: still tube arms, egg helmet/box
 * visor, tube pelvis/thighs, mannequin; character alone 64.9k tris /
 * 168 meshes): helmet wider+lower with a shorter, wider-wrap visor;
 * arm/leg centrelines drift in an S (deltoid out, elbow in, forearm
 * in; hip out, knee/ankle in) and idle pose opens the elbows; torso
 * waist narrows, vest panels shrink inside jacket margins, pelvis
 * darkens to match the trouser legs; segment counts capped hard
 * (loft 12, shellPatch 9x3, tube 9, ribbon 11, extrude bevel 1)
 * and finger filler spheres / visor inner layer deleted: measured
 * 27.0k tris / 130 meshes / 15.1k shadow tris after the pass.
 * Rebuild 27 (front audit rebuild26: egg helmet, box visor, straight tube
 * arms, bulging pelvis, tube legs, flat suit): helmet widened/shortened
 * (20.4 x 23.6 cm, was 18.6 x 24.8) with a narrower taller visor shield
 * tucked under brow plate / over respirator; trapezius + shoulder line
 * widened so the head sits on a neck, not a cone. Pelvis is adult
 * trousers: hip bones 29.6 cm, flat front (power 1.28), seat only at the
 * back, belt inside the hip line, hip joints moved in to +-8.2 cm so the
 * outer thigh (34 cm) no longer bulges past the pelvis (was 37.4 vs 28).
 * Limbs get real belly/joint contrast + centreline drift (deltoid peak,
 * elbow dip, brachioradialis peak, quad forward, calf behind shin,
 * Achilles taper) and idle arms hang with a carrying angle (elbow out,
 * forearm in) instead of parallel tubes. Loft vertex colour now bakes
 * side/front seams + stronger form shading; palette contrast raised.
 * Rebuild 24 (front audit: uniform grey mannequin, diaper pelvis, flat TV
 * visor): palette split into real material families — sage/olive fabric
 * suit, dark gunmetal chest/shoulder/shin armour (metal, specular),
 * brown leather harness/belt, sand helmet shell, dark-brown leather
 * gloves/boots, player-colour accent actually visible (was darkened 76%
 * into invisibility). Pelvis narrowed/flattened with a higher, tighter
 * seat so it reads as adult trousers, thigh Ø reduced. Visor reflection
 * gradient/specular strengthened so the two-axis bend reads head-on.
 * Rebuild 23: Quaternius evaluated and REJECTED for this character —
 * its animated packs are low-poly/toon (reads younger/more toy-like than
 * this procedural suit, the exact failure the user keeps flagging), no
 * suitable astronaut/technician pack, newest licence is QAL not CC0,
 * and FBX/glTF rig retargeting would break the synchronous build +
 * flashlight/accent/avatar contract. Procedural upgrade instead:
 * wider natural proportions, olive killed (slate/graphite suit layers),
 * split pec vest panels, non-rectangular tapered visor with a readable
 * reflection gradient, slimmer pack with cross straps, idle arms bent.
 * Rebuild 22 fix (front screenshot audit: too thin/robotic — stick limbs,
 * box torso, glowing cyan TV visor). Moderate natural widening only, NOT
 * muscular: ~48 cm bideltoid in suit, chest 36 x 23 cm, waist ~28 cm,
 * pelvis ~33 cm, upper arm Ø12.5 cm, forearm Ø10→6 cm, thigh Ø19 cm,
 * calf Ø13 cm. Torso/pelvis lofts are near-elliptical (rounded, not boxy),
 * vest/limb guards are soft padded cloth layers, harness straps are wider
 * padded webbing close in value to the vest, and the visor is dark smoked
 * glass (winding fixed so normals face out; fresnel reflection only at
 * grazing angles, no cyan HUD/rim glow).
 *  - Earlier rebuild 22 base (audit of rebuild 21: muscular mannequin): Every muscle/joint sphere DELETED — form
 *    comes from loft ring profiles whose centreline drifts anatomically
 *    (quad forward, calf behind the shin, wrist forward of the elbow), so
 *    nothing outlines as a separate oval pad.
 *  - Suit is layered garments, not one olive skin: slate jacket + graphite
 *    vest plates with cloth margins, desaturated grey-olive trousers with
 *    darker knee/shin panels, near-black undersuit bellows showing inside
 *    elbow/knee/neck joints, diagonal cloth creases and seams per limb.
 *  - X-harness DELETED. Real pack harness: two padded shoulder straps that
 *    curve over the shoulder crest and bow slightly off the chest under
 *    gravity, a sagging sternum strap with buckle, adjustment sliders and a
 *    hip belt. Pack is narrower, hugs the back, no bedroll bulk.
 *  - Visor is a parametric surface bent in two axes (centre proud, temples
 *    swept back, lower edge tapered over the cheeks) with a fresnel shader:
 *    near-black teal head-on, sky/horizon reflection and a sliding sheen at
 *    grazing angles. Helmet shell is elongated front-back with layered
 *    crown/cheek plates, short peak, ear covers and a small respirator.
 *  - Gloves are slim jointed hands (three-segment fingers, opposed thumb);
 *    boots are adult-proportioned with a real sole/heel/instep.
 *  - Animation/API unchanged in contract: idle contrapposto, walk/run
 *    counter-swing with foot roll, staggered crouch, interact overlay,
 *    breathing, pack/strap secondary motion, helmet flashlight.
 *
 * Convention: group origin at the feet, character faces +Z, coordinator sets
 * group.rotation.y = partnerYaw + PI and lerps group.position. All animation
 * happens on internal nodes, never on `group`.
 */
export interface CharacterRig {
  group: THREE.Group;
  update: (t: number, anim: string, speed: number) => void;
  setFlashlight: (on: boolean) => void;
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const V3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

interface Ring {
  y: number; rx: number; rz: number; cx?: number; cz?: number;
  // Anatomical cross-section shaping (rebuild 29): multipliers for the
  // front/back halves and, when the loft knows its body side, the
  // outer/inner halves. Blended smoothly around the ring, so a thigh
  // is quad-forward with a flat inner face, a calf sits behind a flat
  // shin and an upper arm is deltoid-out / flat against the torso —
  // never a plain ellipse tube.
  front?: number; back?: number; outer?: number; inner?: number;
}

/**
 * Lofted surface through elliptical rings (bottom → top). `power` < 1 makes a
 * super-ellipse (fuller sides — a torso, not a tube). Seam sits at the back.
 * Vertex colour carries soft AO at the ends plus a warm dust tint low down,
 * so layers separate by value without bright piping.
 */
function loft(mat: THREE.Material, rings: Ring[], segIn = 14, power = 1, side = 0): THREE.Mesh {
  const seg = Math.min(segIn, 12);
  const sp = (v: number): number => Math.sign(v) * Math.pow(Math.abs(v), power);
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  rings.forEach((r, j) => {
    const v = rings.length > 1 ? j / (rings.length - 1) : 0.5;
    const endShade = 0.9 + 0.1 * Math.sin(Math.min(1, Math.max(0, v)) * Math.PI) ** 0.6;
    for (let i = 0; i <= seg; i++) {
      const th = -Math.PI / 2 + (i / seg) * Math.PI * 2;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      const blend = (a: number, b: number, t: number): number => {
        const k = t * t * (3 - 2 * t);
        return a + (b - a) * k;
      };
      const xScale = side === 0 ? 1
        : blend(r.inner ?? 1, r.outer ?? 1, 0.5 + 0.5 * cosT * side);
      const zScale = blend(r.back ?? 1, r.front ?? 1, 0.5 + 0.5 * sinT);
      pos.push((r.cx ?? 0) + r.rx * xScale * sp(cosT), r.y,
        (r.cz ?? 0) + r.rz * zScale * sp(sinT));
      uv.push((i / seg) * 3, r.y * 4);
      // Directional form shading baked per-vertex: front (+z) lit,
      // flanks mid, back and the underside of each ring in shade, so
      // cloth volumes model even under flat facility light instead of
      // reading as one uniform mannequin tone (rebuild 26 audit).
      const front = Math.sin(th); // 1 at +z front, -1 at back
      const form = 0.86 + 0.13 * front - 0.06 * Math.abs(Math.cos(th));
      // baked garment seams: dark side seams + faint centre-front seam,
      // so every loft reads as sewn cloth panels, not a smooth tube
      const sideSeam = Math.pow(Math.abs(Math.cos(th)), 26) * 0.16;
      const frontSeam = Math.pow(Math.max(0, front), 42) * 0.07;
      // inner-limb AO: armpit / inner thigh / inner forearm sit in shade
      const innerAO = side === 0 ? 0 : Math.max(0, -cosT * side - 0.25) * 0.16;
      const shade = endShade * form * (1 - sideSeam - frontSeam - innerAO)
        * (1 + Math.sin(th * 3 + r.y * 9) * 0.016);
      const dust = Math.max(0, 0.32 - v) * 0.14;
      col.push(shade * (1 + dust * 0.1), shade * (1 + dust * 0.03), shade * (1 - dust * 0.12));
      if (j > 0 && i < seg) {
        const a = (j - 1) * (seg + 1) + i;
        idx.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2);
      }
    }
  });
  const cap = (ring: Ring, top: boolean): void => {
    const centre = pos.length / 3;
    pos.push(ring.cx ?? 0, ring.y, ring.cz ?? 0);
    uv.push(0.5, ring.y * 4);
    col.push(0.78, 0.78, 0.78);
    const base = top ? (rings.length - 1) * (seg + 1) : 0;
    for (let i = 0; i < seg; i++) {
      if (top) idx.push(centre, base + i + 1, base + i);
      else idx.push(centre, base + i, base + i + 1);
    }
  };
  cap(rings[0], false);
  cap(rings[rings.length - 1], true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(geo, mat);
}

/**
 * Closed curved shell patch between an outer and inner surface over u,v ∈
 * [0,1] — vest plates and pads that follow the body with real wall thickness
 * and darkened rims instead of floating slabs.
 */
function shellPatch(
  mat: THREE.Material, nuIn: number, nvIn: number,
  outer: (u: number, v: number) => THREE.Vector3,
  inner: (u: number, v: number) => THREE.Vector3,
): THREE.Mesh {
  const nu = Math.min(nuIn, 9);
  const nv = Math.min(nvIn, 3);
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  [outer, inner].forEach((fn, layerIdx) => {
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = fn(i / nu, j / nv);
        pos.push(p.x, p.y, p.z);
        uv.push(i / nu, j / nv);
        const e = Math.min(i / nu, 1 - i / nu, j / nv, 1 - j / nv);
        const shade = layerIdx === 0 ? 0.62 + 0.38 * Math.min(1, e / 0.22) : 0.4;
        col.push(shade, shade, shade * 0.99);
      }
    }
  });
  const layer = (nu + 1) * (nv + 1);
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
      idx.push(a + layer, a + 1 + layer, a + nu + 1 + layer,
        a + 1 + layer, a + nu + 2 + layer, a + nu + 1 + layer);
    }
  }
  const edge = (o1: number, o2: number): void => {
    idx.push(o1, o2, o1 + layer, o2, o2 + layer, o1 + layer);
  };
  for (let i = 0; i < nu; i++) {
    edge(i + 1, i);
    edge(nv * (nu + 1) + i, nv * (nu + 1) + i + 1);
  }
  for (let j = 0; j < nv; j++) {
    edge(j * (nu + 1), (j + 1) * (nu + 1));
    edge((j + 1) * (nu + 1) + nu, j * (nu + 1) + nu);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(geo, mat);
}

/** Partial sphere shell on its own geometry. phi = PI/2 faces +Z (front). */
function shell(
  mat: THREE.Material, r: number,
  phiStart: number, phiLength: number, thetaStart: number, thetaLength: number,
): THREE.Mesh {
  return mesh(new THREE.SphereGeometry(r, 12, 8, phiStart, phiLength, thetaStart, thetaLength), mat);
}

/** Reshape a mesh vertex by vertex (jaw taper, helmet flare). Own geometry only. */
function deform(m: THREE.Mesh, fn: (p: THREE.Vector3) => void): THREE.Mesh {
  const attr = m.geometry.getAttribute('position') as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  for (let i = 0; i < attr.count; i++) {
    p.fromBufferAttribute(attr, i);
    fn(p);
    attr.setXYZ(i, p.x, p.y, p.z);
  }
  m.geometry.computeVertexNormals();
  return m;
}

/** Soft-edged rounded box via bevelled extrusion — pouches and small kit. */
function roundedBox(mat: THREE.Material, w: number, h: number, d: number, r: number): THREE.Mesh {
  const b = Math.min(r, d / 2 - 0.002, w / 2 - 0.002, h / 2 - 0.002);
  const sw = w - b * 2;
  const sh = h - b * 2;
  const sr = Math.max(0.004, r - b);
  const x = -sw / 2;
  const y = -sh / 2;
  const s = new THREE.Shape();
  s.moveTo(x + sr, y);
  s.lineTo(x + sw - sr, y);
  s.quadraticCurveTo(x + sw, y, x + sw, y + sr);
  s.lineTo(x + sw, y + sh - sr);
  s.quadraticCurveTo(x + sw, y + sh, x + sw - sr, y + sh);
  s.lineTo(x + sr, y + sh);
  s.quadraticCurveTo(x, y + sh, x, y + sh - sr);
  s.lineTo(x, y + sr);
  s.quadraticCurveTo(x, y, x + sr, y);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.004, d - b * 2), bevelEnabled: true,
    bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1, steps: 1,
  });
  geo.translate(0, 0, -(d - b * 2) / 2);
  return mesh(geo, mat);
}

/** Boot part extruded from a shoe side-profile (shape x = forward, y = up). */
function shoePart(mat: THREE.Material, pts: [number, number][], width: number, bevel: number): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    const [px, py] = pts[i - 1];
    s.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.01, width - bevel * 2), bevelEnabled: true,
    bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 1, curveSegments: 2, steps: 1,
  });
  geo.translate(0, 0, -(width - bevel * 2) / 2);
  geo.rotateY(-Math.PI / 2); // shape +x (toe) -> +Z, extrusion -> width across X
  return mesh(geo, mat);
}

/**
 * Padded webbing strap following a centreline with a surface-normal hint per
 * control point, so it lies ON the body. Crowned outer face, real thickness,
 * darkened edges — webbing, never flat tape or a rigid bar.
 */
function ribbon(
  mat: THREE.Material, pts: THREE.Vector3[], normals: THREE.Vector3[],
  width: number, thick: number, samplesIn = 12,
): THREE.Mesh {
  const samples = Math.min(samplesIn, 11);
  const curve = new THREE.CatmullRomCurve3(pts);
  const nCurve = new THREE.CatmullRomCurve3(normals);
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= samples; j++) {
    const t = j / samples;
    const c = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    let n = nCurve.getPoint(t).normalize();
    n = n.sub(tan.clone().multiplyScalar(n.dot(tan))).normalize();
    const side = new THREE.Vector3().crossVectors(tan, n).normalize();
    const hw = width / 2;
    const crown = Math.min(0.003, thick * 0.3);
    for (const [s, o, shade] of [
      [-1, thick, 0.76], [0, thick + crown, 1.0], [1, thick, 0.76],
      [-1, 0, 0.48], [1, 0, 0.48],
    ] as const) {
      const p = c.clone().addScaledVector(side, s * hw).addScaledVector(n, o);
      pos.push(p.x, p.y, p.z);
      uv.push(s * 0.5 + 0.5, t * 4);
      col.push(shade, shade, shade);
    }
    if (j > 0) {
      const a = (j - 1) * 5;
      const b = j * 5;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
      idx.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
      idx.push(a + 3, a + 4, b + 3, a + 4, b + 4, b + 3);
      idx.push(a, a + 3, b, a + 3, b + 3, b);
      idx.push(a + 2, b + 2, a + 4, a + 4, b + 2, b + 4);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = mesh(geo, mat);
  m.castShadow = true;
  return m;
}

/** White vertex colours for live (unmerged) meshes sharing cloth materials. */
function ensureColor(m: THREE.Mesh): THREE.Mesh {
  if (!m.geometry.getAttribute('color')) {
    const n = m.geometry.getAttribute('position').count;
    m.geometry = m.geometry.clone(); // kit geometries are cached/shared
    m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  }
  return m;
}

/**
 * Procedural suit fabric: 256px twill weave with faint multi-scale wear as
 * colour/bump/roughness maps. Amplitudes stay low — one dyed cloth with a
 * weave and scuffs, never camo blotches or speckle.
 */
function fabricTextures(): { map: THREE.DataTexture; bump: THREE.DataTexture; rough: THREE.DataTexture } {
  const n = 256;
  let seed = 987654321;
  const rand = (): number => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const grid = (cells: number): Float32Array => {
    const g = new Float32Array(cells * cells);
    for (let i = 0; i < g.length; i++) g[i] = rand();
    return g;
  };
  const sample = (g: Float32Array, cells: number, x: number, y: number): number => {
    const fx = (x / n) * cells;
    const fy = (y / n) * cells;
    const x0 = Math.floor(fx) % cells;
    const y0 = Math.floor(fy) % cells;
    const x1 = (x0 + 1) % cells;
    const y1 = (y0 + 1) % cells;
    let tx = fx - Math.floor(fx);
    let ty = fy - Math.floor(fy);
    tx = tx * tx * (3 - 2 * tx);
    ty = ty * ty * (3 - 2 * ty);
    const a = g[y0 * cells + x0] * (1 - tx) + g[y0 * cells + x1] * tx;
    const b = g[y1 * cells + x0] * (1 - tx) + g[y1 * cells + x1] * tx;
    return a * (1 - ty) + b * ty;
  };
  const gBlotch = grid(5);
  const gGrime = grid(18);
  const gFibre = grid(96);
  const smooth = (a: number, b: number, v: number): number => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const mapData = new Uint8Array(n * n * 4);
  const bumpData = new Uint8Array(n * n * 4);
  const roughData = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const twill = ((Math.floor(x / 3) + Math.floor(y / 3)) % 4 + 4) % 4;
      const crownX = Math.sin(((x % 3) / 3) * Math.PI);
      const crownY = Math.sin(((y % 3) / 3) * Math.PI);
      const weave = (twill < 2 ? crownX : crownY) * 6 - 2;
      const ripstop = (x % 48 < 1 || y % 48 < 1) ? 1 : 0;
      const blotch = sample(gBlotch, 5, x, y);
      const grime = sample(gGrime, 18, x, y);
      const fibre = sample(gFibre, 96, x, y);
      const dust = smooth(0.7, 0.95, blotch);
      const dirt = smooth(0.72, 0.96, grime) * 0.65;
      const streak = sample(gGrime, 18, x, Math.floor(y / 6) * 6);
      const base = 210 + weave * 2.2 + (fibre - 0.5) * 16 + (blotch - 0.5) * 36
        + dust * 13 - dirt * 21 - ripstop * 6 - Math.max(0, streak - 0.68) * 34;
      const o = (y * n + x) * 4;
      mapData[o] = Math.max(0, Math.min(255, base * (1 + dust * 0.05 - dirt * 0.01)));
      mapData[o + 1] = Math.max(0, Math.min(255, base * (1 + dust * 0.015)));
      mapData[o + 2] = Math.max(0, Math.min(255, base * (1 - dust * 0.06 + dirt * 0.015)));
      mapData[o + 3] = 255;
      const h = 128 + weave * 1.9 + (fibre - 0.5) * 22 - ripstop * 18 - dirt * 9;
      bumpData[o] = bumpData[o + 1] = bumpData[o + 2] = Math.max(0, Math.min(255, h));
      bumpData[o + 3] = 255;
      const r = 232 - dust * 36 + dirt * 9 + (fibre - 0.5) * 14;
      roughData[o] = roughData[o + 1] = roughData[o + 2] = Math.max(0, Math.min(255, r));
      roughData[o + 3] = 255;
    }
  }
  const make = (data: Uint8Array, srgb: boolean): THREE.DataTexture => {
    const tex = new THREE.DataTexture(data, n, n);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = 8;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  return { map: make(mapData, true), bump: make(bumpData, false), rough: make(roughData, false) };
}

interface ArmRig {
  shoulder: THREE.Group; elbow: THREE.Group; wrist: THREE.Group;
  fold: THREE.Group;
  fingers: { node: THREE.Object3D; baseX: number; k: number; lag: number }[];
}
interface LegRig {
  hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group;
  kneeFold: THREE.Group; hipFold: THREE.Group;
}

export function buildCharacter(color: string, avatar: string, quality = 'high'): CharacterRig {
  const low = quality === 'low';
  // ---- palette: layered cloth families separated by hue AND value ----
  let accent = new THREE.Color('#ffb454');
  try { accent = new THREE.Color(color || '#ffb454'); } catch { /* keep fallback */ }
  const fabric = fabricTextures();
  // Low: plain standard materials, colour map only — no sheen
  // physical shader, no bump/roughness texture samples per fragment.
  const cloth = (c: number, rough = 0.96): THREE.MeshStandardMaterial => {
    if (low) {
      const m = new THREE.MeshStandardMaterial({
        color: c, roughness: rough, metalness: 0, vertexColors: true,
      });
      m.map = fabric.map;
      return m;
    }
    const m = new THREE.MeshPhysicalMaterial({
      color: c, roughness: rough, metalness: 0,
      sheen: 0.27, sheenRoughness: 0.62,
      sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.12),
      envMapIntensity: 0.5, vertexColors: true,
    });
    m.map = fabric.map;
    m.bumpMap = fabric.bump;
    m.bumpScale = 0.045;
    m.roughnessMap = fabric.rough;
    return m;
  };
  const hard = (c: number, rough = 0.6, metal = 0.18): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial({
      color: c, roughness: rough, metalness: metal, vertexColors: true,
      envMapIntensity: 0.65 + metal * 0.8,
    });
    if (!low) {
      m.bumpMap = fabric.bump;
      m.bumpScale = 0.014;
      m.roughnessMap = fabric.rough;
    }
    m.side = THREE.DoubleSide;
    return m;
  };
  // Leather: clearcoat grain over the fabric bump, no weave map/sheen —
  // harness, gloves and boots must not read as dyed cloth (rebuild 29).
  const leather = (c: number, rough = 0.6): THREE.MeshStandardMaterial => {
    if (low) {
      return new THREE.MeshStandardMaterial({
        color: c, roughness: rough, metalness: 0, vertexColors: true,
      });
    }
    const m = new THREE.MeshPhysicalMaterial({
      color: c, roughness: rough, metalness: 0,
      clearcoat: 0.16, clearcoatRoughness: 0.6,
      envMapIntensity: 0.35, vertexColors: true,
    });
    m.bumpMap = fabric.bump;
    m.bumpScale = 0.028;
    m.roughnessMap = fabric.rough;
    return m;
  };
  // Mature field palette (rebuild 29): warm charcoal/taupe jacket,
  // cooler dark trousers, warm gunmetal armour, worn tan helmet,
  // dark-brown leather. No sage/olive uniform, no pale grey mannequin,
  // no hospital teal anywhere on the body.
  const jacket = cloth(0x424b52);        // cool slate shell jacket (rebuild 30)
  const jacketDark = cloth(0x29313a);    // yoke, collar, shadow panels
  const undersuit = cloth(0x1f1c19, 0.92); // warm near-black joint bellows
  const trousers = cloth(0x454233);      // cool dark slate-olive trousers
  const trousersDark = cloth(0x353227);  // knee/shin cloth, pockets, folds
  const packMat = cloth(0x4d4436);       // umber canvas pack
  const packDark = cloth(0x353027);
  const strapMat = leather(0x54341e, 0.62); // brown leather harness
  const vestMat = hard(0x403e38, 0.62, 0.16);  // warm gunmetal chest plates
  const vestDark = hard(0x35332e, 0.44, 0.5); // darker armour layer
  const plateMat = hard(0x4a463e, 0.58, 0.2); // limb/knee/shin armour, buckles
  const armorMat = hard(0x8a6f42, 0.32, 0.85);  // worn brass hardware
  const gloveMat = leather(0x2e2013, 0.62);      // dark-brown leather gloves
  const gloveDark = leather(0x281b10, 0.64);
  const bootMat = leather(0x332216, 0.56);        // brown leather boots
  const rubber = cloth(0x191716, 0.95);
  const helmetMat = hard(0x9a7f56, 0.44, 0.28); // worn tan helmet shell
  const helmetDark = hard(0x3d3a33, 0.48, 0.35); // warm gunmetal crown/cheek
  const maskMat = hard(0x2c2a26, 0.44, 0.5);
  const tankMat = hard(0x85765e, 0.3, 0.75);   // brushed worn-metal canister
  const darkHead = new THREE.MeshStandardMaterial({
    color: 0x2b1f16, roughness: 0.92, emissive: 0x090504, emissiveIntensity: 0.3,
  }); // shadowed face form behind the visor, never a lit mannequin head
  const orangeMat = cloth(0xa8561f, 0.85); // burnt orange tabs, readable
  // Player-colour accent must READ (role ID): only slightly deepened,
  // with a faint emissive lift so it survives facility lighting.
  const accentMat = new THREE.MeshStandardMaterial({
    color: accent.clone().lerp(new THREE.Color(0x1a140d), 0.32).getHex(),
    roughness: 0.55, metalness: 0.05, vertexColors: true,
    emissive: accent.getHex(), emissiveIntensity: 0.16, envMapIntensity: 0.6,
  });
  const accentGlow = glowMat(accent.getHex(), 0.5);
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0b1216, roughness: 0.4, metalness: 0.1,
    emissive: accent.getHex(), emissiveIntensity: 0.22,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x8f8570, roughness: 0.35, emissive: 0xffeecb, emissiveIntensity: 0.05,
  });

  // Curved smoked visor as a fresnel shader: near-black teal head-on (face
  // silhouette barely reads), sky/horizon reflection + one soft sheen at
  // grazing angles, so the two-axis bend of the glass reads from any side.
  const visorUniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    { uTime: { value: 0 } },
  ]);
  const visorMat = new THREE.ShaderMaterial({
    uniforms: visorUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      #include <fog_pars_fragment>
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fres = pow(1.0 - ndv, 2.1);
        vec3 R = reflect(-V, N);
        float horizon = smoothstep(-0.5, 0.7, R.y);
        float horizonBand = smoothstep(0.16, 0.0, abs(R.y - 0.04));
        vec3 deep = vec3(0.012, 0.01, 0.008);
        // reflected room: warm ceiling wash above, amber floor bounce
        // below, bright horizon line of facility lights — smoked bronze
        // glass that reads head-on, never teal, never a black TV
        vec3 sky = mix(vec3(0.035, 0.024, 0.014), vec3(0.07, 0.072, 0.066), horizon);
        vec3 col = deep + sky * (0.4 + fres * 1.25) + vec3(0.03, 0.024, 0.014) * smoothstep(0.15, 0.95, vUv.y);
        col += vec3(0.11, 0.075, 0.035) * horizonBand * (0.3 + fres * 0.9);
        // key-light streak sliding across the bend
        vec3 L = normalize(vec3(-0.45, 0.75, 0.55));
        float spec = pow(max(dot(R, L), 0.0), 26.0);
        col += vec3(0.5, 0.44, 0.36) * spec * 0.85;
        float bandPos = vUv.x * 1.3 + vUv.y * 0.5 + fres * 0.4;
        float band = smoothstep(0.4, 0.0, abs(bandPos - 0.96));
        col += vec3(0.1, 0.08, 0.05) * band * band * 0.8;
        float bounce = smoothstep(0.4, 0.0, vUv.y);
        col += vec3(0.026, 0.017, 0.009) * bounce * (0.3 + fres);
        // faint etched marker only — no glowing HUD on the glass
        float hudLine = smoothstep(0.008, 0.0, abs(vUv.y - 0.88 + sin(vUv.x * 3.14159) * 0.02));
        col += vec3(0.06, 0.04, 0.015) * hudLine * (0.8 + 0.2 * sin(uTime * 1.7));
        float edge = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x)
          * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        col *= 0.55 + 0.45 * edge;
        float alpha = clamp(0.94 + fres * 0.05 - band * 0.02, 0.92, 0.99);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });

  const group = new THREE.Group();
  group.name = 'partner-character';
  const body = new THREE.Group(); // bob / crouch drop live here, never on `group`
  group.add(body);

  // ================= pelvis + hip belt (hip joints at 0.97 m) =================
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.974;
  body.add(pelvis);
  pelvis.add(loft(trousers, [
    { y: -0.058, rx: 0.074, rz: 0.054, cz: -0.024, front: 0.84, back: 1.04 },
    { y: -0.028, rx: 0.116, rz: 0.072, cz: -0.018, front: 0.86, back: 1.07 }, // seat at back
    { y: 0.012, rx: 0.146, rz: 0.081, cz: -0.011, front: 0.88, back: 1.06 },  // hip bones, flat front
    { y: 0.062, rx: 0.144, rz: 0.083, cz: -0.008, front: 0.9, back: 1.05 },
    { y: 0.112, rx: 0.132, rz: 0.081, cz: -0.005, front: 0.92, back: 1.03 },
    { y: 0.16, rx: 0.122, rz: 0.078, front: 0.94, back: 1.0 },
  ], 16, 1.3)); // power >1 flattens front/back planes like real trousers
  // hip belt the harness load runs into, with padded side wings
  pelvis.add(loft(strapMat, [
    { y: 0.098, rx: 0.134, rz: 0.086, cz: -0.004, front: 0.92, back: 1.02 },
    { y: 0.12, rx: 0.136, rz: 0.088, cz: -0.004, front: 0.92, back: 1.02 },
    { y: 0.142, rx: 0.131, rz: 0.084, cz: -0.003, front: 0.92, back: 1.0 },
  ], 16, 1.24)); // belt inside the hip line — never the widest thing
  const beltBuckle = roundedBox(plateMat, 0.046, 0.03, 0.017, 0.006);
  beltBuckle.position.set(0, 0.12, 0.08);
  pelvis.add(beltBuckle);
  for (const side of [-1, 1] as const) {
    const wing = roundedBox(packDark, 0.026, 0.074, 0.125, 0.014);
    wing.position.set(side * 0.128, 0.08, -0.022);
    wing.rotation.y = side * 0.2;
    pelvis.add(wing);
    // slash pocket mouth + front hip crease: trousers, not an apron slab
    const slash = tube(trousersDark, [
      V3(side * 0.05, 0.052, 0.066), V3(side * 0.104, 0.01, 0.062), V3(side * 0.134, -0.03, 0.046),
    ], 0.0028, 12);
    slash.castShadow = false;
    pelvis.add(slash);
    for (const lx of [0.064, 0.13]) {
      const loop = roundedBox(strapMat, 0.018, 0.046, 0.01, 0.004);
      loop.position.set(side * lx, 0.12, lx < 0.09 ? 0.08 : 0.042);
      loop.rotation.y = side * (lx < 0.09 ? 0.32 : 1.0);
      pelvis.add(loop);
    }
  }
  // darker front panel: flat trouser front, not a rounded pouch
  pelvis.add(shellPatch(trousersDark, 12, 5,
    (u, v) => {
      const a = lerp(-0.66, 0.66, u);
      const y = lerp(-0.05, 0.088, v);
      const r = lerp(0.062, 0.07, v); // seated ON the flat trouser front
      return V3(Math.sin(a) * r * 1.42, y, Math.cos(a) * r + 0.002);
    },
    (u, v) => {
      const a = lerp(-0.66, 0.66, u);
      const y = lerp(-0.05, 0.088, v);
      const r = lerp(0.056, 0.064, v);
      return V3(Math.sin(a) * r * 1.42, y, Math.cos(a) * r + 0.002);
    }));
  const fly = tube(rubber, [V3(0, 0.086, 0.073), V3(0, 0.0, 0.068), V3(0, -0.048, 0.056)], 0.0032, 10);
  fly.castShadow = false;
  pelvis.add(fly);
  const rearPouch = roundedBox(packDark, 0.14, 0.095, 0.046, 0.018);
  rearPouch.position.set(0, 0.03, -0.104);
  pelvis.add(rearPouch);
  // carabiner on the left belt wing — one-sided kit detail, sways in anim
  const carabinerPivot = new THREE.Group();
  carabinerPivot.position.set(-0.142, 0.07, 0.036);
  pelvis.add(carabinerPivot);
  const carabiner = ensureColor(torus(armorMat, 0, -0.036, 0, 0.023, 0.0045));
  carabiner.rotation.set(0.2, 0.5, 0.15);
  carabiner.scale.set(0.78, 1.15, 1);
  carabinerPivot.add(carabiner);

  // ================= torso (waist pivot 1.08 m, shoulders ≈ 1.44 m) =================
  const chest = new THREE.Group();
  chest.position.y = 1.084;
  body.add(chest);
  const torsoRings: Ring[] = [
    { y: -0.035, rx: 0.134, rz: 0.089, front: 0.96, back: 0.92 },
    { y: -0.01, rx: 0.136, rz: 0.091, front: 0.96, back: 0.9 },
    { y: 0.02, rx: 0.124, rz: 0.084, cz: -0.006, front: 0.96, back: 0.9 }, // waist, adult taper
    { y: 0.09, rx: 0.136, rz: 0.09, cz: -0.002, front: 1.0, back: 0.89 },
    { y: 0.16, rx: 0.168, rz: 0.108, cz: 0.004, front: 1.04, back: 0.88 },
    { y: 0.23, rx: 0.183, rz: 0.116, cz: 0.007, front: 1.05, back: 0.88 }, // chest fwd, back flat
    { y: 0.29, rx: 0.181, rz: 0.114, cz: 0.005, front: 1.04, back: 0.88 },
    { y: 0.34, rx: 0.17, rz: 0.106, cz: 0.002, front: 1.0, back: 0.9 },  // slope begins
    { y: 0.385, rx: 0.147, rz: 0.094, front: 0.96, back: 0.92 },           // trapezius slope
    { y: 0.425, rx: 0.11, rz: 0.079, front: 0.94, back: 0.94 },
    { y: 0.455, rx: 0.072, rz: 0.062 },             // trapezius → neck
  ];
  const torso = loft(jacket, torsoRings, 16, 0.99);
  torso.castShadow = false;
  chest.add(torso);
  const torsoAt = (y: number): [number, number, number] => {
    for (let i = 1; i < torsoRings.length; i++) {
      if (y <= torsoRings[i].y) {
        const a = torsoRings[i - 1];
        const b = torsoRings[i];
        const k = (y - a.y) / (b.y - a.y);
        return [lerp(a.rx, b.rx, k), lerp(a.rz, b.rz, k), lerp(a.cz ?? 0, b.cz ?? 0, k)];
      }
    }
    const last = torsoRings[torsoRings.length - 1];
    return [last.rx, last.rz, last.cz ?? 0];
  };
  /** Front surface z of the torso at a given x,y (for straps/kit seating). */
  const chestZ = (x: number, y: number, off = 0.006): number => {
    const [rx, rz, cz] = torsoAt(y);
    const k = clamp(1 - (x / rx) ** 2, 0, 1);
    return cz + rz * Math.sqrt(k) + off;
  };
  // jacket hem hugging the waist above the hip bulge
  chest.add(loft(jacketDark, [
    { y: -0.045, rx: 0.141, rz: 0.096, cz: -0.002 },
    { y: -0.028, rx: 0.139, rz: 0.094, cz: -0.002 },
    { y: 0.0, rx: 0.137, rz: 0.092 },
  ], 16, 1.08));
  // curved shell following the torso loft; theta = PI/2 is the front.
  // curveTop/curveBot arch the plate edges so they never read as rectangles.
  const sp = (v: number): number => Math.sign(v) * Math.pow(Math.abs(v), 0.99);
  const torsoShell = (
    th0: number, th1: number, y0: number, y1: number, mat: THREE.Material,
    off = 0.006, curveTop = 0, curveBot = 0, belly = 0,
  ): THREE.Mesh => {
    const pt = (o: number) => (u: number, v: number): THREE.Vector3 => {
      const th = lerp(th0, th1, u);
      const arch = Math.sin(u * Math.PI);
      const y = lerp(y0 + curveBot * arch, y1 + curveTop * arch, v);
      const [rx, rz, cz] = torsoAt(y);
      // belly: plate swells at its centre like a formed pec/abdomen
      // shell and dies at every edge — no flat slab shading
      const swell = o > 0.003 ? belly * arch * Math.sin(v * Math.PI) : 0;
      return V3((rx + o + swell) * sp(Math.cos(th)), y,
        cz + (rz + o + swell) * sp(Math.sin(th)));
    };
    return shellPatch(mat, 16, 6, pt(off), pt(0.0015));
  };
  // shoulder yoke cloth over the slope + olive-grey side panels (hue break)
  chest.add(torsoShell(-0.35, 0.72, 0.325, 0.44, jacketDark, 0.006));
  chest.add(torsoShell(Math.PI - 0.72, Math.PI + 0.35, 0.325, 0.44, jacketDark, 0.006));
  chest.add(torsoShell(-0.5, 0.28, 0.02, 0.3, jacketDark, 0.004));
  chest.add(torsoShell(Math.PI - 0.28, Math.PI + 0.5, 0.02, 0.3, jacketDark, 0.004));
  // Layered soft vest: shadow underlayer, padded chest panel with a dipped
  // top edge, darker abdominal panel below a shadow gap, cloth cummerbund
  // sides. Jacket shows at every margin — a garment layer, not a slab.
  chest.add(torsoShell(0.94, 2.2, 0.035, 0.32, jacketDark, 0.004));
  // Rebuild 23: two pec panels with a real centre gap (jacket + zip
  // show through) and a narrower abdominal panel — one wide shell was
  // the rectangular slab in every front screenshot.
  chest.add(torsoShell(0.98, 1.49, 0.152, 0.305, vestMat, 0.011, -0.025, 0.016, 0.006));
  chest.add(torsoShell(1.65, 2.16, 0.152, 0.305, vestMat, 0.011, -0.025, 0.016, 0.006));
  // segmented lower-rib plates wrapping the flanks under the pecs:
  // armour reads as articulated layers over cloth, never one slab
  chest.add(torsoShell(0.62, 1.06, 0.118, 0.2, vestDark, 0.011, -0.018, 0.014, 0.01));
  chest.add(torsoShell(2.08, 2.52, 0.118, 0.2, vestDark, 0.011, -0.018, 0.014, 0.01));
  chest.add(torsoShell(0.7, 1.02, 0.205, 0.27, vestDark, 0.01, -0.014, 0.01, 0.008));
  chest.add(torsoShell(2.12, 2.44, 0.205, 0.27, vestDark, 0.01, -0.014, 0.01, 0.008));
  chest.add(torsoShell(1.09, 2.05, 0.045, 0.142, vestDark, 0.01, 0.012, 0.022, 0.01));
  // MOLLE webbing rows across the abdominal panel: sewn load-bearing
  // cloth over the plate, the opposite of a flat armour slab.
  for (const wy of [0.062, 0.092, 0.122]) {
    const pts: THREE.Vector3[] = [];
    const nrm: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const x = lerp(-0.104, 0.104, i / 6);
      pts.push(V3(x, wy - Math.abs(x) * 0.05, chestZ(x, wy, 0.013)));
      nrm.push(V3(x * 2.6, 0, 1));
    }
    chest.add(ribbon(jacketDark, pts, nrm, 0.017, 0.005, 20));
  }
  const chestPouch = roundedBox(packMat, 0.062, 0.078, 0.034, 0.013);
  chestPouch.position.set(-0.082, 0.185, chestZ(-0.082, 0.185, 0.02));
  chestPouch.rotation.set(-0.04, -0.42, 0.05);
  chest.add(chestPouch);
  const pouchFlap = roundedBox(packDark, 0.066, 0.026, 0.037, 0.01);
  pouchFlap.position.set(-0.084, 0.222, chestZ(-0.082, 0.21, 0.022));
  pouchFlap.rotation.set(-0.04, -0.42, 0.05);
  chest.add(pouchFlap);
  // horizontal quilt rows so the padding reads as sewn cloth, not a plate
  for (const qy of [0.205, 0.255]) {
    const rowPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const qx = lerp(-0.115, 0.115, i / 8);
      rowPts.push(V3(qx, qy - Math.abs(qx) * 0.06, chestZ(qx, qy, 0.013)));
    }
    const row = tube(vestDark, rowPts, 0.0026, 20);
    row.castShadow = false;
    chest.add(row);
  }
  chest.add(torsoShell(-0.42, 0.62, 0.015, 0.13, jacketDark, 0.007));
  chest.add(torsoShell(Math.PI - 0.62, Math.PI + 0.42, 0.015, 0.13, jacketDark, 0.007));
  // sternum groove + diagonal quilt seams breaking the plate surface
  const sternum = tube(vestDark, [
    V3(0, 0.3, chestZ(0, 0.3, 0.01)), V3(0, 0.23, chestZ(0, 0.23, 0.012)),
    V3(0, 0.165, chestZ(0, 0.165, 0.011)),
  ], 0.0032, 14);
  sternum.castShadow = false;
  chest.add(sternum);
  for (const side of [-1, 1] as const) {
    const quilt = tube(vestDark, [
      V3(side * 0.02, 0.295, chestZ(side * 0.02, 0.295, 0.01)),
      V3(side * 0.09, 0.225, chestZ(side * 0.09, 0.225, 0.011)),
      V3(side * 0.128, 0.16, chestZ(side * 0.128, 0.16, 0.009)),
    ], 0.0028, 14);
    quilt.castShadow = false;
    chest.add(quilt);
    // armpit crease + side seam + waist bunching: cloth behaviour
    const crease = tube(jacketDark, [
      V3(side * 0.152, 0.335, 0.046), V3(side * 0.168, 0.28, 0.057), V3(side * 0.16, 0.225, 0.048),
    ], 0.0075, 12);
    crease.castShadow = false;
    chest.add(crease);
    const seam = tube(jacketDark, [
      V3(side * 0.186, 0.27, -0.008), V3(side * 0.146, 0.1, -0.006), V3(side * 0.14, -0.03, -0.004),
    ], 0.003, 14);
    seam.castShadow = false;
    chest.add(seam);
    const bunch = tube(jacketDark, [
      V3(side * 0.028, 0.045, 0.082), V3(side * 0.1, 0.024, 0.065), V3(side * 0.136, 0.04, 0.034),
    ], 0.005, 12);
    bunch.castShadow = false;
    chest.add(bunch);
  }
  // small dark throat inset + stand collar + neck gaiter (undersuit layers)
  chest.add(torsoShell(1.42, 1.72, 0.39, 0.45, undersuit, 0.006));
  chest.add(loft(jacketDark, [
    { y: 0.42, rx: 0.092, rz: 0.082 },
    { y: 0.458, rx: 0.085, rz: 0.075 },
    { y: 0.488, rx: 0.078, rz: 0.069 },
  ], 16, 0.99));
  chest.add(loft(undersuit, [
    { y: 0.45, rx: 0.06, rz: 0.056 },
    { y: 0.49, rx: 0.054, rz: 0.051 },
    { y: 0.52, rx: 0.048, rz: 0.045 },
  ], 18));
  // centre zip below the vest + hem drawcord toggles
  const zipPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 6; i++) {
    const y = lerp(-0.04, 0.03, i / 6);
    zipPts.push(V3(0, y, chestZ(0, y, 0.004)));
  }
  const zip = tube(strapMat, zipPts, 0.0036, 16);
  zip.castShadow = false;
  chest.add(zip);
  for (const side of [-1, 1] as const) {
    const toggle = cyl(maskMat, side * 0.06, -0.055, 0.092, 0.008, 0.024, 10);
    toggle.rotation.z = side * 0.3;
    chest.add(toggle);
  }

  // ---- compact backpack: narrow, hugging the back, lagging in anim ----
  const pack = new THREE.Group();
  chest.add(pack);
  pack.add(loft(packMat, [
    { y: -0.07, rx: 0.09, rz: 0.038, cz: -0.136 },
    { y: -0.01, rx: 0.106, rz: 0.047, cz: -0.139 },
    { y: 0.13, rx: 0.108, rz: 0.049, cz: -0.14 },
    { y: 0.27, rx: 0.104, rz: 0.047, cz: -0.139 },
    { y: 0.37, rx: 0.096, rz: 0.042, cz: -0.136 },
    { y: 0.425, rx: 0.076, rz: 0.035, cz: -0.132 },
  ], 22, 0.88));
  const lid = roundedBox(trousersDark, 0.15, 0.06, 0.088, 0.026);
  lid.position.set(0, 0.41, -0.138);
  lid.rotation.x = 0.08;
  pack.add(lid);
  pack.add(loft(trousersDark, [
    { y: 0.0, rx: 0.062, rz: 0.022, cz: -0.192 },
    { y: 0.08, rx: 0.078, rz: 0.028, cz: -0.195 },
    { y: 0.16, rx: 0.076, rz: 0.027, cz: -0.194 },
    { y: 0.21, rx: 0.06, rz: 0.02, cz: -0.19 },
  ], 20, 0.88));
  // one slim canister in a right side sleeve — inside the pack silhouette
  pack.add(capsule(tankMat, 0.098, 0.24, -0.164, 0.027, 0.2));
  pack.add(loft(packDark, [
    { y: 0.03, rx: 0.032, rz: 0.032, cx: 0.098, cz: -0.164 },
    { y: 0.15, rx: 0.034, rz: 0.034, cx: 0.098, cz: -0.164 },
    { y: 0.31, rx: 0.032, rz: 0.032, cx: 0.098, cz: -0.164 },
  ], 16));
  pack.add(cyl(maskMat, 0.098, 0.395, -0.164, 0.01, 0.032, 10));
  const valveWheel = torus(maskMat, 0.098, 0.416, -0.164, 0.015, 0.004);
  valveWheel.rotation.x = Math.PI / 2;
  pack.add(valveWheel);
  // compression straps + accent tab + carry handle on the back face
  for (const side of [-1, 1] as const) {
    pack.add(ribbon(strapMat,
      [V3(side * 0.055, 0.43, -0.172), V3(side * 0.055, 0.27, -0.198),
        V3(side * 0.055, 0.05, -0.2), V3(side * 0.055, -0.08, -0.17)],
      [V3(0, 0.4, -1), V3(0, 0, -1), V3(0, 0, -1), V3(0, -0.4, -1)],
      0.024, 0.005, 18));
  }
  // Horizontal compression straps wrapping the pack: break the
  // tombstone slab read from back/side (rebuild 23 audit).
  for (const sy of [0.3, 0.04]) {
    pack.add(ribbon(strapMat,
      [V3(-0.11, sy, -0.124), V3(-0.065, sy - 0.006, -0.18), V3(0, sy - 0.01, -0.188),
        V3(0.065, sy - 0.006, -0.18), V3(0.11, sy, -0.124)],
      [V3(-0.8, 0, -0.6), V3(-0.35, 0, -1), V3(0, 0, -1), V3(0.35, 0, -1), V3(0.8, 0, -0.6)],
      0.03, 0.006, 20));
  }
  // Asymmetric outer pocket + diagonal compression strap so the back
  // is layered kit, not a tombstone slab (rebuild 26).
  pack.add(loft(packDark, [
    { y: -0.02, rx: 0.048, rz: 0.024, cx: -0.034, cz: -0.2 },
    { y: 0.07, rx: 0.056, rz: 0.03, cx: -0.034, cz: -0.204 },
    { y: 0.17, rx: 0.054, rz: 0.029, cx: -0.034, cz: -0.203 },
    { y: 0.24, rx: 0.042, rz: 0.022, cx: -0.034, cz: -0.197 },
  ], 18, 0.9));
  pack.add(ribbon(strapMat,
    [V3(-0.104, 0.36, -0.162), V3(-0.038, 0.2, -0.222), V3(0.038, 0.06, -0.218), V3(0.104, -0.04, -0.16)],
    [V3(-0.6, 0, -1), V3(-0.2, 0, -1), V3(0.2, 0, -1), V3(0.6, 0, -1)],
    0.026, 0.006, 20));
  const canLabel = roundedBox(orangeMat, 0.04, 0.05, 0.008, 0.003);
  canLabel.position.set(0.098, 0.24, -0.19);
  pack.add(canLabel);
  const packTab = roundedBox(accentMat, 0.06, 0.018, 0.009, 0.004);
  packTab.position.set(-0.02, -0.04, -0.192);
  pack.add(packTab);
  const handle = tube(strapMat, [
    V3(-0.042, 0.44, -0.158), V3(0, 0.478, -0.162), V3(0.042, 0.44, -0.158),
  ], 0.008, 14);
  handle.castShadow = true;
  pack.add(handle);
  const bottomPouch = roundedBox(packDark, 0.15, 0.062, 0.076, 0.024);
  bottomPouch.position.set(0, -0.1, -0.146);
  pack.add(bottomPouch);

  // ---- harness: real pack harness, no X. Padded shoulder straps curve
  // over the crest, bow a few mm off the chest under gravity, run through
  // adjustment sliders into the hip belt; sternum strap sags between them.
  for (const side of [-1, 1] as const) {
    const sx = side * 0.094;
    const pts = [
      V3(side * 0.09, 0.42, -0.176),
      V3(side * 0.104, 0.458, -0.084),
      V3(side * 0.108, 0.448, 0.014),
      V3(side * 0.104, 0.39, chestZ(side * 0.104, 0.39, 0.01)),
      V3(sx, 0.3, chestZ(sx, 0.3, 0.016)),
      V3(sx, 0.2, chestZ(sx, 0.2, 0.019)),   // gravity bow off the vest
      V3(side * 0.102, 0.1, chestZ(side * 0.102, 0.1, 0.013)),
      V3(side * 0.108, 0.0, chestZ(side * 0.108, 0.0, 0.009)),
      V3(side * 0.128, -0.09, 0.068),
    ];
    const normals = [
      V3(0, 0.55, -0.85), V3(side * 0.15, 1, -0.2), V3(side * 0.2, 1, 0.25),
      V3(side * 0.35, 0.35, 1), V3(side * 0.4, 0.05, 1), V3(side * 0.4, 0, 1),
      V3(side * 0.42, 0, 1), V3(side * 0.55, 0, 0.9), V3(side * 0.85, 0, 0.55),
    ];
    chest.add(ribbon(strapMat, pts, normals, 0.036, 0.01, 28));
    // adjustment slider low on the strap + load lifter to the pack top
    const slider = roundedBox(plateMat, 0.042, 0.042, 0.013, 0.006);
    slider.position.set(side * 0.104, 0.045, chestZ(side * 0.104, 0.045, 0.016));
    slider.rotation.set(0.05, side * 0.34, side * 0.04);
    chest.add(slider);
    chest.add(ribbon(strapMat,
      [V3(side * 0.084, 0.428, -0.162), V3(side * 0.11, 0.466, -0.072), V3(side * 0.108, 0.45, 0.01)],
      [V3(0, 0.5, -0.85), V3(side * 0.15, 1, -0.2), V3(side * 0.2, 1, 0.25)],
      0.018, 0.005, 14));
  }
  // sagging sternum strap + centre buckle
  const sternumPts: THREE.Vector3[] = [];
  const sternumNormals: THREE.Vector3[] = [];
  for (let i = 0; i <= 6; i++) {
    const x = lerp(-0.104, 0.104, i / 6);
    const y = 0.272 - Math.sin((i / 6) * Math.PI) * 0.017;
    sternumPts.push(V3(x, y, chestZ(x, y, 0.02)));
    sternumNormals.push(V3(x * 2.4, 0.06, 1));
  }
  chest.add(ribbon(strapMat, sternumPts, sternumNormals, 0.02, 0.006, 22));
  const sternumBuckle = roundedBox(plateMat, 0.036, 0.03, 0.015, 0.006);
  sternumBuckle.position.set(0.012, 0.256, chestZ(0.012, 0.256, 0.026));
  sternumBuckle.rotation.x = -0.08;
  chest.add(sternumBuckle);
  // loose strap tail from the left slider, sways against the stride
  const strapTail = new THREE.Group();
  strapTail.position.set(-0.112, 0.03, chestZ(-0.112, 0.03, 0.014));
  chest.add(strapTail);
  strapTail.add(ribbon(strapMat,
    [V3(0, 0, 0), V3(-0.006, -0.032, 0.007), V3(-0.002, -0.056, 0.01)],
    [V3(-0.35, 0, 1), V3(-0.35, 0, 1), V3(-0.35, 0, 1)], 0.024, 0.005, 12));
  const tailTip = roundedBox(maskMat, 0.03, 0.024, 0.01, 0.004);
  tailTip.position.set(-0.002, -0.06, 0.012);
  strapTail.add(tailTip);
  // radio riding the left shoulder strap: body, screen, PTT, short whip
  const radio = roundedBox(maskMat, 0.05, 0.088, 0.026, 0.008);
  radio.position.set(-0.112, 0.322, chestZ(-0.112, 0.322, 0.026));
  radio.rotation.set(-0.05, -0.3, 0.05);
  chest.add(radio);
  const screen = roundedBox(screenMat, 0.036, 0.034, 0.007, 0.003);
  screen.position.set(-0.116, 0.346, chestZ(-0.112, 0.322, 0.042));
  screen.rotation.set(-0.05, -0.3, 0.05);
  screen.castShadow = false;
  chest.add(screen);
  const ptt = roundedBox(orangeMat, 0.01, 0.028, 0.014, 0.004);
  ptt.position.set(-0.139, 0.328, chestZ(-0.128, 0.33, 0.008));
  chest.add(ptt);
  const radioAntenna = cyl(rubber, -0.128, 0.42, chestZ(-0.128, 0.36, 0.02), 0.0032, 0.11, 8);
  radioAntenna.rotation.z = 0.1;
  chest.add(radioAntenna);
  const statusDot = sphere(accentGlow, -0.1, 0.368, chestZ(-0.108, 0.36, 0.04), 0.004, 10, 8);
  statusDot.castShadow = false;
  chest.add(statusDot);
  // one small utility pouch on the right cummerbund side + ID patch
  const rigPouch = roundedBox(packMat, 0.04, 0.074, 0.068, 0.014);
  rigPouch.position.set(0.158, 0.055, 0.054);
  rigPouch.rotation.set(-0.04, 0.6, -0.05);
  chest.add(rigPouch);
  const idPatch = roundedBox(accentMat, 0.044, 0.016, 0.008, 0.003);
  idPatch.position.set(0.056, 0.304, chestZ(0.056, 0.304, 0.015));
  idPatch.rotation.set(-0.1, 0.34, -0.06);
  chest.add(idPatch);
  // small player-colour status strip low on the right pec plate
  const chestStrip = roundedBox(accentGlow, 0.05, 0.007, 0.006, 0.003);
  chestStrip.position.set(0.072, 0.175, chestZ(0.072, 0.175, 0.014));
  chestStrip.rotation.set(-0.06, 0.42, -0.1);
  chestStrip.castShadow = false;
  chest.add(chestStrip);
  // one air hose: canister → over the right shoulder → chest, sagging
  const hose = tube(rubber, [
    V3(0.098, 0.4, -0.164), V3(0.152, 0.444, -0.072), V3(0.158, 0.38, 0.022),
    V3(0.15, 0.28, 0.066), V3(0.14, 0.17, chestZ(0.14, 0.17, 0.01)),
  ], 0.007, 36);
  hose.castShadow = true;
  chest.add(hose);

  // ================= head + helmet (neck pivot 1.50 m, crown ≈ 1.80 m) =================
  const head = new THREE.Group();
  head.position.y = 0.428;
  chest.add(head);
  head.add(loft(undersuit, [
    { y: -0.06, rx: 0.05, rz: 0.052 },
    { y: 0.0, rx: 0.047, rz: 0.049 },
    { y: 0.055, rx: 0.044, rz: 0.047, cz: 0.003 },
  ], 18));
  // dark head form behind the visor — a silhouette, never a readable face
  const skull = deform(
    mesh(new THREE.SphereGeometry(1, 14, 10), darkHead, 0, 0.15, 0.002),
    (p) => {
      if (p.y < -0.25) {
        const k = -p.y - 0.25;
        p.x *= 1 - k * 0.42;
        if (p.z > 0) p.z *= 1 - k * 0.22;
      }
    },
  );
  skull.scale.set(0.082, 0.102, 0.094);
  head.add(skull);
  // helmet shell elongated front-back, hugging the skull, slight ear flare
  const helmet = deform(
    shell(helmetMat, 1, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, 2.08), // rim ends at ear level, sides stay straight
    (p) => {
      if (p.y < -0.35) {
        const f = 1 + (-p.y - 0.35) * 0.22; // lower shell flares, no egg taper
        p.x *= f;
        p.z *= f;
      }
      if (p.y > 0.75) p.y *= 0.98;
    },
  );
  helmet.position.set(0, 0.16, -0.006);
  helmet.scale.set(0.113, 0.106, 0.121); // 22.6 wide x 21.2 tall: low shell, not egg
  head.add(helmet);
  const browPlate = shell(helmetDark, 1, Math.PI / 2 - 0.88, 1.76, 0.46, 0.56);
  browPlate.position.set(0, 0.162, -0.005);
  browPlate.scale.set(0.116, 0.109, 0.124); // overlaps visor top edge
  head.add(browPlate);
  // layered crown + cheek plates over the base shell
  const crown = shell(helmetDark, 1, Math.PI / 2 + 0.6, Math.PI * 2 - 1.2, 0, 0.94);
  crown.position.set(0, 0.162, -0.007);
  crown.scale.set(0.115, 0.108, 0.123);
  head.add(crown);
  for (const side of [-1, 1] as const) {
    const cheekPlate = shell(helmetDark, 1, side > 0 ? 0.0 : Math.PI - 0.88, 0.88, 1.24, 1.22);
    cheekPlate.position.set(0, 0.162, -0.005);
    cheekPlate.scale.set(0.117, 0.109, 0.125); // meets visor temple edge
    head.add(cheekPlate);
    const earPod = mesh(new THREE.SphereGeometry(1, 11, 8), helmetDark, side * 0.11, 0.126, -0.008);
    earPod.scale.set(0.016, 0.038, 0.037);
    head.add(earPod);
    const tab = roundedBox(accentMat, 0.007, 0.018, 0.048, 0.003);
    tab.position.set(side * 0.119, 0.082, -0.018);
    tab.rotation.x = 0.14;
    head.add(tab);
    // short side rail with two slots
    const rail = roundedBox(maskMat, 0.012, 0.022, 0.11, 0.005);
    rail.position.set(side * 0.116, 0.19, -0.01);
    rail.rotation.x = 0.05;
    head.add(rail);
  }
  // Parametric visor bent in two axes: angle sweep wraps the temples back,
  // vertical profile bulges at eye level and tapers over the cheeks.
  const visorSurface = (scale: number, zOff: number): THREE.BufferGeometry => {
    const nu = 16;
    const nv = 8;
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= nv; j++) {
      const v = j / nv; // 0 lower edge → 1 brow
      // Rebuild 23: tapered shield, not a rectangle — narrow chin
      // edge, widest at eye level, arched brow, lower corners swept up.
      const widthProfile = 0.72 + 0.28 * Math.sin(Math.min(1, v * 1.3) * Math.PI * 0.6);
      const y = lerp(0.088, 0.214, v) + Math.sin(v * Math.PI) * 0.003;
      const rx = (0.087 + Math.sin(v * Math.PI * 0.85) * 0.008) * widthProfile * scale;
      const rz = (0.097 + Math.sin(v * Math.PI) * 0.01) * scale;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const sweep = 1.04 + 0.08 * Math.sin(v * Math.PI * 0.8); // temples wrap into cheek plates
        const a = lerp(-sweep, sweep, u);
        const bulge = (1 - (a / 1.1) ** 2) * 0.011 * Math.sin(v * Math.PI * 0.9 + 0.15);
        pos.push(
          Math.sin(a) * rx,
          y - (1 - Math.cos(a)) * 0.012
            + Math.pow(Math.abs(a) / 1.08, 2) * 0.034 * Math.pow(1 - v, 2) // chin corners sweep up
            + (1 - Math.pow(Math.abs(a) / 1.08, 2)) * 0.02 * Math.pow(v, 3), // arched brow
          Math.cos(a) * rz + bulge + zOff,
        );
        uv.push(u, v);
        col.push(1, 1, 1);
        if (j > 0 && i < nu) {
          const a0 = (j - 1) * (nu + 1) + i;
          idx.push(a0, a0 + 1, a0 + nu + 1, a0 + 1, a0 + nu + 2, a0 + nu + 1); // normal +Z
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  const visor = new THREE.Mesh(visorSurface(1, 0.002), visorMat);
  visor.castShadow = false;
  visor.receiveShadow = false;
  visor.renderOrder = 5;
  head.add(visor);
  // rubber gasket sealing the glass: brow, cheek and temple posts
  const gasketPts = (y: number, rx: number, rz: number, spread: number, lift: number): THREE.Vector3[] => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = lerp(-spread, spread, i / 12);
      pts.push(V3(Math.sin(a) * rx, y + (1 - Math.cos(a)) * lift, Math.cos(a) * rz + 0.004));
    }
    return pts;
  };
  const browGasket = tube(rubber, gasketPts(0.218, 0.091, 0.105, 1.06, -0.026), 0.0085, 24);
  browGasket.castShadow = false;
  head.add(browGasket);
  const cheekGasket = tube(rubber, gasketPts(0.086, 0.087, 0.103, 1.02, 0.022), 0.008, 22);
  cheekGasket.castShadow = false;
  head.add(cheekGasket);
  for (const side of [-1, 1] as const) {
    const post = tube(rubber, [
      V3(side * 0.082, 0.202, 0.052), V3(side * 0.085, 0.152, 0.046), V3(side * 0.077, 0.1, 0.05),
    ], 0.006, 12);
    post.castShadow = false;
    head.add(post);
    const hinge = cyl(maskMat, side * 0.108, 0.18, 0.05, 0.017, 0.015, 12);
    hinge.rotation.z = Math.PI / 2;
    head.add(hinge);
  }
  // short peak over the visor
  head.add(shellPatch(helmetMat, 14, 4,
    (u, v) => {
      const a = lerp(-0.78, 0.78, u);
      const r = lerp(0.108, 0.122, v);
      return V3(Math.sin(a) * r, 0.23 - v * 0.016 - (1 - Math.cos(a)) * 0.026,
        Math.cos(a) * r * 1.06 - 0.004);
    },
    (u, v) => {
      const a = lerp(-0.78, 0.78, u);
      const r = lerp(0.108, 0.12, v);
      return V3(Math.sin(a) * r, 0.224 - v * 0.016 - (1 - Math.cos(a)) * 0.026,
        Math.cos(a) * r * 1.06 - 0.004);
    }));
  // rear counterweight + nape skirt + neck gaiter: no bare sphere back
  const counter = roundedBox(maskMat, 0.076, 0.062, 0.03, 0.014);
  counter.position.set(0, 0.13, -0.114);
  counter.rotation.x = -0.16;
  head.add(counter);
  const skirt = shell(helmetMat, 1, Math.PI * 1.5 - 0.72, 1.44, 1.88, 0.6);
  skirt.position.set(0, 0.154, -0.007);
  skirt.scale.set(0.116, 0.107, 0.124);
  head.add(skirt);
  head.add(loft(undersuit, [
    { y: -0.04, rx: 0.06, rz: 0.062 },
    { y: 0.012, rx: 0.055, rz: 0.057 },
    { y: 0.052, rx: 0.05, rz: 0.052 },
  ], 18));
  // compact respirator under the visor with cheek filter pods
  const mask = shell(maskMat, 1, Math.PI / 2 - 0.76, 1.52, 1.7, 0.92);
  mask.position.set(0, 0.16, -0.001);
  mask.scale.set(0.114, 0.108, 0.12); // chin bar closes under the shield
  head.add(mask);
  const valve = cyl(rubber, 0, 0.062, 0.087, 0.015, 0.016, 12);
  valve.rotation.x = Math.PI / 2 - 0.25;
  head.add(valve);
  for (let i = -1; i <= 1; i++) {
    const vent = roundedBox(rubber, 0.006, 0.02, 0.006, 0.003);
    vent.position.set(i * 0.019, 0.05, 0.092 - Math.abs(i) * 0.005);
    vent.rotation.x = 0.35;
    vent.castShadow = false;
    head.add(vent);
  }
  for (const side of [-1, 1] as const) {
    const filter = cyl(maskMat, side * 0.085, 0.062, 0.046, 0.02, 0.023, 12);
    filter.rotation.set(0.35, 0, side * 1.15);
    head.add(filter);
    const chinStrap = tube(rubber, [
      V3(side * 0.106, 0.108, -0.004), V3(side * 0.089, 0.058, 0.033), V3(side * 0.044, 0.034, 0.066),
    ], 0.005, 12);
    chinStrap.castShadow = false;
    head.add(chinStrap);
  }
  // lower rim band around the shell edge (sides/back): a manufactured
  // helmet edge with a shadow line, not a bare egg silhouette
  const rimPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = lerp(0.85, Math.PI * 2 - 0.85, i / 20); // from right temple, around back
    rimPts.push(V3(Math.sin(a) * 0.106, 0.1 - Math.cos(a) * 0.012, Math.cos(a) * 0.115 - 0.006));
  }
  const rimBand = tube(helmetDark, rimPts, 0.008, 40);
  head.add(rimBand);
  // player-colour stripe over the crown, front to back
  const crownStripePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = lerp(-1.15, 1.95, i / 14);
    crownStripePts.push(V3(0, 0.162 + Math.cos(a) * 0.112, -0.007 - Math.sin(a) * 0.123));
  }
  const crownStripe = tube(accentMat, crownStripePts, 0.0062, 20);
  crownStripe.scale.x = 1.6; // flattened band, not a cord
  crownStripe.castShadow = false;
  head.add(crownStripe);
  // crown seams + vents + compact antenna + NVG mount
  for (const vx of [-0.04, 0, 0.04]) {
    const vent = roundedBox(helmetDark, 0.014, 0.007, 0.062, 0.003);
    vent.position.set(vx, 0.26 - Math.abs(vx) * 0.34, -0.018);
    vent.rotation.x = 0.12;
    vent.castShadow = false;
    head.add(vent);
  }
  const antenna = cyl(maskMat, -0.086, 0.27, -0.068, 0.0032, 0.11, 8);
  antenna.rotation.z = 0.15;
  antenna.rotation.x = -0.2;
  head.add(antenna);
  const antennaTip = sphere(accentGlow, -0.094, 0.324, -0.08, 0.0055, 10, 8);
  antennaTip.castShadow = false;
  head.add(antennaTip);
  const nvgBase = roundedBox(maskMat, 0.042, 0.034, 0.016, 0.006);
  nvgBase.position.set(0, 0.232, 0.108);
  nvgBase.rotation.x = -0.22;
  head.add(nvgBase);
  const nvgMarker = roundedBox(orangeMat, 0.016, 0.006, 0.018, 0.003);
  nvgMarker.position.set(0, 0.248, 0.104);
  nvgMarker.rotation.x = -0.22;
  nvgMarker.castShadow = false;
  head.add(nvgMarker);
  // helmet lamp, small, on the right side
  const lampHousing = cyl(maskMat, 0.106, 0.202, 0.058, 0.017, 0.032, 12);
  lampHousing.rotation.x = Math.PI / 2;
  head.add(lampHousing);
  const lens = sphere(lensMat, 0.106, 0.202, 0.076, 0.012, 12, 8);
  lens.scale.set(1, 1, 0.45);
  lens.castShadow = false;
  head.add(lens);

  // flashlight: spotlight + faint volumetric cone from the helmet lamp, +Z
  const beam = new THREE.SpotLight(0xffeecb, 0, 30, 0.42, 0.6, 1.35);
  beam.position.set(0.106, 0.202, 0.08);
  beam.target.position.set(0.02, -0.3, 7);
  head.add(beam, beam.target);
  const beamCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.025, 3.4, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe9bb, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, fog: false,
    }),
  );
  beamCone.position.set(0.106, 0.192, 1.78);
  beamCone.rotation.x = Math.PI / 2 + 0.04;
  beamCone.castShadow = false;
  beamCone.receiveShadow = false;
  beamCone.frustumCulled = false;
  beamCone.renderOrder = 6;
  beamCone.visible = false;
  head.add(beamCone);

  // Curved limb panel: angle a measured from the front (+Z) toward +X.
  // Diagonal lower edge (slant) and a gentle belly so pads shade as formed
  // layers over cloth, never flat slabs or stacked rings.
  const limbPanel = (
    parent: THREE.Group, mat: THREE.Material,
    a0: number, a1: number, y0: number, y1: number,
    r0: number, r1: number, slant = 0, cz = 0, wall = 0.009,
  ): void => {
    const pt = (o: number) => (u: number, v: number): THREE.Vector3 => {
      const a = lerp(a0, a1, u);
      const r = lerp(r0, r1, v) + Math.sin(v * Math.PI) * 0.003 + o;
      return V3(Math.sin(a) * r, lerp(y0, y1, v) + (u - 0.5) * slant, Math.cos(a) * r + cz);
    };
    parent.add(shellPatch(mat, 12, 7, pt(0), pt(-wall)));
  };

  // ================= arms: shoulder (1.44 m) → elbow → wrist → glove =================
  // Adult sleeves (upper arm Ø~12.5 cm in cloth) overlap past the elbow;
  // undersuit bellows show in the joint. Volume from cloth, not muscle.
  const buildArm = (side: -1 | 1): ArmRig => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.19, 0.352, 0); // deltoid centre on the trapezius slope
    chest.add(shoulder);
    // Anatomical sleeve (rebuild 29): deltoid fuller out, inner arm
    // flat against the torso, biceps forward, triceps/olecranon back,
    // centreline bowing out then in — a clothed arm, not a tube.
    shoulder.add(loft(jacket, [
      { y: 0.055, rx: 0.044, rz: 0.058, cx: -side * 0.018, front: 0.96, back: 1.02, inner: 0.82, outer: 1.02 },
      { y: -0.01, rx: 0.07, rz: 0.074, cx: side * 0.004, cz: 0.002, front: 1.02, back: 0.96, inner: 0.84, outer: 1.06 },
      { y: -0.075, rx: 0.064, rz: 0.07, cx: side * 0.009, cz: 0.01, front: 1.08, back: 0.92, inner: 0.88, outer: 1.03 },
      { y: -0.145, rx: 0.055, rz: 0.059, cx: side * 0.006, cz: 0.004, front: 1.05, back: 0.94, inner: 0.9, outer: 1.02 },
      { y: -0.21, rx: 0.043, rz: 0.046, cx: -side * 0.001, cz: -0.004, front: 0.94, back: 1.06, inner: 0.92, outer: 1.0 },
      { y: -0.285, rx: 0.039, rz: 0.042, cx: -side * 0.004, cz: -0.006, front: 0.94, back: 1.04, inner: 0.94, outer: 1.0 },
    ], 16, 0.94, side));
    // formed armour pauldron over a cloth margin, following the
    // shoulder slope down-out; a smaller cloth lame below it so the
    // joint articulates instead of reading as one cap (rebuild 30)
    limbPanel(shoulder, plateMat, side * 0.3, side * 1.66, 0.035, -0.072,
      0.056, 0.07, side * 0.044, 0.004, 0.009);
    limbPanel(shoulder, jacketDark, side * 0.36, side * 1.6, -0.062, -0.112,
      0.066, 0.062, side * 0.03, 0.004, 0.006);
    // dark cloth sleeve band below the pauldron: garment layer break
    limbPanel(shoulder, jacketDark, side * 0.25, side * 1.8, -0.122, -0.158,
      0.056, 0.052, side * 0.02, 0.003, 0.005);
    // diagonal sleeve seam + biceps crease: sewn cloth over muscle
    const diagSeam = tube(jacketDark, [
      V3(side * 0.058, -0.09, 0.026), V3(side * 0.02, -0.135, 0.052), V3(-side * 0.03, -0.175, 0.04),
    ], 0.003, 12);
    diagSeam.castShadow = false;
    shoulder.add(diagSeam);
    if (side > 0) {
      const armPatch = roundedBox(accentMat, 0.01, 0.036, 0.028, 0.004);
      armPatch.position.set(0.06, -0.19, 0.006);
      armPatch.rotation.z = -0.07;
      shoulder.add(armPatch);
    }
    const sleeveSeam = tube(jacketDark, [
      V3(side * 0.05, -0.05, -0.016), V3(side * 0.045, -0.16, -0.014), V3(side * 0.038, -0.26, -0.011),
    ], 0.0028, 12);
    sleeveSeam.castShadow = false;
    shoulder.add(sleeveSeam);
    for (const by of [-0.192, -0.258]) {
      const crease = tube(jacketDark, [
        V3(-0.034, by + 0.015, 0.028), V3(0, by, 0.043), V3(0.034, by + 0.012, 0.026),
      ], 0.0048, 12);
      crease.castShadow = false;
      shoulder.add(crease);
    }
    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);
    // Forearm cross-section is triangular in life: brachioradialis
    // peak out/front below a narrow joint, inner face flat, strong
    // taper to a rectangular wrist (rebuild 29).
    elbow.add(loft(jacket, [
      { y: 0.07, rx: 0.036, rz: 0.04, cx: -side * 0.002, cz: -0.006, front: 0.94, back: 1.05, inner: 0.9, outer: 1.02 },
      { y: 0.005, rx: 0.041, rz: 0.045, cz: -0.003, front: 0.95, back: 1.04, inner: 0.92, outer: 1.0 },
      { y: -0.05, rx: 0.057, rz: 0.061, cx: side * 0.003, cz: 0.004, front: 1.04, back: 0.96, inner: 0.88, outer: 1.05 },
      { y: -0.115, rx: 0.049, rz: 0.053, cx: side * 0.001, cz: 0.004, front: 1.02, back: 0.97, inner: 0.9, outer: 1.03 },
      { y: -0.185, rx: 0.036, rz: 0.039, cx: -side * 0.003, cz: 0.007, front: 0.96, back: 1.02, inner: 0.92, outer: 1.0 },
      { y: -0.26, rx: 0.026, rz: 0.029, cx: -side * 0.005, cz: 0.01, front: 0.95, back: 1.02, inner: 0.92, outer: 1.0 },
    ], 16, 0.94, side)); // jacket cloth forearm, dark cuff below: layered garment
    const elbowFiller = mesh(new THREE.SphereGeometry(1, 11, 8), jacketDark, 0, -0.008, -0.004);
    elbowFiller.scale.set(0.032, 0.038, 0.03);
    elbow.add(elbowFiller);
    // undersuit bellows inside the elbow crease
    elbow.add(loft(undersuit, [
      { y: 0.03, rx: 0.034, rz: 0.037, cz: -0.002 },
      { y: 0.005, rx: 0.031, rz: 0.034, cz: 0.0 },
      { y: -0.02, rx: 0.034, rz: 0.037, cz: 0.002 },
      { y: -0.045, rx: 0.031, rz: 0.034, cz: 0.004 },
    ], 18));
    // slim gunmetal outer-forearm guard; the forearm stays cloth first
    limbPanel(elbow, vestDark, side * 0.72, side * 1.5, -0.025, -0.14,
      0.052, 0.05, side * 0.016, 0.002, 0.007);
    // leather elbow pad wrapping the back of the joint, following the taper
    limbPanel(elbow, vestDark, Math.PI - 0.5, Math.PI + 0.5, 0.015, -0.082,
      0.042, 0.049, 0, -0.004, 0.006);
    // two slanted leather straps over the sleeve: kit layering that
    // breaks the forearm silhouette at two heights, never bare tube
    for (const [sy, srx, srz, scz, tilt] of [
      [-0.105, 0.052, 0.054, 0.004, 0.16], [-0.2, 0.04, 0.042, 0.008, -0.12],
    ] as const) {
      const strap = loft(jacketDark, [
        { y: -0.009, rx: srx - 0.002, rz: srz - 0.002, cz: scz, inner: 0.92, outer: 1.02 },
        { y: 0.009, rx: srx - 0.002, rz: srz - 0.002, cz: scz, inner: 0.92, outer: 1.02 },
      ], 14, 0.96, side);
      strap.position.y = sy;
      strap.rotation.z = side * tilt;
      strap.rotation.x = -0.06;
      elbow.add(strap);
    }
    const elbowGroove = tube(rubber, [
      V3(-0.038, -0.014, -0.035), V3(0, -0.021, -0.049), V3(0.038, -0.014, -0.035),
    ], 0.003, 12);
    elbowGroove.castShadow = false;
    elbow.add(elbowGroove);
    if (side < 0) {
      const wristUnit = roundedBox(maskMat, 0.012, 0.07, 0.046, 0.005);
      wristUnit.position.set(-0.04, -0.155, 0.002);
      wristUnit.rotation.z = 0.05;
      elbow.add(wristUnit);
      const wristScreen = roundedBox(screenMat, 0.006, 0.05, 0.034, 0.003);
      wristScreen.position.set(-0.047, -0.155, 0.002);
      wristScreen.rotation.z = 0.05;
      wristScreen.castShadow = false;
      elbow.add(wristScreen);
    }
    // cloth bunching inside the elbow, deepening with real flexion (live)
    const elbowFold = new THREE.Group();
    elbow.add(elbowFold);
    for (let i = 0; i < 3; i++) {
      const fy = -0.006 - i * 0.018;
      const crease = ensureColor(tube(jacketDark, [
        V3(-0.035, fy + 0.01, 0.028), V3(0, fy, 0.046 - i * 0.003), V3(0.035, fy + 0.008, 0.026),
      ], 0.0042 - i * 0.0006, 12));
      crease.castShadow = false;
      elbowFold.add(crease);
    }
    // short glove cuff over the sleeve end, hugging — no gauntlet flare
    elbow.add(loft(gloveMat, [
      { y: -0.2, rx: 0.035, rz: 0.039, cz: 0.006, front: 0.96, back: 1.04, inner: 0.94, outer: 1.0 },
      { y: -0.238, rx: 0.033, rz: 0.037, cz: 0.009, front: 0.96, back: 1.03, inner: 0.94, outer: 1.0 },
      { y: -0.278, rx: 0.031, rz: 0.035, cz: 0.011, front: 0.97, back: 1.02, inner: 0.95, outer: 1.0 },
    ], 14, 0.96, side));
    const wrist = new THREE.Group();
    wrist.position.y = -0.26;
    elbow.add(wrist);
    // slim adult palm, flattened loft tapering and cupping to the knuckles
    wrist.add(loft(gloveDark, [
      { y: 0.025, rx: 0.03, rz: 0.023, front: 1.1, back: 0.9, inner: 1.04, outer: 0.96 },
      { y: -0.025, rx: 0.038, rz: 0.026, cz: 0.001, front: 1.12, back: 0.88, inner: 1.05, outer: 0.96 },
      { y: -0.068, rx: 0.037, rz: 0.024, cz: 0.003, front: 1.08, back: 0.9, inner: 1.02, outer: 0.97 },
      { y: -0.09, rx: 0.033, rz: 0.02, cz: 0.005, front: 1.04, back: 0.92 },
    ], 14, 0.92, side));
    // thenar (thumb) mound: the palm is not a flat paddle
    const thenar = sphere(gloveDark, -side * 0.019, -0.034, 0.011, 0.02, 10, 7);
    thenar.scale.set(0.95, 1.4, 0.72);
    thenar.rotation.z = side * 0.32;
    wrist.add(thenar);
    // thin knuckle guard shell on the back of the hand
    limbPanel(wrist, plateMat, Math.PI - 0.72, Math.PI + 0.72, -0.02, -0.092,
      0.031, 0.028, 0, 0.002, 0.005);
    const fingers: ArmRig['fingers'] = [];
    // three-segment fingers on real knuckle pivots, staggered human lengths
    const fingerSpec = [
      { len: [0.03, 0.021, 0.016], r: 0.0122, rest: 0.55 },
      { len: [0.032, 0.023, 0.017], r: 0.0126, rest: 0.62 },
      { len: [0.031, 0.022, 0.016], r: 0.0122, rest: 0.7 },
      { len: [0.024, 0.017, 0.014], r: 0.0112, rest: 0.85 },
    ];
    const knuckleY = [-0.086, -0.091, -0.089, -0.081];
    fingerSpec.forEach((spec, i) => {
      const fx = -0.027 + i * 0.018;
      let parent: THREE.Object3D = wrist;
      let py = knuckleY[i];
      spec.len.forEach((segLen, j) => {
        const joint = new THREE.Group();
        joint.position.set(j === 0 ? fx : 0, py, j === 0 ? 0.004 - Math.abs(i - 1.5) * 0.002 : 0);
        joint.rotation.z = j === 0 ? (i - 1.5) * 0.05 : 0;
        joint.rotation.y = j === 0 ? -(i - 1.5) * 0.03 : 0;
        parent.add(joint);
        const r = spec.r * (1 - j * 0.14);
        // tapered segment with a knuckle bulge at its head, fingertip
        // narrowing — a jointed finger, not a sausage (rebuild 29)
        const seg = deform(
          ensureColor(capsule(gloveMat, 0, -segLen / 2, 0, r, Math.max(0.009, segLen - r * 0.1))),
          (p) => {
            const t = clamp((segLen / 2 - p.y) / (segLen + r), 0, 1);
            const k = 1.05 - 0.33 * t + Math.exp(-((t - 0.12) ** 2) / 0.01) * 0.07;
            p.x *= k;
            p.z *= k;
          },
        );
        seg.scale.set(0.9, 1, 1.05);
        joint.add(seg);
        const baseX = spec.rest * (j === 0 ? 0.55 : j === 1 ? 0.8 : 0.65);
        fingers.push({ node: joint, baseX, k: j === 0 ? 0.5 : j === 1 ? 0.72 : 0.55, lag: i * 0.09 + j * 0.14 });
        parent = joint;
        py = -segLen;
      });
    });
    // opposed thumb, two segments angled across the palm side
    const thumbBase = new THREE.Group();
    thumbBase.position.set(-side * 0.035, -0.032, 0.01);
    thumbBase.rotation.set(0.22, -side * 0.42, side * 0.54);
    wrist.add(thumbBase);
    const thumbSeg = deform(
      ensureColor(capsule(gloveMat, 0, -0.02, 0, 0.0118, 0.026)),
      (p) => { const k = 1.04 - 0.22 * clamp((0.02 - p.y) / 0.05, 0, 1); p.x *= k; p.z *= k; },
    );
    thumbSeg.scale.set(0.94, 1, 1.05);
    thumbBase.add(thumbSeg);
    const thumbJoint = new THREE.Group();
    thumbJoint.position.y = -0.042;
    thumbBase.add(thumbJoint);
    thumbJoint.add(deform(
      ensureColor(capsule(gloveMat, 0, -0.016, 0, 0.0104, 0.022)),
      (p) => { const k = 1.02 - 0.3 * clamp((0.016 - p.y) / 0.042, 0, 1); p.x *= k; p.z *= k; },
    ));
    fingers.push(
      { node: thumbBase, baseX: 0.18, k: 0.22, lag: 0.05 },
      { node: thumbJoint, baseX: 0.22, k: 0.5, lag: 0.18 },
    );
    const wristStrap = tube(gloveDark, [
      V3(-0.034, 0.01, 0.014), V3(0, 0.005, 0.024), V3(0.034, 0.01, 0.012),
    ], 0.0042, 12);
    wristStrap.castShadow = false;
    wrist.add(wristStrap);
    return { shoulder, elbow, wrist, fold: elbowFold, fingers };
  };
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // ================= legs: hip (0.97 m) → knee (0.52 m) → ankle (0.11 m) =================
  // Trouser lofts overlap past the knee; armour is small accents only and
  // the leg reads as a garment over an adult leg, never an olive tube.
  const buildLeg = (side: -1 | 1): LegRig => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.077, 0, 0); // feet under hip bones, thighs inside pelvis line
    pelvis.add(hip);
    hip.add(loft(trousers, [
      { y: 0.04, rx: 0.07, rz: 0.084, cx: side * 0.001, cz: -0.002, front: 0.98, back: 1.04, inner: 0.86, outer: 1.04 },
      { y: -0.04, rx: 0.082, rz: 0.094, cz: 0.002, front: 1.02, back: 1.02, inner: 0.88, outer: 1.05 },
      { y: -0.13, rx: 0.08, rz: 0.092, cz: 0.008, front: 1.08, back: 0.94, inner: 0.9, outer: 1.03 }, // quad fwd
      { y: -0.22, rx: 0.069, rz: 0.078, cx: -side * 0.003, cz: 0.004, front: 1.05, back: 0.96, inner: 0.92, outer: 1.01 },
      { y: -0.31, rx: 0.056, rz: 0.063, cx: -side * 0.005, cz: 0.001, front: 1.02, back: 0.98, inner: 0.94, outer: 1.0 },
      { y: -0.39, rx: 0.047, rz: 0.053, cx: -side * 0.007, cz: -0.001, front: 0.96, back: 1.04, inner: 0.95, outer: 1.0 },
      { y: -0.52, rx: 0.042, rz: 0.047, cx: -side * 0.008, cz: -0.003, front: 0.96, back: 1.03 },
    ], 16, 0.95, side));
    // soft outer-front cloth panel on both thighs, trouser at every margin
    limbPanel(hip, trousersDark, side * 0.2, side * 0.66, -0.06, -0.2,
      0.082, 0.07, side * 0.018, 0.006);
    if (side > 0) {
      // small player-colour tab on the right thigh panel
      const thighTab = roundedBox(accentMat, 0.012, 0.045, 0.03, 0.004);
      thighTab.position.set(0.068, -0.13, 0.036);
      thighTab.rotation.set(0, 0.5, -0.06);
      hip.add(thighTab);
    } else {
      // the one cargo pocket in the kit, low-profile on the outer thigh
      const cargo = roundedBox(trousersDark, 0.024, 0.1, 0.082, 0.012);
      cargo.position.set(-0.058, -0.2, 0.002);
      hip.add(cargo);
      const cargoFlap = roundedBox(packDark, 0.027, 0.03, 0.086, 0.011);
      cargoFlap.position.set(-0.06, -0.136, 0.002);
      hip.add(cargoFlap);
    }
    // diagonal cloth wrinkles across the front/inner thigh
    for (const pts of [
      [V3(-side * 0.046, -0.185, 0.068), V3(-side * 0.008, -0.205, 0.08), V3(side * 0.04, -0.23, 0.064)],
    ]) {
      const wrinkle = tube(trousersDark, pts, 0.0026, 12);
      wrinkle.castShadow = false;
      hip.add(wrinkle);
    }
    for (const [fy, fr] of [[-0.19, 0.081], [-0.29, 0.067]] as const) {
      const fold = tube(trousersDark, [
        V3(-side * fr * 0.55, fy + 0.024, fr * 0.82),
        V3(-side * fr * 0.92, fy, fr * 0.35),
        V3(-side * fr * 0.98, fy - 0.02, -fr * 0.3),
      ], 0.004, 12);
      fold.castShadow = false;
      hip.add(fold);
    }
    const crease = tube(trousersDark, [
      V3(0, -0.05, 0.09), V3(0, -0.19, 0.081), V3(0, -0.33, 0.058),
    ], 0.0022, 12);
    crease.castShadow = false;
    hip.add(crease);
    const legSeam = tube(trousersDark, [
      V3(side * 0.075, -0.02, -0.018), V3(side * 0.065, -0.2, -0.016), V3(side * 0.044, -0.4, -0.012),
    ], 0.0028, 12);
    legSeam.castShadow = false;
    hip.add(legSeam);
    // front hip creases deepening with flexion/crouch (live, not merged)
    const hipFold = new THREE.Group();
    hip.add(hipFold);
    for (let i = 0; i < 2; i++) {
      const fy = 0.008 - i * 0.023;
      const fold = ensureColor(tube(trousersDark, [
        V3(-0.062, fy + 0.012, 0.054), V3(0, fy, 0.089 - i * 0.005), V3(0.062, fy + 0.01, 0.052),
      ], 0.0038 - i * 0.0006, 12));
      fold.castShadow = false;
      hipFold.add(fold);
    }
    const knee = new THREE.Group();
    knee.position.y = -0.45;
    hip.add(knee);
    knee.add(loft(trousers, [
      { y: 0.14, rx: 0.04, rz: 0.044, cx: -side * 0.004, cz: -0.003, front: 0.98, back: 1.02 },
      { y: 0.02, rx: 0.046, rz: 0.051, cx: -side * 0.005, cz: -0.004, front: 1.02, back: 0.96 }, // knee narrow
      { y: -0.055, rx: 0.065, rz: 0.077, cx: -side * 0.005, cz: -0.018, front: 0.8, back: 1.14, inner: 0.94, outer: 1.04 },
      { y: -0.13, rx: 0.06, rz: 0.071, cx: -side * 0.005, cz: -0.017, front: 0.82, back: 1.12, inner: 0.95, outer: 1.03 },
      { y: -0.21, rx: 0.044, rz: 0.051, cx: -side * 0.006, cz: -0.01, front: 0.86, back: 1.08 },
      { y: -0.29, rx: 0.032, rz: 0.037, cx: -side * 0.006, cz: -0.006, front: 0.9, back: 1.04 }, // Achilles
      { y: -0.35, rx: 0.027, rz: 0.032, cx: -side * 0.006, cz: -0.003, front: 0.92, back: 1.02 },
      { y: -0.41, rx: 0.026, rz: 0.03, cx: -side * 0.006, front: 0.94, back: 1.0 },
    ], 16, 0.95, side)); // calf heads behind a flat shin, never a centred tube
    const kneeFiller = mesh(new THREE.SphereGeometry(1, 11, 8), trousersDark, 0, -0.012, -0.01);
    kneeFiller.scale.set(0.041, 0.043, 0.032);
    knee.add(kneeFiller);
    // undersuit bellows behind the knee joint
    knee.add(loft(undersuit, [
      { y: 0.035, rx: 0.044, rz: 0.048, cz: -0.006 },
      { y: 0.008, rx: 0.04, rz: 0.044, cz: -0.006 },
      { y: -0.02, rx: 0.044, rz: 0.048, cz: -0.007 },
      { y: -0.048, rx: 0.04, rz: 0.045, cz: -0.008 },
    ], 18));
    // knee: cloth pad wrapping the joint + one small centre plate
    limbPanel(knee, gloveMat, -0.42, 0.42, 0.055, -0.115, 0.056, 0.05,
      side * 0.014, 0.0, 0.007);
    limbPanel(knee, plateMat, -0.22, 0.22, 0.01, -0.08, 0.059, 0.055,
      side * 0.007, 0.0, 0.007);
    const kneeGroove = tube(rubber, [
      V3(-0.043, -0.022, 0.04), V3(0, -0.028, 0.055), V3(0.043, -0.022, 0.04),
    ], 0.003, 12);
    kneeGroove.castShadow = false;
    knee.add(kneeGroove);
    // gunmetal shin armour over the trouser leg, cloth showing at margins
    limbPanel(knee, plateMat, -0.37, 0.37, -0.1, -0.275, 0.052, 0.042,
      side * 0.012, -0.006, 0.007); // narrower shin guard on the flat shin
    for (const pts of [
      [V3(-side * 0.036, -0.19, 0.032), V3(-side * 0.007, -0.21, 0.042), V3(side * 0.03, -0.235, 0.03)],
    ]) {
      const wrinkle = tube(trousersDark, pts, 0.0024, 12);
      wrinkle.castShadow = false;
      knee.add(wrinkle);
    }
    // cloth bunching behind the knee, scaling with flexion (live)
    const kneeFold = new THREE.Group();
    knee.add(kneeFold);
    for (let i = 0; i < 3; i++) {
      const fy = -0.008 - i * 0.021;
      const fold = ensureColor(tube(trousersDark, [
        V3(-0.041, fy + 0.01, -0.037), V3(0, fy, -0.057 + i * 0.003), V3(0.041, fy + 0.009, -0.035),
      ], 0.0044 - i * 0.0006, 12));
      fold.castShadow = false;
      kneeFold.add(fold);
    }
    // trouser cuff bunched over the boot shaft, dust-darkened
    knee.add(loft(trousersDark, [
      { y: -0.325, rx: 0.04, rz: 0.044, cx: -side * 0.006, cz: -0.003, front: 0.94, back: 1.03 },
      { y: -0.358, rx: 0.046, rz: 0.05, cx: -side * 0.006, cz: -0.003, front: 0.94, back: 1.03 },
      { y: -0.386, rx: 0.042, rz: 0.046, cx: -side * 0.006, cz: -0.003, front: 0.95, back: 1.02 },
      { y: -0.414, rx: 0.044, rz: 0.048, cx: -side * 0.006, cz: -0.003, front: 0.95, back: 1.02 },
    ], 14, 0.97, side));
    const ankle = new THREE.Group();
    ankle.position.y = -0.41; // sole meets the floor at idle
    knee.add(ankle);
    ankle.add(loft(bootMat, [
      { y: -0.05, rx: 0.042, rz: 0.048, cz: -0.004, front: 0.94, back: 1.04, inner: 0.95, outer: 1.02 },
      { y: 0.03, rx: 0.044, rz: 0.051, cz: -0.005, front: 0.94, back: 1.04, inner: 0.95, outer: 1.02 },
      { y: 0.09, rx: 0.043, rz: 0.05, cz: -0.005, front: 0.95, back: 1.03, inner: 0.96, outer: 1.01 },
      { y: 0.145, rx: 0.041, rz: 0.048, cz: -0.005, front: 0.96, back: 1.02 },
    ], 14, 0.97, side));
    // boot shaft strap + buckle: footwear hardware, not a sock tube
    ankle.add(loft(gloveDark, [
      { y: 0.078, rx: 0.045, rz: 0.052, cz: -0.005, front: 0.95, back: 1.03 },
      { y: 0.098, rx: 0.045, rz: 0.052, cz: -0.005, front: 0.95, back: 1.03 },
    ], 14, 0.97, side));
    // boot upper from a shoe profile: heel, instep slope, rounded toe
    ankle.add(shoePart(bootMat, [
      [-0.076, -0.072], [-0.08, -0.02], [-0.068, 0.014], [-0.024, 0.026],
      [0.024, 0.01], [0.064, -0.028], [0.1, -0.052], [0.122, -0.068],
      [0.118, -0.08], [0.056, -0.082], [-0.024, -0.082], [-0.072, -0.08],
    ], 0.093, 0.013)); // ~25 cm adult boot
    const toeCap = mesh(new THREE.SphereGeometry(1, 12, 9), rubber, 0, -0.07, 0.1);
    toeCap.scale.set(0.042, 0.02, 0.04);
    ankle.add(toeCap);
    const tongue = roundedBox(bootMat, 0.045, 0.105, 0.016, 0.007);
    tongue.position.set(0, 0.04, 0.039);
    tongue.rotation.x = -0.32;
    ankle.add(tongue);
    for (let i = 0; i < 3; i++) {
      const y0 = 0.028 - i * 0.026;
      const z0 = 0.048 + i * 0.027;
      for (const d of [-1, 1] as const) {
        const lace = tube(gloveDark, [
          V3(d * 0.024, y0, z0 - 0.009), V3(0, y0 - 0.005, z0 + 0.003),
          V3(-d * 0.024, y0 - 0.012, z0 + 0.011),
        ], 0.003, 10);
        lace.castShadow = false;
        ankle.add(lace);
      }
    }
    // sole with heel block; bottom incl. bevel sits at ankle-local -0.10
    ankle.add(shoePart(rubber, [
      [-0.08, -0.072], [-0.082, -0.086], [-0.052, -0.088], [0.074, -0.088],
      [0.122, -0.084], [0.134, -0.075], [0.128, -0.064], [0.066, -0.062],
      [-0.024, -0.064], [-0.074, -0.067],
    ], 0.099, 0.01));
    // heel welt seam: stitched leather over the sole, not moulded plastic
    const welt = tube(gloveDark, [
      V3(-0.038, -0.06, -0.052), V3(0, -0.064, -0.08), V3(0.038, -0.06, -0.052),
    ], 0.0035, 12);
    welt.castShadow = false;
    ankle.add(welt);
    const bootBuckle = roundedBox(plateMat, 0.011, 0.02, 0.025, 0.004);
    bootBuckle.position.set(side * 0.045, 0.102, -0.004);
    ankle.add(bootBuckle);
    const pullLoop = torus(orangeMat, 0, 0.138, -0.045, 0.013, 0.0036);
    pullLoop.rotation.x = 0.35;
    ankle.add(pullLoop);
    return { hip, knee, ankle, kneeFold, hipFold };
  };
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // ================= avatar badge sprite above the helmet =================
  let sprite: THREE.Sprite | null = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    if (ctx) {
      const glyph = (avatar || '⬟').trim() || '⬟';
      const r = 52;
      ctx.beginPath();
      ctx.moveTo(28 + r, 28);
      ctx.lineTo(228 - r, 28);
      ctx.arcTo(228, 28, 228, 28 + r, r);
      ctx.lineTo(228, 228 - r);
      ctx.arcTo(228, 228, 228 - r, 228, r);
      ctx.lineTo(28 + r, 228);
      ctx.arcTo(28, 228, 28, 228 - r, r);
      ctx.lineTo(28, 28 + r);
      ctx.arcTo(28, 28, 28 + r, 28, r);
      ctx.closePath();
      ctx.fillStyle = 'rgba(11,17,21,0.78)';
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = `#${accent.getHexString()}`;
      ctx.stroke();
      ctx.font = `700 ${glyph.length > 2 ? 82 : 112}px Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#eef3f5';
      ctx.fillText(glyph, 128, 134);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, transparent: true, opacity: 0.45, depthTest: false,
      }));
      sprite.scale.set(0.065, 0.065, 1);
      sprite.position.y = 1.91;
      sprite.renderOrder = 10;
      group.add(sprite);
    }
  }

  // ================= animation =================
  // Blended pose weights; interact is an upper-body overlay so it can play
  // while walking/crouching. Phase advances by dt (derived from t), so stride
  // stays locked to speed. Arms hang close with a resting elbow bend and
  // palms toward the thighs; feet roll heel→toe; pack and strap tail lag.
  const w = { idle: 1, walk: 0, run: 0, crouch: 0, turn: 0, interact: 0 };
  let phase = 0;
  let lastT: number | null = null;
  let interactHold = 0;

  const update = (t: number, anim: string, speed: number): void => {
    const dt = lastT === null ? 1 / 60 : clamp(t - lastT, 0, 0.05);
    lastT = t;
    const a = (anim || 'idle').toLowerCase();
    const mag = Math.abs(speed || 0);
    let base: keyof typeof w = 'idle';
    if (a.includes('crouch')) base = 'crouch';
    else if (a.includes('run') || a.includes('sprint')) base = 'run';
    else if (a.includes('walk')) base = 'walk';
    else if (a.includes('turn')) base = 'turn';
    else if (speed < 0 && !a.includes('interact') && !a.includes('use')) base = 'turn';
    if (a.includes('interact') || a.includes('use')) interactHold = 0.8;
    if (interactHold > 0) interactHold = Math.max(0, interactHold - dt);
    const kBase = 1 - Math.exp(-dt * 7.5);
    for (const key of ['idle', 'walk', 'run', 'crouch', 'turn'] as const) {
      w[key] = lerp(w[key], key === base ? 1 : 0, kBase);
    }
    w.interact = lerp(
      w.interact, interactHold > 0 ? 1 : 0,
      1 - Math.exp(-dt * (interactHold > 0 ? 11 : 4.5)),
    );

    // speed: 0/1 = coordinator default, <=1.6 = multiplier, >1.6 = m/s
    const ref = base === 'run' ? 4.2 : 2.3;
    const speedScale = mag === 0 ? 1
      : mag > 1.6 ? clamp(mag / ref, 0.65, 1.4)
        : clamp(mag, 0.55, 1.5);
    const ampScale = clamp(speedScale, 0.8, 1.15);
    const backward = speed < 0 && (base === 'walk' || base === 'run');
    const crouchMoving = base === 'crouch' && (mag > 1.6 || a.includes('walk'));
    const freq = (w.walk * 5.8 + w.run * 9.2 + w.turn * 6.0
      + (crouchMoving ? w.crouch * 5.0 : 0)) * speedScale;
    phase += dt * freq * (backward ? -1 : 1);
    const s = Math.sin(phase);
    const breath = Math.sin(t * 1.45);
    const turnDir = speed < 0 ? -1 : 1;
    const loco = w.walk + w.run;

    // ---- legs: counter-swing, knee flexes through swing, foot rolls.
    // Crouch is a staggered deep squat solved so both feet stay near floor.
    const swing = (w.walk * 0.4 + w.run * 0.66) * ampScale + w.turn * 0.14
      + (crouchMoving ? w.crouch * 0.2 : 0);
    const kneeAmp = (w.walk * 0.62 + w.run * 1.0) * ampScale + w.turn * 0.4
      + (crouchMoving ? w.crouch * 0.6 : 0);
    const shift = (0.02 + Math.sin(t * 0.42) * 0.013) * w.idle; // weight over left leg
    const poseLeg = (
      leg: LegRig, side: -1 | 1, ph: number,
      crouchHip: number, crouchKnee: number, idleKnee: number,
      idleHip = 0, idleOut = 0,
    ): void => {
      const hipX = -Math.sin(ph) * swing + w.crouch * crouchHip
        - w.idle * idleKnee * 0.35 + w.idle * idleHip;
      const kneeX = 0.03 + kneeAmp * Math.pow(Math.max(0, Math.cos(ph + 0.25)), 1.35)
        + w.crouch * crouchKnee + w.idle * idleKnee;
      const heel = Math.max(0, Math.sin(ph)) * (w.walk * 0.15 + w.run * 0.09);
      const toeOff = Math.max(0, -Math.sin(ph)) * (w.walk * 0.22 + w.run * 0.42);
      const ankleWalk = clamp(-(hipX + kneeX) * 0.5 - heel + toeOff, -0.7, 0.85);
      const ankleCrouch = -(crouchHip + crouchKnee) * 0.85;
      leg.hip.rotation.x = hipX;
      leg.knee.rotation.x = kneeX;
      leg.ankle.rotation.x = lerp(ankleWalk, ankleCrouch, w.crouch);
      leg.hip.rotation.z = side * (0.01 + w.crouch * 0.085 + w.turn * 0.035 + w.idle * idleOut)
        + shift / 0.9;
      leg.hip.rotation.y = side * 0.035 + Math.sin(ph) * 0.045 * loco;
      leg.ankle.rotation.z = Math.sin(ph + 0.4) * 0.03 * loco;
      leg.ankle.rotation.y = side * (0.06 - w.run * 0.035
        + (side > 0 ? 0.06 * w.idle : 0.01 * w.idle)); // relaxed foot turns out
      const kneeFlex = clamp(kneeX, 0, 1.7);
      leg.kneeFold.scale.set(1, 0.72 + kneeFlex * 0.42, 0.6 + kneeFlex * 0.58);
      const hipFlex = clamp(-hipX + w.crouch * 0.5, 0, 1.4);
      leg.hipFold.scale.set(1, 0.7 + hipFlex * 0.45, 0.62 + hipFlex * 0.55);
    };
    // subtle contrapposto: left leg bearing weight, right knee soft
    poseLeg(legL, -1, phase, -1.02, 1.58, 0.035, -0.05, 0.01);
    poseLeg(legR, 1, phase + Math.PI, -0.72, 1.62, 0.26, 0.11, 0.036);

    // ---- arms: hang close, counter-swing, elbow pump on run
    const armSwing = (w.walk * 0.38 + w.run * 0.56) * ampScale + w.turn * 0.18
      + (crouchMoving ? w.crouch * 0.14 : 0);
    const elbowBase = -(0.27 + w.idle * 0.26 + w.walk * 0.2 + w.run * 0.74 + w.crouch * 0.34 + w.turn * 0.18);
    const armOut = 0.08 + w.idle * 0.085 + w.crouch * 0.12 + w.turn * 0.1 - w.run * 0.025;
    const poseArm = (arm: ArmRig, side: -1 | 1, ph: number): void => {
      arm.shoulder.rotation.x = (Math.sin(ph) + 0.08 * Math.sin(ph * 2 - 0.6))
        * armSwing * (side < 0 ? 0.94 : 1.05)
        + Math.sin(t * 1.45 + side * 1.7) * 0.013 * w.idle
        - w.crouch * (side < 0 ? 0.66 : 0.5) + (side < 0 ? -0.17 : 0.07) * w.idle;
      arm.shoulder.rotation.z = side * (armOut + (side > 0 ? 0.028 : -0.012) * w.idle
        + Math.sin(t * 0.9 + side) * 0.007 * w.idle);
      arm.shoulder.rotation.y = -side * 0.05 - Math.sin(ph) * (w.walk * 0.1 + w.run * 0.2) - side * w.run * 0.06;
      arm.elbow.rotation.x = elbowBase
        - Math.pow(Math.max(0, -Math.sin(ph - 0.35)), 1.3) * (0.1 + w.run * 0.2)
        + Math.sin(t * 1.1 + side) * 0.017 * w.idle
        - (side < 0 ? 0.34 : 0.1) * w.idle - w.crouch * (side < 0 ? 0.22 : 0.12);
      arm.elbow.rotation.z = -side * (0.1 + w.idle * 0.06); // carrying angle: forearm in
      arm.wrist.rotation.set(
        -0.1 - w.run * 0.16 + Math.sin(ph - 0.9) * (w.walk * 0.09 + w.run * 0.14)
          + Math.sin(t * 1.1 + side * 2) * 0.026 * w.idle,
        side * (0.48 - w.run * 0.26), side * 0.05 + Math.sin(ph - 0.6) * 0.045 * loco,
      );
      const curl = w.idle * 0.22 + w.walk * 0.3 + w.run * 0.85 + w.crouch * 0.36
        + (side > 0 ? w.interact * (0.8 + 0.18 * Math.sin(t * 5.2)) : w.interact * 0.28)
        + Math.sin(t * 0.8 + side * 2.1) * 0.032 * w.idle;
      for (const f of arm.fingers) {
        f.node.rotation.x = f.baseX + curl * f.k + Math.sin(ph - 0.7 - f.lag) * 0.065 * loco;
      }
    };
    poseArm(armL, -1, phase);
    poseArm(armR, 1, phase + Math.PI);
    // interact overlay: right arm reaches forward and works, head watches
    const iw = w.interact;
    if (iw > 0.001) {
      armR.shoulder.rotation.x = lerp(
        armR.shoulder.rotation.x, -0.98 + Math.sin(t * 2.6) * 0.05, iw,
      );
      armR.shoulder.rotation.z = lerp(armR.shoulder.rotation.z, 0.06 + Math.cos(t * 2.6) * 0.03, iw);
      armR.shoulder.rotation.y = lerp(armR.shoulder.rotation.y, -0.1, iw);
      armR.elbow.rotation.x = lerp(armR.elbow.rotation.x, -0.48 + Math.cos(t * 2.6) * 0.085, iw);
      armR.wrist.rotation.x = lerp(armR.wrist.rotation.x, -0.28 + Math.sin(t * 2.6 - 0.8) * 0.11, iw);
      armR.wrist.rotation.y = lerp(armR.wrist.rotation.y, 0.04, iw);
      armR.wrist.rotation.z = lerp(armR.wrist.rotation.z, Math.sin(t * 2.6) * 0.13, iw);
      armL.shoulder.rotation.x = lerp(armL.shoulder.rotation.x, -0.52, iw * 0.75);
      armL.elbow.rotation.x = lerp(armL.elbow.rotation.x, -0.95, iw * 0.75);
      armL.wrist.rotation.x = lerp(armL.wrist.rotation.x, -0.35, iw * 0.75);
    }
    for (const arm of [armL, armR]) {
      const flex = clamp(-arm.elbow.rotation.x, 0, 1.7);
      arm.fold.scale.set(1, 0.7 + flex * 0.4, 0.58 + flex * 0.62);
    }

    // ---- body: bob, crouch drop, lean, counter-rotation, breathing
    const bobAmp = w.walk * 0.013 + w.run * 0.034 + w.turn * 0.011
      + (crouchMoving ? w.crouch * 0.01 : 0);
    body.position.y = bobAmp * (0.5 - 0.5 * Math.cos(phase * 2))
      + w.run * 0.014 * Math.pow(Math.max(0, Math.cos(phase)), 2)
      - w.walk * 0.011 - w.run * 0.013 - w.crouch * 0.252 - w.idle * 0.003 - w.turn * 0.012;
    body.rotation.z = s * (w.walk * 0.024 + w.run * 0.04) + Math.sin(t * 0.42) * 0.006 * w.idle;
    body.rotation.y = Math.sin(phase) * 0.11 * w.turn * turnDir;
    const lean = w.walk * 0.05 + w.run * 0.145 + w.crouch * 0.34 - (backward ? 0.035 : 0);
    chest.rotation.x = lean + breath * 0.012 * w.idle + 0.024 * w.idle;
    chest.rotation.y = s * (w.walk * 0.07 + w.run * 0.1 + w.crouch * 0.035) + iw * 0.065 + 0.04 * w.idle;
    chest.rotation.z = -s * (w.walk * 0.026 + w.run * 0.04) - 0.038 * w.idle;
    chest.position.x = shift * 0.6 + iw * 0.01;
    chest.position.y = 1.084 + breath * 0.003 * w.idle;
    chest.position.z = -w.crouch * 0.01;
    pelvis.rotation.y = -s * (w.walk * 0.058 + w.run * 0.082);
    pelvis.rotation.z = s * (w.walk * 0.042 + w.run * 0.056)
      + (0.05 + Math.sin(t * 0.42) * 0.014) * w.idle;
    pelvis.rotation.x = w.crouch * 0.14 + 0.033 * w.idle;
    pelvis.position.x = shift + s * 0.013 * loco;
    body.position.x = -s * 0.006 * loco;
    pelvis.position.y = 0.974 + breath * 0.002 * w.idle;
    pelvis.position.z = -w.crouch * 0.034;
    const swell = 1 + breath * 0.013 * (w.idle + 0.3 * loco);
    torso.scale.set(swell, 1, 1 + breath * 0.022 * (w.idle + 0.3 * loco));
    armL.shoulder.position.y = 0.352 + breath * 0.0035 * w.idle - 0.009 * w.idle
      + Math.sin(phase) * 0.008 * loco;
    armR.shoulder.position.y = 0.352 + breath * 0.0035 * w.idle + 0.005 * w.idle
      - Math.sin(phase) * 0.008 * loco;
    strapTail.rotation.x = Math.sin(phase * 2 - 1.1) * (w.walk * 0.13 + w.run * 0.28)
      + Math.sin(t * 1.3) * 0.028 * w.idle - w.crouch * 0.18;
    strapTail.rotation.z = -s * (w.walk * 0.09 + w.run * 0.18) + Math.sin(t * 0.9) * 0.022 * w.idle;
    carabinerPivot.rotation.x = Math.sin(phase * 2 - 0.9) * (w.walk * 0.15 + w.run * 0.32)
      + Math.sin(t * 1.05) * 0.038 * w.idle;
    carabinerPivot.rotation.z = -s * (w.walk * 0.11 + w.run * 0.22);
    visorUniforms.uTime.value = t;
    pack.rotation.x = Math.sin(phase * 2 - 0.7) * (w.walk * 0.011 + w.run * 0.027)
      + breath * 0.0035 * w.idle;
    pack.rotation.z = -s * (w.walk * 0.009 + w.run * 0.02);
    pack.position.y = Math.cos(phase * 2 - 0.5) * (w.walk * 0.0035 + w.run * 0.009);
    head.rotation.y = -chest.rotation.y * 0.55
      + (Math.sin(t * 0.36) + Math.sin(t * 0.19) * 0.5) * 0.07 * w.idle - 0.04 * w.idle
      + w.turn * 0.32 * turnDir + iw * 0.12;
    head.rotation.x = clamp(
      -lean * 0.55 + iw * 0.16 + Math.sin(t * 0.72) * 0.018 * w.idle, -0.3, 0.4,
    );
    head.rotation.z = -body.rotation.z * 0.5 + 0.042 * w.idle + Math.sin(t * 0.5) * 0.012 * w.idle;
    if (sprite) sprite.position.y = 1.91 - w.crouch * 0.2 + body.position.y * 0.5;
  };

  const setFlashlight = (on: boolean): void => {
    beam.intensity = on ? 55 : 0;
    beamCone.visible = on;
    lensMat.emissiveIntensity = on ? 3.2 : 0.08;
  };

  // ---- draw-call merge: static meshes sharing a rig node + material become
  // one merged mesh. Live parts stay separate: finger segments, cloth folds,
  // the breathing torso loft and the flashlight cone.
  const mergeStatic = (node: THREE.Group, keep: Set<THREE.Object3D>): void => {
    const buckets = new Map<string, {
      mat: THREE.Material; cast: boolean; recv: boolean; order: number;
      pos: number[]; nor: number[]; uv: number[]; col: number[];
    }>();
    for (const child of [...node.children]) {
      if (!(child instanceof THREE.Mesh) || keep.has(child)) continue;
      const mat = child.material as THREE.Material;
      const key = `${mat.uuid}|${child.renderOrder}`;
      let b = buckets.get(key);
      if (!b) {
        b = { mat, cast: false, recv: false, order: child.renderOrder, pos: [], nor: [], uv: [], col: [] };
        buckets.set(key, b);
      }
      b.cast = b.cast || child.castShadow;
      b.recv = b.recv || child.receiveShadow;
      child.updateMatrix();
      const src = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      src.applyMatrix4(child.matrix);
      const pa = src.getAttribute('position');
      const na = src.getAttribute('normal');
      const ua = src.getAttribute('uv');
      const ca = src.getAttribute('color');
      for (let i = 0; i < pa.count; i++) {
        b.pos.push(pa.getX(i), pa.getY(i), pa.getZ(i));
        b.nor.push(na ? na.getX(i) : 0, na ? na.getY(i) : 1, na ? na.getZ(i) : 0);
        b.uv.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0);
        b.col.push(ca ? ca.getX(i) : 1, ca ? ca.getY(i) : 1, ca ? ca.getZ(i) : 1);
      }
      src.dispose();
      node.remove(child);
    }
    for (const b of buckets.values()) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      geo.computeBoundingSphere();
      const merged = new THREE.Mesh(geo, b.mat);
      merged.castShadow = b.cast;
      merged.receiveShadow = b.recv;
      merged.renderOrder = b.order;
      node.add(merged);
    }
  };
  const none = new Set<THREE.Object3D>();
  mergeStatic(pelvis, none);
  mergeStatic(carabinerPivot, none);
  mergeStatic(chest, new Set<THREE.Object3D>([torso]));
  mergeStatic(pack, none);
  mergeStatic(strapTail, none);
  mergeStatic(head, new Set<THREE.Object3D>([beamCone]));
  for (const arm of [armL, armR]) {
    mergeStatic(arm.shoulder, none);
    mergeStatic(arm.elbow, none);
    mergeStatic(arm.fold, none);
    mergeStatic(arm.wrist, none); // finger joint groups are skipped by mergeStatic
  }
  for (const leg of [legL, legR]) {
    mergeStatic(leg.hip, none);
    mergeStatic(leg.knee, none);
    mergeStatic(leg.kneeFold, none);
    mergeStatic(leg.hipFold, none);
    mergeStatic(leg.ankle, none);
  }
  group.traverse((o) => {
    if (low && o instanceof THREE.Mesh) {
      o.castShadow = false;
      // Hide sub-3.5cm detail (seams/studs/creases) on Low: they are
      // invisible at gameplay range but each merged bucket still draws.
      o.geometry.computeBoundingSphere();
      const r = (o.geometry.boundingSphere?.radius || 0)
        * Math.max(o.scale.x, o.scale.y, o.scale.z);
      if (r < 0.035) o.visible = false;
    }
    if (o instanceof THREE.Mesh && o.castShadow) {
      o.geometry.computeBoundingSphere();
      const r = (o.geometry.boundingSphere?.radius || 0)
        * Math.max(o.scale.x, o.scale.y, o.scale.z);
      if (r < 0.13) o.castShadow = false;
    }
  });
  update(0, 'idle', 0);
  return { group, update, setFlashlight };
}
