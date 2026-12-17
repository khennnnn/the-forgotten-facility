import { describe, it, expect } from 'vitest';
import { SOUNDTRACK_THEMES, sectionLayers } from '../src/audio/engine';

describe('soundtrack themes', () => {
  it('has a menu theme plus one theme per chapter, each a 4-chord progression', () => {
    expect(SOUNDTRACK_THEMES).toHaveLength(7);
    for (const theme of SOUNDTRACK_THEMES) {
      expect(theme.progression).toHaveLength(4);
      expect(theme.bpm).toBeGreaterThanOrEqual(50);
      expect(theme.bpm).toBeLessThanOrEqual(100);
      // Harmony actually moves: at least 3 distinct chord roots per phrase.
      expect(new Set(theme.progression.map(c => c.root)).size).toBeGreaterThanOrEqual(3);
    }
  });

  it('menu states a full memorable motif, not a pad loop', () => {
    const menu = SOUNDTRACK_THEMES[0];
    expect(menu.lead).toBe('piano');
    expect(menu.melody.length).toBeGreaterThanOrEqual(12);
    // Motif opens with the falling octave -> fifth -> third contour.
    expect(menu.melody.slice(0, 3).map(n => n.semi)).toEqual([24, 19, 15]);
    // Phrase spans all 4 bars with rests (not continuous droning).
    expect(new Set(menu.melody.map(n => Math.floor(n.beat / 4))).size).toBe(4);
  });

  it('every melody note sits inside its 4-bar phrase and a singable range', () => {
    for (const theme of SOUNDTRACK_THEMES) {
      for (const note of theme.melody) {
        expect(note.beat).toBeGreaterThanOrEqual(0);
        expect(note.beat + note.len).toBeLessThanOrEqual(16.01);
        expect(note.semi).toBeGreaterThanOrEqual(12);
        expect(note.semi).toBeLessThanOrEqual(28);
      }
      // Notes are in chronological order for the bar scheduler.
      const beats = theme.melody.map(n => n.beat);
      expect(beats).toEqual([...beats].sort((a, b) => a - b));
    }
  });

  it('Eden, Abyss and Freedom have distinct musical colours', () => {
    const [, , , eden, abyss, , freedom] = SOUNDTRACK_THEMES;
    expect(eden.lead).toBe('pluck');
    expect(eden.mode).toContain('lydian');
    expect(eden.bass).toBe('walk');
    expect(abyss.lead).toBe('bell');
    expect(abyss.bpm).toBeLessThan(eden.bpm - 15); // half-time deep water
    expect(abyss.melody.length).toBeLessThan(eden.melody.length); // sparse sonar
    expect(abyss.perc).toBe(0);
    expect(freedom.mode).toContain('major');
    expect(freedom.bass).toBe('anthem');
    // Freedom ends rising above the tonic octave instead of falling home.
    const last = freedom.melody[freedom.melody.length - 1];
    expect(last.semi).toBeGreaterThan(24);
    // Distinct warmth (bed brightness): abyss darkest, freedom brightest.
    expect(abyss.warmth).toBeLessThan(eden.warmth);
    expect(freedom.warmth).toBeGreaterThan(eden.warmth);
  });

  it('dynamic intensity gates arp/harmony/percussion layers by section', () => {
    // Intro at low intensity: melody + bed only.
    const intro = sectionLayers(0, 0.2, 1);
    expect(intro.melody).toBe(true);
    expect(intro.arp).toBe(false);
    expect(intro.perc).toBe(false);
    expect(intro.harmony).toBe(false);
    // Lift at high intensity: everything in.
    const lift = sectionLayers(2, 0.9, 2);
    expect(lift.bass).toBe(true);
    expect(lift.arp).toBe(true);
    expect(lift.harmony).toBe(true);
    expect(lift.perc).toBe(true);
    expect(lift.percDrive).toBe(true);
    // Breakdown strips back even at high intensity.
    const breakdown = sectionLayers(3, 0.9, 2);
    expect(breakdown.arp).toBe(false);
    expect(breakdown.perc).toBe(false);
    expect(breakdown.bed).toBeLessThan(lift.bed);
    // Percussion-free chapters never gain drums from intensity alone.
    expect(sectionLayers(2, 1, 0).perc).toBe(false);
  });
});
