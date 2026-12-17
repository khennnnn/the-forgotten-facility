# Changelog

## 0.24.3 — Emergency Settings cursor fix
TEST BUILD 0.24.3 sửa chỉnh Cài đặt xong vẫn hiện chuột: mọi đường đóng Settings trong gameplay (nút ×, Esc, click backdrop, Chơi tiếp & khóa chuột) đều quay thẳng gameplay, Pointer Lock/cursor ẩn/mouse look; nút riêng Quay lại Tạm dừng giữ cursor trong Pause và Resume khóa lại; cooldown/chặn hiện prompt toàn màn hình + retry. QA Chromium đúng luồng Pause→Settings→chỉnh select/slider→×/Esc/backdrop/back-to-pause/Resume đều locked đúng trạng thái; typecheck/unit 33/33/build/full multiplayer E2E/full campaign E2E PASS, 0 console errors. Deploy repo/Pages khennnnn.

## 0.24.2 — Emergency Esc Pause fix
TEST BUILD 0.24.2 sửa Esc không hiện Tạm dừng: pointerlockchange phân biệt unlock do trình duyệt/Esc với chuột phải chủ động hiện cursor và modal/keypad/settings; Esc trình duyệt tự mở Pause rõ ràng, cursor hiện trong Pause, prompt ẩn, Resume focus và khóa lại sau cooldown/retry; Escape capture xử lý cả khi focus kẹt input/select; click canvas/chuột phải ẩn cursor. QA Chromium: browser Esc unlock→Pause visible→Settings→Resume relock, Esc→Resume relock+mouse look, right-click toggle, keypad close relock; typecheck/unit 33/33/build/full multiplayer E2E/full campaign E2E PASS, 0 console errors.

## 0.24.1 — Emergency Resume pointer-lock fix
TEST BUILD 0.24.1 sửa khẩn Resume còn chuột: Pointer Lock gọi đồng bộ trong click Resume/Settings/keypad/terminal/modal, theo dõi cooldown sau Esc/right-click, không gọi request trong cooldown, retry tự động khi hết cooldown trong 6 giây, prompt toàn màn hình bấm một lần để khóa khi bị chặn, chuột phải toggle hiện/ẩn cursor. QA Chromium: Settings→Resume, Esc→Pause→Resume ngay, keypad→close đều pointerLockElement=true/prompt ẩn; full multiplayer E2E + campaign E2E PASS, 0 console errors.

## 0.24.0 — Emergency test update: mouse, sharpness, pause/settings, music
TEST BUILD 0.24.0 (deploy cập nhật GitHub Pages, chưa v1.0.0, visual gate khó 50 vẫn FAIL). Sửa khẩn sau phản hồi người chơi: prompt khóa chuột rõ, drag-look fallback, chuột phải toggle hiện/ẩn cursor không pause (retry qua cooldown Pointer Lock), Esc pause, Pause→Settings ẩn Pause/backdrop mờ đục/quay lại Pause; Auto render scale sàn 1.0 bắt đầu 1.35, High tối thiểu 1.5/Ultra 2.0, MSAA composer 2/4/8 theo Medium/High-Ultra, anisotropy tới 16, sharpen nhẹ; menu version v0.24.0 TEST; nhạc nền sửa bug chapter=0 guard, menu + 6 chapter melody/bass/pad/ambience riêng, dynamic intensity, gain/compressor/default volume tăng, unlock click/phím. QA: typecheck/unit 28/28/build JS 1137.24kB gzip 335.45kB PASS; FULL multiplayer E2E hai context PASS gồm MENU_AUDIO level .0153/musicNodes3, drag yaw/pitch, Pointer Lock look, right-click show/hide, Esc pause, Pause/Settings stack/back/resume, puzzle/ping/quickchat/fake-mic voice/full-room/version/wrong-code/disconnect/reconnect/leave, 0 console errors; FULL campaign E2E PASS; screenshot sharpness023 menu/Chapter I High 469 draw calls/585997 tris, pause-settings-stack PASS. NOT TESTED: hai máy/mạng thật, public PeerJS ngoài sandbox, strict NAT/TURN thật, mic/FPS GPU/audio bằng tai người thật.

## 0.22.0 — Rebuild 27-28 (not deployed)
Flagship rebuild vòng 27-28 checkpoint 0.22.0 (chưa deploy, chưa v1.0.0). Eden ground-cover/living-wall/trunk/canopy/path/console telemetry, sàn/tường bớt trống/murk; nhân vật helmet rộng thấp/visor wrap/tay S-curve/pelvis/chân/suit lớp, tris nhân vật 64.858→26.974; panel/register/gauge/inset depth shading/occlusion, slate hết olive phẳng, Freedom kính sandwich/dawn/parallax/arch. Perf High rebuild28 draw calls/tris: I 459/487165 II 433/440733 III 330/438333 IV 308/142347 V 338/410363 VI 394/309251, character 354/439363; Low LOD giữ. QA: typecheck/unit 28/28/build JS 1115.90kB gzip 328.78kB PASS, screenshot rebuild28 menu/lobby/6 chapter/panel/7 character 0 console errors, FULL multiplayer E2E + FULL campaign E2E hai context PASS. Visual gate vẫn FAIL khó 50: Eden sàn/path còn trống, FLORA billboard, nhân vật tay ống/mannequin nhẹ, panel gauge/register còn phẳng/Lego nhẹ, Freedom cửa kính phẳng. Deploy BLOCKED: visual gate FAIL; snapshot 71 file/2.200MiB hợp lệ (57 text+14 WebP CC0) nhưng connector không push binary, route hybrid connector text56 + browser upload 14 WebP + bật Pages Actions + workflow cuối; repo trống, Pages chưa live.

## 0.21.0 — Rebuild 26 (not deployed)
Flagship rebuild vòng 26 checkpoint 0.21.0 (chưa deploy, chưa v1.0.0). Eden bay bất đều forest-glass/living-wall/service-slit hết lưới văn phòng, canopy coverage dày hơn nhưng card/tris giảm, lighting ấm hơn; nhân vật AO/palette/MOLLE/găng/pack tự nhiên hơn; panel/console/service-bay pressed-frame/register/bình lọc dome-strap-sight-glass-valve hết Lego rõ hơn; Freedom portal frame landmark. QA: typecheck/unit 28/28/build JS 1093.48kB gzip 321.88kB PASS, FULL multiplayer E2E + FULL campaign E2E hai context PASS 0 console errors, screenshot rebuild26 PASS. Eden High 368 draw calls/576067 tris. Visual gate vẫn FAIL khó 50: Eden tường trống/trunk mảnh/murk, nhân vật stylized/mannequin nhẹ, panel register/gauge/framed còn phẳng/Lego nhẹ. Deploy BLOCKED: visual gate FAIL, Pages chưa bật, quyền ghi/workflow + route push binary chưa chứng minh, snapshot deploy-prep cũ 0.18.0 text-only không dùng được vì thiếu WebP; repo trống, Pages chưa live.

## 0.20.0 — Rebuild 24-25 (not deployed)
Flagship rebuild vòng 24-25 checkpoint 0.20.0 (chưa deploy, chưa v1.0.0). Eden canopy alpha-card lá CC0 Poly Haven hết blob, tường greenhouse bay/grow-light/ivy, lighting giếng trời; nhân vật palette sage/olive+gunmetal+da nâu hết xám đồng nhất, pelvis hết tã, visor cong; panel/service bay viết lại hết Lego (vỏ liền khối chamfer, màn hình kính lõm, gauge tròn, louvre khe dài, breaker lever chìm, trunking cong); Freedom sun quầng mềm hết vòng tròn. Perf: Low LOD thật (ch1 low 464k->130k tris, Eden 366k->180k, menu active 27.8s->3.2s), menu throttle 15fps, world reuse; High giữ nguyên. QA: typecheck/unit 28/28/build PASS, FULL multiplayer E2E hai context PASS (~3 phút, gồm full-room/version/wrong-code/disconnect/reconnect), FULL campaign E2E PASS, screenshot rebuild24/25 0 console errors, secret scan sạch. Visual gate vẫn FAIL khó 50: Eden bay tường hơi lưới văn phòng/canopy thưa gần, nhân vật stylized, panel mặt cửa phẳng olive; chưa deploy. Deploy BLOCKED: Pages chưa bật, quyền ghi/workflow chưa chứng minh; repo vibecodemuse/the-forgotten-facility trống, Pages chưa live.

## 0.19.0 — Rebuild 23 (not deployed)
- CC0 Poly Haven Eden textures integrated; character/panel/Freedom overhaul; full E2E PASS; visual gate FAIL.

## 0.18.0 — Flagship rebuild vòng 22 (chưa deploy, chưa v1.0.0)
- Song song Eden/nhân vật/panel-Freedom/QA/deploy-prep; Eden clearance lá/mother tree/hoa trầm, nhân vật visor tối/tỉ lệ người, panel hardware/Freedom cradle/dawn, sàn matte/lighting.
- QA PASS unit 28/28/build/screenshot rebuild22/full multiplayer+campaign E2E/subpath/secret scan. Visual gate khó 50 vẫn FAIL nên chưa deploy.
## 0.17.0 — Flagship rebuild vòng 19–21 (chưa deploy, chưa v1.0.0)
- Eden tán thể tích hết alpha-card, sàn/path/bồn trưởng thành; nhân vật harness X/chân vải; Freedom relic gimbal/arch/dawn; panel variant bất đối xứng.
- QA PASS typecheck/unit 28/28/build/screenshot rebuild21/full multiplayer+campaign E2E/subpath/secret scan. Visual gate khó 50 vẫn FAIL nên chưa deploy.
## 0.16.0 — Flagship rebuild vòng 17–18 (chưa deploy, chưa v1.0.0)
- Eden root-wall shell, tán alpha-card tự nhiên, deck/bồn chi tiết; nhân vật visor fresnel/găng khớp/chân graphite; Freedom arch segment sáng, biển trọn khung, dawn skyline, relic gyro; panel inset merged.
- FULL multiplayer + campaign E2E hai context PASS; visual gate chuẩn 50 vẫn FAIL.

## 0.15.0 — Flagship rebuild vòng 13–16 (chưa deploy, chưa v1.0.0)
- Eden alpha-card canopy/root-wall/deck/terraces/console kim loại, nhân vật visor cong/suit vải/giáp phân lớp (mesh 121), panel PBR + bevel geometry, triangles Ch I 486k→259k.
- QA typecheck/unit 28/28/build/screenshot rebuild13–15 PASS; E2E multiplayer+campaign partial PASS do SwiftShader timeout; visual gate vẫn FAIL chuẩn 50.
## 0.14.0 — Flagship rebuild vòng 9–12 (chưa deploy, chưa v1.0.0)
- Biển trọn khung, Architect lõi máy chủ, Freedom arch/relic/dawn, Eden/Abyss/nhân vật trưởng thành hơn, vá handshake full-room.
- QA PASS typecheck/unit 28/28/build/E2E multiplayer+campaign/screenshot rebuild12; visual gate vẫn FAIL chuẩn 50.
## 0.10.0 — Flagship rebuild vòng 8 (chưa deploy, chưa v1.0.0)
- Facility/Eden/Abyss/character trưởng thành hơn, giảm triangles Eden/Abyss, screenshot rebuild8, unit 28/28.
- Visual gate vẫn FAIL chuẩn khó 50: biển Ch1/Freedom bị cắt, Eden cây low-poly, Architect khối beige, nhân vật stylized.
## 0.9.0 — Flagship rebuild vòng 5/6/7 (chưa deploy, chưa v1.0.0)
- Collector/instancing toàn cục, texture procedural seeded, Eden layout bồn/terraces + exclusion zones, Abyss sinh vật ngoài kính áp suất với parallax/fog/reflection, Freedom cổng bình minh, Architect lõi cơ khí, nhân vật than chì/harness chéo/visor tối.
- Nội dung: +6 ECHO choice, 18 inspect, manh mối riêng song ngữ, EN event text, vá rò rỉ private clue/vote, hint ladder theo step.
- Kiểm chứng: typecheck, unit 28/28, build, multiplayer E2E hai context, campaign E2E, screenshot rebuild7, subpath preview 200. Visual gate vẫn FAIL theo chuẩn khó tính; chưa deploy.
## 0.8.0 — Flagship rebuild vòng 4 (chưa deploy, chưa v1.0.0)
- Art direction lạnh/trưởng thành: bỏ panel nâu, slab kim loại/bê tông hao mòn, palette desaturate toàn chapter; Eden smooth shading giảm faceted, Freedom bỏ dove/bird/rubble hỗn loạn, biển chapter căn giữa trên cửa.
- Nhân vật: sửa sọc mũ chạy dọc mặt, bỏ vòng torus vàng quanh chi, visor khói che mặt, bỏ ngũ quan emoji/giáp oval, pelvis đáy quần, backpack gọn, badge nhỏ, idle bất đối xứng.
- Hiệu năng High (hero angle, SwiftShader): draw calls I 723→561, II 776→477, III 1107→648, IV 767→594, V 682→620, VI 693→502. Chưa đo FPS GPU thật.
- Thêm 6 điểm quan sát lore (tổng 18), responsive HUD ≤1280/≤900px.
- Screenshot rebuild4-*; Eden/Freedom/nhân vật vẫn stylized procedural, chưa đạt cổng flagship/deploy.
## 0.6.0 — Stage 6 QA + flagship landmark rebuild
- Per-chapter landmarks, character redesign, 5-step sequences, 4 logic gates, ECHO memory fragments, QA_REPORT.md, release candidate zip.
## 0.5.0 — Audio/game-feel/cinematic polish
## 0.4.0 — Graphics/art overhaul (post chain, PBR reflections, detail pass)
## 0.3.0 — Six-chapter campaign, 3 endings
## 0.2.0 — Hardened two-player multiplayer
## 0.1.0 — Foundation + vertical slice

## 0.7.0 — Flagship rebuild vòng 2/3 (chưa deploy, chưa v1.0.0)
- Chapter set builders riêng: cryopod/lab, máy phát/biến áp, Eden terraces/cây/hoa/hồ, Abyss kính biển/sinh vật, lõi ECHO/server ring, cổng bình minh/cầu thang.
- Nhân vật mẫu cũ bị loại bỏ theo phản hồi người dùng; viết lại từ đầu (loft profile giải phẫu, visor khói, suit mờ nhiều lớp, backpack/ống dẫn).
- Tây hoá tên gọi: NOVA/KAI, Dr. Elena Voss, HELIX-9, Access Keycard/ECHO Seed/Architect Key/ECHO Heart; UI/mô tả vẫn tiếng Việt mặc định.
- 12 điểm quan sát lore môi trường (2/chapter), sửa reset logic gates Chapter V, heartbeat không đóng reliable channel khi jank.
- Giảm bloom/bão hoà, bỏ marker kim cương lơ lửng, shadow chỉ cho vật lớn.
