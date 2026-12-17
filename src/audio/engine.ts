import type { Settings } from '../core/types';

/**
 * Original synthesized soundtrack for THE FORGOTTEN FACILITY.
 *
 * One memorable "ECHO motif" (a falling octave-to-fifth-to-third phrase that
 * answers itself) is re-harmonized per chapter instead of looping a static
 * pad: menu states it on piano over strings, Eden turns it major on harp
 * plucks, the Abyss slows it to sparse sonar bells, Freedom inverts the tail
 * into a rising major anthem. A lookahead bar scheduler plays 4-chord
 * progressions in intro/main/lift/breakdown sections; bass, arpeggio,
 * strings harmony and light percussion layers fade in with gameplay
 * intensity, so the music breathes instead of droning.
 */

export type LeadVoice = 'piano' | 'pluck' | 'bell' | 'synth';
export type BassStyle = 'pulse' | 'drive' | 'sparse' | 'walk' | 'anthem' | 'sequence';

export interface ChordDef { /** semitone offset of chord root from theme tonic */ root: number; intervals: number[] }
export interface MelodyNote { /** beat within the 4-bar phrase (0..16) */ beat: number; /** semitones above theme tonic */ semi: number; /** length in beats */ len: number; vel?: number }
export interface ThemeDef {
  name: string; bpm: number; /** tonic MIDI note */ root: number; mode: string;
  progression: ChordDef[]; melody: MelodyNote[]; lead: LeadVoice; bass: BassStyle;
  /** 0 = no percussion, 1 = light, 2 = driving */ perc: 0 | 1 | 2;
  /** bed strings lowpass base frequency */ warmth: number;
  /** ambience noise bandpass frequency / gain */ ambFreq: number; ambGain: number;
  startSection: number;
}

const min = (root: number): ChordDef => ({ root, intervals: [0, 3, 7, 10] });
const maj = (root: number): ChordDef => ({ root, intervals: [0, 4, 7, 11] });
const dom = (root: number): ChordDef => ({ root, intervals: [0, 4, 7, 10] });

export const SOUNDTRACK_THEMES: ThemeDef[] = [
  { // 0 — Menu theme: the ECHO motif stated clearly, piano + strings.
    name: 'menu', bpm: 72, root: 50, mode: 'D minor', lead: 'piano', bass: 'pulse', perc: 1,
    warmth: 1500, ambFreq: 180, ambGain: 0.05, startSection: 1,
    progression: [min(0), maj(-4), maj(3), dom(-5)], // Dm – Bb – F – A
    melody: [
      { beat: 0, semi: 24, len: 2 }, { beat: 2, semi: 19, len: 1 }, { beat: 3, semi: 15, len: 1 },
      { beat: 4, semi: 17, len: 1.5 }, { beat: 5.5, semi: 15, len: 0.5 }, { beat: 6, semi: 14, len: 2 },
      { beat: 8, semi: 15, len: 1 }, { beat: 9, semi: 19, len: 1 }, { beat: 10, semi: 22, len: 2 },
      { beat: 12, semi: 21, len: 1 }, { beat: 13, semi: 19, len: 1 }, { beat: 14, semi: 14, len: 1 }, { beat: 15, semi: 12, len: 1 },
    ],
  },
  { // 1 — Awakening: motif fragments, half-awake, lots of air.
    name: 'awakening', bpm: 66, root: 50, mode: 'D dorian', lead: 'piano', bass: 'sparse', perc: 0,
    warmth: 950, ambFreq: 170, ambGain: 0.06, startSection: 0,
    progression: [min(0), min(0), maj(-4), min(5)], // Dm – Dm – Bb – Gm
    melody: [
      { beat: 0, semi: 24, len: 3, vel: 0.8 }, { beat: 3, semi: 19, len: 1, vel: 0.7 },
      { beat: 6, semi: 15, len: 2, vel: 0.75 },
      { beat: 10, semi: 17, len: 1.5, vel: 0.8 }, { beat: 11.5, semi: 15, len: 0.5, vel: 0.65 }, { beat: 12, semi: 14, len: 3, vel: 0.8 },
    ],
  },
  { // 2 — Blackout: minor drive, ticking percussion, synth lead.
    name: 'blackout', bpm: 86, root: 48, mode: 'C minor', lead: 'synth', bass: 'drive', perc: 2,
    warmth: 1100, ambFreq: 240, ambGain: 0.045, startSection: 1,
    progression: [min(0), maj(-4), maj(3), dom(-5)], // Cm – Ab – Eb – G
    melody: [
      { beat: 0, semi: 24, len: 1.5 }, { beat: 1.5, semi: 22, len: 0.5 }, { beat: 2, semi: 19, len: 1 }, { beat: 3, semi: 15, len: 1 },
      { beat: 4, semi: 20, len: 1 }, { beat: 5, semi: 19, len: 1 }, { beat: 6, semi: 15, len: 2 },
      { beat: 8, semi: 15, len: 0.5 }, { beat: 8.5, semi: 19, len: 0.5 }, { beat: 9, semi: 22, len: 1 }, { beat: 10, semi: 24, len: 2 },
      { beat: 12, semi: 23, len: 1 }, { beat: 13, semi: 19, len: 1 }, { beat: 14, semi: 14, len: 1 }, { beat: 15, semi: 12, len: 1 },
    ],
  },
  { // 3 — Eden: motif turned major/lydian, harp plucks, no kick, birdsong.
    name: 'eden', bpm: 76, root: 53, mode: 'F lydian', lead: 'pluck', bass: 'walk', perc: 1,
    warmth: 2100, ambFreq: 620, ambGain: 0.05, startSection: 1,
    progression: [maj(0), maj(7), min(9), maj(5)], // F – C – Dm – Bb
    melody: [
      { beat: 0, semi: 24, len: 1.5 }, { beat: 1.5, semi: 21, len: 0.5 }, { beat: 2, semi: 19, len: 1 }, { beat: 3, semi: 16, len: 1 },
      { beat: 4, semi: 19, len: 1 }, { beat: 5, semi: 24, len: 1.5 }, { beat: 6.5, semi: 23, len: 0.5 }, { beat: 7, semi: 21, len: 1 },
      { beat: 8, semi: 21, len: 1 }, { beat: 9, semi: 19, len: 1 }, { beat: 10, semi: 16, len: 2 },
      { beat: 12, semi: 17, len: 1 }, { beat: 13, semi: 19, len: 1 }, { beat: 14, semi: 21, len: 2 },
    ],
  },
  { // 4 — The Abyss: half-time sonar bells over a sub pulse, deep water.
    name: 'abyss', bpm: 52, root: 45, mode: 'A phrygian', lead: 'bell', bass: 'sparse', perc: 0,
    warmth: 620, ambFreq: 320, ambGain: 0.085, startSection: 0,
    progression: [min(0), maj(-4), min(5), dom(-5)], // Am – F – Dm – E
    melody: [
      { beat: 0, semi: 24, len: 4, vel: 0.9 },
      { beat: 5, semi: 19, len: 3, vel: 0.75 },
      { beat: 9, semi: 15, len: 3, vel: 0.8 },
      { beat: 13, semi: 14, len: 1.5, vel: 0.7 }, { beat: 14.5, semi: 12, len: 1.5, vel: 0.75 },
    ],
  },
  { // 5 — The Architect: motif inverted into a sequencer, precise and cold.
    name: 'architect', bpm: 94, root: 52, mode: 'E minor', lead: 'synth', bass: 'sequence', perc: 2,
    warmth: 1300, ambFreq: 200, ambGain: 0.04, startSection: 1,
    progression: [min(0), maj(-4), maj(3), dom(-5)], // Em – C – G – B
    melody: [
      { beat: 0, semi: 12, len: 1 }, { beat: 1, semi: 15, len: 0.5 }, { beat: 1.5, semi: 19, len: 0.5 }, { beat: 2, semi: 24, len: 2 },
      { beat: 4, semi: 22, len: 1 }, { beat: 5, semi: 19, len: 1 }, { beat: 6, semi: 20, len: 2 },
      { beat: 8, semi: 19, len: 0.5 }, { beat: 8.5, semi: 15, len: 0.5 }, { beat: 9, semi: 19, len: 1 }, { beat: 10, semi: 22, len: 2 },
      { beat: 12, semi: 23, len: 1 }, { beat: 13, semi: 24, len: 1 }, { beat: 14, semi: 19, len: 1 }, { beat: 15, semi: 14, len: 1 },
    ],
  },
  { // 6 — Freedom: major anthem, motif tail rises instead of falling home.
    name: 'freedom', bpm: 84, root: 55, mode: 'G major', lead: 'piano', bass: 'anthem', perc: 1,
    warmth: 2400, ambFreq: 420, ambGain: 0.045, startSection: 1,
    progression: [maj(0), maj(7), min(9), maj(5)], // G – D – Em – C
    melody: [
      { beat: 0, semi: 24, len: 2 }, { beat: 2, semi: 19, len: 1 }, { beat: 3, semi: 16, len: 1 },
      { beat: 4, semi: 19, len: 1 }, { beat: 5, semi: 21, len: 1 }, { beat: 6, semi: 24, len: 2 },
      { beat: 8, semi: 23, len: 1 }, { beat: 9, semi: 21, len: 1 }, { beat: 10, semi: 19, len: 2 },
      { beat: 12, semi: 21, len: 1 }, { beat: 13, semi: 24, len: 1 }, { beat: 14, semi: 28, len: 2 },
    ],
  },
];

/** Sections cycle every 4 bars: 0 intro, 1 main, 2 lift, 3 breakdown. */
export function sectionLayers(section: number, intensity: number, perc: number) {
  const i = Math.max(0, Math.min(1, intensity));
  return {
    melody: true,
    bed: section === 3 ? 0.65 : section === 0 ? 0.8 : 1,
    bass: section === 0 ? i > 0.45 : section === 3 ? i > 0.6 : true,
    arp: section >= 1 && section !== 3 && i > 0.3,
    harmony: section === 2 && i > 0.45,
    perc: perc > 0 && section >= 1 && section !== 3 && i > (perc === 2 ? 0.3 : 0.5),
    percDrive: perc === 2 && section === 2 && i > 0.65,
  };
}

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface BedVoice { osc: OscillatorNode; gain: GainNode; midi: number }

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode; music!: GainNode; sfx!: GainNode; ambience!: GainNode; voice!: GainNode; analyser!: AnalyserNode;
  enabled = true; chapter = -1; intensity = 0;
  private musicNodes: OscillatorNode[] = [];
  private bed: BedVoice[] = [];
  private bedFilter: BiquadFilterNode | null = null;
  private themeBus: GainNode | null = null;
  private ambNodes: AudioNode[] = [];
  private noiseBuffer: AudioBuffer | null = null;
  private reverb: ConvolverNode | null = null;
  private scheduler = 0;
  private nextBarAt = 0;
  private bar = 0;
  private section = 0;
  private theme: ThemeDef | null = null;

  async unlock() { if (!this.ctx) this.init(); if (this.ctx?.state === 'suspended') await this.ctx.resume(); }

  private init() {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.analyser = this.ctx.createAnalyser(); this.analyser.fftSize = 256;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 18; comp.ratio.value = 6; comp.attack.value = 0.01; comp.release.value = 0.25;
    this.master.connect(comp); comp.connect(this.analyser); this.analyser.connect(this.ctx.destination);
    const mk = () => { const g = this.ctx!.createGain(); g.connect(this.master); return g; };
    this.music = mk(); this.sfx = mk(); this.ambience = mk(); this.voice = mk();
    const len = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuffer.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const ir = this.ctx.createBuffer(2, this.ctx.sampleRate * 2.2, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const dd = ir.getChannelData(ch); for (let i = 0; i < dd.length; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / dd.length, 2.6); }
    this.reverb = this.ctx.createConvolver(); this.reverb.buffer = ir;
    const rg = this.ctx.createGain(); rg.gain.value = 0.3; this.reverb.connect(rg); rg.connect(this.master);
  }

  applySettings(s: Settings) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.enabled ? s.master : 0, t, 0.05);
    this.music.gain.setTargetAtTime(s.music * 0.95, t, 0.05);
    this.sfx.gain.setTargetAtTime(s.sfx, t, 0.05);
    this.ambience.gain.setTargetAtTime(s.ambience * 0.9, t, 0.05);
    this.voice.gain.setTargetAtTime(s.voice, t, 0.05);
  }
  setEnabled(v: boolean, s: Settings) { this.enabled = v; this.applySettings(s); }
  setIntensity(v: number) { this.intensity = Math.max(0, Math.min(1, v)); }
  /** Menu always presents the full theme; chapters scale with progress. */
  private effectiveIntensity() { return this.chapter === 0 ? Math.max(0.62, this.intensity) : 0.28 + 0.72 * this.intensity; }

  // ---------- one-shot SFX (unchanged behaviour) ----------
  private tone(freq: number, dur = 0.25, type: OscillatorType = 'sine', gain = 0.12, dest?: AudioNode, slide = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfx);
    if (this.reverb && !dest) { const send = this.ctx.createGain(); send.gain.value = 0.3; g.connect(send); send.connect(this.reverb); }
    o.start(t); o.stop(t + dur + 0.05);
  }
  private noise(dur = 0.3, gain = 0.12, filterFreq = 900, dest?: AudioNode) {
    if (!this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime, src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    src.buffer = this.noiseBuffer; src.loop = true; f.type = 'lowpass'; f.frequency.value = filterFreq;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.sfx);
    if (this.reverb && !dest) { const send = this.ctx.createGain(); send.gain.value = 0.22; g.connect(send); send.connect(this.reverb); }
    src.start(t); src.stop(t + dur + 0.05);
  }
  ui() { this.tone(740, 0.09, 'sine', 0.05); this.tone(1108, 0.12, 'sine', 0.035); }
  play(name: string) {
    if (!this.ctx) return; switch (name) {
      case 'success': [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'sine', 0.09), i * 85)); break;
      case 'error': this.tone(150, 0.28, 'sawtooth', 0.07, undefined, -60); break;
      case 'door': this.noise(0.9, 0.16, 420); this.tone(62, 0.9, 'sine', 0.12, undefined, 24); setTimeout(() => this.tone(880, 0.18, 'sine', 0.05), 650); break;
      case 'power': this.tone(55, 1.1, 'sawtooth', 0.05, undefined, 110); this.noise(1, 0.05, 2400); break;
      case 'switch': this.tone(220, 0.12, 'square', 0.06); setTimeout(() => this.tone(440, 0.18, 'sine', 0.07), 90); break;
      case 'item': this.tone(988, 0.16, 'triangle', 0.09); setTimeout(() => this.tone(1319, 0.24, 'triangle', 0.08), 90); break;
      case 'terminal': this.tone(1046, 0.08, 'sine', 0.045); setTimeout(() => this.tone(1568, 0.1, 'sine', 0.035), 70); break;
      case 'secret': [392, 523, 659, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.07), i * 110)); break;
      case 'achievement': [659, 784, 988, 1319].forEach((f, i) => setTimeout(() => this.tone(f, 0.45, 'triangle', 0.08), i * 120)); break;
      case 'transition': this.noise(1.4, 0.1, 700); this.tone(98, 1.4, 'sine', 0.1, undefined, 98); break;
      case 'ping': this.tone(1568, 0.35, 'sine', 0.09); break;
      case 'reset': this.tone(392, 0.2, 'triangle', 0.07, undefined, -180); break;
      default: this.tone(620, 0.12, 'triangle', 0.06);
    }
  }

  // ---------- soundtrack instruments (scheduled, absolute time) ----------
  private send(dest: AudioNode, amount: number): GainNode {
    const g = this.ctx!.createGain(); g.gain.value = 1; g.connect(dest);
    if (this.reverb && amount > 0) { const s = this.ctx!.createGain(); s.gain.value = amount; g.connect(s); s.connect(this.reverb); }
    return g;
  }
  private partial(type: OscillatorType, freq: number, t: number, dur: number, peak: number, out: AudioNode, attack = 0.008, detune = 0) {
    const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq; o.detune.value = detune;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  private piano(midi: number, t: number, dur: number, vel: number, dest: AudioNode) {
    const f = midiHz(midi), out = this.send(dest, 0.35);
    const lp = this.ctx!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.connect(out);
    this.partial('triangle', f, t, Math.max(dur, 1.1), vel, lp);
    this.partial('sine', f * 2, t, Math.max(dur * 0.7, 0.6), vel * 0.45, lp);
    this.partial('sine', f * 3, t, 0.35, vel * 0.16, lp);
  }
  private pluck(midi: number, t: number, dur: number, vel: number, dest: AudioNode) {
    const f = midiHz(midi), out = this.send(dest, 0.4);
    this.partial('triangle', f, t, Math.max(dur, 0.9), vel, out, 0.004);
    this.partial('sine', f * 2, t, 0.5, vel * 0.3, out, 0.004);
  }
  private bell(midi: number, t: number, dur: number, vel: number, dest: AudioNode) {
    const f = midiHz(midi), out = this.send(dest, 0.65);
    this.partial('sine', f, t, Math.max(dur, 2.6), vel, out, 0.01);
    this.partial('sine', f * 2.76, t, 1.4, vel * 0.28, out, 0.01);
    this.partial('sine', f * 5.4, t, 0.5, vel * 0.08, out, 0.01);
  }
  private synthLead(midi: number, t: number, dur: number, vel: number, dest: AudioNode) {
    const ctx = this.ctx!, f = midiHz(midi), out = this.send(dest, 0.3);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
    lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(700, t + Math.max(dur, 0.4));
    lp.connect(out);
    this.partial('sawtooth', f, t, Math.max(dur, 0.45), vel * 0.55, lp, 0.02, -6);
    this.partial('sawtooth', f, t, Math.max(dur, 0.45), vel * 0.55, lp, 0.02, 6);
    this.partial('sine', f / 2, t, Math.max(dur, 0.45), vel * 0.5, lp, 0.02);
  }
  private leadNote(voice: LeadVoice, midi: number, t: number, dur: number, vel: number, dest: AudioNode) {
    if (voice === 'piano') this.piano(midi, t, dur, vel, dest);
    else if (voice === 'pluck') this.pluck(midi, t, dur, vel, dest);
    else if (voice === 'bell') this.bell(midi, t, dur, vel, dest);
    else this.synthLead(midi, t, dur, vel, dest);
  }
  private stringsNote(midi: number, t: number, dur: number, vel: number, dest: AudioNode) {
    const ctx = this.ctx!, f = midiHz(midi), out = this.send(dest, 0.45);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.connect(out);
    for (const det of [-7, 7]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + Math.min(0.7, dur * 0.35));
      g.gain.setValueAtTime(vel, t + Math.max(0.7, dur - 0.5));
      g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  private bassNote(midi: number, t: number, dur: number, vel: number, dest: AudioNode) {
    const f = midiHz(midi), out = this.send(dest, 0.08);
    this.partial('sine', f, t, dur, vel, out, 0.012);
    this.partial('triangle', f * 2, t, dur * 0.8, vel * 0.32, out, 0.012);
  }
  private percHit(kind: 'kick' | 'shaker' | 'tick' | 'tom', t: number, vel: number, dest: AudioNode) {
    const ctx = this.ctx!;
    if (kind === 'kick' || kind === 'tom') {
      const o = ctx.createOscillator(), g = ctx.createGain(), out = this.send(dest, 0.05);
      const f0 = kind === 'kick' ? 120 : 180;
      o.type = 'sine'; o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(kind === 'kick' ? 42 : 90, t + 0.16);
      g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
      return;
    }
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = kind === 'shaker' ? 6500 : 3800;
    const g = ctx.createGain(); const dur = kind === 'shaker' ? 0.09 : 0.05;
    g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.send(dest, 0.12));
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.02);
  }

  // ---------- theme lifecycle ----------
  startAmbience(chapter: number) {
    if (!this.ctx || this.chapter === chapter) return;
    const theme = SOUNDTRACK_THEMES[chapter] || SOUNDTRACK_THEMES[1];
    const ctx = this.ctx, now = ctx.currentTime;
    this.fadeOutTheme(0.9);
    this.chapter = chapter; this.theme = theme; this.bar = 0; this.section = theme.startSection;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.exponentialRampToValueAtTime(1, now + 1.1);
    bus.connect(this.music);
    this.themeBus = bus;

    // Strings bed: 4 sustained voices that glide between chord tones
    // (voice-led), so harmony moves every bar instead of droning one pad.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = theme.warmth; filter.Q.value = 0.4;
    filter.connect(this.send(bus, 0.4));
    this.bedFilter = filter;
    const first = theme.progression[0];
    this.bed = first.intervals.map((iv, i) => {
      const midi = theme.root + first.root + 12 + iv;
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.value = midiHz(midi); osc.detune.value = i % 2 ? 5 : -5;
      gain.gain.value = 0;
      osc.connect(gain); gain.connect(filter); osc.start();
      return { osc, gain, midi };
    });
    this.musicNodes = this.bed.map(v => v.osc);

    // Chapter ambience bed (air / water / leaves), crossfaded with theme.
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = theme.ambFreq; f.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(theme.ambGain, now + 1.4);
      src.connect(f); f.connect(g); g.connect(this.ambience); src.start();
      this.ambNodes = [src, g];
    }

    this.nextBarAt = now + 0.08;
    window.clearInterval(this.scheduler);
    this.scheduleAhead();
    this.scheduler = window.setInterval(() => this.scheduleAhead(), 90);
  }

  private fadeOutTheme(fadeSec: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const oldBus = this.themeBus, oldBed = this.bed, oldAmb = this.ambNodes;
    if (oldBus) {
      oldBus.gain.cancelScheduledValues(now);
      oldBus.gain.setTargetAtTime(0.0001, now, fadeSec / 3);
      window.setTimeout(() => { try { oldBus.disconnect(); } catch { /* already gone */ } }, fadeSec * 1000 + 300);
    }
    oldBed.forEach(v => window.setTimeout(() => { try { v.osc.stop(); } catch { /* already stopped */ } }, fadeSec * 1000 + 200));
    const ambGain = oldAmb[1] as GainNode | undefined;
    if (ambGain?.gain) ambGain.gain.setTargetAtTime(0.0001, now, fadeSec / 3);
    const ambSrc = oldAmb[0] as AudioBufferSourceNode | undefined;
    if (ambSrc) window.setTimeout(() => { try { ambSrc.stop(); } catch { /* already stopped */ } }, fadeSec * 1000 + 200);
    this.themeBus = null; this.bed = []; this.ambNodes = []; this.musicNodes = []; this.bedFilter = null;
  }

  stopAmbience() {
    window.clearInterval(this.scheduler);
    this.fadeOutTheme(0.5);
    this.chapter = -1; this.theme = null;
  }

  // ---------- bar scheduler ----------
  private scheduleAhead() {
    if (!this.ctx || !this.theme || !this.themeBus) return;
    const spb = 60 / this.theme.bpm; // seconds per beat
    // Tab hidden / long frame: resync instead of burst-scheduling past bars.
    if (this.nextBarAt < this.ctx.currentTime - 0.5) this.nextBarAt = this.ctx.currentTime + 0.06;
    while (this.nextBarAt < this.ctx.currentTime + 0.45) {
      this.scheduleBar(this.nextBarAt, spb);
      this.nextBarAt += spb * 4;
      this.bar++;
      if (this.bar % 4 === 0) this.section = (this.section + 1) % 4;
    }
  }

  private scheduleBar(t0: number, spb: number) {
    const theme = this.theme!, bus = this.themeBus!;
    const chord = theme.progression[this.bar % 4];
    const chordRoot = theme.root + chord.root;
    const intensity = this.effectiveIntensity();
    const layers = sectionLayers(this.section, intensity, theme.perc);
    const dyn = 0.75 + 0.45 * intensity;

    // Bed strings glide to this bar's chord (nearest octave = voice leading).
    if (this.bedFilter) {
      this.bedFilter.frequency.setTargetAtTime(theme.warmth * (0.8 + 0.7 * intensity), t0, 0.6);
    }
    this.bed.forEach((voice, i) => {
      let target = chordRoot + 12 + chord.intervals[i % chord.intervals.length];
      while (target - voice.midi > 6) target -= 12;
      while (voice.midi - target > 6) target += 12;
      voice.osc.frequency.setTargetAtTime(midiHz(target), t0, 0.35);
      voice.gain.gain.setTargetAtTime(0.021 * layers.bed * dyn, t0, 0.5);
      voice.midi = target;
    });

    // Melody: phrase notes falling in this bar; breakdown plays it an
    // octave softer, lift adds a strings harmony line a third-ish below.
    for (const note of theme.melody) {
      if (Math.floor(note.beat / 4) !== this.bar % 4) continue;
      const t = t0 + (note.beat % 4) * spb;
      const vel = 0.16 * (note.vel ?? 1) * dyn * (this.section === 3 ? 0.75 : 1);
      this.leadNote(theme.lead, theme.root + note.semi, t, note.len * spb, vel, bus);
      if (layers.harmony) this.stringsNote(theme.root + note.semi - 5, t, note.len * spb + 0.4, 0.028 * dyn, bus);
    }

    // Bass patterns per chapter character.
    if (layers.bass) {
      const root = chordRoot - 12, fifth = root + 7, third = root + chord.intervals[1] + 12;
      const hit = (beat: number, midi: number, len: number, vel = 0.17) =>
        this.bassNote(midi, t0 + beat * spb, len * spb, vel * dyn, bus);
      switch (theme.bass) {
        case 'sparse': hit(0, root, 3.4, 0.19); if (intensity > 0.6) hit(3, fifth, 0.9, 0.12); break;
        case 'pulse': hit(0, root, 1.6); hit(2, root, 0.9, 0.14); hit(3, fifth, 0.9, 0.13); break;
        case 'walk': hit(0, root, 0.95, 0.15); hit(1, fifth, 0.95, 0.12); hit(2, root + 12, 0.95, 0.13); hit(3, third, 0.95, 0.11); break;
        case 'anthem': hit(0, root, 1.4, 0.19); hit(1.5, root, 0.45, 0.13); hit(2, fifth, 0.9, 0.15); hit(3, root + 12, 0.9, 0.14); break;
        case 'drive': for (let s = 0; s < 8; s++) hit(s / 2, s % 4 === 3 ? fifth : root + (s % 2 ? 12 : 0), 0.42, s % 2 ? 0.1 : 0.15); break;
        case 'sequence': for (let s = 0; s < 8; s++) hit(s / 2, root + [0, 0, 12, 0, 3, 0, 10, 12][s] - (chord.intervals[1] === 4 && s === 4 ? -1 : 0), 0.4, 0.13); break;
      }
    }

    // Arpeggio: chord tones rising/falling in 8ths, density follows section.
    if (layers.arp) {
      const tones = [...chord.intervals, 12, chord.intervals[2] + 12, chord.intervals[1] + 12, 12];
      const steps = this.section === 2 ? 8 : 4;
      for (let s = 0; s < steps; s++) {
        const beat = (s * 4) / steps;
        const midi = chordRoot + 12 + tones[s % tones.length];
        const vel = (this.section === 2 ? 0.055 : 0.045) * dyn;
        if (theme.lead === 'pluck') this.pluck(midi, t0 + beat * spb, spb, vel, bus);
        else this.piano(midi, t0 + beat * spb, spb * 0.9, vel, bus);
      }
    }

    // Light percussion: kick anchors, shaker/tick subdivisions, tom fills
    // at the end of the lift section to push into the next phrase.
    if (layers.perc) {
      const kickBeats = theme.perc === 2 ? [0, 2, 2.5] : [0, 2];
      kickBeats.forEach(b => this.percHit('kick', t0 + b * spb, 0.16 * dyn, bus));
      const subs = layers.percDrive ? 16 : 8;
      for (let s = 0; s < subs; s++) {
        const accent = s % 4 === 2;
        this.percHit(theme.perc === 2 ? 'tick' : 'shaker', t0 + (s * 4 / subs) * spb, (accent ? 0.05 : 0.026) * dyn, bus);
      }
      if (this.section === 2 && this.bar % 4 === 3) {
        [3, 3.5].forEach((b, i) => this.percHit('tom', t0 + b * spb, (0.1 + i * 0.04) * dyn, bus));
      }
    }

    // Chapter ambience details, kept musical and sparse.
    if (this.chapter === 3 && this.bar % 2 === 0) { // Eden birdsong chirp
      const f = 2100 + ((this.bar * 373) % 700);
      this.partial('sine', f, t0 + spb * 1.5, 0.16, 0.014, this.ambience, 0.02);
      this.partial('sine', f * 1.18, t0 + spb * 1.5 + 0.14, 0.14, 0.011, this.ambience, 0.02);
    }
    if (this.chapter === 2 && this.bar % 4 === 2) { // Blackout electrical crackle
      this.percHit('tick', t0 + spb * 2.25, 0.05, this.ambience);
      this.percHit('tick', t0 + spb * 2.4, 0.035, this.ambience);
    }
    if (this.chapter === 4 && this.bar % 2 === 1) { // Abyss distant sonar ping
      this.bell(theme.root + 31, t0 + spb * 2, 2.5, 0.035, this.ambience);
    }
  }

  // ---------- spatial / listener / misc (unchanged behaviour) ----------
  setListener(x: number, y: number, z: number, fx: number, fy: number, fz: number) {
    if (!this.ctx) return; const l = this.ctx.listener; const t = this.ctx.currentTime;
    if (l.positionX) {
      l.positionX.setValueAtTime(x, t); l.positionY.setValueAtTime(y, t); l.positionZ.setValueAtTime(z, t);
      l.forwardX.setValueAtTime(fx, t); l.forwardY.setValueAtTime(fy, t); l.forwardZ.setValueAtTime(fz, t);
      l.upX.setValueAtTime(0, t); l.upY.setValueAtTime(1, t); l.upZ.setValueAtTime(0, t);
    } else { (l as any).setPosition?.(x, y, z); (l as any).setOrientation?.(fx, fy, fz, 0, 1, 0); }
  }
  spatial(kind: 'door' | 'success' | 'fail' | 'ping' | 'pickup' | 'elevator' | 'vote' | 'power', x: number, y: number, z: number) {
    if (!this.ctx || !this.sfx || !this.enabled) return; const ctx = this.ctx; const out = ctx.createGain(); out.gain.value = 0.9;
    const pan = ctx.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = 2.2; pan.maxDistance = 42; pan.rolloffFactor = 1.1;
    pan.positionX.value = x; pan.positionY.value = y; pan.positionZ.value = z; out.connect(pan); pan.connect(this.sfx);
    if (this.reverb) { const send = ctx.createGain(); send.gain.value = 0.3; out.connect(send); send.connect(this.reverb); }
    const tone = (freq: number, dur: number, type: OscillatorType, vol: number, delay = 0, slide = 0) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), ctx.currentTime + delay + dur);
      g.gain.setValueAtTime(0, ctx.currentTime + delay); g.gain.linearRampToValueAtTime(vol, ctx.currentTime + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + dur);
      o.connect(g); g.connect(out); o.start(ctx.currentTime + delay); o.stop(ctx.currentTime + delay + dur + 0.05);
    };
    const noiseBurst = (dur: number, vol: number, freq: number, delay = 0) => {
      const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = vol; src.connect(f); f.connect(g); g.connect(out); src.start(ctx.currentTime + delay);
    };
    if (kind === 'door') { noiseBurst(0.9, 0.16, 420); tone(72, 0.9, 'sine', 0.12, 0, 36); tone(880, 0.16, 'sine', 0.05, 0.55); }
    if (kind === 'elevator') { tone(98, 1.6, 'triangle', 0.1, 0, 65); noiseBurst(1.4, 0.07, 240); tone(660, 0.35, 'sine', 0.06, 1.35); }
    if (kind === 'success') { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.55, 'triangle', 0.09, i * 0.09)); }
    if (kind === 'fail') { tone(164, 0.32, 'sawtooth', 0.07); tone(138, 0.4, 'sawtooth', 0.06, 0.08); }
    if (kind === 'ping') { tone(1568, 0.5, 'sine', 0.1); tone(2093, 0.4, 'sine', 0.05, 0.07); }
    if (kind === 'pickup') { tone(740, 0.18, 'triangle', 0.08); tone(1108, 0.28, 'triangle', 0.07, 0.08); }
    if (kind === 'vote') { tone(440, 0.3, 'triangle', 0.07); tone(587, 0.4, 'triangle', 0.07, 0.12); }
    if (kind === 'power') { tone(55, 1.1, 'sawtooth', 0.08, 0, 110); noiseBurst(0.7, 0.1, 1800, 0.15); tone(220, 0.8, 'triangle', 0.08, 0.3, 220); }
  }
  footstep(chapter: number, running: boolean, spatialPos?: [number, number, number]) {
    if (!this.ctx || !this.enabled) return; const wet = chapter === 4, organic = chapter === 3;
    if (spatialPos) this.spatial('pickup', ...spatialPos);
    this.noise(organic ? 0.16 : wet ? 0.22 : 0.11, running ? 0.11 : 0.07, organic ? 520 : wet ? 900 : 1500);
  }
  ending() {
    // Freedom motif tail, rising: the phrase finally resolves upward.
    const theme = SOUNDTRACK_THEMES[6];
    [16, 19, 21, 24, 28].forEach((semi, i) => {
      setTimeout(() => { if (this.ctx) this.piano(theme.root + semi, this.ctx.currentTime, 2.4, 0.11, this.music); }, i * 300);
    });
  }
  state() {
    return {
      running: this.ctx?.state || 'none', chapter: this.chapter, intensity: this.intensity,
      effectiveIntensity: this.theme ? this.effectiveIntensity() : 0,
      theme: this.theme?.name || 'none', bpm: this.theme?.bpm || 0,
      section: this.section, bar: this.bar,
      level: this.level(), reverb: !!this.reverb, enabled: this.enabled,
      masterGain: this.master?.gain.value || 0, musicGain: this.music?.gain.value || 0,
      ambienceGain: this.ambience?.gain.value || 0, musicNodes: this.musicNodes.length,
    };
  }
  level() {
    if (!this.analyser) return 0;
    const a = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(a);
    let s = 0; for (const v of a) s += (v - 128) * (v - 128);
    return Math.sqrt(s / a.length) / 128;
  }
}
