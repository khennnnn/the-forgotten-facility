export function hashSeed(input:string):number{let h=2166136261;for(let i=0;i<input.length;i++){h^=input.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
export class Rng{private s:number;constructor(seed:number){this.s=seed>>>0||1}next(){this.s^=this.s<<13;this.s^=this.s>>>17;this.s^=this.s<<5;return (this.s>>>0)/4294967296}int(min:number,max:number){return Math.floor(min+this.next()*(max-min+1))}pick<T>(arr:readonly T[]):T{return arr[Math.floor(this.next()*arr.length)]}shuffle<T>(arr:readonly T[]):T[]{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(this.next()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}}
export const ROOM_ALPHABET='23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function makeRoomCode(random:()=>number=()=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296}):string{return Array.from({length:8},()=>ROOM_ALPHABET[Math.floor(random()*ROOM_ALPHABET.length)]).join('')}
export function normalizeRoomCode(v:string):string{return v.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8)}
export function isRoomCode(v:string):boolean{return v.length===8&&[...v].every(c=>ROOM_ALPHABET.includes(c))}
export function makeSessionToken():string{const a=new Uint8Array(18);crypto.getRandomValues(a);return [...a].map(x=>x.toString(16).padStart(2,'0')).join('')}
