# QA REPORT — THE FORGOTTEN FACILITY

TEST BUILD 0.24.3 sửa chỉnh Cài đặt xong vẫn hiện chuột: mọi đường đóng Settings trong gameplay (nút ×, Esc, click backdrop, Chơi tiếp & khóa chuột) đều quay thẳng gameplay, Pointer Lock/cursor ẩn/mouse look; nút riêng Quay lại Tạm dừng giữ cursor trong Pause và Resume khóa lại; cooldown/chặn hiện prompt toàn màn hình + retry. QA Chromium đúng luồng Pause→Settings→chỉnh select/slider→×/Esc/backdrop/back-to-pause/Resume đều locked đúng trạng thái; typecheck/unit 33/33/build/full multiplayer E2E/full campaign E2E PASS, 0 console errors. Deploy repo/Pages khennnnn.

TEST BUILD 0.24.2 sửa Esc không hiện Tạm dừng: pointerlockchange phân biệt unlock do trình duyệt/Esc với chuột phải chủ động hiện cursor và modal/keypad/settings; Esc trình duyệt tự mở Pause rõ ràng, cursor hiện trong Pause, prompt ẩn, Resume focus và khóa lại sau cooldown/retry; Escape capture xử lý cả khi focus kẹt input/select; click canvas/chuột phải ẩn cursor. QA Chromium: browser Esc unlock→Pause visible→Settings→Resume relock, Esc→Resume relock+mouse look, right-click toggle, keypad close relock; typecheck/unit 33/33/build/full multiplayer E2E/full campaign E2E PASS, 0 console errors.

TEST BUILD 0.24.1 sửa khẩn Resume còn chuột: Pointer Lock gọi đồng bộ trong click Resume/Settings/keypad/terminal/modal, theo dõi cooldown sau Esc/right-click, không gọi request trong cooldown, retry tự động khi hết cooldown trong 6 giây, prompt toàn màn hình bấm một lần để khóa khi bị chặn, chuột phải toggle hiện/ẩn cursor. QA Chromium: Settings→Resume, Esc→Pause→Resume ngay, keypad→close đều pointerLockElement=true/prompt ẩn; full multiplayer E2E + campaign E2E PASS, 0 console errors.
TEST BUILD 0.24.0 (deploy cập nhật GitHub Pages, chưa v1.0.0, visual gate khó 50 vẫn FAIL). Perf khẩn 4 FPS: Auto mặc định đo frame-time EMA, dynamic render scale .65–1.35, tier tắt bloom/post/shadow + LOD medium/low, hysteresis nâng 4s, cap pixel Auto 3.11MP/High 3.73MP/Ultra 6.22MP, MSAA 2/4, bloom nửa độ phân giải; Settings hiện FPS/ms/scale/MP/draw calls/tris/tier. Prompt khóa chuột fixed z36 ngoài HUD, click canvas khóa ngay, Resume/Settings/keypad/terminal đóng trong user gesture tự Pointer Lock, prompt/retry khi chặn. Soundtrack motif ECHO nguyên bản menu+6 chapter piano/strings/bass/percussion/dynamic/crossfade. Eden/nhân vật/panel/Freedom rebuild30. QA: typecheck/unit 33/33/build JS 1153.81kB gzip 340.30kB PASS; FULL multiplayer E2E PASS gồm prompt/drag/right-click/Esc/PauseSettings/Resume relock/Auto sim tier2 scale .7/keypad close relock/puzzle/ping/quickchat/voice/full-room/version/wrong-code/disconnect/reconnect/leave 0 console errors; FULL campaign E2E PASS.

TEST BUILD 0.23.0 (deploy cập nhật GitHub Pages, chưa v1.0.0, visual gate khó 50 vẫn FAIL). Sửa khẩn sau phản hồi người chơi: prompt khóa chuột rõ, drag-look fallback, chuột phải toggle hiện/ẩn cursor không pause (retry qua cooldown Pointer Lock), Esc pause, Pause→Settings ẩn Pause/backdrop mờ đục/quay lại Pause; Auto render scale sàn 1.0 bắt đầu 1.35, High tối thiểu 1.5/Ultra 2.0, MSAA composer 2/4/8 theo Medium/High-Ultra, anisotropy tới 16, sharpen nhẹ; menu version v0.23.0 TEST; nhạc nền sửa bug chapter=0 guard, menu + 6 chapter melody/bass/pad/ambience riêng, dynamic intensity, gain/compressor/default volume tăng, unlock click/phím. QA: typecheck/unit 28/28/build JS 1137.24kB gzip 335.45kB PASS; FULL multiplayer E2E hai context PASS gồm MENU_AUDIO level .0153/musicNodes3, drag yaw/pitch, Pointer Lock look, right-click show/hide, Esc pause, Pause/Settings stack/back/resume, puzzle/ping/quickchat/fake-mic voice/full-room/version/wrong-code/disconnect/reconnect/leave, 0 console errors; FULL campaign E2E PASS; screenshot sharpness023 menu/Chapter I High 469 draw calls/585997 tris, pause-settings-stack PASS. NOT TESTED: hai máy/mạng thật, public PeerJS ngoài sandbox, strict NAT/TURN thật, mic/FPS GPU/audio bằng tai người thật.


Flagship rebuild vòng 27-28 checkpoint 0.22.0 (chưa deploy, chưa v1.0.0). Eden ground-cover/living-wall/trunk/canopy/path/console telemetry, sàn/tường bớt trống/murk; nhân vật helmet rộng thấp/visor wrap/tay S-curve/pelvis/chân/suit lớp, tris nhân vật 64.858→26.974; panel/register/gauge/inset depth shading/occlusion, slate hết olive phẳng, Freedom kính sandwich/dawn/parallax/arch. Perf High rebuild28 draw calls/tris: I 459/487165 II 433/440733 III 330/438333 IV 308/142347 V 338/410363 VI 394/309251, character 354/439363; Low LOD giữ. QA: typecheck/unit 28/28/build JS 1115.90kB gzip 328.78kB PASS, screenshot rebuild28 menu/lobby/6 chapter/panel/7 character 0 console errors, FULL multiplayer E2E + FULL campaign E2E hai context PASS. Visual gate vẫn FAIL khó 50: Eden sàn/path còn trống, FLORA billboard, nhân vật tay ống/mannequin nhẹ, panel gauge/register còn phẳng/Lego nhẹ, Freedom cửa kính phẳng. Deploy BLOCKED: visual gate FAIL; snapshot 71 file/2.200MiB hợp lệ (57 text+14 WebP CC0) nhưng connector không push binary, route hybrid connector text56 + browser upload 14 WebP + bật Pages Actions + workflow cuối; repo trống, Pages chưa live.

Flagship rebuild vòng 26 checkpoint 0.21.0 (chưa deploy, chưa v1.0.0). Eden bay bất đều forest-glass/living-wall/service-slit hết lưới văn phòng, canopy coverage dày hơn nhưng card/tris giảm, lighting ấm hơn; nhân vật AO/palette/MOLLE/găng/pack tự nhiên hơn; panel/console/service-bay pressed-frame/register/bình lọc dome-strap-sight-glass-valve hết Lego rõ hơn; Freedom portal frame landmark. QA: typecheck/unit 28/28/build JS 1093.48kB gzip 321.88kB PASS, FULL multiplayer E2E + FULL campaign E2E hai context PASS 0 console errors, screenshot rebuild26 PASS. Eden High 368 draw calls/576067 tris. Visual gate vẫn FAIL khó 50: Eden tường trống/trunk mảnh/murk, nhân vật stylized/mannequin nhẹ, panel register/gauge/framed còn phẳng/Lego nhẹ. Deploy BLOCKED: visual gate FAIL, Pages chưa bật, quyền ghi/workflow + route push binary chưa chứng minh, snapshot deploy-prep cũ 0.18.0 text-only không dùng được vì thiếu WebP; repo trống, Pages chưa live.

Flagship rebuild vòng 24-25 checkpoint 0.20.0 (chưa deploy, chưa v1.0.0). Eden canopy alpha-card lá CC0 Poly Haven hết blob, tường greenhouse bay/grow-light/ivy, lighting giếng trời; nhân vật palette sage/olive+gunmetal+da nâu hết xám đồng nhất, pelvis hết tã, visor cong; panel/service bay viết lại hết Lego (vỏ liền khối chamfer, màn hình kính lõm, gauge tròn, louvre khe dài, breaker lever chìm, trunking cong); Freedom sun quầng mềm hết vòng tròn. Perf: Low LOD thật (ch1 low 464k->130k tris, Eden 366k->180k, menu active 27.8s->3.2s), menu throttle 15fps, world reuse; High giữ nguyên. QA: typecheck/unit 28/28/build PASS, FULL multiplayer E2E hai context PASS (~3 phút, gồm full-room/version/wrong-code/disconnect/reconnect), FULL campaign E2E PASS, screenshot rebuild24/25 0 console errors, secret scan sạch. Visual gate vẫn FAIL khó 50: Eden bay tường hơi lưới văn phòng/canopy thưa gần, nhân vật stylized, panel mặt cửa phẳng olive; chưa deploy. Deploy BLOCKED: Pages chưa bật, quyền ghi/workflow chưa chứng minh; repo vibecodemuse/the-forgotten-facility trống, Pages chưa live.

Flagship rebuild vòng 23 checkpoint 0.19.0 (chưa deploy, chưa v1.0.0). Tích hợp thật 5 asset CC0 Poly Haven (forest_floor/bark_brown_01/concrete_moss/mossy_rock/fern_02, MD5 khớp API, 13 WebP 650KB, ASSET_LICENSES.md) vào Eden soil/bark/deck/rock/fern, 0 draw call mới; Quaternius bị từ chối vì low-poly/toon + license QAL không CC0 thuần. Nhân vật slate/graphite tỉ lệ người hơn, visor khiên phản chiếu, panel chamfer bát giác hết chữ nhật, Freedom sun mềm/arch pinstripe. QA: typecheck/unit 28/28/build JS 1068.96kB gzip 314.11kB PASS, screenshot rebuild23 0 console errors, FULL multiplayer E2E + FULL campaign E2E hai context PASS. Visual gate vẫn FAIL khó 50: canopy Eden blob procedural, nhân vật xám mannequin nhẹ, wall bay collage hộp, Freedom sun còn vòng tròn; chưa deploy. Deploy BLOCKED: Pages chưa bật (cần bật tay Settings>Pages>GitHub Actions), quyền ghi/workflow GitHub App chưa chứng minh (chỉ ghi thật mới chứng minh, route an toàn push snapshot branch deploy-prep trước), snapshot public 51 file/1.15MiB loại screenshot/zip sẵn ở ~/workspace/the-forgotten-facility-deploy-prep/. Repo vibecodemuse/the-forgotten-facility trống, Pages chưa live.

## Rebuild 22 (0.18.0)
- PASS: unit 28/28, build JS 1058.29kB/gzip 307.45kB, screenshot rebuild22 menu/lobby/6 chapter/7 character 0 console errors, subpath 200, secret/TODO scan sạch.
- Metrics High draw calls/triangles: I 444/426351 II 408/374579 III 359/484732 IV 401/232083 V 356/359633 VI 359/299531; character 337/392625.
- PASS FULL multiplayer E2E hai Chromium context và FULL campaign E2E, 0 console errors.
- FAIL visual gate chuẩn 50: Eden tán/tường/sàn còn procedural, nhân vật mannequin nhẹ, panel nền chữ nhật.
- NOT TESTED: hai máy/mạng thật, public PeerJS production, strict NAT/TURN thật, mic thật, audio bằng tai, FPS GPU thật, thời lượng người thật.
- BLOCKED deploy: visual gate FAIL; deploy prep sẵn snapshot text-only + Pages Actions, quyền ghi/workflow chưa chứng minh.

## Rebuild 19–21 (0.17.0)
- PASS: typecheck, unit 28/28, build JS 1048.14kB/gzip 303.99kB, screenshot rebuild21 menu/lobby/6 chapter/7 character 0 console errors, subpath 200, secret/TODO scan sạch.
- Metrics High draw calls/triangles: I 449/406509 II 415/352415 III 375/417780 IV 357/181809 V 367/344021 VI 366/296289; character 342/372591.
- PASS FULL multiplayer E2E hai Chromium context và FULL campaign E2E (Ch1→Ch2, ending escape), 0 console errors.
- FAIL visual gate chuẩn 50: procedural stylized, Eden vệt sàn/tán, nhân vật mannequin nhẹ, panel nền chữ nhật.
- NOT TESTED: hai máy/mạng thật, public PeerJS production, strict NAT/TURN thật, mic thật, audio bằng tai, FPS GPU thật, thời lượng người thật.
- BLOCKED deploy: visual gate FAIL + quyền push chưa xác nhận.
## Rebuild 17–18 (0.16.0)
- PASS: typecheck, unit 28/28, build JS 1022.71kB/gzip 295.18kB, screenshot rebuild18 menu/lobby/6 chapter/7 character 0 console errors, subpath 200, secret/TODO scan sạch.
- Metrics High draw calls/triangles: I 441/318525 II 407/265655 III 384/333361 IV 366/185425 V 358/258385 VI 347/242991; character 337/291171.
- PASS FULL multiplayer E2E hai Chromium context: copy code/link, move, puzzle sync, ping, quickchat, voice fake-mic, full-room, version mismatch, wrong code, disconnect, reconnect/resync, leave, 0 console errors. Harness tối ưu hợp lệ 480x270, bỏ screenshot trong test chức năng (visual gate script riêng).
- PASS FULL campaign E2E: Chapter I→II transition, chapter 3–6, ending escape, 0 console errors.
- FAIL visual gate chuẩn 50: Eden/nhân vật/Freedom vẫn procedural stylized, panel nền còn đọc chữ nhật, relic gyro ring còn toy-ish. Biển Freedom đã trọn khung, Eden hết cột nâu/cladding.
- NOT TESTED: hai máy/mạng thật, public PeerJS production, strict NAT/TURN thật, mic thật, audio bằng tai, FPS GPU thật, thời lượng người thật.
- BLOCKED deploy: visual gate FAIL + quyền push chưa xác nhận; không deploy bản ẩu.

## Rebuild 13–16 (0.15.0)
- PASS: typecheck, unit 28/28, build JS 1003kB/gzip 288kB, screenshot rebuild13 (menu/lobby/6 chapter/character), rebuild14 (Ch1/3/6/character), rebuild15 (Eden/character) 0 console errors, secret scan sạch.
- Metrics High draw calls: I 368, II 332, III 314, IV 291, V 283, VI 231 (rebuild13; Eden rebuild15 314). Triangles Ch I+character 486k→259k sau vòng 16 (đo vite-node traverse).
- PARTIAL multiplayer E2E hai Chromium context: room/copy code+link/move/puzzle sync/ping/quickchat/voice fake-mic PASS, 0 console errors; full-room/version/wrong-code/disconnect/reconnect/leave chưa hoàn thành vòng này do SwiftShader 3-page timeout (toàn bộ đã PASS ở 0.14.0, net code không đổi vòng 13–16).
- PARTIAL campaign E2E: transition Chapter II PASS, 0 console errors; phần sau timeout SwiftShader (đã PASS ở 0.14.0).
- FAIL visual gate chuẩn 50: Eden tán alpha-card còn đọc là card, nhân vật stylized/mannequin nhẹ, panel inset chữ nhật, Freedom arch/dawn phẳng.
- NOT TESTED: hai máy/mạng thật, public PeerJS production, strict NAT/TURN thật, mic thật, audio bằng tai, FPS GPU thật, thời lượng người thật.
- BLOCKED deploy: visual gate FAIL + quyền push chưa xác nhận.

## Rebuild 9–12 (0.14.0)
- PASS: typecheck, unit 28/28, build JS 963.91kB/gzip 275.71kB, screenshot rebuild12 menu/lobby/6 chapter/7 character 0 console errors, multiplayer E2E hai Chromium context PASS toàn bộ mốc, campaign E2E PASS.
- Metrics High rebuild12 draw calls/triangles: I 510/265285, II 476/207541, III 448/218036, IV 454/210163, V 417/195869, VI 360/149695; character 410/237383.
- Vá handshake: hello resend, reject chờ flush, extra connection wire sớm, state channel pending, timeout theo pha — full-room không còn flake mất reject.
- FAIL visual gate chuẩn 50: Eden cây cột/tán blob procedural, nhân vật stylized/mannequin nhẹ, panel/console phẳng, Freedom/Architect procedural.
- NOT TESTED: hai máy/mạng thật, public PeerJS production, strict NAT/TURN thật, mic thật, audio bằng tai, FPS GPU thật, thời lượng/cân bằng người thật.
- BLOCKED deploy: visual gate + quyền push chưa xác nhận.

## Rebuild 8 (0.10.0)
- PASS: typecheck, unit 28/28, build, screenshot rebuild8 0 console errors. Metrics draw calls/triangles I 540/263285, II 506/201373, III 498/281319, IV 463/294079, V 447/173299, VI 341/129333.
- FAIL visual gate: biển Ch1/Freedom bị cắt, panel trống, Eden cây/tán low-poly, Architect khối beige, Freedom arch checker, nhân vật stylized/mannequin nhẹ.
- NOT TESTED/BLOCKED như rebuild 5/6/7; chưa deploy.

## Rebuild 5/6/7 (0.9.0)
- PASS: typecheck; unit 28/28; production build JS ~939 KB/gzip ~268 KB; multiplayer E2E hai Chromium context (E2E_STAGE1_PASS/E2E_STAGE2_PASS, 0 console errors); campaign E2E (transition Ch2, ending escape, 0 console errors); screenshot rebuild7 menu/lobby/6 chapter/character; subpath /the-forgotten-facility/ index/JS/CSS HTTP 200; secret/TODO scan sạch.
- Metrics High hero rebuild7: draw calls/triangles I 455/341k, II 424/246k, III 415/392k, IV 380/405k, V 375/205k, VI 295/190k (SwiftShader, frustum-dependent; không tuyên bố FPS GPU thật).
- FAIL visual gate chuẩn khó tính: Eden cây cột/tán low-poly/hoa hồng, nhân vật stylized/mannequin nhẹ, Freedom/Architect còn procedural; Abyss whale đã rõ ngoài kính và biển đọc trọn.
- NOT TESTED: hai máy/mạng thật, public PeerJS production, strict NAT/TURN thật, mic thật, audio bằng tai, FPS GPU thật, thời lượng/cân bằng người thật, npm audit registry policy.
- BLOCKED deploy: chờ visual gate đạt + parent xác nhận quyền push repo vibecodemuse/the-forgotten-facility.

## Rebuild 4 (0.8.0)
- PASS: typecheck; unit 16/16; production build (JS ~855 KB, gzip ~240 KB); E2E multiplayer hai context (copy/join/ready/move/puzzle sync/ping/quickchat/voice fake mic/full-room/version/wrong-code/disconnect/reconnect/leave, 0 console error); campaign E2E (Ch1→Ch2 transition, ending consensus, 0 console error); subpath /the-forgotten-facility/ index/JS/CSS HTTP 200; screenshot rebuild4 menu/lobby/6 chapter/character tự soi; secret/TODO scan sạch.
- Draw calls High hero angle (SwiftShader, frustum-dependent): I 723→561, II 776→477, III 1107→648, IV 767→594, V 682→620, VI 693→502. Eden triangles ~868k vẫn cao.
- FAIL (visual gate): Eden còn stylized/mushroom/stepping-stone kid-ish; Freedom cổng bình minh chưa là landmark rõ, banner cone lơ lửng; Abyss hero angle chưa khoe cửa kính biển; nhân vật hết sọc mặt/vòng vàng nhưng vẫn stylized, chưa chứng minh hết robot ở closeup.
- NOT TESTED: FPS GPU thật, hai máy/mạng thật, public PeerJS signaling production, mic/voice thật, audio bằng tai, thời lượng/cân bằng campaign người thật, npm audit (registry policy).
- BLOCKED: push/deploy chờ parent xác nhận quyền push repo vibecodemuse/the-forgotten-facility (đã tồn tại, trống) + screenshot gate đạt.

Environment: headless Chromium + SwiftShader software rendering in sandbox; local PeerServer signaling + local TURN-over-TCP for WebRTC E2E because sandbox proxy blocks public PeerJS WebSocket and direct UDP. Two browser contexts are NOT two physical machines/networks.

## PASS
- Typecheck (`npm run typecheck`), unit tests 14/14 (`npm test`): full Chapters I–VI authoritative playthrough, all 3 endings, consensus/revote, deterministic seed variants, private-clue sanitization, hints/reset/secrets, room-code entropy, collision.
- Production build (`npm run build`): dist ~764 KB, relative `./assets/` paths; subpath preview under `/the-forgotten-facility/` served index + JS + CSS with HTTP 200 (GitHub Pages subdirectory compatible).
- Campaign E2E two contexts (`node e2e/campaign.mjs`): Chapter I completion, real transition to Chapter II on both clients, chapter screenshots, final ending consensus, ending screen, 0 console errors. (Re-run in Stage 6 regression below.)
- Multiplayer E2E two contexts (`npm run test:e2e`): create/join by code+link, copy code/link, lobby ready/start, movement sync, asymmetric puzzle sync, ping, quick chat, fake-mic voice enable, full-room rejection, version-mismatch rejection, wrong-code rejection, disconnect detection, session-token reconnect + resync, leave detection, 0 console errors. (Re-run in Stage 6 regression below.)
- Screenshots visually inspected: stage4 menu + Chapters I–VI, stage5 cinematic Eden; camera-roll/sign-mirror bug found and fixed.
- Audio signal check: AudioContext running, chapter ambience active, convolution reverb present, analyser level > 0.
- Secret scan: no hardcoded keys/passwords/tokens in src/index/.github. No TODO/FIXME in src/docs. All art/audio procedural/original (ASSET_LICENSES.md).
- Settings: language VI/EN, quality Low/Medium/High/Ultra/Auto, FOV/sensitivity/invert/head-bob/camera-shake/subtitles, master/music/SFX/ambience/voice volumes wired to real engine/UI paths.

## FAIL (found and fixed during stages)
- Camera roll leaked from menu lookAt into gameplay (mirrored chapter signs) — fixed Stage 4.
- Ambience chapter tracking reset by stopAmbience — fixed Stage 5.
- Partner character geometry/materials not disposed on rebuild — fixed Stage 6.
- Dual-switch window too tight under latency — widened to 8 s Stage 3.

## NOT TESTED
- Two physical PCs on different Internet networks; public PeerJS signaling from production; strict NAT with real TURN service.
- Real microphone/voice quality; ear-verified audio mix.
- Real-GPU FPS/frame time at 1080p (SwiftShader ~1 FPS at High, ~249 draw calls, ~25k triangles in Eden Low — not representative). 60 FPS target NOT claimed.
- Human campaign duration/balance (60–120 min is design target only).
- Packet-loss/latency injection beyond disconnect/reconnect and duplicate/stale sequence handling in code + E2E.

## BLOCKED
- `npm audit` endpoint denied by sandbox package-registry policy (`policy_denied`); dependency vulnerability status unverified in this environment. Dependencies are pinned stable versions (three 0.170, peerjs 1.5.5, vite 5.4.21, typescript 5.6.3).

## Performance notes
- Draw calls ~249–267 per chapter in SwiftShader screenshots; instanced trim/vents, shared box geometry, quality presets scale pixel ratio/shadows/bloom/particles; Auto quality adjusts resolution from measured FPS.
- Geometry/texture counts stable across chapter switches after disposal fixes (no unbounded growth observed in screenshot sweep: geometries 196–328 by chapter content, textures 30–48).

## Experience audit (user feedback, Stage 6) — FAIL before upgrade
- Stage 4 screenshots (`stage4-chapter*.png`) show chapters sharing the same room shell with palette/lighting changes; partner character reads as a boxy figure with a yellow helmet; floors are over-bright and empty in the center. Logic tests passing does NOT make this a PASS for graphics/campaign depth.
- Stage 6 response: per-chapter built form (cryo gantry arches I; generator platform/catwalk/cable trenches II; terraced planters/glass dome arcs/waterfall III; observation deck/porthole ring/flooded floor IV; column ring/floating shards V; broken ramp/fallen beams/rubble VI), capsule torso + joint spheres on character, sequences extended 4→5, logic gates 3→4, ECHO memory fragments (6) added, truth-table clue bug fixed (host previously could not see gate solution).
- Re-screenshot as `stage6-chapter*.png` and visually re-inspect before any PASS claim. Remaining honest weakness: chapters still share the underlying wing/north-chamber collision shell; this is mitigated by set dressing, not eliminated. Campaign remains 3 objective steps per chapter (with longer sequences/fragments/lore/secrets), so duration/depth still requires human playtest.

## Flagship rebuild plan (Stage 6/8 gate, user direction 2026-12-16)
Stages 1–5 are a reusable systems prototype, NOT accepted campaign/graphics quality. Chapter identity and character quality are FAIL until screenshots prove otherwise.
Acceptance criteria (visible, same camera angle, all 6 chapters):
1. Each chapter has a large landmark silhouette readable without color: I cryopod rows, II generator + transformer stacks + cables, III giant tree/terraces/pond, IV panoramic ocean window + moving whale/fish + sonar deck, V suspended ECHO sphere core + server ring, VI dawn portal arch + stairs.
2. Partner character reads as sci-fi technician (rounded helmet/visor, layered suit, jointed limbs, backpack/hose), not voxel/Lego/Minecraft; close-up screenshot required.
3. Floors not empty/over-bright; set dressing and architectural depth in the main hall, not only behind the north wall.
4. Content depth: 5-step sequences, 4 logic gates, memory fragments, lore/secrets per chapter; still only 3 objective steps/chapter — duration/depth NOT claimed without human playtest.
5. Full regression after rebuild: typecheck, unit 14/14, two-context E2E, campaign E2E, production preview. No deploy/v1.0.0 until screenshot gate passes user/parent review.

## Flagship rebuild vòng 2/3 (2026-12-16) — bằng chứng & trạng thái trung thực
- PASS: typecheck; unit 16/16 (thêm inspection lore points); production build (JS ~854 KB, gzip ~240 KB).
- PASS: multiplayer E2E hai Chromium context (`E2E_STAGE1_PASS`, `E2E_STAGE2_PASS`, 0 console errors) — local PeerServer + TURN-TCP trong sandbox.
- PASS: campaign E2E hai context (`E2E_CAMPAIGN_PASS`, transition Chapter II, ending consensus, 0 console errors) sau khi sửa heartbeat (không đóng reliable channel khi main-thread jank, timeout 22s→45s) và retry dual-switch trong test.
- Draw calls High (SwiftShader, gồm shadow/post khi chụp): trước tối ưu shadow ~1.063–1.353/chapter; sau khi shadow chỉ vật lớn + bỏ marker lơ lửng: đo lại trong `rebuild3-*.png` (xem log screenshot). Eden ~730, Abyss ~750 trước vòng tối ưu cuối; số cuối ghi ở PROJECT_STATUS sau lần chụp cuối. KHÔNG tuyên bố 60 FPS GPU thật.
- FAIL/CHƯA ĐẠT theo audit parent/người dùng: Eden/Abyss vẫn còn cảm giác low-poly/kid ở một số prop; nhân vật mẫu cũ bị loại bỏ, mẫu mới viết lại từ đầu chờ cổng screenshot cận cảnh trước/sau/nghiêng/walk/crouch/interact. Chưa checkpoint chất lượng, chưa deploy, chưa v1.0.0.
- NOT TESTED: hai máy/hai mạng thật, public PeerJS signaling production, strict NAT/TURN thật, mic thật, audio bằng tai, FPS GPU thật, thời lượng/cân bằng playtest người thật.
- BLOCKED: deploy chờ parent xác nhận quyền push repo `vibecodemuse/the-forgotten-facility` (repo public trống đã tạo) VÀ cổng screenshot đạt.
