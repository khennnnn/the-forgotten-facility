import type { CampaignState, Profile, Settings } from './types';
const KEY='tff.save.v1';
export interface SaveData { settings:Settings; profile:Profile; unlockedChapter:number; checkpoint:CampaignState|null; achievements:string[]; endings:string[]; completions:number }
export const defaultSettings:Settings={lang:'vi',quality:'auto',fov:74,sensitivity:1,invertY:false,headBob:true,cameraShake:true,subtitles:true,master:.85,music:.72,sfx:.85,ambience:.82,voice:.9};
export const defaultSave:SaveData={settings:defaultSettings,profile:{name:'NOVA',avatar:'◈',color:'#6ee7ff'},unlockedChapter:1,checkpoint:null,achievements:[],endings:[],completions:0};
export function loadSave():SaveData{try{const raw=localStorage.getItem(KEY);if(!raw)return structuredClone(defaultSave);const p=JSON.parse(raw);return {...structuredClone(defaultSave),...p,settings:{...defaultSettings,...(p.settings||{})},profile:{...defaultSave.profile,...(p.profile||{})}}}catch{return structuredClone(defaultSave)}}
export function writeSave(save:SaveData){try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}}
export function clearCheckpoint(save:SaveData){save.checkpoint=null;writeSave(save)}
