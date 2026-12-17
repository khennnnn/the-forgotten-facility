# THE FORGOTTEN FACILITY — Fixed Project Requirements

## Product
- Original first-person 3D online co-op for exactly 2 players on 2 different PCs.
- No random matchmaking, no AI fake partner, no same-machine two-player mode, no account requirement.
- Vietnamese is default; English UI toggle must remain functional.
- PC keyboard/mouse + Pointer Lock only; do not add mobile controls unless the user explicitly changes scope.
- Real gameplay over menu/cover art. No fake buttons, placeholder features, or flat single-color cubes as final graphics.

## Technical
- TypeScript + Vite + Three.js + PeerJS/WebRTC. Static-hosting/GitHub Pages compatible, relative base path, no Node backend on Pages.
- Host-authoritative game state. Private/asymmetric information must not be rendered on the partner's UI.
- Modular architecture: core, game, world, net, audio, ui. Preserve completed features across stages.
- Save progress/settings locally; never use localStorage/BroadcastChannel as a substitute for real multiplayer.
- Free tiers only. Do not hardcode TURN or other secrets. Do not publish source/deploy until the user confirms repository name and visibility.
- Original/procedural assets preferred. External assets require a clear license, local storage in project, and an ASSET_LICENSES.md entry.

## Process
- User prompts are sequential and must not overlap. Finish, test, update PROJECT_STATUS.md, and Git checkpoint each stage before the next.
- Verify in a real browser; multiplayer claims require two independent browser contexts at minimum. Two contexts are not two physical networks.
- Never claim AAA quality, 60 FPS on target hardware, campaign duration, real-network reliability, or ear-verified audio without corresponding evidence.
- Only ask the user for permissions/auth, visibility/cost decisions, or unsolvable blockers. Never ask for password/OTP/token in chat.

## Deployment authorization (2026-12-16)
User authorized public repo `vibecodemuse/the-forgotten-facility` and GitHub Pages deployment for this project only. Scan secrets/personal data/licenses before pushing. Play URL target: https://vibecodemuse.github.io/the-forgotten-facility/
