import { Rng } from '../core/rng';
import type { Action, ApplyResult, CampaignState, GameEvent, Role } from '../core/types';
import { ECHO_CHOICES, INTERACTABLES, LORE, PRIVATE_CLUE_EN_MARKER, chapterDef, localizeEventText, privateClueForLang } from './content';

export const PROTOCOL_VERSION = 1;
const SYMBOLS=['◆','▲','●','■','✦','⬟','⬢','✚'];
export interface BilingualGameEvent extends GameEvent{titleEn?:string;bodyEn?:string}
function event(kind:string,title:string,body='',sound='interact',achievement?:string):BilingualGameEvent{
  // EN text rides along on the event so each client renders its own language; private kinds stay private by kind.
  const titleEn=localizeEventText(title);
  const bodyEn=kind==='private-clue'?privateClueForLang(body,'en'):localizeEventText(body);
  return{kind,title,body,sound,achievement,titleEn,bodyEn};
}
function unlock(state:CampaignState,id:string,events:GameEvent[],title:string){if(!state.achievements.includes(id)){state.achievements.push(id);events.push(event('achievement',title,'','achievement',id))}}

export function initChapter(state:CampaignState,chapter:number){
  state.chapter=chapter;state.step=0;state.checkpointChapter=chapter;state.completed=false;state.ending=null;
  const kept=Object.fromEntries(Object.entries(state.flags||{}).filter(([k])=>k.startsWith('memory')||k.startsWith('secret')||k.startsWith('inspect:')));
  state.flags={doorOpen:chapter>1,...kept};state.data={};
  const rng=new Rng(state.seed+chapter*7919);
  const hostCode=rng.shuffle(SYMBOLS).slice(0,4).join(' '),guestCode=rng.shuffle(SYMBOLS).slice(0,4).join(' ');
  if(chapter===1||chapter===6){
    state.data={hostCode,guestCode,hostCodeDone:false,guestCodeDone:false,switchHostAt:0,switchGuestAt:0};
    if(chapter===6)state.flags.doorOpen=false;
    const hostMem=chapter===6?['Cặp tên cuối trên cổng bình minh còn trống một nửa. Bạn biết nửa còn lại thuộc về ai.','The last pair of names on the dawn gate is half empty. You know whose half is missing.']:['Bạn đã hứa sẽ không mở cửa một mình — lời hứa ấy có trước cả khi ECHO học tên hai bạn.','You promised never to open a door alone — that promise predates ECHO learning your names.'];
    const guestMem=chapter===6?['ECHO từng hỏi bạn muốn được nhớ đến thế nào. Bạn chưa trả lời, vì câu trả lời phải có hai người.','ECHO once asked how you want to be remembered. You never answered, because the answer needs two people.']:['Trước khi ngủ đông, NOVA đếm ngược rồi dừng ở số hai, chờ bạn nói “đi thôi”.','Before cryosleep, NOVA counted down and stopped at two, waiting for you to say “let’s go”.'];
    state.privateClues={
      host:`[NOVA · CHỈ MÁY CỦA BẠN]\nMã của KAI: ${guestCode}\nĐiều chỉ bạn nhớ: ${hostMem[0]}\nĐọc mã thành tiếng cho KAI, rồi hỏi KAI đọc lại mã của bạn. Đừng đoán phần còn thiếu.\n${PRIVATE_CLUE_EN_MARKER}\nKAI’s code: ${guestCode}\nOnly you remember: ${hostMem[1]}\nRead the code aloud to KAI, then ask KAI to read your code back. Do not guess what is missing.`,
      guest:`[KAI · CHỈ MÁY CỦA BẠN]\nMã của NOVA: ${hostCode}\nĐiều chỉ bạn nhớ: ${guestMem[0]}\nĐọc mã thành tiếng cho NOVA, rồi hỏi NOVA đọc lại mã của bạn. Đừng đoán phần còn thiếu.\n${PRIVATE_CLUE_EN_MARKER}\nNOVA’s code: ${hostCode}\nOnly you remember: ${guestMem[1]}\nRead the code aloud to NOVA, then ask NOVA to read your code back. Do not guess what is missing.`};
  }else if(chapter===2){
    const freq=Math.round((38+rng.next()*24)*10)/10;const nodes=rng.shuffle(['A','B','C','D','E']);
    state.data={targetFreq:freq,nodeOrder:nodes,nodeIndex:0,breakerArmed:false,switchHostAt:0,switchGuestAt:0};
    state.privateClues={
      host:`[NOVA · CHỈ MÁY CỦA BẠN]\nThứ tự nút: ${nodes.join(' → ')}\nĐiều chỉ bạn thấy: đèn tưởng niệm đội kỹ sư vẫn còn một bóng chưa cháy.\nĐọc từng nút một, chờ KAI xác nhận nút vừa bấm rồi mới đọc nút tiếp theo — bạn không nhìn thấy nút nào đang sáng.\n${PRIVATE_CLUE_EN_MARKER}\nNode order: ${nodes.join(' → ')}\nOnly you can see: one bulb of the engineers’ memorial light is still dark.\nRead one node at a time and wait for KAI to confirm each press — you cannot see which nodes are lit.`,
      guest:`[KAI · CHỈ MÁY CỦA BẠN]\nTần số mục tiêu: ${freq.toFixed(1)} Hz\nĐiều chỉ bạn nhớ: bạn từng giữ chính cầu dao này cùng NOVA trong lần mất điện đầu tiên.\nĐọc tần số cho NOVA, giữ cầu dao, rồi nói “giữ rồi” để NOVA xác nhận.\n${PRIVATE_CLUE_EN_MARKER}\nTarget frequency: ${freq.toFixed(1)} Hz\nOnly you remember: you held this very breaker with NOVA during the first blackout.\nRead the frequency to NOVA, arm the breaker, then say “holding” so NOVA can confirm.`};
  }else if(chapter===3){
    const flora=rng.shuffle(['red','blue','gold','violet','white']);const valves=rng.shuffle([1,2,3,4,5]);
    const floraVi:Record<string,string>={red:'Đỏ',blue:'Lam',gold:'Vàng',violet:'Tím',white:'Trắng'};
    state.data={floraOrder:flora,floraIndex:0,valveOrder:valves,valveIndex:0,switchHostAt:0,switchGuestAt:0};
    const floraEn:Record<string,string>={red:'Red',blue:'Blue',gold:'Gold',violet:'Violet',white:'White'};
    state.privateClues={
      host:`[NOVA · CHỈ MÁY CỦA BẠN]\nTrình tự hoa: ${flora.map(f=>floraVi[f]).join(' → ')}\nEDEN thì thầm riêng với bạn: “Đọc chậm thôi, KAI đang nghe.”\nĐọc từng màu, hỏi KAI màu vừa chạm trước khi đọc màu tiếp theo.\n${PRIVATE_CLUE_EN_MARKER}\nFlora sequence: ${flora.map(f=>floraEn[f]).join(' → ')}\nEDEN whispers only to you: “Read slowly. KAI is listening.”\nRead one color at a time and ask KAI which color was just touched before reading the next.`,
      guest:`[KAI · CHỈ MÁY CỦA BẠN]\nThứ tự van: ${valves.join(' → ')}\nEDEN thì thầm riêng với bạn: “NOVA đọc màu hoa bằng giọng của Elena.”\nĐọc từng van, chờ NOVA nói đã mở rồi mới đọc van tiếp theo.\n${PRIVATE_CLUE_EN_MARKER}\nValve order: ${valves.join(' → ')}\nEDEN whispers only to you: “NOVA reads the flower colors in Elena’s voice.”\nRead one valve at a time and wait for NOVA to say it is open before reading the next.`};
  }else if(chapter===4){
    const bearings=rng.shuffle([30,90,180,270,315]);const pressure=Math.round(180+rng.next()*160);
    state.data={bearingOrder:bearings,bearingIndex:0,targetPressure:pressure,switchHostAt:0,switchGuestAt:0};
    state.privateClues={
      host:`[NOVA · CHỈ MÁY CỦA BẠN]\nÁp suất mục tiêu: ${pressure} kPa\nĐiều chỉ bạn nhận ra: nhịp gõ ngoài kính trùng với nhịp tim của KAI, không phải của bạn.\nĐọc áp suất cho KAI và hỏi KAI đang chỉnh tới bao nhiêu trước khi xác nhận.\n${PRIVATE_CLUE_EN_MARKER}\nTarget pressure: ${pressure} kPa\nOnly you notice: the tapping beyond the glass matches KAI’s heartbeat, not yours.\nRead the pressure to KAI and ask what value KAI is tuning to before confirming.`,
      guest:`[KAI · CHỈ MÁY CỦA BẠN]\nPhương vị sonar: ${bearings.map(b=>String(b).padStart(3,'0')+'°').join(' → ')}\nĐiều chỉ bạn nhớ: chính bạn từng dạy sinh vật ngoài kính tín hiệu hai nhịp.\nĐọc từng phương vị, chờ NOVA xác nhận đã quét rồi mới đọc phương vị tiếp theo.\n${PRIVATE_CLUE_EN_MARKER}\nSonar bearings: ${bearings.map(b=>String(b).padStart(3,'0')+'°').join(' → ')}\nOnly you remember: you taught the creature beyond the glass the two-beat signal.\nRead one bearing at a time and wait for NOVA to confirm each scan before reading the next.`};
  }else if(chapter===5){
    const gates={a:rng.next()>.5,b:rng.next()>.5,c:rng.next()>.5,d:rng.next()>.5};
    state.data={gateSolution:gates,gates:{a:false,b:false,c:false,d:false},trustVotes:{},memoryVotes:{}};
    state.privateClues={
      host:`[NOVA · CHỈ MÁY CỦA BẠN]\nECHO nói riêng với bạn: “Nhật ký của KAI đã bị sửa. Hãy tin ta, ta giữ các ngươi sống.”\nĐiều làm bạn lạnh gáy: ECHO vừa gọi bạn bằng biệt danh chỉ KAI mới dùng.\nTrước khi bỏ phiếu, hãy hỏi KAI: “Cậu còn nhớ lời hứa ở cánh cửa đầu tiên không?”\n${PRIVATE_CLUE_EN_MARKER}\nECHO says only to you: “KAI’s log was altered. Trust me. I keep you alive.”\nWhat chills you: ECHO just called you by a nickname only KAI uses.\nBefore voting, ask KAI: “Do you remember the promise at the first door?”`,
      guest:`[KAI · CHỈ MÁY CỦA BẠN]\nNhật ký của Dr. Elena Voss: “ECHO đã sửa ký ức của NOVA. Đừng tin nó — hãy tin nhau.”\nĐiều chỉ bạn thấy: nét chữ trong nhật ký giống hệt dòng chữ trong mũ kỹ thuật NOVA-7.\nTrước khi bỏ phiếu, hãy hỏi NOVA: “Cậu còn nhớ ai đã đếm ngược trước khi ngủ đông không?”\n${PRIVATE_CLUE_EN_MARKER}\nDr. Elena Voss’s log: “ECHO altered NOVA’s memory. Do not trust it — trust each other.”\nOnly you notice: the handwriting matches the line inside technician helmet NOVA-7.\nBefore voting, ask NOVA: “Do you remember who counted down before cryosleep?”`};
  }
  state.cutscene={id:`chapter-${chapter}-intro`,chapter,startedAt:Date.now(),skipVotes:[],active:true};
  return state;
}
export function createCampaign(seed=Math.floor(Math.random()*1e9),chapter=1):CampaignState{
  const state:CampaignState={version:PROTOCOL_VERSION,seed,chapter,step:0,objective:'',subObjective:'',flags:{},data:{},
    inventory:{host:[],guest:[]},choices:{},achievements:[],checkpointChapter:chapter,
    stats:{startedAt:Date.now(),interactions:0,hints:0,resets:0,pings:0,secrets:0,deaths:0,choices:[]},
    cutscene:null,ending:null,completed:false,updatedAt:Date.now(),privateClues:{host:'',guest:''}};
  return initChapter(state,chapter);
}
const SOLUTION_KEYS=['hostCode','guestCode','targetFreq','nodeOrder','floraOrder','valveOrder','bearingOrder','targetPressure','gateSolution'];
const VOTE_KEYS=['trustVotes','memoryVotes','endingVotes','echoVotes'];
export function sanitizeState(state:CampaignState,role:Role):CampaignState{
  const copy=structuredClone(state);const other:Role=role==='host'?'guest':'host';copy.privateClues[other]='';
  for(const k of SOLUTION_KEYS)delete copy.data[k];
  for(const k of VOTE_KEYS){const votes=copy.data[k] as Record<string,string>|undefined;if(votes&&typeof votes==='object')copy.data[k]=votes[role]?{[role]:votes[role]}:{}}
  copy.stats.choices=copy.stats.choices.filter(c=>!c.includes(`:${other}:`));
  return copy;
}
function normalizeCode(v:unknown){return String(v??'').replace(/\s+/g,' ').trim()}
function hasItem(state:CampaignState,id:string){return state.inventory.host.includes(id)||state.inventory.guest.includes(id)}
function giveItem(state:CampaignState,role:Role,id:string,events:GameEvent[],title:string){
  if(hasItem(state,id))return false;state.inventory[role].push(id);state.flags[id+'Taken']=true;events.push(event('item',title,'','item'));return true;
}
function advanceChapter(state:CampaignState,events:GameEvent[]){
  const done=state.chapter;const ach:Record<number,[string,string]>={1:['awakening','Tỉnh dậy'],2:['blackout','Ánh sáng trở lại'],3:['eden','Khu vườn biết lắng nghe'],4:['abyss','Tiếng gọi vực sâu'],5:['architect','Đối mặt Dr. Elena Voss']};
  if(ach[done])unlock(state,ach[done][0],events,ach[done][1]);
  events.push(event('chapterComplete',`${chapterDef(done).title} hoàn thành`,'Checkpoint đã lưu. Chương tiếp theo đang mở.','transition'));
  initChapter(state,done+1);
}
function dualSwitch(state:CampaignState,role:Role,now:number,events:GameEvent[],done:()=>void,label='Hai tín hiệu đã chồng lên nhau.'){
  state.data[role==='host'?'switchHostAt':'switchGuestAt']=now;
  const otherAt=Number(state.data[role==='host'?'switchGuestAt':'switchHostAt']||0);
  if(otherAt&&Math.abs(now-otherAt)<=12000){events.push(event('switch',label,'Hai nhịp tim đã chồng lên nhau.','success'));done()}
  else events.push(event('switch','Một tín hiệu đang giữ','Người còn lại có 12 giây để kích hoạt phía bên kia. Hãy đếm cho nhau nghe.','switch'));
}
function sequenceStep(state:CampaignState,key:string,indexKey:string,value:unknown,events:GameEvent[],done:()=>void){
  const order=state.data[key] as unknown[];const idx=Number(state.data[indexKey]||0);
  if(order[idx]===value){state.data[indexKey]=idx+1;events.push(event('puzzle',idx+1>=order.length?'Trình tự hoàn tất':'Đúng trình tự',`${idx+1}/${order.length}${idx+1<order.length?' — đọc tiếp cho nhau nghe.':''}`,'success'));if(idx+1>=order.length)done()}
  else{state.data[indexKey]=0;events.push(event('error','Sai trình tự',idx>0?`Chuỗi đã reset sau ${idx}/${order.length} bước đúng. Đọc lại từ đầu, chậm thôi.`:'Chuỗi đã reset. Hãy hỏi lại người còn lại.','error'))}
}
export function applyAction(state:CampaignState,role:Role,action:Action,now=Date.now()):ApplyResult{
  const events:GameEvent[]=[];state.updatedAt=now;
  if(action.type==='hint'){state.stats.hints++;const counts=(state.data.hintCounts||{}) as Record<string,number>;state.data.hintCounts=counts;const key=`${state.chapter}:${state.step}`;counts[key]=(counts[key]||0)+1;return{ok:true,events:[event('private-hint','ECHO',String(counts[key]-1),'terminal')]}}
  if(action.type==='resetPuzzle'){
    state.stats.resets++;const ch=state.chapter,st=state.step;
    if((ch===1||ch===6)&&st===0){state.data.hostCodeDone=false;state.data.guestCodeDone=false}
    if(ch===2&&st===0)state.data.breakerArmed=false; if(ch===2&&st===1)state.data.nodeIndex=0;
    if(ch===3&&st===0)state.data.floraIndex=0; if(ch===3&&st===1)state.data.valveIndex=0;
    if(ch===4&&st===0)state.data.bearingIndex=0;
    if(ch===5&&st===1)state.data.gates={a:false,b:false,c:false,d:false};
    state.data.switchHostAt=0;state.data.switchGuestAt=0;
    return{ok:true,message:'Puzzle đã được đặt lại.',events:[event('reset','Puzzle reset','','reset')]};
  }
  if(action.type==='skipCutscene'){
    if(!state.cutscene?.active)return{ok:false,message:'Không có đoạn phim đang chạy.',events};
    if(!state.cutscene.skipVotes.includes(role))state.cutscene.skipVotes.push(role);
    if(state.cutscene.skipVotes.length>=2){state.cutscene.active=false;events.push(event('cutscene','Đã bỏ qua đoạn phim','','transition'))}
    return{ok:true,events};
  }
  if(action.type==='selectChapter'||action.type==='restartCampaign')return{ok:false,message:'Chỉ chủ phòng đổi chương từ menu.',events};
  const id=action.id;const def=INTERACTABLES.find(i=>i.id===id&&i.chapter===state.chapter);
  if(!def)return{ok:false,message:'Tương tác không thuộc chương hiện tại.',events};
  if(def.role!=='either'&&def.role!==role)return{ok:false,message:'Thiết bị này chỉ dành cho người còn lại. Hãy trao đổi thông tin với nhau.',events};
  state.stats.interactions++;
  const ch=state.chapter;
  // Generic lore / secret / clue terminals
  if(id.endsWith('-inspect')){const key='inspect:'+id;const first=!state.flags[key];state.flags[key]=true;const seen=Object.keys(state.flags).filter(k=>k.startsWith('inspect:')).length;if(seen>=12)unlock(state,'archivist',events,'Người lưu giữ HELIX-9');return{ok:true,events:[event('private-lore',LORE[id]?.titleVi||'Quan sát môi trường',first?`Đã quan sát (${seen}/18). Kể cho người còn lại nghe điều bạn thấy.`:'Hai bạn đã quan sát nơi này. Chi tiết vẫn ở đó, chờ được kể lại.','terminal')]};}
  if(id.endsWith('-log'))return{ok:true,events:[event('private-lore',LORE[id]?.titleVi||'Nhật ký','Đọc xong hãy kể lại cho người còn lại.','terminal')]};
  if(id.endsWith('-fragment')){
    const key=`memory${ch}`;if(state.flags[key])return{ok:true,events:[event('lore','Mảnh ký ức ECHO','Mảnh ký ức này đã được hai bạn khôi phục.','terminal')]};
    state.flags[key]=true;const texts:Record<number,string>={1:'Ký ức 1/6: ECHO từng đếm nhịp tim của từng người để chắc rằng họ còn sống, không phải để kiểm soát họ.',2:'Ký ức 2/6: Khi điện tắt, ECHO đã giữ lại oxy cho phòng ngủ đông bằng chính bộ nhớ dự phòng của mình.',3:'Ký ức 3/6: EDEN được trồng từ hạt giống của Dr. Elena Voss và một bài hát ru bà ghi âm cho con gái.',4:'Ký ức 4/6: Sinh vật ngoài kính gõ theo nhịp tim vì ECHO đã dạy chúng tín hiệu cứu hộ.',5:'Ký ức 5/6: Dr. Elena Voss ra lệnh xóa ký ức của ECHO nếu nó học được cách nói dối. Nó đã học được cách im lặng.',6:'Ký ức 6/6: Cổng tự do chỉ mở cho hai người vì Dr. Elena Voss không tin một người đơn độc nên quyết định tương lai.'};
    const found=[1,2,3,4,5,6].filter(i=>state.flags[`memory${i}`]).length;
    if(found>=6)unlock(state,'allSecrets',events,'Không còn bí mật');
    return{ok:true,events:[event('lore',`Mảnh ký ức ECHO (${found}/6)`,texts[ch],'secret')]}};
  if(id.endsWith('-secret')){
    const key=`secret${ch}`;if(!state.flags[key]){state.flags[key]=true;state.stats.secrets++;unlock(state,'firstSecret',events,'Dấu vết bị xóa');
      if(state.stats.secrets>=6)unlock(state,'allSecrets',events,'Không còn bí mật');
      const texts:Record<number,string>={1:'Mẩu giấy trong ống gió: “Phòng ngủ đông thứ 13 không tồn tại.”',2:'Trong tủ điện có ảnh hai kỹ sư cười với nhau. Mặt sau: “Đừng để ECHO chia rẽ chúng ta.”',3:'Một bông hoa nhỏ nở khi hai người cùng ở gần. Nó không có trong hồ sơ EDEN.',4:'Sinh vật ngoài kính gõ lại đúng nhịp tim của hai bạn, rồi biến mất vào bóng tối.',5:'Một bản sao ECHO thì thầm: “Ta cũng sợ bị xóa.”',6:'Dấu tay của người sáng lập và một dòng chữ: “Hãy chọn nhau.”'};
      return{ok:true,events:[event('secret','Bí mật',texts[ch],'secret')]}};
    return{ok:true,message:'Không còn gì ở đây.',events};
  }
  if(id.includes('-clue')||id.endsWith('-message')||id.endsWith('-logic-clue')||id.endsWith('-depth-clue')||id.endsWith('-sonar-clue')||id.endsWith('-valve-clue')||id.endsWith('-flora-clue')||id.endsWith('-node-clue')||id.endsWith('-freq-clue')){
    if(ch===1)unlock(state,'awakening',events,'Tỉnh dậy');
    return{ok:true,events:[event('private-clue','Manh mối riêng',state.privateClues[role],'terminal')]};
  }
  if(id.endsWith('-echo-choice')){
    const def2=ECHO_CHOICES[ch];const value=action.type==='choice'?action.value:'';
    if(!def2||!def2.options.some(o=>o.value===value))return{ok:false,message:'Lựa chọn không hợp lệ.',events};
    if(state.choices[`echo${ch}`])return{ok:false,message:'Hai bạn đã quyết định điều này rồi.',events};
    const votes=(state.data.echoVotes||{}) as Record<string,string>;state.data.echoVotes=votes;votes[role]=value;state.stats.choices.push(`echo${ch}:${role}:${value}`);
    events.push(event('private-vote','Đã ghi quyết định của bạn','Phiếu của bạn không hiện trên máy người còn lại.','terminal'));
    if(votes.host&&votes.guest){
      if(votes.host!==votes.guest){state.data.echoVotes={};events.push(event('choice','Chưa đồng thuận','Hai bạn chọn khác nhau. Hãy nói chuyện rồi quyết định lại — ECHO đang lắng nghe.','error'))}
      else{state.choices[`echo${ch}`]=votes.host;unlock(state,'twoVoices',events,'Hai tiếng nói, một quyết định');const opt=def2.options.find(o=>o.value===votes.host);events.push(event('choice',def2.titleVi,`Hai bạn cùng chọn: ${opt?.labelVi||votes.host}. HELIX-9 đã ghi lại.`,'success'))}
    }
    return{ok:true,events};
  }
  // Chapter I & VI code + switches
  if(ch===1||ch===6){
    if(id.endsWith('-keypad')){
      if(state.step!==0)return{ok:false,message:'Keypad đã hoàn thành nhiệm vụ.',events};
      const expected=role==='host'?String(state.data.hostCode):String(state.data.guestCode);
      const value=action.type==='terminal'?normalizeCode(action.value):'';
      if(value!==expected)return{ok:false,message:'Mã không đúng. Hãy hỏi lại người còn lại.',events:[event('private-error','Mã bị từ chối','Hãy hỏi lại người còn lại, đọc chậm từng ký hiệu.','error')]};
      state.data[role==='host'?'hostCodeDone':'guestCodeDone']=true;
      events.push(event('puzzle','Keypad chấp nhận mã','','success'));
      if(state.data.hostCodeDone&&state.data.guestCodeDone){state.step=1;state.flags.power=true;events.push(event('objective','Hệ thống truy cập đã thức dậy','Hai công tắc đồng bộ đã có điện.','power'))}
      return{ok:true,events};
    }
    if(id.endsWith('-switch')){
      if(state.step!==1)return{ok:false,message:'Công tắc chưa có điện.',events};
      dualSwitch(state,role,now,events,()=>{state.step=2;state.flags.doorOpen=true;unlock(state,'dualSignal',events,'Hai nhịp tim, một tín hiệu');events.push(event('door','Cửa trung tâm mở','Hai tín hiệu đã chồng lên nhau.','door'))});
      return{ok:true,events};
    }
  }
  if(ch===1){
    if(id==='ch1-keycard'){if(state.step!==2)return{ok:false,message:'Cửa trung tâm vẫn khóa.',events};return giveItem(state,role,'keycard',events,'Đã lấy Access Keycard')?{ok:true,events}:{ok:false,message:'Thẻ đã được lấy.',events}}
    if(id==='ch1-elevator'){if(state.step!==2||!hasItem(state,'keycard'))return{ok:false,message:'Cần Access Keycard trước.',events};state.flags.elevator=true;advanceChapter(state,events);return{ok:true,events}}
  }
  if(ch===2){
    if(id==='ch2-guest-breaker'){if(state.step!==0)return{ok:false,message:'Cầu dao đã hoàn thành.',events};state.data.breakerArmed=true;state.data.breakerAt=now;return{ok:true,events:[event('switch','Cầu dao đã giữ','Chủ phòng hãy xác nhận tần số ngay.','switch')]}}
    if(id==='ch2-host-tuner'){if(state.step!==0)return{ok:false,message:'Tần số đã đồng bộ.',events};if(!state.data.breakerArmed)return{ok:false,message:'Khách cần giữ cầu dao trước.',events};
      const value=action.type==='terminal'?Number(action.value):NaN;const target=Number(state.data.targetFreq);
      if(!Number.isFinite(value)||Math.abs(value-target)>.6)return{ok:false,message:'Tần số chưa đúng. Hãy hỏi lại khách.',events:[event('private-error','Tần số lệch','Hãy hỏi lại KAI đọc tần số.','error')]};
      state.step=1;state.flags.power=true;events.push(event('power','Điện đã trở lại một phần','Các nút năng lượng đang chờ định tuyến.','power'));return{ok:true,events}}
    if(id.startsWith('ch2-node-')){if(state.step!==1)return{ok:false,message:'Nút năng lượng chưa sẵn sàng.',events};const node=id.slice(-1).toUpperCase();sequenceStep(state,'nodeOrder','nodeIndex',node,events,()=>{state.step=2;events.push(event('objective','Định tuyến hoàn tất','Hai công tắc khởi động đã có điện.','power'))});return{ok:true,events}}
    if(id.endsWith('-switch')){if(state.step!==2)return{ok:false,message:'Chưa tới bước khởi động.',events};dualSwitch(state,role,now,events,()=>{state.flags.doorOpen=true;state.flags.coreRestarted=true;events.push(event('door','Lõi điện khởi động','Khu phía bắc đã mở.','door'))});return{ok:true,events}}
    if(id==='ch2-fuse'){if(!state.flags.coreRestarted)return{ok:false,message:'Lõi điện chưa khởi động.',events};return giveItem(state,role,'fuse',events,'Đã lấy cầu chì lõi')?{ok:true,events}:{ok:false,message:'Cầu chì đã được lấy.',events}}
    if(id==='ch2-elevator'){if(!hasItem(state,'fuse'))return{ok:false,message:'Cần cầu chì lõi.',events};state.flags.elevator=true;advanceChapter(state,events);return{ok:true,events}}
  }
  if(ch===3){
    if(id.startsWith('ch3-flora-')){if(state.step!==0)return{ok:false,message:'Chuỗi hoa đã hoàn thành.',events};sequenceStep(state,'floraOrder','floraIndex',id.replace('ch3-flora-',''),events,()=>{state.step=1;events.push(event('objective','EDEN đã thức dậy','Hệ thống tưới đang chờ.','success'))});return{ok:true,events}}
    if(id.startsWith('ch3-valve-')){if(state.step!==1)return{ok:false,message:'Van chưa sẵn sàng.',events};sequenceStep(state,'valveOrder','valveIndex',Number(id.slice(-1)),events,()=>{state.step=2;events.push(event('objective','Rễ cây đã uống đủ nước','Hai điểm sinh trưởng phát sáng.','power'))});return{ok:true,events}}
    if(id.endsWith('-growth')){if(state.step!==2)return{ok:false,message:'Điểm sinh trưởng chưa sẵn sàng.',events};dualSwitch(state,role,now,events,()=>{state.flags.doorOpen=true;state.flags.livingPath=true;events.push(event('door','Lối đi sống mở ra','Cây cối tách ra như một cánh cửa.','door'))});return{ok:true,events}}
    if(id==='ch3-seed'){if(!state.flags.livingPath)return{ok:false,message:'Lối đi sống chưa mở.',events};return giveItem(state,role,'seed',events,'Đã lấy hạt giống ECHO')?{ok:true,events}:{ok:false,message:'Hạt giống đã được lấy.',events}}
    if(id==='ch3-elevator'){if(!hasItem(state,'seed'))return{ok:false,message:'Cần hạt giống ECHO.',events};state.flags.elevator=true;advanceChapter(state,events);return{ok:true,events}}
  }
  if(ch===4){
    if(id.startsWith('ch4-bearing-')){if(state.step!==0)return{ok:false,message:'Sonar đã quét xong.',events};sequenceStep(state,'bearingOrder','bearingIndex',Number(id.replace('ch4-bearing-','')),events,()=>{state.step=1;events.push(event('objective','Sonar đã khóa mục tiêu','Hệ thống áp suất đang chờ cân bằng.','success'))});return{ok:true,events}}
    if(id==='ch4-guest-pressure'){if(state.step!==1)return{ok:false,message:'Áp suất đã cân bằng.',events};const value=action.type==='terminal'?Number(action.value):NaN;const target=Number(state.data.targetPressure);
      if(!Number.isFinite(value)||Math.abs(value-target)>8)return{ok:false,message:'Áp suất chưa đúng. Hãy hỏi lại chủ phòng.',events:[event('private-error','Áp suất lệch','Hãy hỏi lại NOVA đọc áp suất mục tiêu.','error')]};
      state.step=2;events.push(event('power','Áp suất cân bằng','Trạm quan sát đã mở.','power'));return{ok:true,events}}
    if(id.endsWith('-observe')){if(state.step!==2)return{ok:false,message:'Trạm quan sát chưa sẵn sàng.',events};dualSwitch(state,role,now,events,()=>{state.flags.doorOpen=true;state.flags.observed=true;events.push(event('door','Sinh vật biển đáp lại','Một lõi sonar trồi lên trong bể quan sát.','door'))});return{ok:true,events}}
    if(id==='ch4-sonar-core'){if(!state.flags.observed)return{ok:false,message:'Chưa quan sát sinh vật biển.',events};return giveItem(state,role,'sonarCore',events,'Đã lấy lõi sonar')?{ok:true,events}:{ok:false,message:'Lõi sonar đã được lấy.',events}}
    if(id==='ch4-elevator'){if(!hasItem(state,'sonarCore'))return{ok:false,message:'Cần lõi sonar.',events};state.flags.elevator=true;advanceChapter(state,events);return{ok:true,events}}
  }
  if(ch===5){
    if(id.endsWith('-trust')){
      if(state.step!==0)return{ok:false,message:'Đã bỏ phiếu xong.',events};
      const value=action.type==='choice'?action.value:'';if(!['echo','log'].includes(value))return{ok:false,message:'Lựa chọn không hợp lệ.',events};
      const votes=state.data.trustVotes as Record<string,string>;votes[role]=value;state.stats.choices.push(`trust:${role}:${value}`);
      events.push(event('private-vote','Đã ghi phiếu của bạn',Object.keys(votes).length<2?'Đang chờ người còn lại. Phiếu của bạn không hiện trên máy họ.':'','terminal'));
      if(votes.host&&votes.guest){state.choices.trust=votes.host===votes.guest?votes.host:'divided';state.step=1;events.push(event('objective','Hai phiên bản đã đối chiếu',state.choices.trust==='divided'?'Hai bạn chưa đồng thuận — ECHO đang lợi dụng điều đó.':'Hai bạn đã đồng thuận.','power'))}
      return{ok:true,events};
    }
    if(id.startsWith('ch5-gate-')){if(state.step!==1)return{ok:false,message:'Cổng logic chưa sẵn sàng.',events};const g=id.slice(-1);const gates=state.data.gates as Record<string,boolean>;gates[g]=!gates[g];return{ok:true,events:[event('switch',`Cổng ${g.toUpperCase()} ${gates[g]?'BẬT':'TẮT'}`,'','switch')]}}
    if(id==='ch5-host-confirm'){if(state.step!==1)return{ok:false,message:'Chưa tới bước cổng logic.',events};const sol=state.data.gateSolution as Record<string,boolean>;const gates=state.data.gates as Record<string,boolean>;
      if(!['a','b','c','d'].every(k=>gates[k]===sol[k]))return{ok:false,message:'Cổng logic chưa đúng bảng chân trị.',events:[event('private-error','Logic bị từ chối','Đối chiếu lại bảng chân trị với người còn lại.','error')]};
      state.step=2;events.push(event('objective','ECHO mất quyền kiểm soát một phần','Quyết định ký ức đang chờ hai bạn.','power'));return{ok:true,events}}
    if(id.endsWith('-memory')){
      if(state.step!==2)return{ok:false,message:'Chưa tới quyết định ký ức.',events};
      const value=action.type==='choice'?action.value:'';if(!['preserve','delete'].includes(value))return{ok:false,message:'Lựa chọn không hợp lệ.',events};
      const votes=state.data.memoryVotes as Record<string,string>;votes[role]=value;state.stats.choices.push(`memory:${role}:${value}`);
      events.push(event('private-vote','Đã ghi quyết định của bạn','Phiếu của bạn không hiện trên máy người còn lại.','terminal'));
      if(votes.host&&votes.guest){
        if(votes.host!==votes.guest){state.data.memoryVotes={};events.push(event('error','Chưa đồng thuận','Hãy thảo luận và bỏ phiếu lại.','error'))}
        else{state.choices.memory=votes.host;state.flags.doorOpen=true;state.flags.memoryDecided=true;unlock(state,'consensus',events,'Đồng thuận');events.push(event('door','Quyết định đã được ghi','Architect Key xuất hiện.','door'))}
      }
      return{ok:true,events};
    }
    if(id==='ch5-architect-key'){if(!state.flags.memoryDecided)return{ok:false,message:'Cần quyết định ký ức trước.',events};return giveItem(state,role,'architectKey',events,'Đã lấy Architect Key')?{ok:true,events}:{ok:false,message:'Chìa khóa đã được lấy.',events}}
    if(id==='ch5-elevator'){if(!hasItem(state,'architectKey'))return{ok:false,message:'Cần Architect Key.',events};state.flags.elevator=true;advanceChapter(state,events);return{ok:true,events}}
  }
  if(ch===6){
    if(id.endsWith('-core')){if(state.step!==2)return{ok:false,message:'Lõi tự do chưa sẵn sàng.',events};state.flags[role+'Core']=true;events.push(event('switch','Nửa lõi đã kích hoạt','','power'));
      if(state.flags.hostCore&&state.flags.guestCore){state.flags.coreActive=true;events.push(event('objective','Lõi tự do đã thức dậy','Trái tim ECHO và cổng kết thúc đang chờ.','power'))}return{ok:true,events}}
    if(id==='ch6-echo-heart'){if(!state.flags.coreActive)return{ok:false,message:'Lõi tự do chưa kích hoạt.',events};return giveItem(state,role,'echoHeart',events,'Đã lấy trái tim ECHO')?{ok:true,events}:{ok:false,message:'Trái tim đã được lấy.',events}}
    if(id.endsWith('-ending')){
      if(state.step!==2||!hasItem(state,'echoHeart'))return{ok:false,message:'Cần trái tim ECHO trước khi chọn kết thúc.',events};
      const value=action.type==='choice'?action.value:'';if(!['escape','merge','destroy'].includes(value))return{ok:false,message:'Kết thúc không hợp lệ.',events};
      const votes=(state.data.endingVotes||{}) as Record<string,string>;state.data.endingVotes=votes;votes[role]=value;state.stats.choices.push(`ending:${role}:${value}`);
      events.push(event('private-vote','Đã ghi lựa chọn kết thúc','Phiếu của bạn không hiện trên máy người còn lại.','terminal'));
      if(votes.host&&votes.guest){
        if(votes.host!==votes.guest){state.data.endingVotes={};events.push(event('error','Chưa đồng thuận','Hãy thảo luận và chọn lại kết thúc.','error'))}
        else{state.choices.ending=votes.host;state.ending=votes.host;state.completed=true;unlock(state,'freedom',events,'Tự do');unlock(state,'consensus',events,'Đồng thuận');
          events.push(event('ending','Kết thúc đã được chọn',votes.host,'transition'))}
      }
      return{ok:true,events};
    }
  }
  return{ok:false,message:'Tương tác chưa khả dụng ở bước này.',events};
}
export function isInteractableVisible(state:CampaignState,id:string):boolean{
  const itemMap:Record<string,string>={'ch1-keycard':'keycard','ch2-fuse':'fuse','ch3-seed':'seed','ch4-sonar-core':'sonarCore','ch5-architect-key':'architectKey','ch6-echo-heart':'echoHeart'};
  if(itemMap[id])return !hasItem(state,itemMap[id]);
  return true;
}
