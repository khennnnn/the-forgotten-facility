# Asset Licenses

All art, geometry, UI, story, and audio are original/procedural/synthesized
for THE FORGOTTEN FACILITY, except the Eden PBR texture sets below.
No hotlinked assets: every external file is stored locally in the project.

## CC0 textures (Poly Haven, rebuild 23)

Source: https://polyhaven.com — all Poly Haven assets are CC0
(https://polyhaven.com/license): free for any use, including commercial,
no attribution required. Attribution is kept here anyway.

Downloaded 2026-12-17 via the official Poly Haven API
(`api.polyhaven.com/files/<id>`), 1k JPG diffuse / OpenGL normal / ARM
(AO+roughness+metalness) maps; MD5 of every download verified against the
API response. Files were then resized, colour-graded to Eden's palette and
re-encoded to WebP locally (14 maps, ~950 KB total in `src/assets/eden/`,
vs ~11.5 MB of source JPGs). CC0 permits modification and redistribution.

| Local files (`src/assets/eden/`) | Poly Haven asset | Author | Used for |
|---|---|---|---|
| `soil-diff/nor/arm.webp` | Forest Floor (`forest_floor`) | eye-candy.xyz | Eden soil beds, ground patches |
| `bark-diff/nor/arm.webp` | Bark Brown 01 (`bark_brown_01`) | Rob Tuytel | Eden trunks, branches, roots |
| `moss-concrete-diff/nor/arm.webp` | Concrete Moss (`concrete_moss`) | Rob Tuytel | Eden deck, terraces, paths, planters |
| `moss-rock-diff/nor/arm.webp` | Mossy Rock (`mossy_rock`) | Rob Tuytel | Eden rocks |
| `fern-frond.webp` | Fern 02 (`fern_02`, diffuse+alpha atlas crop of one frond) | Rob Tuytel (scanning), Rico Cilliers (modeling) | Eden fern fronds |
| `leaf-spray.webp` | Jacaranda Tree (`jacaranda_tree`, leaves diffuse crops) + Pachira Aquatica 01 (`pachira_aquatica_01`, leaves diffuse+alpha crop) + Island Tree 01 (`island_tree_01`, leaves diffuse crops), composited into one alpha atlas (rebuild 24) | Rico Cilliers (jacaranda, guidance Rob Tuytel); Rob Tuytel (scanning) + Rico Cilliers (modeling) (pachira); Rob Tuytel (scanning, processing) + Rico Cilliers (cleanup, processing) (island tree) | Eden canopy leaf-spray alpha cards |

Not used: HDRI (`abandoned_greenhouse` 1k = 1.7 MB and scene environment
is global in `src/ui/app.ts`, out of this round's scope) and GLTF fern/rock
models (async load would break the synchronous collector build and add
draw calls; the scanned fern texture + moss-rock PBR cover the same read).

Libraries are used under their respective open-source licenses via npm
(`three`, `peerjs`, build/test tooling); see `package-lock.json`.
