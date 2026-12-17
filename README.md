# THE FORGOTTEN FACILITY

Original first-person 3D online co-op web game for exactly two players on two different PCs. Wake up in an underground research facility controlled by ECHO; each player sees different information and must communicate to progress.

## Run locally
```bash
npm ci
npm run dev
```
Open the Vite URL, create a private room, send the 8-character code or invite link to your partner, both ready up, host starts.

## Scripts
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run preview`
- `npm run test:e2e` (two-browser-context multiplayer QA; added in Stage 2)

## Notes
- PC keyboard/mouse + Pointer Lock. Vietnamese default, English toggle.
- PeerJS/WebRTC public signaling, host-authoritative, no account and no game backend. Host tab must stay open; strict NAT may require a configured TURN service (see `.env.example`, never commit credentials).
- TEST BUILD 0.24.1 is deployed on GitHub Pages; not v1.0.0, graphics rebuild continues. Click the in-game prompt to lock mouse; right-click toggles cursor show/hide; hold left mouse and drag as fallback; Esc pauses. Background music starts after the first click/key press due to browser autoplay policy.

## Chơi ngay / Play

- Game: https://vibecodemuse.github.io/the-forgotten-facility/
- Repo: https://github.com/vibecodemuse/the-forgotten-facility

Một người tạo phòng, gửi mã 8 ký tự hoặc link mời cho người còn lại, cả hai bấm Sẵn sàng, chủ phòng bắt đầu. Cần 2 máy tính, chuột + bàn phím. Host giữ tab mở trong lúc chơi; NAT nghiêm ngặt có thể cần TURN.
