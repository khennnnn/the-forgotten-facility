# Architecture

## Stack
TypeScript, Vite (relative `base: './'` for GitHub Pages subdirectory), Three.js, PeerJS/WebRTC public signaling by default. No backend.

## Modules
- `src/core`: types, i18n, save/settings, RNG/room codes.
- `src/game`: chapter/interactable content and host-authoritative campaign state machine.
- `src/world`: procedural PBR-style textures/materials, environment, collision, character rig.
- `src/net`: PeerJS session, handshake, reliable events + throttled transform channel.
- `src/audio`: original synthesized Web Audio engine.
- `src/ui`: menu/lobby/HUD/terminal/settings/pause/ending and game orchestration.

## Networking model
Host owns CampaignState and validates every action. Guest sends intents. Host broadcasts sanitized snapshots (partner private clue and raw codes removed for guest). Transform updates are throttled to 20 Hz with sequence numbers and interpolated on receipt. PeerJS data channels run over SCTP; the separate `state` channel is used for continuous data and stale sequences are ignored, but SCTP reliability characteristics still apply — this is not UDP.

Room codes are 8 characters from a 31-symbol unambiguous alphabet (~39.6 bits) mapped to a namespaced PeerJS host ID. Invite links use `?room=CODE`.

## Persistence
Settings/profile/unlocked chapters/checkpoint/achievements/endings in localStorage. This is persistence only, never a multiplayer substitute.

## Deployment preparation
GitHub Actions workflow runs `npm ci`, typecheck, unit tests, production build, then Pages artifact deploy. It is prepared but not pushed/deployed until repository visibility is confirmed by the user.


## Stage 2 networking details
- Handshake carries protocol version, profile/avatar, and a random session token. Host rejects full room (including a seat reserved for 120 seconds after disconnect), incompatible protocol, and unknown room codes surface as Vietnamese UI errors.
- Reliable channel: hello/welcome, ready/profile, start, actions (with action IDs for duplicate suppression), sanitized state snapshots with sequence numbers, events, ping markers, quick chat, heartbeat/ack latency, leave.
- Continuous channel: transform/animation/flashlight at 20 Hz with sequence numbers; stale sequences dropped; partner rendered from a 110 ms interpolation buffer.
- Heartbeat every 2 seconds; disconnect declared after 22 seconds without any reliable/state traffic (tolerant of background-tab throttling). Guest reconnect uses the same session token; host resends the authoritative snapshot and the guest preserves position when reconnecting in-page.
- Host validates actor role, chapter/step state, and interaction proximity (test mode bypass is only enabled by `?test=1` for automated QA).
- Voice is opt-in PeerJS media call after explicit microphone permission, with mute and voice-volume setting. No microphone is requested before the player presses Voice.
- ICE: public STUN by default. TURN can be supplied at build time via `VITE_TURN_URLS`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`, or at runtime via `window.__TFF_CONFIG__` (`iceServers`, `iceTransportPolicy`, `signaling`). Never commit real TURN credentials. Strict NAT/symmetric NAT may fail without TURN; host tab must remain open; host migration is not possible in this P2P model, so the guest keeps a checkpoint and can create a new room from it.
