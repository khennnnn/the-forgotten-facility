export type Role = 'host' | 'guest';
export type Lang = 'vi' | 'en';
export type Quality = 'auto' | 'low' | 'medium' | 'high' | 'ultra';
export interface Settings {
  lang: Lang; quality: Quality; fov: number; sensitivity: number; invertY: boolean;
  headBob: boolean; cameraShake: boolean; subtitles: boolean;
  master: number; music: number; sfx: number; ambience: number; voice: number;
}
export interface Profile { name: string; avatar: string; color: string }
export interface TransformState { x:number;y:number;z:number;yaw:number;pitch:number;anim:string;flashlight:boolean;seq:number;at:number }
export interface PlayerInfo extends Profile { role:Role; connected:boolean; ready:boolean; latency:number }
export interface Stats { startedAt:number; interactions:number; hints:number; resets:number; pings:number; secrets:number; deaths:number; choices:string[] }
export interface CutsceneState { id:string; chapter:number; startedAt:number; skipVotes:Role[]; active:boolean }
export interface CampaignState {
  version:number; seed:number; chapter:number; step:number; objective:string; subObjective:string;
  flags:Record<string,boolean>; data:Record<string,unknown>; inventory:Record<Role,string[]>;
  choices:Record<string,string>; achievements:string[]; stats:Stats; checkpointChapter:number;
  cutscene:CutsceneState|null; ending:string|null; completed:boolean; updatedAt:number;
  privateClues:Record<Role,string>;
}
export type Action =
  | { type:'interact'; id:string }
  | { type:'terminal'; id:string; value?:string|number }
  | { type:'choice'; id:string; value:string }
  | { type:'hint' }
  | { type:'resetPuzzle' }
  | { type:'skipCutscene' }
  | { type:'selectChapter'; chapter:number }
  | { type:'restartCampaign' };
export interface GameEvent { kind:string; title:string; body?:string; sound?:string; achievement?:string }
export interface ApplyResult { ok:boolean; message?:string; events:GameEvent[] }
