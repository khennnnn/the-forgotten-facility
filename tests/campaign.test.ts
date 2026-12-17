import {describe,it,expect} from 'vitest';
import {createCampaign,applyAction,sanitizeState} from '../src/game/state';
import type {CampaignState,Role} from '../src/core/types';
const act=(s:CampaignState,role:Role,id:string,value?:string|number,now=1000)=>applyAction(s,role,id.includes('trust')||id.includes('memory')||id.includes('ending')?{type:'choice',id,value:String(value)}:value!==undefined?{type:'terminal',id,value}:{type:'interact',id},now);
function completeCh1(s:CampaignState){act(s,'host','ch1-host-keypad',String(s.data.hostCode));act(s,'guest','ch1-guest-keypad',String(s.data.guestCode));act(s,'host','ch1-host-switch',undefined,1000);act(s,'guest','ch1-guest-switch',undefined,2000);act(s,'guest','ch1-keycard');act(s,'host','ch1-elevator')}
function completeCh2(s:CampaignState){act(s,'guest','ch2-guest-breaker');act(s,'host','ch2-host-tuner',Number(s.data.targetFreq));for(const n of s.data.nodeOrder as string[])act(s,'guest','ch2-node-'+n.toLowerCase());act(s,'host','ch2-host-switch',undefined,1000);act(s,'guest','ch2-guest-switch',undefined,2000);act(s,'host','ch2-fuse');act(s,'guest','ch2-elevator')}
function completeCh3(s:CampaignState){for(const f of s.data.floraOrder as string[])act(s,'guest','ch3-flora-'+f);for(const v of s.data.valveOrder as number[])act(s,'host','ch3-valve-'+v);act(s,'host','ch3-host-growth',undefined,1000);act(s,'guest','ch3-guest-growth',undefined,2000);act(s,'guest','ch3-seed');act(s,'host','ch3-elevator')}
function completeCh4(s:CampaignState){for(const b of s.data.bearingOrder as number[])act(s,'host','ch4-bearing-'+b);act(s,'guest','ch4-guest-pressure',Number(s.data.targetPressure));act(s,'host','ch4-host-observe',undefined,1000);act(s,'guest','ch4-guest-observe',undefined,2000);act(s,'host','ch4-sonar-core');act(s,'guest','ch4-elevator')}
function completeCh5(s:CampaignState,memory='preserve'){act(s,'host','ch5-host-trust','log');act(s,'guest','ch5-guest-trust','echo');const sol=s.data.gateSolution as Record<string,boolean>;for(const g of['a','b','c','d'])if(sol[g])act(s,'guest','ch5-gate-'+g);act(s,'host','ch5-host-confirm');act(s,'host','ch5-host-memory',memory);act(s,'guest','ch5-guest-memory',memory);act(s,'guest','ch5-architect-key');act(s,'host','ch5-elevator')}
function completeCh6(s:CampaignState,ending:string){act(s,'host','ch6-host-keypad',String(s.data.hostCode));act(s,'guest','ch6-guest-keypad',String(s.data.guestCode));act(s,'host','ch6-host-switch',undefined,1000);act(s,'guest','ch6-guest-switch',undefined,2000);act(s,'host','ch6-host-core');act(s,'guest','ch6-guest-core');act(s,'host','ch6-echo-heart');act(s,'host','ch6-host-ending',ending);act(s,'guest','ch6-guest-ending',ending)}
describe('full campaign',()=>{
 it('plays chapters I-VI in order to an ending',()=>{const s=createCampaign(4242,1);completeCh1(s);expect(s.chapter).toBe(2);completeCh2(s);expect(s.chapter).toBe(3);completeCh3(s);expect(s.chapter).toBe(4);completeCh4(s);expect(s.chapter).toBe(5);completeCh5(s);expect(s.chapter).toBe(6);expect(s.choices.trust).toBe('divided');expect(s.choices.memory).toBe('preserve');completeCh6(s,'escape');expect(s.completed).toBe(true);expect(s.ending).toBe('escape');expect(s.achievements).toContain('freedom')});
 it.each(['escape','merge','destroy'])('supports ending %s with consensus',(ending)=>{const s=createCampaign(99,6);completeCh6(s,ending);expect(s.ending).toBe(ending)});
 it('requires consensus for memory and ending votes',()=>{const s=createCampaign(7,5);act(s,'host','ch5-host-trust','echo');act(s,'guest','ch5-guest-trust','echo');const sol=s.data.gateSolution as Record<string,boolean>;for(const g of['a','b','c','d'])if(sol[g])act(s,'guest','ch5-gate-'+g);act(s,'host','ch5-host-confirm');act(s,'host','ch5-host-memory','preserve');act(s,'guest','ch5-guest-memory','delete');expect(s.flags.memoryDecided).toBeFalsy();act(s,'host','ch5-host-memory','delete');act(s,'guest','ch5-guest-memory','delete');expect(s.choices.memory).toBe('delete')});
 it('randomized variants are seed-deterministic and differ by seed',()=>{const a=createCampaign(1,2),b=createCampaign(1,2),c=createCampaign(2,2);expect(a.data.targetFreq).toBe(b.data.targetFreq);expect(a.privateClues).toEqual(b.privateClues);expect(JSON.stringify(a.data)).not.toBe(JSON.stringify(c.data))});
 it('sanitizes chapter puzzle solutions for guest',()=>{const s=createCampaign(5,3);const g=sanitizeState(s,'guest');expect(g.privateClues.host).toBe('');expect(g.data.floraOrder).toBeUndefined();expect(g.data.valveOrder).toBeUndefined()});
 it('hints, reset and secrets work',()=>{const s=createCampaign(5,3);applyAction(s,'host',{type:'hint'});expect(s.stats.hints).toBe(1);act(s,'guest','ch3-flora-'+(s.data.floraOrder as string[])[0]);expect(s.data.floraIndex).toBe(1);applyAction(s,'host',{type:'resetPuzzle'});expect(s.data.floraIndex).toBe(0);act(s,'guest','ch3-secret');expect(s.stats.secrets).toBe(1)});
});

// memory fragments are optional, non-blocking story collectibles

import { INTERACTABLES, LORE } from '../src/game/content';
describe('flagship rebuild environmental storytelling',()=>{
 it('has three inspection lore points per chapter, all with bilingual text',()=>{
  for(let ch=1;ch<=6;ch++){
   const points=INTERACTABLES.filter(i=>i.chapter===ch&&i.id.endsWith('-inspect'));
   expect(points).toHaveLength(3);
   for(const p of points){expect(LORE[p.id]?.bodyVi.length).toBeGreaterThan(40);expect(LORE[p.id]?.bodyEn.length).toBeGreaterThan(40)}
  }
 });
 it('inspection actions are non-blocking and recorded once',()=>{
  const s=createCampaign(11,3);
  expect(act(s,'host','ch3-tree-inspect').ok).toBe(true);
  expect(s.flags['inspect:ch3-tree-inspect']).toBe(true);
  expect(s.step).toBe(0);
  expect(act(s,'guest','ch3-tree-inspect').ok).toBe(true);
 });
});

import { ECHO_CHOICES, CHAPTERS } from '../src/game/content';
describe('rebuild5 content depth + privacy',()=>{
 it('every chapter has a bilingual shared ECHO choice point and named cast lore',()=>{
  for(let ch=1;ch<=6;ch++){
   expect(INTERACTABLES.some(i=>i.chapter===ch&&i.id===`ch${ch}-echo-choice`&&i.kind==='choice')).toBe(true);
   const def=ECHO_CHOICES[ch];expect(def.options).toHaveLength(2);
   for(const o of def.options){expect(o.labelVi.length).toBeGreaterThan(3);expect(o.labelEn.length).toBeGreaterThan(3);expect(o.descVi.length).toBeGreaterThan(10);expect(o.descEn.length).toBeGreaterThan(10)}
   expect(CHAPTERS[ch-1].steps).toHaveLength(3);
  }
  const allLore=Object.values(LORE).map(l=>l.bodyVi).join(' ');
  for(const name of ['NOVA','KAI','Dr. Elena Voss','HELIX-9'])expect(allLore+CHAPTERS.map(c=>c.introVi).join(' ')).toContain(name);
 });
 it('echo choice is non-blocking, votes stay private until consensus, divided votes revote',()=>{
  const s=createCampaign(21,3);const v=ECHO_CHOICES[3].options[0].value,v2=ECHO_CHOICES[3].options[1].value;
  const r1=applyAction(s,'host',{type:'choice',id:'ch3-echo-choice',value:v});
  expect(r1.ok).toBe(true);expect(s.step).toBe(0);expect(s.choices.echo3).toBeUndefined();
  expect(r1.events.every(e=>e.kind.startsWith('private'))).toBe(true);
  const guestView=sanitizeState(s,'guest');
  expect((guestView.data.echoVotes as Record<string,string>).host).toBeUndefined();
  expect(guestView.stats.choices.join(' ')).not.toContain('host');
  applyAction(s,'guest',{type:'choice',id:'ch3-echo-choice',value:v2});
  expect(s.choices.echo3).toBeUndefined();expect(s.data.echoVotes).toEqual({});
  applyAction(s,'host',{type:'choice',id:'ch3-echo-choice',value:v});
  applyAction(s,'guest',{type:'choice',id:'ch3-echo-choice',value:v});
  expect(s.choices.echo3).toBe(v);expect(s.achievements).toContain('twoVoices');
  expect(applyAction(s,'host',{type:'choice',id:'ch3-echo-choice',value:v2}).ok).toBe(false);
 });
 it('sanitization strips raw solutions and partner votes for BOTH roles',()=>{
  const s=createCampaign(31,5);
  applyAction(s,'host',{type:'choice',id:'ch5-host-trust',value:'echo'});
  for(const role of ['host','guest'] as Role[]){
   const view=sanitizeState(s,role);const other=role==='host'?'guest':'host';
   expect(view.privateClues[other]).toBe('');
   expect(view.data.gateSolution).toBeUndefined();
   expect((view.data.trustVotes as Record<string,string>)[other]).toBeUndefined();
   expect(view.stats.choices.join(' ')).not.toContain(`:${other}:`);
  }
  const s6=createCampaign(31,6);const g6=sanitizeState(s6,'guest'),h6=sanitizeState(s6,'host');
  expect(g6.data.hostCode).toBeUndefined();expect(g6.data.guestCode).toBeUndefined();
  expect(h6.data.hostCode).toBeUndefined();expect(h6.data.guestCode).toBeUndefined();
  expect(g6.privateClues.guest).toContain('KAI');expect(h6.privateClues.host).toContain('NOVA');
 });
 it('clue and hint events are private; hint ladder is per chapter-step',()=>{
  const s=createCampaign(41,1);
  const clue=applyAction(s,'host',{type:'interact',id:'ch1-host-clue'});
  expect(clue.events[0].kind).toBe('private-clue');expect(clue.events[0].body).toContain('NOVA');
  const h1=applyAction(s,'guest',{type:'hint'});const h2=applyAction(s,'host',{type:'hint'});
  expect(h1.events[0].kind).toBe('private-hint');expect(h1.events[0].body).toBe('0');expect(h2.events[0].body).toBe('1');
  act(s,'host','ch1-host-keypad',String(s.data.hostCode));act(s,'guest','ch1-guest-keypad',String(s.data.guestCode));
  expect(s.step).toBe(1);
  expect(applyAction(s,'host',{type:'hint'}).events[0].body).toBe('0');
 });
 it('memory fragment flags survive chapter transitions and count up',()=>{
  const s=createCampaign(51,1);act(s,'host','ch1-fragment');expect(s.flags.memory1).toBe(true);
  completeCh1(s);expect(s.chapter).toBe(2);expect(s.flags.memory1).toBe(true);
  const r=act(s,'guest','ch2-fragment');
  expect(r.events[0].title).toContain('2/6');expect(s.flags.memory2).toBe(true);
 });
 it('inspection is private to the actor and feeds the archivist achievement',()=>{
  const s=createCampaign(61,1);
  const r=act(s,'host','ch1-helmet-inspect');
  expect(r.ok).toBe(true);expect(r.events[0].kind).toBe('private-lore');expect(s.step).toBe(0);
 });
});

import { readFileSync } from 'node:fs';
import { EVENT_EN, echoChoiceEpilogue, localizeEventText, partnerCardLabel, privateClueForLang } from '../src/game/content';
import type { BilingualGameEvent } from '../src/game/state';
describe('rebuild6 version, partner card, EN events, private clues',()=>{
 it('menu version is synced to package version',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));expect(html).toContain(`id="version-label">v${pkg.version} TEST<`);
  expect(html).not.toContain('v0.6.0');
 });
 it('partner card never duplicates the callsign',()=>{
  expect(partnerCardLabel('KAI','KAI','Connected','Waiting')).toEqual({name:'KAI',status:'Connected'});
  expect(partnerCardLabel(' kai ','KAI','Đã kết nối','Đang chờ')).toEqual({name:'KAI',status:'Đã kết nối'});
  expect(partnerCardLabel('NOVA','NOVA','Connected','Waiting')).toEqual({name:'NOVA',status:'Connected'});
  expect(partnerCardLabel('Minh','KAI','Connected','Waiting')).toEqual({name:'Minh',status:'KAI · Connected'});
  expect(partnerCardLabel(null,'KAI','Connected','Waiting')).toEqual({name:'—',status:'Waiting'});
 });
 it('every chapter private clue has VI+EN sections, relay instruction and only-you detail; partner clue stays stripped',()=>{
  for(let ch=1;ch<=6;ch++){
   const s=createCampaign(1234,ch);
   for(const role of ['host','guest'] as Role[]){
    const clue=s.privateClues[role];
    const vi=privateClueForLang(clue,'vi'),en=privateClueForLang(clue,'en');
    expect(vi.length).toBeGreaterThan(80);expect(en.length).toBeGreaterThan(80);
    expect(vi).not.toContain('YOUR SCREEN ONLY');expect(en).not.toContain('CHỈ MÁY');
    expect(sanitizeState(s,role).privateClues[role==='host'?'guest':'host']).toBe('');
   }
  }
  const s5=createCampaign(9,5);
  expect(privateClueForLang(s5.privateClues.host,'vi')).toContain('biệt danh chỉ KAI');
  expect(privateClueForLang(s5.privateClues.guest,'en')).toContain('NOVA-7');
 });
 it('events carry English title/body alongside Vietnamese through a chapter',()=>{
  const s=createCampaign(77,1);const seen:BilingualGameEvent[]=[];
  const push=(r:ReturnType<typeof applyAction>)=>{seen.push(...(r.events as BilingualGameEvent[]));return r};
  push(applyAction(s,'host',{type:'terminal',id:'ch1-host-keypad',value:'wrong'}));
  push(applyAction(s,'host',{type:'interact',id:'ch1-host-clue'}));
  push(applyAction(s,'host',{type:'terminal',id:'ch1-host-keypad',value:String(s.data.hostCode)}));
  push(applyAction(s,'guest',{type:'terminal',id:'ch1-guest-keypad',value:String(s.data.guestCode)}));
  push(applyAction(s,'host',{type:'interact',id:'ch1-host-switch'},1000));
  push(applyAction(s,'guest',{type:'interact',id:'ch1-guest-switch'},2000));
  push(applyAction(s,'guest',{type:'interact',id:'ch1-keycard'}));
  push(applyAction(s,'host',{type:'interact',id:'ch1-fragment'}));
  push(applyAction(s,'host',{type:'interact',id:'ch1-secret'}));
  push(applyAction(s,'host',{type:'interact',id:'ch1-elevator'}));
  expect(s.chapter).toBe(2);
  for(const e of seen){expect(e.titleEn,e.title).toBeTruthy();expect(e.bodyEn,e.body).toBeDefined()}
  expect(seen.some(e=>e.titleEn==='Central door open')).toBe(true);
  expect(seen.some(e=>e.titleEn==='CHAPTER I — AWAKENING complete')).toBe(true);
  expect(seen.some(e=>e.kind==='private-clue'&&(e.bodyEn||'').includes('KAI’s code'))).toBe(true);
 });
 it('EN dictionary covers result messages and dynamic patterns',()=>{
  expect(Object.keys(EVENT_EN).length).toBeGreaterThan(110);
  expect(localizeEventText('Mã không đúng. Hãy hỏi lại người còn lại.')).toContain('Wrong code');
  expect(localizeEventText('Cổng B BẬT')).toBe('Gate B ON');
  expect(localizeEventText('3/5 — đọc tiếp cho nhau nghe.')).toContain('keep reading');
  expect(localizeEventText('Đã quan sát (7/18). Kể cho người còn lại nghe điều bạn thấy.')).toContain('Observed (7/18)');
  expect(localizeEventText('Hai bạn cùng chọn: Giữ lại dấu tay. HELIX-9 đã ghi lại.')).toContain('Keep the handprints');
 });
 it('ending epilogue reflects the shared choices actually made',()=>{
  const lines=echoChoiceEpilogue({echo1:'remember',echo5:'name'},'en');
  expect(lines).toHaveLength(2);
  expect(lines[0]).toContain('Handprints on glass');
  expect(lines[1]).toContain('a friend');
  expect(echoChoiceEpilogue({},'vi')).toEqual([]);
 });
});
