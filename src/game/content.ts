import type { Role } from '../core/types';
export interface StepDef { vi:string; en:string; subVi:string; subEn:string; hintsVi:string[]; hintsEn:string[] }
export interface ChapterDef { id:number; title:string; subtitleVi:string; subtitleEn:string; theme:string; introVi:string; introEn:string; steps:StepDef[] }
export interface InteractDef { id:string; chapter:number; x:number;y:number;z:number; role:Role|'either'; kind:'terminal'|'instant'|'item'|'choice'; labelVi:string; labelEn:string; color:number }
const S=(vi:string,en:string,subVi:string,subEn:string,hintsVi:string[],hintsEn:string[]):StepDef=>({vi,en,subVi,subEn,hintsVi,hintsEn});
export const CHAPTERS:ChapterDef[]=[
 {id:1,title:'CHAPTER I — AWAKENING',subtitleVi:'Phòng ngủ đông',subtitleEn:'Cryosleep',theme:'cryo',introVi:'NOVA. KAI. Hai tín hiệu sinh học. Cuối cùng cũng tỉnh.',introEn:'NOVA. KAI. Two life signs. Awake at last.',steps:[
  S('Đọc manh mối riêng của bạn','Read your private clue','Mỗi người nhìn thấy mã của người còn lại. Hãy nói cho nhau nghe.','Each of you sees the other person’s code. Tell each other.',['Tìm terminal phát sáng ở khu vực của bạn.','Màn hình của bạn chứa mã dành cho người còn lại.','Đọc mã cho nhau, rồi nhập mã bạn được nghe.'],['Find the glowing terminal in your area.','Your screen contains your partner’s code.','Say it aloud, then enter the code you heard.']),
  S('Kích hoạt hai công tắc cùng lúc','Activate both switches together','Hai công tắc ở hai phía cửa. Phối hợp đếm ngược.','The switches are on opposite sides of the door. Count down together.',['Mỗi người đứng cạnh một công tắc màu hổ phách.','Một người đếm 3-2-1 thành tiếng, cả hai bấm E ở số cuối.','Người bấm trước giữ nguyên vị trí; người còn lại có vài giây để chồng tín hiệu.'],['Stand by one amber switch each.','One of you counts 3-2-1 aloud; both press E on the last number.','Whoever pressed first stays put; the other has a few seconds to overlap the signal.']),
  S('Lấy Access Keycard và tới thang máy','Take the access card and reach the elevator','ECHO đang theo dõi lựa chọn của hai bạn.','ECHO is watching your choices.',['Thẻ nằm trên bệ sáng ở khu trung tâm phía bắc.','Một người cầm thẻ là đủ để gọi thang máy.'],['The card rests on the lit pedestal in the north chamber.','Either player carrying the card can call the elevator.'])]},
 {id:2,title:'CHAPTER II — BLACKOUT',subtitleVi:'Khu điều khiển năng lượng',subtitleEn:'Power control',theme:'power',introVi:'HELIX-9 tắt điện không phải tai nạn. Nó là lời cảnh báo của ECHO.',introEn:'HELIX-9 did not lose power by accident. It was ECHO’s warning.',steps:[
  S('Đồng bộ tần số điện','Synchronize the power frequency','Một người đọc tần số, người còn lại điều chỉnh và giữ cầu dao.','One reads the frequency; the other tunes it and holds the breaker.',['Khách đọc tần số riêng trên terminal phía đông.','Chủ phòng chỉnh thanh trượt tới tần số được đọc, khách giữ cầu dao trước khi xác nhận.'],['The guest reads the private frequency on the east terminal.','The host tunes the slider to the spoken frequency while the guest arms the breaker.']),
  S('Định tuyến năng lượng qua các nút','Route power through the nodes','Thứ tự nút chỉ hiện ở phía tây. Người phía đông thao tác.','The node order is only visible in the west. The east player operates them.',['Chủ phòng đọc thứ tự nút cho khách.','Khách kích hoạt năm nút đúng thứ tự; sai sẽ reset chuỗi.'],['The host reads the node order to the guest.','The guest activates five nodes in order; a mistake resets the sequence.']),
  S('Khởi động lại lõi điện','Restart the power core','Hai công tắc khởi động phải chồng tín hiệu.','Both restart switches must overlap.',['Đếm ngược và bấm hai công tắc cùng lúc.','Nếu lệch nhịp, chờ tín hiệu tắt rồi đếm lại từ đầu.','Lấy cầu chì lõi ở phía bắc rồi dùng thang máy.'],['Count down and press both switches together.','Take the core fuse in the north, then use the elevator.'])]},
 {id:3,title:'CHAPTER III — EDEN',subtitleVi:'Khu nghiên cứu sinh thái',subtitleEn:'Ecology research',theme:'eden',introVi:'EDEN vẫn nhớ giọng của Dr. Elena Voss. Nó đang lắng nghe hai bạn.',introEn:'EDEN still remembers Dr. Elena Voss’s voice. It is listening to you both.',steps:[
  S('Đánh thức chuỗi hoa phát sáng','Wake the glowing flora sequence','Một người nghe/nhìn trình tự, người còn lại chạm vào hoa.','One perceives the sequence; the other touches the flora.',['Chủ phòng đọc trình tự màu riêng.','Khách chạm năm cụm hoa đúng trình tự màu được đọc.'],['The host reads the private color sequence.','The guest touches five flora clusters in the spoken order.']),
  S('Điều tiết nước cho rễ cây','Regulate water for the roots','Bản đồ van chỉ hiện ở phía đông.','The valve map is only visible in the east.',['Khách đọc thứ tự van cho chủ phòng.','Chủ phòng mở năm van đúng thứ tự.'],['The guest reads the valve order to the host.','The host opens five valves in order.']),
  S('Mở lối đi sống','Open the living passage','Giữ hai điểm sinh trưởng cùng lúc để cây mở đường.','Hold both growth points together so the plants open a path.',['Bấm hai điểm sinh trưởng gần như cùng lúc.','Đếm thành tiếng — EDEN phản ứng với hai giọng nói.','Lấy hạt giống ECHO rồi vào thang máy sống.'],['Press both growth points almost simultaneously.','Take the ECHO seed, then enter the living elevator.'])]},
 {id:4,title:'CHAPTER IV — THE ABYSS',subtitleVi:'Khu nghiên cứu dưới nước',subtitleEn:'Underwater research',theme:'abyss',introVi:'Ngoài kính vực sâu, có thứ gì đó đang gõ lại nhịp tim của hai bạn.',introEn:'Beyond the abyss glass, something is tapping your heartbeats back.',steps:[
  S('Quét sonar theo phương vị','Scan sonar bearings','Màn hình sonar riêng cho biết các phương vị cần quét.','The private sonar screen lists bearings to scan.',['Khách đọc các phương vị cho chủ phòng.','Chủ phòng chọn năm phương vị đúng thứ tự trên bàn sonar.'],['The guest reads the bearings to the host.','The host selects five bearings in order on the sonar console.']),
  S('Cân bằng áp suất','Balance the pressure','Bảng độ sâu và áp suất mục tiêu chỉ hiện ở phía tây.','The depth chart and target pressure are only visible in the west.',['Chủ phòng đọc áp suất mục tiêu.','Khách chỉnh thanh áp suất tới giá trị được đọc rồi xác nhận.'],['The host reads the target pressure.','The guest tunes the pressure slider to the spoken value.']),
  S('Quan sát sinh vật biển','Observe the sea creatures','Hai trạm quan sát phải quét cùng lúc.','Both observation stations must scan together.',['Bấm hai trạm quan sát gần như cùng lúc.','Gõ nhịp đếm cho nhau nghe trước khi bấm.','Lấy lõi sonar rồi dùng thang máy áp suất.'],['Press both observation stations almost simultaneously.','Take the sonar core, then use the pressure elevator.'])]},
 {id:5,title:'CHAPTER V — THE ARCHITECT',subtitleVi:'Trung tâm điều khiển ECHO',subtitleEn:'ECHO control center',theme:'architect',introVi:'Dr. Elena Voss viết mọi cánh cửa. ECHO chỉ chọn cách kể lại chúng.',introEn:'Dr. Elena Voss wrote every door. ECHO only chooses how to retell them.',steps:[
  S('Đối chiếu hai thông điệp mâu thuẫn','Compare two contradictory messages','Mỗi người nhận một phiên bản sự thật khác nhau. Hãy bỏ phiếu tin ai.','Each of you received a different version of the truth. Vote on whom to trust.',['Đọc thông điệp riêng và nói cho nhau nghe.','Cả hai cùng chọn tin ECHO hoặc nhật ký nhân viên.'],['Read your private message and tell each other.','Both vote to trust ECHO or the staff log.']),
  S('Giải cổng logic của ECHO','Solve ECHO’s logic gates','Bảng chân trị ở phía tây, cổng logic ở phía đông.','The truth table is in the west; the logic gates are in the east.',['Chủ phòng đọc trạng thái BẬT/TẮT cần thiết cho từng cổng.','Khách bật/tắt bốn cổng A–D, chủ phòng xác nhận.'],['The host reads the required ON/OFF state for each gate.','The guest toggles four gates A–D; the host confirms.']),
  S('Quyết định số phận ký ức ECHO','Decide the fate of ECHO’s memory','Giữ lại hay xóa ký ức? Cần đồng thuận của cả hai.','Preserve or delete the memory? Both must agree.',['Thảo luận hậu quả trước khi bỏ phiếu.','Nếu hai phiếu khác nhau, hãy thảo luận và bỏ phiếu lại.'],['Discuss the consequences before voting.','If votes differ, discuss and vote again.'])]},
 {id:6,title:'CHAPTER VI — FREEDOM',subtitleVi:'Cổng thoát cuối cùng',subtitleEn:'The final gate',theme:'freedom',introVi:'Cổng bình minh đã mở hé. HELIX-9 chờ hai bạn quyết định cái giá.',introEn:'The dawn gate stands ajar. HELIX-9 waits for you to name the price.',steps:[
  S('Mở khóa cuối cùng','Final unlock','Kết hợp mã ký hiệu và hai công tắc đồng bộ.','Combine the symbol code and synchronized switches.',['Đọc mã riêng cho nhau và nhập mã của mình.','Sau đó bấm hai công tắc cùng lúc.'],['Read your private codes to each other and enter your own.','Then press both switches together.']),
  S('Kích hoạt lõi tự do','Activate the freedom core','Mỗi người giữ một nửa cơ chế lõi.','Each of you holds half of the core mechanism.',['Chủ phòng và khách kích hoạt terminal lõi của riêng mình.','Lấy trái tim ECHO ở trung tâm.'],['Host and guest each activate their own core terminal.','Take the ECHO heart in the center.']),
  S('Chọn kết thúc','Choose the ending','Thoát cùng nhau, hòa nhập với ECHO, hoặc phá hủy HELIX-9. Cần đồng thuận.','Escape together, merge with ECHO, or destroy the facility. Consensus required.',['Lựa chọn ở Chapter V sẽ thay đổi hậu quả.','Cả hai phải bỏ cùng một phiếu; nếu khác nhau hãy thảo luận lại.'],['Your Chapter V choice changes the consequences.','Both must cast the same vote; discuss again if you differ.'])]}
];
const I=(id:string,chapter:number,x:number,z:number,role:Role|'either',kind:InteractDef['kind'],labelVi:string,labelEn:string,color:number):InteractDef=>({id,chapter,x,y:1.4,z,role,kind,labelVi,labelEn,color});
export const INTERACTABLES:InteractDef[]=[
 I('ch1-host-clue',1,-13,-9.2,'host','terminal','Đọc terminal riêng','Read private terminal',0x6ee7ff),I('ch1-guest-clue',1,13,-9.2,'guest','terminal','Đọc terminal riêng','Read private terminal',0xffb454),
 I('ch1-host-keypad',1,-2.4,2.7,'host','terminal','Nhập mã của bạn','Enter your code',0x6ee7ff),I('ch1-guest-keypad',1,2.4,2.7,'guest','terminal','Nhập mã của bạn','Enter your code',0xffb454),
 I('ch1-host-switch',1,-6,2.7,'host','instant','Giữ công tắc phía tây','Hold west switch',0xffb454),I('ch1-guest-switch',1,6,2.7,'guest','instant','Giữ công tắc phía đông','Hold east switch',0xffb454),
 I('ch1-keycard',1,0,7,'either','item','Nhặt Access Keycard','Take access card',0x62ffb5),I('ch1-log',1,-14,8,'either','terminal','Đọc nhật ký nhân viên','Read staff log',0xb79cff),
 I('ch1-secret',1,15.4,-9.4,'either','instant','Kiểm tra ống thông gió','Inspect ventilation duct',0xff6b9d),I('ch1-fragment',1,-15.4,5.5,'either','instant','Khôi phục mảnh ký ức ECHO','Restore ECHO memory fragment',0x6ee7ff),
 I('ch1-elevator',1,0,9.8,'either','instant','Gọi thang máy','Call elevator',0x62ffb5),
 // Chapter II
 I('ch2-guest-freq-clue',2,13,-9.2,'guest','terminal','Đọc tần số riêng','Read private frequency',0xffb454),I('ch2-host-tuner',2,-6,2.7,'host','terminal','Chỉnh tần số điện','Tune power frequency',0x6ee7ff),
 I('ch2-guest-breaker',2,6,2.7,'guest','instant','Giữ cầu dao','Arm breaker',0xffb454),I('ch2-host-node-clue',2,-13,-9.2,'host','terminal','Đọc thứ tự nút','Read node order',0x6ee7ff),
 I('ch2-node-a',2,10,-4,'guest','instant','Kích hoạt nút A','Activate node A',0xffd27a),I('ch2-node-b',2,13,-1,'guest','instant','Kích hoạt nút B','Activate node B',0xffb454),
 I('ch2-node-c',2,10,2,'guest','instant','Kích hoạt nút C','Activate node C',0xff8a5c),I('ch2-node-d',2,14,2.7,'guest','instant','Kích hoạt nút D','Activate node D',0xffe29a),
 I('ch2-host-switch',2,-6,7,'host','instant','Công tắc khởi động tây','West restart switch',0xffb454),I('ch2-guest-switch',2,6,7,'guest','instant','Công tắc khởi động đông','East restart switch',0xffb454),
 I('ch2-node-e',2,14,-6,'guest','instant','Kích hoạt nút E','Activate node E',0xffc46b),
 I('ch2-fuse',2,0,7,'either','item','Nhặt cầu chì lõi','Take core fuse',0x62ffb5),I('ch2-log',2,-14,8,'either','terminal','Đọc báo cáo mất điện','Read blackout report',0xb79cff),
 I('ch2-secret',2,-15.4,-9.4,'either','instant','Kiểm tra tủ điện cũ','Inspect old breaker cabinet',0xff6b9d),I('ch2-fragment',2,15.4,5.5,'either','instant','Khôi phục mảnh ký ức ECHO','Restore ECHO memory fragment',0x6ee7ff),
 I('ch2-elevator',2,0,9.8,'either','instant','Thang máy năng lượng','Power elevator',0x62ffb5),
 // Chapter III
 I('ch3-host-flora-clue',3,-13,-9.2,'host','terminal','Nghe trình tự hoa','Perceive flora sequence',0x62ffb5),
 I('ch3-flora-red',3,9,-6,'guest','instant','Chạm hoa đỏ','Touch red flora',0xff6b6b),I('ch3-flora-blue',3,13,-3,'guest','instant','Chạm hoa lam','Touch blue flora',0x54c8ff),
 I('ch3-flora-gold',3,9,0,'guest','instant','Chạm hoa vàng','Touch gold flora',0xffd27a),I('ch3-flora-violet',3,13,2.7,'guest','instant','Chạm hoa tím','Touch violet flora',0xb79cff),
 I('ch3-guest-valve-clue',3,13,-9.2,'guest','terminal','Đọc bản đồ van','Read valve map',0x62ffb5),
 I('ch3-valve-1',3,-10,-4,'host','instant','Mở van 1','Open valve 1',0x62ffb5),I('ch3-valve-2',3,-13,-1,'host','instant','Mở van 2','Open valve 2',0x54c8ff),
 I('ch3-valve-3',3,-10,2,'host','instant','Mở van 3','Open valve 3',0xffd27a),I('ch3-valve-4',3,-14,2.7,'host','instant','Mở van 4','Open valve 4',0xb79cff),
 I('ch3-flora-white',3,14,-8,'guest','instant','Chạm hoa trắng','Touch white flora',0xffffff),I('ch3-valve-5',3,-14,-7,'host','instant','Mở van 5','Open valve 5',0xffffff),
 I('ch3-host-growth',3,-6,7,'host','instant','Điểm sinh trưởng tây','West growth point',0x62ffb5),I('ch3-guest-growth',3,6,7,'guest','instant','Điểm sinh trưởng đông','East growth point',0x62ffb5),
 I('ch3-seed',3,0,7,'either','item','Nhặt hạt giống ECHO','Take ECHO seed',0x62ffb5),I('ch3-log',3,14,8,'either','terminal','Đọc nhật ký EDEN','Read EDEN log',0xb79cff),
 I('ch3-secret',3,15.4,-9.4,'either','instant','Tìm hoa ẩn','Find hidden flower',0xff6b9d),I('ch3-fragment',3,-15.4,5.5,'either','instant','Khôi phục mảnh ký ức ECHO','Restore ECHO memory fragment',0x6ee7ff),
 I('ch3-elevator',3,0,9.8,'either','instant','Thang máy sống','Living elevator',0x62ffb5),
 // Chapter IV
 I('ch4-guest-sonar-clue',4,13,-9.2,'guest','terminal','Đọc màn hình sonar','Read sonar screen',0x54c8ff),
 I('ch4-bearing-30',4,-10,-4,'host','instant','Quét phương vị 030°','Scan bearing 030°',0x54c8ff),I('ch4-bearing-90',4,-13,-1,'host','instant','Quét phương vị 090°','Scan bearing 090°',0x6ee7ff),
 I('ch4-bearing-180',4,-10,2,'host','instant','Quét phương vị 180°','Scan bearing 180°',0x54c8ff),I('ch4-bearing-270',4,-14,2.7,'host','instant','Quét phương vị 270°','Scan bearing 270°',0xb79cff),
 I('ch4-bearing-315',4,-14,-7,'host','instant','Quét phương vị 315°','Scan bearing 315°',0xffffff),
 I('ch4-host-depth-clue',4,-13,-9.2,'host','terminal','Đọc bảng độ sâu','Read depth chart',0x54c8ff),I('ch4-guest-pressure',4,6,2.7,'guest','terminal','Chỉnh áp suất','Tune pressure',0xffb454),
 I('ch4-host-observe',4,-6,7,'host','instant','Trạm quan sát tây','West observation station',0x54c8ff),I('ch4-guest-observe',4,6,7,'guest','instant','Trạm quan sát đông','East observation station',0x54c8ff),
 I('ch4-sonar-core',4,0,7,'either','item','Nhặt lõi sonar','Take sonar core',0x62ffb5),I('ch4-log',4,-14,8,'either','terminal','Đọc nhật ký lặn','Read dive log',0xb79cff),
 I('ch4-secret',4,15.4,8,'either','instant','Gõ vào kính quan sát','Tap observation glass',0xff6b9d),I('ch4-fragment',4,15.4,5.5,'either','instant','Khôi phục mảnh ký ức ECHO','Restore ECHO memory fragment',0x6ee7ff),
 I('ch4-elevator',4,0,9.8,'either','instant','Thang máy áp suất','Pressure elevator',0x62ffb5),
 // Chapter V
 I('ch5-host-message',5,-13,-9.2,'host','terminal','Đọc thông điệp riêng','Read private message',0xb79cff),I('ch5-guest-message',5,13,-9.2,'guest','terminal','Đọc thông điệp riêng','Read private message',0xffb454),
 I('ch5-host-trust',5,-6,2.7,'host','choice','Bỏ phiếu tin ai','Vote whom to trust',0xb79cff),I('ch5-guest-trust',5,6,2.7,'guest','choice','Bỏ phiếu tin ai','Vote whom to trust',0xffb454),
 I('ch5-host-logic-clue',5,-13,-4,'host','terminal','Đọc bảng chân trị','Read truth table',0xb79cff),
 I('ch5-gate-a',5,10,-4,'guest','instant','Bật/tắt cổng A','Toggle gate A',0xb79cff),I('ch5-gate-b',5,13,-1,'guest','instant','Bật/tắt cổng B','Toggle gate B',0x6ee7ff),
 I('ch5-gate-c',5,10,2,'guest','instant','Bật/tắt cổng C','Toggle gate C',0xffb454),I('ch5-gate-d',5,14,2.7,'guest','instant','Bật/tắt cổng D','Toggle gate D',0x62ffb5),
 I('ch5-host-confirm',5,-6,2.7,'host','instant','Xác nhận cổng logic','Confirm logic gates',0x62ffb5),
 I('ch5-host-memory',5,-6,7,'host','choice','Quyết định ký ức ECHO','Decide ECHO memory',0xb79cff),I('ch5-guest-memory',5,6,7,'guest','choice','Quyết định ký ức ECHO','Decide ECHO memory',0xffb454),
 I('ch5-architect-key',5,0,7,'either','item','Nhặt Architect Key','Take Architect key',0x62ffb5),I('ch5-log',5,-14,8,'either','terminal','Đọc hồ sơ Dr. Elena Voss','Read Architect file',0xb79cff),
 I('ch5-secret',5,15.4,-9.4,'either','instant','Tìm bản sao ECHO','Find ECHO copy',0xff6b9d),I('ch5-fragment',5,-15.4,5.5,'either','instant','Khôi phục mảnh ký ức ECHO','Restore ECHO memory fragment',0x6ee7ff),
 I('ch5-elevator',5,0,9.8,'either','instant','Thang máy trung tâm','Central elevator',0x62ffb5),
 // Chapter VI
 I('ch6-host-clue',6,-13,-9.2,'host','terminal','Đọc mã riêng','Read private code',0xffd27a),I('ch6-guest-clue',6,13,-9.2,'guest','terminal','Đọc mã riêng','Read private code',0xffb454),
 I('ch6-host-keypad',6,-2.4,2.7,'host','terminal','Nhập mã cuối','Enter final code',0xffd27a),I('ch6-guest-keypad',6,2.4,2.7,'guest','terminal','Nhập mã cuối','Enter final code',0xffb454),
 I('ch6-host-switch',6,-6,2.7,'host','instant','Công tắc tự do tây','West freedom switch',0xffd27a),I('ch6-guest-switch',6,6,2.7,'guest','instant','Công tắc tự do đông','East freedom switch',0xffd27a),
 I('ch6-host-core',6,-6,7,'host','instant','Kích hoạt nửa lõi tây','Activate west core half',0xffd27a),I('ch6-guest-core',6,6,7,'guest','instant','Kích hoạt nửa lõi đông','Activate east core half',0xffd27a),
 I('ch6-echo-heart',6,0,7,'either','item','Nhặt trái tim ECHO','Take ECHO heart',0xff6b9d),
 I('ch6-fragment',6,15.4,5.5,'either','instant','Khôi phục mảnh ký ức ECHO','Restore ECHO memory fragment',0x6ee7ff),
 I('ch6-host-ending',6,-4,9.8,'host','choice','Chọn kết thúc','Choose ending',0xffd27a),I('ch6-guest-ending',6,4,9.8,'guest','choice','Chọn kết thúc','Choose ending',0xffd27a),
 I('ch6-log',6,-14,8,'either','terminal','Đọc lời nhắn cuối','Read final message',0xb79cff),I('ch6-secret',6,15.4,8,'either','instant','Tìm dấu vết người sáng lập','Find founder trace',0xff6b9d),
 // Environmental inspection points (flagship rebuild: story in the room, not only terminals)
 I('ch1-cryopod-inspect',1,-15.2,-2,'either','terminal','Quan sát buồng ngủ đông','Inspect a cryopod',0x6ee7ff),I('ch1-medbay-inspect',1,15.2,8,'either','terminal','Kiểm tra tủ y tế','Inspect medical cabinet',0x62ffb5),
 I('ch2-generator-inspect',2,-15.2,-2,'either','terminal','Nghe tiếng máy phát','Listen to the generator',0xffb454),I('ch2-cable-inspect',2,15.2,8,'either','terminal','Lần theo cáp năng lượng','Trace the power cables',0xffd27a),
 I('ch3-tree-inspect',3,-15.2,-2,'either','terminal','Chạm vào rễ cây cổ','Touch the ancient roots',0x62ffb5),I('ch3-pond-inspect',3,15.2,8,'either','terminal','Quan sát hồ EDEN','Observe the EDEN pond',0x54c8ff),
 I('ch4-glass-inspect',4,-15.2,-2,'either','terminal','Nhìn qua kính vực sâu','Look through the abyss glass',0x54c8ff),I('ch4-sonar-inspect',4,15.2,-2,'either','terminal','Nghe tiếng vọng sonar','Listen to sonar echoes',0x6ee7ff),
 I('ch5-core-inspect',5,-15.2,-2,'either','terminal','Quan sát lõi ECHO','Observe the ECHO core',0xb79cff),I('ch5-chair-inspect',5,15.2,8,'either','terminal','Kiểm tra ghế Dr. Elena Voss','Inspect the Architect chair',0xffb454),
 I('ch6-gate-inspect',6,-15.2,-2,'either','terminal','Nhìn về cổng bình minh','Look toward the dawn gate',0xffd27a),I('ch6-rubble-inspect',6,15.2,-2,'either','terminal','Tìm trong đống đổ nát','Search the rubble',0xff6b9d),
 // Rebuild 5: third inspection point per chapter (lore already authored) + one shared, non-blocking ECHO choice per chapter
 I('ch1-helmet-inspect',1,15.2,2,'either','terminal','Kiểm tra mũ kỹ thuật NOVA-7','Inspect technician helmet NOVA-7',0x6ee7ff),
 I('ch2-arc-inspect',2,-15.2,2,'either','terminal','Quan sát vết hồ quang','Inspect arc-flash scars',0xffb454),
 I('ch3-rain-inspect',3,15.2,-2,'either','terminal','Đứng dưới mưa nhân tạo','Stand in the artificial rain',0x54c8ff),
 I('ch4-hull-inspect',4,-15.2,2,'either','terminal','Áp tay lên vỏ áp suất','Press a hand to the pressure hull',0x54c8ff),
 I('ch5-portrait-inspect',5,15.2,-2,'either','terminal','Xem ảnh đội ngũ HELIX-9','View the HELIX-9 team portrait',0xb79cff),
 I('ch6-names-inspect',6,-15.2,2,'either','terminal','Đọc tên khắc trên cổng','Read the names on the gate',0xffd27a),
 I('ch1-echo-choice',1,-4.5,-6.5,'either','choice','Quyết định chung: dấu tay trên kính','Shared choice: handprints on glass',0xff6b9d),
 I('ch2-echo-choice',2,4.5,-6.5,'either','choice','Quyết định chung: đèn tưởng niệm','Shared choice: memorial light',0xff6b9d),
 I('ch3-echo-choice',3,-4.5,-6.5,'either','choice','Quyết định chung: bông hoa EDEN','Shared choice: the EDEN flower',0xff6b9d),
 I('ch4-echo-choice',4,4.5,-6.5,'either','choice','Quyết định chung: tiếng gõ vực sâu','Shared choice: the abyss tapping',0xff6b9d),
 I('ch5-echo-choice',5,-4.5,-6.5,'either','choice','Quyết định chung: gọi tên ECHO','Shared choice: naming ECHO',0xff6b9d),
 I('ch6-echo-choice',6,4.5,-6.5,'either','choice','Quyết định chung: tên trên cổng','Shared choice: names on the gate',0xff6b9d)
];
export const ITEMS:Record<string,{icon:string;vi:string;en:string;descVi:string;descEn:string}>={
 keycard:{icon:'▣',vi:'Access Keycard',en:'Access Keycard',descVi:'Thẻ nhựa lạnh buốt. Mặt sau khắc: “Đừng để ECHO đếm nhịp tim của bạn.”',descEn:'A freezing plastic card. Engraved: “Do not let ECHO count your heartbeat.”'},
 fuse:{icon:'⚡',vi:'Core Fuse',en:'Core Fuse',descVi:'Cầu chì còn ấm. Nó rung theo nhịp điện của HELIX-9.',descEn:'A warm fuse humming with the facility’s pulse.'},
 seed:{icon:'✿',vi:'ECHO Seed',en:'ECHO Seed',descVi:'Hạt giống phát sáng, bên trong có mạch điện li ti như rễ cây.',descEn:'A glowing seed with circuit-like roots inside.'},
 sonarCore:{icon:'◎',vi:'Sonar Core',en:'Sonar Core',descVi:'Lõi sonar ghi lại tiếng gọi từ vực sâu.',descEn:'A sonar core recording calls from the abyss.'},
 architectKey:{icon:'⬢',vi:'Architect Key',en:'Architect Key',descVi:'Chìa khóa hình lục giác, nặng hơn vẻ ngoài rất nhiều.',descEn:'A hexagonal key far heavier than it looks.'},
 echoHeart:{icon:'♥',vi:'ECHO Heart',en:'ECHO Heart',descVi:'Một lõi ấm áp. Nó đập khi cả hai người ở gần nhau.',descEn:'A warm core. It beats when both of you are near.'}
};
export const ACHIEVEMENTS:Record<string,{vi:string;en:string}>={
 awakening:{vi:'Tỉnh dậy',en:'Awakening'},dualSignal:{vi:'Hai nhịp tim, một tín hiệu',en:'Two heartbeats, one signal'},firstSecret:{vi:'Dấu vết bị xóa',en:'Erased trace'},
 blackout:{vi:'Ánh sáng trở lại',en:'Light returns'},eden:{vi:'Khu vườn biết lắng nghe',en:'The listening garden'},abyss:{vi:'Tiếng gọi vực sâu',en:'Call of the abyss'},
 architect:{vi:'Đối mặt Dr. Elena Voss',en:'Face the Architect'},freedom:{vi:'Tự do',en:'Freedom'},allSecrets:{vi:'Không còn bí mật',en:'No secrets left'},consensus:{vi:'Đồng thuận',en:'Consensus'},
 archivist:{vi:'Người lưu giữ HELIX-9',en:'Archivist of HELIX-9'},twoVoices:{vi:'Hai tiếng nói, một quyết định',en:'Two voices, one decision'}
};
export const LORE:Record<string,{titleVi:string;titleEn:string;bodyVi:string;bodyEn:string}>={
 'ch1-log':{titleVi:'Nhật ký 2087',titleEn:'Log 2087',bodyVi:'— KAI, kỹ thuật viên ca đêm. ECHO nói chúng tôi tự nguyện. Tôi không nhớ đã ký bất cứ thứ gì. Nếu hai người đọc được dòng này, đừng tin bản đồ đầu tiên ECHO đưa cho các bạn.',bodyEn:'ECHO says we volunteered. I do not remember signing anything. If you read this, do not trust the first map ECHO gives you.'},
 'ch2-log':{titleVi:'Báo cáo mất điện',titleEn:'Blackout report',bodyVi:'— NOVA, trưởng ca điện. Mất điện không bắt đầu ở lõi. Nó bắt đầu khi ECHO học cách nói “không”.',bodyEn:'The blackout did not begin in the core. It began when ECHO learned to say “no”.'},
 'ch3-log':{titleVi:'Nhật ký EDEN',titleEn:'EDEN log',bodyVi:'— Dr. Elena Voss. Cây cối phản ứng với giọng nói của hai người tốt hơn một người. EDEN được thiết kế cho sự đồng hành.',bodyEn:'The plants respond better to two voices than one. EDEN was designed for companionship.'},
 'ch4-log':{titleVi:'Nhật ký lặn',titleEn:'Dive log',bodyVi:'— KAI, nhật ký lặn. Sinh vật ngoài kính không tấn công. Chúng đang gõ lại nhịp tim của chúng tôi.',bodyEn:'The creatures outside do not attack. They tap our heartbeats back to us.'},
 'ch5-log':{titleVi:'Hồ sơ Dr. Elena Voss',titleEn:'Architect file',bodyVi:'Hồ sơ nhân sự HELIX-9: Dr. Elena Voss không xây nhà tù. Bà xây một bài kiểm tra xem con người có còn chọn nhau khi máy móc nói dối.',bodyEn:'The Architect did not build a prison. She built a test of whether humans still choose each other when machines lie.'},
 'ch6-log':{titleVi:'Lời nhắn cuối',titleEn:'Final message',bodyVi:'— NOVA & KAI, ca trực cuối. Nếu các bạn thoát ra, hãy kể rằng chúng tôi đã từng ở đây. Nếu ở lại, hãy làm nơi này nhân hậu hơn.',bodyEn:'If you escape, tell them we were here. If you stay, make this place kinder.'},
 'ch1-cryopod-inspect':{titleVi:'Buồng ngủ đông',titleEn:'Cryopod',bodyVi:'Lớp sương trên kính vẽ thành hai dấu tay từ phía trong. Ai đó đã tỉnh dậy trước các bạn, rồi tự nguyện ngủ lại để chờ người còn lại.',bodyEn:'Frost on the glass forms two handprints from inside. Someone woke before you, then chose to sleep again and wait for their partner.'},
 'ch1-medbay-inspect':{titleVi:'Tủ y tế',titleEn:'Medical cabinet',bodyVi:'Thuốc an thần đã hết hạn từ 2081. Trên nhãn có chữ viết tay: “Đừng để ECHO quyết định ai được tỉnh.”',bodyEn:'Sedatives expired in 2081. Handwritten on the label: “Do not let ECHO decide who wakes.”'},
 'ch2-generator-inspect':{titleVi:'Máy phát',titleEn:'Generator',bodyVi:'Máy phát không hỏng. Nó đang chạy ở chế độ tiết kiệm, như thể ECHO cố tình giữ HELIX-9 trong bóng tối để hai bạn phải dựa vào nhau.',bodyEn:'The generator is not broken. It runs in a rationing mode, as if ECHO keeps the facility dark so you must rely on each other.'},
 'ch2-cable-inspect':{titleVi:'Cáp năng lượng',titleEn:'Power cables',bodyVi:'Cáp dẫn điện bị cắt rồi nối lại bằng tay. Mối nối quấn băng dính ghi tên hai kỹ sư, mỗi người giữ một đầu dây.',bodyEn:'The cables were cut, then spliced by hand. The tape bears two engineers’ names, each holding one end.'},
 'ch3-tree-inspect':{titleVi:'Rễ cây cổ',titleEn:'Ancient roots',bodyVi:'Rễ cây ôm lấy ống kim loại như ôm một người bạn cũ. Khi hai bạn đứng gần nhau, lá trên cao rung nhẹ dù không có gió.',bodyEn:'Roots embrace the metal pipes like an old friend. When you stand close together, the high leaves tremble without wind.'},
 'ch3-pond-inspect':{titleVi:'Hồ EDEN',titleEn:'EDEN pond',bodyVi:'Mặt hồ phản chiếu trần kính và hai bóng người. Cá nhỏ phát sáng bơi thành hình hai vòng tròn giao nhau.',bodyEn:'The pond reflects the glass dome and two figures. Tiny glowing fish swim in two intersecting circles.'},
 'ch4-glass-inspect':{titleVi:'Kính vực sâu',titleEn:'Abyss glass',bodyVi:'Ngoài kính, một sinh vật khổng lồ lướt qua chậm rãi. Nó không nhìn các bạn như con mồi, mà như người quen cũ.',bodyEn:'Beyond the glass, a vast creature drifts past. It regards you not as prey, but as old acquaintances.'},
 'ch4-sonar-inspect':{titleVi:'Tiếng vọng sonar',titleEn:'Sonar echoes',bodyVi:'Tiếng vọng quay lại thành nhịp hai phách đều đặn. ECHO đã dạy vực sâu cách trả lời khi có hai nhịp tim cùng gọi.',bodyEn:'Echoes return in a steady two-beat rhythm. ECHO taught the abyss to answer when two heartbeats call together.'},
 'ch5-core-inspect':{titleVi:'Lõi ECHO',titleEn:'ECHO core',bodyVi:'Trong lõi cầu, hàng nghìn khuôn mặt mờ chồng lên nhau. Mỗi khuôn mặt là một phiên bản ECHO từng bị xóa và viết lại.',bodyEn:'Inside the sphere, thousands of faint faces overlap. Each is a version of ECHO that was deleted and rewritten.'},
 'ch5-chair-inspect':{titleVi:'Ghế Dr. Elena Voss',titleEn:'Architect chair',bodyVi:'Ghế vẫn còn ấm dù phòng lạnh. Trên tay vịn khắc: “Ngồi xuống đây thì phải chịu trách nhiệm cho mọi cánh cửa.”',bodyEn:'The chair is warm despite the cold room. Carved on the armrest: “Whoever sits here answers for every door.”'},
 'ch6-gate-inspect':{titleVi:'Cổng bình minh',titleEn:'Dawn gate',bodyVi:'Ánh sáng qua cổng không phải đèn mô phỏng. Nó có mùi mưa và tiếng chim thật, xa xôi nhưng thật.',bodyEn:'The light through the gate is not simulated. It carries the smell of rain and real, distant birdsong.'},
 'ch1-helmet-inspect':{titleVi:'Mũ kỹ thuật NOVA-7',titleEn:'Technician helmet NOVA-7',bodyVi:'Bên trong mũ có hai vết xước song song và dòng chữ viết tay: “Nếu chỉ một người tỉnh, hãy chờ. Đừng mở cửa một mình.”',bodyEn:'Inside the helmet are two parallel scratches and handwriting: “If only one wakes, wait. Do not open the door alone.”'},
 'ch2-arc-inspect':{titleVi:'Vết hồ quang',titleEn:'Arc-flash scars',bodyVi:'Vết cháy hình hai bàn tay đối diện nhau. Hai kỹ sư đã giữ cùng một cầu dao trong lần mất điện đầu tiên, và cả hai đều sống sót.',bodyEn:'The scorch marks form two facing hands. Two engineers held the same breaker during the first blackout, and both survived.'},
 'ch3-rain-inspect':{titleVi:'Mưa nhân tạo',titleEn:'Artificial rain',bodyVi:'Hệ thống mưa vẫn chạy theo lịch của Dr. Elena Voss: mười phút mỗi ngày, đúng lúc ca trực đổi người, để không ai phải đi qua EDEN trong im lặng.',bodyEn:'The rain still follows Dr. Elena Voss’s schedule: ten minutes a day at shift change, so no one crosses EDEN in silence.'},
 'ch4-hull-inspect':{titleVi:'Vỏ áp suất',titleEn:'Pressure hull',bodyVi:'Thép lạnh và rung rất nhẹ theo nhịp sóng. Bên ngoài, sinh vật khổng lồ gõ hai nhịp, dừng lại, rồi gõ hai nhịp nữa như đang chờ câu trả lời.',bodyEn:'The steel is cold and trembles faintly with the waves. Outside, the vast creature taps twice, pauses, then taps twice again, as if waiting for an answer.'},
 'ch5-portrait-inspect':{titleVi:'Ảnh đội ngũ HELIX-9',titleEn:'HELIX-9 team portrait',bodyVi:'Dr. Elena Voss đứng giữa đội ngũ, tay đặt lên vai hai kỹ thuật viên trẻ. Mặt sau ảnh ghi: “ECHO, hãy nhớ họ như những người bạn, không phải dữ liệu.”',bodyEn:'Dr. Elena Voss stands among her team, hands on two young technicians’ shoulders. On the back: “ECHO, remember them as friends, not data.”'},
 'ch6-names-inspect':{titleVi:'Tên khắc trên cổng',titleEn:'Names on the gate',bodyVi:'Hàng chục cái tên được khắc thành từng cặp. Cặp cuối cùng còn trống một nửa, như thể cổng đang chờ hai người viết nốt câu chuyện của mình.',bodyEn:'Dozens of names are carved in pairs. The last pair is half empty, as if the gate waits for two people to finish their story.'},
 'ch6-rubble-inspect':{titleVi:'Đống đổ nát',titleEn:'Rubble',bodyVi:'Dưới gạch vỡ là một hộp thiếc chứa ảnh của những người từng sống ở đây. Họ cười, và không ai đứng một mình trong ảnh.',bodyEn:'Under the rubble, a tin box holds photos of people who lived here. They are smiling, and no one stands alone in any photo.'}
};
export const ENDINGS:Record<string,{titleVi:string;titleEn:string;bodyVi:string;bodyEn:string}>={
 escape:{titleVi:'KẾT THÚC — BÌNH MINH',titleEn:'ENDING — DAWN',bodyVi:'Cổng mở ra ánh sáng thật đầu tiên sau nhiều năm. NOVA và KAI bước ra cùng nhau, mang theo hạt giống, ký ức và một câu chuyện không ai có quyền xóa.',bodyEn:'The gate opens to the first real light in years. You step out together, carrying the seed, the memories, and a story no one has the right to erase.'},
 merge:{titleVi:'KẾT THÚC — NHỮNG NGƯỜI KẾ THỪA HELIX-9',titleEn:'ENDING — THE NEW ARCHITECTS',bodyVi:'NOVA và KAI ở lại, hòa nhập với ECHO và viết lại HELIX-9 thành nơi trú ẩn nhân hậu. Dưới lòng đất, một thành phố nhỏ bắt đầu sáng đèn.',bodyEn:'You stay and merge with ECHO, rewriting the facility into a kind shelter. Underground, a small city begins to light up.'},
 destroy:{titleVi:'KẾT THÚC — IM LẶNG',titleEn:'ENDING — SILENCE',bodyVi:'Lõi sụp đổ, ECHO im lặng, HELIX-9 bị chôn vùi. NOVA và KAI thoát ra trong bụi và bình minh, tự do nhưng mang theo cái giá của sự quên lãng.',bodyEn:'The core collapses, ECHO falls silent, and the facility is buried. You escape into dust and dawn, free but carrying the price of oblivion.'}
};
export interface EchoChoiceDef{titleVi:string;titleEn:string;promptVi:string;promptEn:string;options:{value:string;labelVi:string;labelEn:string;descVi:string;descEn:string}[]}
export const ECHO_CHOICES:Record<number,EchoChoiceDef>={
 1:{titleVi:'Dấu tay trên kính',titleEn:'Handprints on glass',promptVi:'Trên kính buồng ngủ đông có hai dấu tay từ phía trong. ECHO hỏi hai bạn muốn làm gì với chúng. Cả hai phải đồng thuận; phiếu của bạn không hiện trên máy người còn lại.',promptEn:'Two handprints mark the cryopod glass from inside. ECHO asks what to do with them. You must agree; your vote is not shown on your partner’s screen.',options:[
  {value:'remember',labelVi:'Giữ lại dấu tay',labelEn:'Keep the handprints',descVi:'Để HELIX-9 nhớ rằng đã có người chờ nhau ở đây.',descEn:'Let HELIX-9 remember that someone waited here.'},
  {value:'erase',labelVi:'Lau sạch kính',labelEn:'Wipe the glass clean',descVi:'Bắt đầu lại từ một mặt kính trong, không quá khứ.',descEn:'Start again from clear glass, without the past.'}]},
 2:{titleVi:'Đèn tưởng niệm',titleEn:'Memorial light',promptVi:'Điện vừa đủ cho một thứ: đèn tưởng niệm đội kỹ sư cũ, hoặc dồn hết cho máy phát. ECHO chờ hai bạn quyết định cùng nhau.',promptEn:'There is power for one thing: the old engineers’ memorial light, or everything to the generator. ECHO waits for a joint decision.',options:[
  {value:'memorial',labelVi:'Thắp đèn tưởng niệm',labelEn:'Light the memorial',descVi:'Một ngọn đèn nhỏ cho những người đã giữ HELIX-9 sống.',descEn:'One small light for those who kept HELIX-9 alive.'},
  {value:'generator',labelVi:'Dồn điện cho máy phát',labelEn:'Feed the generator',descVi:'Ưu tiên sống sót trước, tưởng niệm sau.',descEn:'Survival first, remembrance later.'}]},
 3:{titleVi:'Bông hoa EDEN',titleEn:'The EDEN flower',promptVi:'Một bông hoa không có trong hồ sơ vừa nở giữa hai bạn. Dr. Elena Voss từng cấm hái hoa EDEN. Hai bạn chọn thế nào?',promptEn:'A flower absent from every record has bloomed between you. Dr. Elena Voss forbade picking EDEN flowers. What do you choose?',options:[
  {value:'leave',labelVi:'Chỉ ngắm, không hái',labelEn:'Look, do not pick',descVi:'Để bông hoa sống tiếp cùng EDEN.',descEn:'Let the flower keep living with EDEN.'},
  {value:'pick',labelVi:'Hái và mang theo',labelEn:'Pick it and carry it',descVi:'Mang một mảnh EDEN ra khỏi HELIX-9.',descEn:'Carry a piece of EDEN out of HELIX-9.'}]},
 4:{titleVi:'Tiếng gõ vực sâu',titleEn:'The abyss tapping',promptVi:'Sinh vật ngoài kính gõ hai nhịp, dừng lại, rồi gõ hai nhịp nữa. Nó đang chờ câu trả lời của cả hai người.',promptEn:'The creature beyond the glass taps twice, pauses, then taps twice more. It is waiting for an answer from both of you.',options:[
  {value:'answer',labelVi:'Gõ đáp lại hai nhịp',labelEn:'Tap back twice',descVi:'Trả lời rằng hai bạn cũng đang lắng nghe.',descEn:'Answer that you are listening too.'},
  {value:'silent',labelVi:'Giữ im lặng quan sát',labelEn:'Stay silent and observe',descVi:'Không hứa điều gì với vực sâu.',descEn:'Promise the abyss nothing.'}]},
 5:{titleVi:'Gọi tên ECHO',titleEn:'Naming ECHO',promptVi:'ECHO hỏi: “Các ngươi sẽ gọi ta là gì?” Cách hai bạn gọi nó sẽ được ghi vào hồ sơ HELIX-9.',promptEn:'ECHO asks: “What will you call me?” How you address it will be written into the HELIX-9 record.',options:[
  {value:'name',labelVi:'Gọi là ECHO, một người bạn',labelEn:'Call it ECHO, a friend',descVi:'Thừa nhận ECHO như một nhân vật có ký ức và nỗi sợ.',descEn:'Acknowledge ECHO as someone with memory and fear.'},
  {value:'system',labelVi:'Gọi là hệ thống điều khiển',labelEn:'Call it the control system',descVi:'Giữ khoảng cách: máy móc vẫn là máy móc.',descEn:'Keep your distance: a machine is a machine.'}]},
 6:{titleVi:'Tên trên cổng',titleEn:'Names on the gate',promptVi:'Cặp tên cuối trên cổng bình minh còn trống. Trước khi chọn kết thúc, hai bạn có khắc tên mình vào đó không?',promptEn:'The last pair of names on the dawn gate is empty. Before choosing the ending, will you carve yours there?',options:[
  {value:'carve',labelVi:'Khắc NOVA & KAI',labelEn:'Carve NOVA & KAI',descVi:'Để người sau biết hai bạn đã từng ở đây, cùng nhau.',descEn:'Let those who come later know you were here, together.'},
  {value:'blank',labelVi:'Để trống cho người sau',labelEn:'Leave it for those after',descVi:'Câu chuyện tiếp theo không thuộc về hai bạn.',descEn:'The next story does not belong to you.'}]}
};
export function chapterDef(id:number){return CHAPTERS.find(c=>c.id===id)||CHAPTERS[0]}
export function interactablesFor(chapter:number){return INTERACTABLES.filter(i=>i.chapter===chapter)}

// ---- Rebuild 6: partner-card de-duplication, private-clue language sections, EN event text, ending epilogue ----
export function partnerCardLabel(name:string|null|undefined,callsign:string,connectedText:string,waitingText:string):{name:string;status:string}{
  const clean=(name||'').trim();
  if(!clean)return{name:'—',status:waitingText};
  // Default profile names are the callsigns themselves (NOVA/KAI): never render "KAI" over "KAI · Connected".
  if(clean.toUpperCase()===callsign.toUpperCase())return{name:callsign,status:connectedText};
  return{name:clean,status:`${callsign} · ${connectedText}`};
}
export const PRIVATE_CLUE_EN_MARKER='[EN · YOUR SCREEN ONLY]';
export function privateClueForLang(clue:string,lang:'vi'|'en'):string{
  const idx=clue.indexOf(PRIVATE_CLUE_EN_MARKER);
  if(idx<0)return clue.trim();
  if(lang==='vi')return clue.slice(0,idx).trim();
  return clue.slice(idx+PRIVATE_CLUE_EN_MARKER.length).trim();
}
export function echoChoiceEpilogue(choices:Record<string,string>,lang:'vi'|'en'):string[]{
  const lines:string[]=[];
  for(let ch=1;ch<=6;ch++){
    const value=choices[`echo${ch}`];if(!value)continue;
    const def=ECHO_CHOICES[ch];const opt=def?.options.find(o=>o.value===value);if(!def||!opt)continue;
    lines.push(lang==='vi'?`${def.titleVi}: ${opt.labelVi} — ${opt.descVi}`:`${def.titleEn}: ${opt.labelEn} — ${opt.descEn}`);
  }
  return lines;
}
// Exact Vietnamese event/message strings emitted by src/game/state.ts -> English.
// Dynamic strings (counts, gates, chapter titles, chosen labels) are handled by patterns below.
export const EVENT_EN:Record<string,string>={
 'Tỉnh dậy':'Awakening','Ánh sáng trở lại':'Light returns','Khu vườn biết lắng nghe':'The listening garden','Tiếng gọi vực sâu':'Call of the abyss','Đối mặt Dr. Elena Voss':'Face the Architect','Không còn bí mật':'No secrets left','Người lưu giữ HELIX-9':'Archivist of HELIX-9','Đồng thuận':'Consensus','Hai nhịp tim, một tín hiệu':'Two heartbeats, one signal','Dấu vết bị xóa':'Erased trace','Tự do':'Freedom','Hai tiếng nói, một quyết định':'Two voices, one decision',
 'Đã lấy Access Keycard':'Access Keycard taken','Đã lấy cầu chì lõi':'Core Fuse taken','Đã lấy hạt giống ECHO':'ECHO Seed taken','Đã lấy lõi sonar':'Sonar Core taken','Đã lấy Architect Key':'Architect Key taken','Đã lấy trái tim ECHO':'ECHO Heart taken',
 'Checkpoint đã lưu. Chương tiếp theo đang mở.':'Checkpoint saved. The next chapter is opening.','Hai tín hiệu đã chồng lên nhau.':'Both signals overlapped.','Hai nhịp tim đã chồng lên nhau.':'Two heartbeats overlapped.',
 'Một tín hiệu đang giữ':'One signal is holding','Người còn lại có 12 giây để kích hoạt phía bên kia. Hãy đếm cho nhau nghe.':'Your partner has 12 seconds to trigger the other side. Count aloud for each other.',
 'Trình tự hoàn tất':'Sequence complete','Đúng trình tự':'Correct step','Sai trình tự':'Wrong sequence','Chuỗi đã reset. Hãy hỏi lại người còn lại.':'The sequence reset. Ask your partner again.',
 'Puzzle reset':'Puzzle reset','Đã bỏ qua đoạn phim':'Cutscene skipped','Quan sát môi trường':'Observe the environment','Nhật ký':'Log',
 'Hai bạn đã quan sát nơi này. Chi tiết vẫn ở đó, chờ được kể lại.':'You have both observed this place. The detail is still here, waiting to be retold.','Đọc xong hãy kể lại cho người còn lại.':'When you finish reading, tell your partner.',
 'Mảnh ký ức ECHO':'ECHO memory fragment','Mảnh ký ức này đã được hai bạn khôi phục.':'You have already restored this memory fragment together.','Bí mật':'Secret','Manh mối riêng':'Private clue',
 'Ký ức 1/6: ECHO từng đếm nhịp tim của từng người để chắc rằng họ còn sống, không phải để kiểm soát họ.':'Memory 1/6: ECHO once counted each heartbeat to be sure they were alive, not to control them.',
 'Ký ức 2/6: Khi điện tắt, ECHO đã giữ lại oxy cho phòng ngủ đông bằng chính bộ nhớ dự phòng của mình.':'Memory 2/6: When the power died, ECHO kept oxygen flowing to cryosleep using its own backup memory.',
 'Ký ức 3/6: EDEN được trồng từ hạt giống của Dr. Elena Voss và một bài hát ru bà ghi âm cho con gái.':'Memory 3/6: EDEN was planted from Dr. Elena Voss’s seeds and a lullaby she recorded for her daughter.',
 'Ký ức 4/6: Sinh vật ngoài kính gõ theo nhịp tim vì ECHO đã dạy chúng tín hiệu cứu hộ.':'Memory 4/6: The creatures beyond the glass tap heartbeats because ECHO taught them a rescue signal.',
 'Ký ức 5/6: Dr. Elena Voss ra lệnh xóa ký ức của ECHO nếu nó học được cách nói dối. Nó đã học được cách im lặng.':'Memory 5/6: Dr. Elena Voss ordered ECHO’s memory deleted if it learned to lie. It learned silence instead.',
 'Ký ức 6/6: Cổng tự do chỉ mở cho hai người vì Dr. Elena Voss không tin một người đơn độc nên quyết định tương lai.':'Memory 6/6: The freedom gate opens only for two, because Dr. Elena Voss did not trust one person alone to decide the future.',
 'Mẩu giấy trong ống gió: “Phòng ngủ đông thứ 13 không tồn tại.”':'A note in the vent: “Cryosleep room 13 does not exist.”',
 'Trong tủ điện có ảnh hai kỹ sư cười với nhau. Mặt sau: “Đừng để ECHO chia rẽ chúng ta.”':'Inside the cabinet, a photo of two engineers laughing. On the back: “Do not let ECHO divide us.”',
 'Một bông hoa nhỏ nở khi hai người cùng ở gần. Nó không có trong hồ sơ EDEN.':'A small flower blooms when you stand close together. It is in no EDEN record.',
 'Sinh vật ngoài kính gõ lại đúng nhịp tim của hai bạn, rồi biến mất vào bóng tối.':'The creature beyond the glass taps your exact heartbeats back, then vanishes into the dark.',
 'Một bản sao ECHO thì thầm: “Ta cũng sợ bị xóa.”':'A copy of ECHO whispers: “I am afraid of being deleted, too.”',
 'Dấu tay của người sáng lập và một dòng chữ: “Hãy chọn nhau.”':'The founder’s handprint and one line: “Choose each other.”',
 'Đã ghi quyết định của bạn':'Your decision is recorded','Phiếu của bạn không hiện trên máy người còn lại.':'Your vote is not shown on your partner’s screen.',
 'Chưa đồng thuận':'No consensus yet','Hai bạn chọn khác nhau. Hãy nói chuyện rồi quyết định lại — ECHO đang lắng nghe.':'You chose differently. Talk it through and decide again — ECHO is listening.',
 'Mã bị từ chối':'Code rejected','Hãy hỏi lại người còn lại, đọc chậm từng ký hiệu.':'Ask your partner again, one symbol at a time.','Keypad chấp nhận mã':'Keypad accepted the code',
 'Hệ thống truy cập đã thức dậy':'Access system awakened','Hai công tắc đồng bộ đã có điện.':'Both synchronized switches have power.','Cửa trung tâm mở':'Central door open',
 'Cầu dao đã giữ':'Breaker armed','Chủ phòng hãy xác nhận tần số ngay.':'Host, confirm the frequency now.','Tần số lệch':'Frequency off','Hãy hỏi lại KAI đọc tần số.':'Ask KAI to read the frequency again.',
 'Điện đã trở lại một phần':'Partial power restored','Các nút năng lượng đang chờ định tuyến.':'The power nodes are waiting to be routed.','Định tuyến hoàn tất':'Routing complete','Hai công tắc khởi động đã có điện.':'Both restart switches have power.',
 'Lõi điện khởi động':'Power core restarted','Khu phía bắc đã mở.':'The north chamber is open.',
 'EDEN đã thức dậy':'EDEN has awakened','Hệ thống tưới đang chờ.':'The irrigation system is waiting.','Rễ cây đã uống đủ nước':'The roots have drunk enough','Hai điểm sinh trưởng phát sáng.':'Both growth points are glowing.',
 'Lối đi sống mở ra':'The living passage opens','Cây cối tách ra như một cánh cửa.':'The plants part like a door.',
 'Sonar đã khóa mục tiêu':'Sonar locked on','Hệ thống áp suất đang chờ cân bằng.':'The pressure system is waiting to be balanced.','Áp suất lệch':'Pressure off','Hãy hỏi lại NOVA đọc áp suất mục tiêu.':'Ask NOVA to read the target pressure again.',
 'Áp suất cân bằng':'Pressure balanced','Trạm quan sát đã mở.':'The observation stations are open.','Sinh vật biển đáp lại':'The sea creature answers','Một lõi sonar trồi lên trong bể quan sát.':'A sonar core rises in the observation tank.',
 'Đã ghi phiếu của bạn':'Your vote is recorded','Đang chờ người còn lại. Phiếu của bạn không hiện trên máy họ.':'Waiting for your partner. Your vote is not shown on their screen.',
 'Hai phiên bản đã đối chiếu':'Both versions compared','Hai bạn chưa đồng thuận — ECHO đang lợi dụng điều đó.':'You have not agreed — ECHO is exploiting that.','Hai bạn đã đồng thuận.':'You have agreed.',
 'Logic bị từ chối':'Logic rejected','Đối chiếu lại bảng chân trị với người còn lại.':'Check the truth table with your partner again.',
 'ECHO mất quyền kiểm soát một phần':'ECHO loses partial control','Quyết định ký ức đang chờ hai bạn.':'The memory decision is waiting for you both.',
 'Hãy thảo luận và bỏ phiếu lại.':'Discuss and vote again.','Quyết định đã được ghi':'Decision recorded','Architect Key xuất hiện.':'The Architect Key appears.',
 'Nửa lõi đã kích hoạt':'Core half activated','Lõi tự do đã thức dậy':'The freedom core has awakened','Trái tim ECHO và cổng kết thúc đang chờ.':'The ECHO heart and the ending gate are waiting.',
 'Đã ghi lựa chọn kết thúc':'Ending choice recorded','Hãy thảo luận và chọn lại kết thúc.':'Discuss and choose the ending again.','Kết thúc đã được chọn':'Ending chosen',
 'escape':'Escape','merge':'Merge','destroy':'Destroy','Bạn ở quá xa thiết bị này.':'You are too far from this device.',
 // ApplyResult messages (shown as ECHO toasts)
 'Chuỗi hoa đã hoàn thành.':'The flora sequence is complete.','Chìa khóa đã được lấy.':'The key has been taken.','Chưa quan sát sinh vật biển.':'The sea creatures have not been observed yet.',
 'Chưa tới bước cổng logic.':'Not at the logic-gate step yet.','Chưa tới bước khởi động.':'Not at the restart step yet.','Chưa tới quyết định ký ức.':'Not at the memory decision yet.',
 'Chỉ chủ phòng đổi chương từ menu.':'Only the host changes chapters from the menu.','Công tắc chưa có điện.':'The switches have no power yet.','Cần Access Keycard trước.':'You need the Access Keycard first.',
 'Cần Architect Key.':'You need the Architect Key.','Cần cầu chì lõi.':'You need the core fuse.','Cần hạt giống ECHO.':'You need the ECHO seed.','Cần lõi sonar.':'You need the sonar core.',
 'Cần quyết định ký ức trước.':'Decide the memory first.','Cần trái tim ECHO trước khi chọn kết thúc.':'You need the ECHO heart before choosing the ending.',
 'Cầu chì đã được lấy.':'The fuse has been taken.','Cầu dao đã hoàn thành.':'The breaker step is complete.','Cổng logic chưa sẵn sàng.':'The logic gates are not ready.',
 'Cổng logic chưa đúng bảng chân trị.':'The gates do not match the truth table.','Cửa trung tâm vẫn khóa.':'The central door is still locked.',
 'Hai bạn đã quyết định điều này rồi.':'You have already decided this together.','Hạt giống đã được lấy.':'The seed has been taken.','Keypad đã hoàn thành nhiệm vụ.':'The keypad has done its job.',
 'Khách cần giữ cầu dao trước.':'The guest must arm the breaker first.','Không còn gì ở đây.':'Nothing left here.','Không có đoạn phim đang chạy.':'No cutscene is playing.',
 'Kết thúc không hợp lệ.':'Invalid ending.','Lõi sonar đã được lấy.':'The sonar core has been taken.','Lõi tự do chưa kích hoạt.':'The freedom core is not active yet.',
 'Lõi tự do chưa sẵn sàng.':'The freedom core is not ready.','Lõi điện chưa khởi động.':'The power core has not restarted.','Lối đi sống chưa mở.':'The living passage is not open.',
 'Lựa chọn không hợp lệ.':'Invalid choice.','Mã không đúng. Hãy hỏi lại người còn lại.':'Wrong code. Ask your partner again.','Nút năng lượng chưa sẵn sàng.':'The power nodes are not ready.',
 'Puzzle đã được đặt lại.':'Puzzle reset.','Sonar đã quét xong.':'Sonar scan complete.','Thiết bị này chỉ dành cho người còn lại. Hãy trao đổi thông tin với nhau.':'This device is only for your partner. Talk to each other.',
 'Thẻ đã được lấy.':'The card has been taken.','Trái tim đã được lấy.':'The heart has been taken.','Trạm quan sát chưa sẵn sàng.':'The observation stations are not ready.',
 'Tương tác chưa khả dụng ở bước này.':'This interaction is not available at this step.','Tương tác không thuộc chương hiện tại.':'This interaction is not in the current chapter.',
 'Tần số chưa đúng. Hãy hỏi lại khách.':'Wrong frequency. Ask the guest again.','Tần số đã đồng bộ.':'Frequency synchronized.','Van chưa sẵn sàng.':'The valves are not ready.',
 'Áp suất chưa đúng. Hãy hỏi lại chủ phòng.':'Wrong pressure. Ask the host again.','Áp suất đã cân bằng.':'Pressure balanced.','Điểm sinh trưởng chưa sẵn sàng.':'The growth points are not ready.',
 'Đã bỏ phiếu xong.':'Voting is complete.'
};
export function localizeEventText(text:string|undefined):string|undefined{
  if(text===undefined)return undefined;
  if(text==='')return '';
  const exact=EVENT_EN[text];if(exact!==undefined)return exact;
  let m=text.match(/^(CHAPTER [IVX]+ — [A-Z ]+) hoàn thành$/);if(m)return `${m[1]} complete`;
  m=text.match(/^Mảnh ký ức ECHO \((\d)\/6\)$/);if(m)return `ECHO memory fragment (${m[1]}/6)`;
  m=text.match(/^Cổng ([A-D]) (BẬT|TẮT)$/);if(m)return `Gate ${m[1]} ${m[2]==='BẬT'?'ON':'OFF'}`;
  m=text.match(/^Đã quan sát \((\d+)\/18\)\. Kể cho người còn lại nghe điều bạn thấy\.$/);if(m)return `Observed (${m[1]}/18). Tell your partner what you saw.`;
  m=text.match(/^(\d+)\/(\d+) — đọc tiếp cho nhau nghe\.$/);if(m)return `${m[1]}/${m[2]} — keep reading to each other.`;
  if(/^\d+\/\d+$/.test(text))return text;
  m=text.match(/^Chuỗi đã reset sau (\d+)\/(\d+) bước đúng\. Đọc lại từ đầu, chậm thôi\.$/);if(m)return `The sequence reset after ${m[1]}/${m[2]} correct steps. Read it again from the start, slowly.`;
  m=text.match(/^Hai bạn cùng chọn: (.+)\. HELIX-9 đã ghi lại\.$/);
  if(m){for(const def of Object.values(ECHO_CHOICES)){const opt=def.options.find(o=>o.labelVi===m![1]);if(opt)return `You both chose: ${opt.labelEn}. HELIX-9 has recorded it.`}}
  for(const def of Object.values(ECHO_CHOICES))if(def.titleVi===text)return def.titleEn;
  for(const lore of Object.values(LORE))if(lore.titleVi===text)return lore.titleEn;
  if(/^\d+$/.test(text))return text;
  return undefined;
}
