# RELEASE REVIEW — THE FORGOTTEN FACILITY

TEST BUILD 0.23.0 (deploy cập nhật GitHub Pages, chưa v1.0.0, visual gate khó 50 vẫn FAIL). Sửa khẩn sau phản hồi người chơi: prompt khóa chuột rõ, drag-look fallback, chuột phải toggle hiện/ẩn cursor không pause (retry qua cooldown Pointer Lock), Esc pause, Pause→Settings ẩn Pause/backdrop mờ đục/quay lại Pause; Auto render scale sàn 1.0 bắt đầu 1.35, High tối thiểu 1.5/Ultra 2.0, MSAA composer 2/4/8 theo Medium/High-Ultra, anisotropy tới 16, sharpen nhẹ; menu version v0.23.0 TEST; nhạc nền sửa bug chapter=0 guard, menu + 6 chapter melody/bass/pad/ambience riêng, dynamic intensity, gain/compressor/default volume tăng, unlock click/phím. QA: typecheck/unit 28/28/build JS 1137.24kB gzip 335.45kB PASS; FULL multiplayer E2E hai context PASS gồm MENU_AUDIO level .0153/musicNodes3, drag yaw/pitch, Pointer Lock look, right-click show/hide, Esc pause, Pause/Settings stack/back/resume, puzzle/ping/quickchat/fake-mic voice/full-room/version/wrong-code/disconnect/reconnect/leave, 0 console errors; FULL campaign E2E PASS; screenshot sharpness023 menu/Chapter I High 469 draw calls/585997 tris, pause-settings-stack PASS. NOT TESTED: hai máy/mạng thật, public PeerJS ngoài sandbox, strict NAT/TURN thật, mic/FPS GPU/audio bằng tai người thật.


Flagship rebuild vòng 27-28 checkpoint 0.22.0 (chưa deploy, chưa v1.0.0). Eden ground-cover/living-wall/trunk/canopy/path/console telemetry, sàn/tường bớt trống/murk; nhân vật helmet rộng thấp/visor wrap/tay S-curve/pelvis/chân/suit lớp, tris nhân vật 64.858→26.974; panel/register/gauge/inset depth shading/occlusion, slate hết olive phẳng, Freedom kính sandwich/dawn/parallax/arch. Perf High rebuild28 draw calls/tris: I 459/487165 II 433/440733 III 330/438333 IV 308/142347 V 338/410363 VI 394/309251, character 354/439363; Low LOD giữ. QA: typecheck/unit 28/28/build JS 1115.90kB gzip 328.78kB PASS, screenshot rebuild28 menu/lobby/6 chapter/panel/7 character 0 console errors, FULL multiplayer E2E + FULL campaign E2E hai context PASS. Visual gate vẫn FAIL khó 50: Eden sàn/path còn trống, FLORA billboard, nhân vật tay ống/mannequin nhẹ, panel gauge/register còn phẳng/Lego nhẹ, Freedom cửa kính phẳng. Deploy BLOCKED: visual gate FAIL; snapshot 71 file/2.200MiB hợp lệ (57 text+14 WebP CC0) nhưng connector không push binary, route hybrid connector text56 + browser upload 14 WebP + bật Pages Actions + workflow cuối; repo trống, Pages chưa live.

Flagship rebuild vòng 26 checkpoint 0.21.0 (chưa deploy, chưa v1.0.0). Eden bay bất đều forest-glass/living-wall/service-slit hết lưới văn phòng, canopy coverage dày hơn nhưng card/tris giảm, lighting ấm hơn; nhân vật AO/palette/MOLLE/găng/pack tự nhiên hơn; panel/console/service-bay pressed-frame/register/bình lọc dome-strap-sight-glass-valve hết Lego rõ hơn; Freedom portal frame landmark. QA: typecheck/unit 28/28/build JS 1093.48kB gzip 321.88kB PASS, FULL multiplayer E2E + FULL campaign E2E hai context PASS 0 console errors, screenshot rebuild26 PASS. Eden High 368 draw calls/576067 tris. Visual gate vẫn FAIL khó 50: Eden tường trống/trunk mảnh/murk, nhân vật stylized/mannequin nhẹ, panel register/gauge/framed còn phẳng/Lego nhẹ. Deploy BLOCKED: visual gate FAIL, Pages chưa bật, quyền ghi/workflow + route push binary chưa chứng minh, snapshot deploy-prep cũ 0.18.0 text-only không dùng được vì thiếu WebP; repo trống, Pages chưa live.

Flagship rebuild vòng 24-25 checkpoint 0.20.0 (chưa deploy, chưa v1.0.0). Eden canopy alpha-card lá CC0 Poly Haven hết blob, tường greenhouse bay/grow-light/ivy, lighting giếng trời; nhân vật palette sage/olive+gunmetal+da nâu hết xám đồng nhất, pelvis hết tã, visor cong; panel/service bay viết lại hết Lego (vỏ liền khối chamfer, màn hình kính lõm, gauge tròn, louvre khe dài, breaker lever chìm, trunking cong); Freedom sun quầng mềm hết vòng tròn. Perf: Low LOD thật (ch1 low 464k->130k tris, Eden 366k->180k, menu active 27.8s->3.2s), menu throttle 15fps, world reuse; High giữ nguyên. QA: typecheck/unit 28/28/build PASS, FULL multiplayer E2E hai context PASS (~3 phút, gồm full-room/version/wrong-code/disconnect/reconnect), FULL campaign E2E PASS, screenshot rebuild24/25 0 console errors, secret scan sạch. Visual gate vẫn FAIL khó 50: Eden bay tường hơi lưới văn phòng/canopy thưa gần, nhân vật stylized, panel mặt cửa phẳng olive; chưa deploy. Deploy BLOCKED: Pages chưa bật, quyền ghi/workflow chưa chứng minh; repo vibecodemuse/the-forgotten-facility trống, Pages chưa live.

Flagship rebuild vòng 23 checkpoint 0.19.0 (chưa deploy, chưa v1.0.0). Tích hợp thật 5 asset CC0 Poly Haven (forest_floor/bark_brown_01/concrete_moss/mossy_rock/fern_02, MD5 khớp API, 13 WebP 650KB, ASSET_LICENSES.md) vào Eden soil/bark/deck/rock/fern, 0 draw call mới; Quaternius bị từ chối vì low-poly/toon + license QAL không CC0 thuần. Nhân vật slate/graphite tỉ lệ người hơn, visor khiên phản chiếu, panel chamfer bát giác hết chữ nhật, Freedom sun mềm/arch pinstripe. QA: typecheck/unit 28/28/build JS 1068.96kB gzip 314.11kB PASS, screenshot rebuild23 0 console errors, FULL multiplayer E2E + FULL campaign E2E hai context PASS. Visual gate vẫn FAIL khó 50: canopy Eden blob procedural, nhân vật xám mannequin nhẹ, wall bay collage hộp, Freedom sun còn vòng tròn; chưa deploy. Deploy BLOCKED: Pages chưa bật (cần bật tay Settings>Pages>GitHub Actions), quyền ghi/workflow GitHub App chưa chứng minh (chỉ ghi thật mới chứng minh, route an toàn push snapshot branch deploy-prep trước), snapshot public 51 file/1.15MiB loại screenshot/zip sẵn ở ~/workspace/the-forgotten-facility-deploy-prep/. Repo vibecodemuse/the-forgotten-facility trống, Pages chưa live.

## Verdict
NOT v1.0.0 yet. Version 0.18.0 (flagship rebuild vòng 22). Reasons: (1) rebuild15 screenshots tự soi: Eden tán card/nhân vật stylized/panel chữ nhật/Freedom phẳng — chưa đạt cổng flagship chuẩn khó 50; (2) repo public vibecodemuse/the-forgotten-facility đã tồn tại nhưng chưa push/deploy, chờ parent xác nhận quyền push + screenshot gate; (3) no human playtest, two physical networks, real GPU FPS, or ear-verified audio; campaign duration unplaytested.

## First 10 seconds / menu
Menu is the strongest surface: cinematic 3D facility background, premium typography, clear create/join. Screenshot `stage6-menu.png`.

## Gameplay vs menu
Improved after landmark rebuild (cryopods, generator, giant tree, ocean window+whale, ECHO sphere, dawn portal visible in main hall), but chapters still share the wing/north-chamber collision shell and wall panel language. Honest rating: distinct landmarks, same architecture family. Further flagship work would need per-chapter level geometry/layouts, not only set dressing.

## Co-op / puzzles
Real asymmetric information (private clues sanitized for guest), dual switches, sequences (5), logic gates (4), consensus votes, 3 endings. Depth is functional but each chapter is 3 objective steps; duration unproven.

## Character
Redesigned: rounded helmet/visor, capsule torso/chest plate, shoulder pads, jointed limbs, backpack tanks/hose. Close-up `stage6-character-closeup.png`. Still stylized/low-poly, not AAA.

## Audio / connection / performance
Synthesized spatial audio + reverb + dynamic music, signal-verified only. Two-context WebRTC E2E passes (local signaling/TURN-TCP in sandbox); production public signaling, strict NAT/TURN, two physical networks NOT TESTED. SwiftShader ~1–2 FPS, draw calls ~284 (Low E2E) to ~670–905 (Medium screenshots incl. shadow/post passes); real-GPU 60 FPS NOT claimed.

## Weaknesses fixed in Stage 6/8 pass
Chapter landmarks, character redesign, longer sequences, memory fragments, truth-table clue bug, ambience chapter bug, camera-roll bug, partner disposal, handshake timeouts for slow devices, E2E timeout robustness.

## Remaining / next
1. User creates empty public repo `the-forgotten-facility` under vibecodemuse and selects it in the Muse GitHub App installation; then push snapshot, enable Pages (GitHub Actions), verify live URL + two-context multiplayer on production.
2. User reviews stage6 screenshots; if still reskin-feeling, per-chapter layout rebuild before v1.0.0.
3. Human two-PC playtest for duration/balance/voice/FPS.


## Rebuild vòng 2/3 update (2026-12-16)
- Chapter landmarks riêng từng chapter (module chapters-facility.ts / chapters-eden-abyss.ts), Eden terraces/cây/hoa/hồ, Abyss kính biển + sinh vật chuyển động, bỏ marker kim cương lơ lửng, giảm bloom/bão hoà.
- Nhân vật mẫu cũ bị loại bỏ theo phản hồi người dùng; mẫu mới viết lại từ đầu (character.ts), chờ cổng screenshot cận cảnh.
- Draw calls High SwiftShader: ~1.063–1.353 trước tối ưu → 682–773 sau (shadow chỉ vật lớn, instanced không cast shadow). Không tuyên bố FPS GPU thật.
- Repo public trống `vibecodemuse/the-forgotten-facility` đã tồn tại; deploy BLOCKED chờ xác nhận quyền push + cổng screenshot đạt. Link Pages chưa live.
