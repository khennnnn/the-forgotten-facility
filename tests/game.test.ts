import { describe,it,expect } from 'vitest';
import { createCampaign,applyAction,sanitizeState } from '../src/game/state';
import { makeRoomCode,isRoomCode,normalizeRoomCode,Rng } from '../src/core/rng';
describe('room codes',()=>{it('creates 8-char unambiguous codes',()=>{for(let i=0;i<50;i++){const c=makeRoomCode();expect(c).toHaveLength(8);expect(isRoomCode(c)).toBe(true)}});it('normalizes invite input',()=>{expect(normalizeRoomCode(' abcd-2345 ')).toBe('ABCD2345')})});
describe('rng',()=>{it('is deterministic',()=>{expect(new Rng(42).next()).toBe(new Rng(42).next())})});
describe('chapter 1 vertical slice',()=>{
 it('requires asymmetric codes then dual switches then keycard/elevator',()=>{
  const s=createCampaign(123,1);
  expect(applyAction(s,'host',{type:'terminal',id:'ch1-host-keypad',value:'wrong'}).ok).toBe(false);
  expect(applyAction(s,'host',{type:'terminal',id:'ch1-host-keypad',value:String(s.data.hostCode)}).ok).toBe(true);
  expect(s.step).toBe(0);
  expect(applyAction(s,'guest',{type:'terminal',id:'ch1-guest-keypad',value:String(s.data.guestCode)}).ok).toBe(true);
  expect(s.step).toBe(1);
  applyAction(s,'host',{type:'interact',id:'ch1-host-switch'},1000);
  expect(s.flags.doorOpen).toBeFalsy();
  applyAction(s,'guest',{type:'interact',id:'ch1-guest-switch'},3000);
  expect(s.flags.doorOpen).toBe(true);expect(s.step).toBe(2);
  expect(applyAction(s,'guest',{type:'interact',id:'ch1-keycard'}).ok).toBe(true);
  expect(applyAction(s,'host',{type:'interact',id:'ch1-elevator'}).ok).toBe(true);
  expect(s.chapter).toBe(2);expect(s.completed).toBe(false);
 });
 it('sanitizes private clues and raw codes for guest',()=>{const s=createCampaign(9,1);const g=sanitizeState(s,'guest');expect(g.privateClues.host).toBe('');expect(g.privateClues.guest).toContain('Mã');expect(g.data.hostCode).toBeUndefined()});
 it('rejects wrong-role devices',()=>{const s=createCampaign(9,1);expect(applyAction(s,'guest',{type:'interact',id:'ch1-host-clue'}).ok).toBe(false)});
});
