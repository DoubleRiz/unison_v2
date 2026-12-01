import { describe, expect, it } from 'vitest';
import { convertToDegree, transpose } from './musicLogic';
import {
  bracketChordLines, countBareChordLines, degreeToChord, degreesToChords, findDegrees, findPaneDegrees,
  insertChordEdit, insertPaneEdit, isDegree, paneDegreesToChords, TextEdit,
} from './degrees';

const apply = (s: string, e: TextEdit) => s.slice(0, e.start) + e.text + s.slice(e.end);

describe('degreeToChord', () => {
  it.each([
    ['1', 'C', 'C'], ['5', 'C', 'G'], ['6m', 'C', 'Am'], ['4', 'C', 'F'],
    ['b7', 'C', 'Bb'], ['#4dim', 'C', 'F#dim'], ['♭3', 'C', 'Eb'],
    ['1/3', 'C', 'C/E'], ['5/b7', 'D', 'A/C'], ['2m7/5', 'G', 'Am7/D'],
    ['57', 'G', 'D7'], ['4maj7', 'D', 'Gmaj7'], ['5sus4', 'E', 'Bsus4'], ['7m7b5', 'C', 'Bm7b5'], ['16/9', 'C', 'C6/9'],
    ['4', 'F', 'Bb'], ['3m', 'A', 'C#m'], ['b7', 'F', 'Eb'], ['4', 'Gb', 'B'], ['7dim', 'C#', 'Cdim'],
  ])('%s in %s is %s', (degree, key, chord) => expect(degreeToChord(degree, key)).toBe(chord));

  it.each([['1m', 'Am'], ['b3', 'C'], ['4m', 'Dm'], ['5', 'E'], ['b6', 'F'], ['b7', 'G'], ['2dim', 'Bdim']])(
    'counts from the tonic in a minor key: %s in Am is %s', (degree, chord) => expect(degreeToChord(degree, 'Am')).toBe(chord));

  it.each([
    ['I', 'C'], ['vi', 'Am'], ['IV', 'F'], ['V7', 'G7'], ['ii7', 'Dm7'], ['bVII', 'Bb'], ['vii°', 'B°'],
    ['iim7', 'Dm7'], ['I/iii', 'C/E'], ['imaj7', 'Cmmaj7'],
  ])('reads Roman numerals: %s in C is %s', (degree, chord) => expect(degreeToChord(degree, 'C')).toBe(chord));

  it.each(['8', '0', '10', 'Am', 'Couplet 1', 'x2', '1a', '1.', 'Vi', '', '2024', '1/9'])('refuses %j', text => {
    expect(isDegree(text)).toBe(false);
    expect(degreeToChord(text, 'C')).toBeNull();
  });

  it('refuses a missing or unknown key', () => {
    expect(degreeToChord('1', '')).toBeNull();
    expect(degreeToChord('1', 'H')).toBeNull();
  });
});

describe('round trip with convertToDegree', () => {
  const KEYS = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];
  const QUALITIES = ['', 'm', '7', 'm7', 'maj7', 'sus4', '7sus4', 'dim', 'm7b5', 'aug', 'add9', '2', '6', '9', '11', '13', '6/9'];
  const ROOTS = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
  const keys = KEYS.flatMap(k => [k, `${k}m`]);

  it('degree → chord → degree is the identity', () => {
    for (const key of keys) for (const root of ROOTS) for (const q of QUALITIES) for (const bass of ['', '/5', '/b7', '/3']) {
      if (q === '6/9' && bass) continue;
      const degree = root + q + bass;
      expect(convertToDegree(degreeToChord(degree, key)!, key), `${degree} in ${key}`).toBe(degree);
    }
  });

  it('chord → degree → chord keeps the same sound', () => {
    const sound = (c: string) => transpose(transpose(c, 1), -1); // sharps spelling
    for (const key of keys) for (const root of KEYS) for (const q of QUALITIES) {
      const chord = root + q;
      expect(sound(degreeToChord(convertToDegree(chord, key), key)!), `${chord} in ${key}`).toBe(sound(chord));
    }
  });

  it('keeps the spelling of the chords of the key', () => {
    for (const [key, chords] of [['Eb', ['Eb', 'Fm', 'Gm', 'Ab', 'Bb', 'Cm']], ['E', ['E', 'F#m', 'G#m', 'A', 'B', 'C#m']], ['Cm', ['Cm', 'Eb', 'Fm', 'Ab', 'Bb']]] as const) {
      for (const c of chords) expect(degreeToChord(convertToDegree(c, key), key)).toBe(c);
    }
  });
});

describe('degreesToChords', () => {
  it('converts bracketed degrees and leaves sections, chords and lyrics', () => {
    const text = '[Couplet 1]\n[1]     [5/7]   [6m]\nIl y a 4 chemins [x2]\n[Pont 2]\n[Am]Et [4]puis [bVII]là';
    expect(degreesToChords(text, 'C')).toBe('[Couplet 1]\n[C]     [G/B]   [Am]\nIl y a 4 chemins [x2]\n[Pont 2]\n[Am]Et [F]puis [Bb]là');
    expect(findDegrees(text)).toEqual(['1', '5/7', '6m', '4', 'bVII']);
  });

  it('keeps the chords above their syllables', () => {
    expect(degreesToChords('[1]   [4]   [5]', 'F#')).toBe('[F#]  [B]   [C#]');
    expect(degreesToChords('[1][4]', 'F#')).toBe('[F#][B]');
  });

  it('leaves the text alone without a key', () => expect(degreesToChords('[1] [5]', '')).toBe('[1] [5]'));

  it('converts the chords pane, with or without brackets', () => {
    expect(paneDegreesToChords('1  5/7  [6m]  Em  x2', 'G')).toBe('G  D/F#  Em  Em  x2');
    expect(findPaneDegrees('1  Em  [4]')).toEqual(['1', '4']);
  });
});

describe('bracketChordLines', () => {
  it('adds brackets on chord lines only, keeping the columns', () => {
    const text = 'Refrain\nAm      F    C/G\nHello A friend\n[G]  D\nA la claire fontaine\n1';
    expect(bracketChordLines(text, false)).toBe('Refrain\n[Am]    [F]  [C/G]\nHello A friend\n[G]  [D]\nA la claire fontaine\n1');
    expect(countBareChordLines(text, false)).toBe(2);
  });

  it('reads lines of degrees only when asked', () => {
    expect(bracketChordLines('1  5  6m  4', false)).toBe('1  5  6m  4');
    expect(bracketChordLines('1    5    6m   4', true)).toBe('[1]  [5]  [6m] [4]');
    expect(bracketChordLines('1', true)).toBe('1');
  });
});

describe('insertion', () => {
  it('inserts a bracketed chord at the cursor', () => {
    expect(apply('Hello', insertChordEdit('Hello', 2, 2, 'Am'))).toBe('He[Am]llo');
    expect(apply('[C]', insertChordEdit('[C]', 3, 3, 'G'))).toBe('[C] [G]');
    expect(apply('', insertChordEdit('', 0, 0, 'G'))).toBe('[G]');
    expect(apply('[C]a [G]', insertChordEdit('[C]a [G]', 0, 3, 'F'))).toBe('[F]a [G]');
  });

  it('keeps the next chords on their column', () => {
    const line = '[C]          [G]\nparoles';
    expect(apply(line, insertChordEdit(line, 6, 6, 'Am'))).toBe('[C]   [Am]   [G]\nparoles');
  });

  it('inserts in the chords pane without brackets', () => {
    expect(apply('Em\nB7', insertPaneEdit('Em\nB7', 2, 2, 'Am'))).toBe('Em  Am\nB7');
    expect(apply('Em  B7', insertPaneEdit('Em  B7', 0, 0, '6m'))).toBe('6m  Em  B7');
  });
});
