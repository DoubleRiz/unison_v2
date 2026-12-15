import { CHROMATIC_SCALE, SECTION_NAMES, keyTonic } from './musicLogic';
import { isBareChord } from './chordColumns';

/*
 * Degree input for the editor. Degrees are only a way of typing: they are turned into chords
 * before saving. The tonic is always 1, and the quality is always explicit:
 *   in C:  1 5 6m 4 → C G Am F        in Am:  1m b6 b3 b7 → Am F C G
 * Arabic (6m, b7, 1/3) and Roman (vi, bVII, I/iii) are both read.
 */

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

const ACCIDENTAL = '[b#♭♯]?';
const ROMAN = 'VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i';
// Same qualities as the chords written without brackets, but figures are limited to real chord
// extensions so that other numbers are not read as degrees.
const QUALITY = '(?:maj|min|m|M|dim|aug|sus|°|ø|\\+)*(?:6\\/9|69|13|11|9|7|6|5|4|2)?(?:(?:sus|add|maj|b|#)\\d+|sus)*';
const DEGREE = new RegExp(`^(${ACCIDENTAL})([1-7]|${ROMAN})(${QUALITY})(?:\\/(${ACCIDENTAL})([1-7]|${ROMAN}))?$`);
const SECTION = new RegExp(`^(?:${SECTION_NAMES})`, 'i');

const degreeNumber = (text: string): number =>
  /^\d$/.test(text) ? Number(text) : ROMANS.indexOf(text.toUpperCase()) + 1;

/** Name of the note on a degree, spelled for the key (the b7 of F is Eb, the 3 of A is C#). */
const degreeNote = (accidental: string, degree: number, tonic: string): string => {
  const letter = LETTERS.indexOf(tonic[0]);
  const shiftOf = (a: string) => (a === 'b' || a === '♭' ? -1 : a === '#' || a === '♯' ? 1 : 0);
  const pitch = (LETTER_PITCH[letter] + shiftOf(tonic.slice(1)) + MAJOR_STEPS[degree - 1] + shiftOf(accidental) + 12) % 12;
  const target = (letter + degree - 1) % 7;
  const gap = ((pitch - LETTER_PITCH[target] + 18) % 12) - 6; // -6..5
  const spelled = LETTERS[target] + (gap === 1 ? '#' : gap === -1 ? 'b' : '');
  // Double accidentals and Cb, Fb, E#, B# are replaced by their everyday name.
  if (Math.abs(gap) > 1 || ['Cb', 'Fb', 'E#', 'B#'].includes(spelled)) {
    return (gap < 0 ? FLAT_NAMES : CHROMATIC_SCALE)[pitch];
  }
  return spelled;
};

export const isDegree = (text: string): boolean => DEGREE.test(text);

/** "6m" in C → "Am". Null when the text is not a degree or the key is not recognised. */
export const degreeToChord = (text: string, key: string): string | null => {
  const tonic = keyTonic(key);
  const m = text.match(DEGREE);
  if (!tonic || !m) return null;
  const [, accidental, degree, rawQuality, bassAccidental, bassDegree] = m;
  let quality = rawQuality;
  // Lower case Roman numerals are minor: vi → m. "vii°" and "iim7" already say it.
  if (/^[iv]+$/.test(degree) && !/^(?:m(?!aj)|dim|°|ø)/.test(quality)) quality = 'm' + quality;
  const bass = bassDegree ? '/' + degreeNote(bassAccidental, degreeNumber(bassDegree), tonic) : '';
  return degreeNote(accidental, degreeNumber(degree), tonic) + quality + bass;
};

type Token = { text: string; index: number };

const tokenize = (line: string): Token[] =>
  [...line.matchAll(/\[[^\]]*\]|[^\s[]+/g)].map(m => ({ text: m[0], index: m.index! }));

/** Rewrites the tokens of a chord line; each one stays on its column as long as there is room. */
const mapTokens = (line: string, fn: (token: string) => string): string => {
  let out = '';
  let prevEnd = 0;
  tokenize(line).forEach(({ text, index }) => {
    const gap = out !== '' && index > prevEnd ? 1 : 0;
    out = out.padEnd(Math.max(index, out.length + gap), ' ') + fn(text);
    prevEnd = index + text.length;
  });
  return out;
};

const bracketInner = (token: string): string | null => token.match(/^\[([^\]]*)\]$/)?.[1].trim() ?? null;
const bracketDegree = (token: string): string | null => {
  const inner = bracketInner(token);
  return inner !== null && !SECTION.test(inner) && isDegree(inner) ? inner : null;
};

/** Bracketed degrees of a text, in order ("[Couplet 1]" is a section, not a degree). */
export const findDegrees = (content: string): string[] =>
  (content.match(/\[[^\]\n]*\]/g) ?? []).map(bracketDegree).filter((d): d is string => d !== null);

/** Replaces the [degrees] of a text by [chords]. */
export const degreesToChords = (content: string, key: string): string => {
  const convert = (token: string): string => {
    const degree = bracketDegree(token);
    const chord = degree && degreeToChord(degree, key);
    return chord ? `[${chord}]` : token;
  };
  return content.split('\n').map(line => {
    if (findDegrees(line).length === 0) return line;
    const chordsOnly = tokenize(line).every(t => bracketInner(t.text) !== null);
    return chordsOnly ? mapTokens(line, convert) : line.replace(/\[[^\]]*\]/g, convert);
  }).join('\n');
};

/** Degrees of a line of the "chords" pane (column songs), where brackets are optional. */
export const findPaneDegrees = (line: string): string[] =>
  tokenize(line).map(t => bracketDegree(t.text) ?? (isDegree(t.text) ? t.text : null)).filter((d): d is string => d !== null);

export const paneDegreesToChords = (line: string, key: string): string =>
  line.replace(/\[[^\]]*\]|[^\s[]+/g, token => {
    const degree = bracketDegree(token) ?? (isDegree(token) ? token : null);
    const chord = degree && degreeToChord(degree, key);
    return chord ? paneToken(chord) : token;
  });

/** How a chord (or degree) is written in the "chords" pane. */
export const paneToken = (chord: string): string => (isBareChord(chord) || isDegree(chord) ? chord : `[${chord}]`);

/**
 * Lines holding only chords written without brackets. With `degrees`, lines of at least two
 * degrees count too (a number alone is a verse number).
 */
const isBareChordLine = (line: string, degrees: boolean): boolean => {
  const tokens = tokenize(line).map(t => t.text);
  const bare = tokens.filter(t => bracketInner(t) === null);
  if (bare.length === 0) return false;
  if (tokens.some(t => bracketInner(t) !== null && SECTION.test(bracketInner(t)!))) return false;
  if (bare.every(isBareChord)) return true;
  return degrees && tokens.length > 1 && bare.every(t => isBareChord(t) || isDegree(t));
};

export const countBareChordLines = (content: string, degrees: boolean): number =>
  content.split('\n').filter(l => isBareChordLine(l, degrees)).length;

/** Adds the brackets on the lines that hold only chords; lyrics are never touched. */
export const bracketChordLines = (content: string, degrees: boolean): string =>
  content.split('\n').map(line => isBareChordLine(line, degrees)
    ? mapTokens(line, t => (bracketInner(t) === null ? `[${t}]` : t))
    : line).join('\n');

export interface TextEdit { start: number; end: number; text: string }

/** Edit inserting [chord] at the cursor. On a chord line, the following chords keep their column. */
export const insertChordEdit = (content: string, start: number, end: number, chord: string): TextEdit => {
  const lineStart = content.lastIndexOf('\n', start - 1) + 1;
  const nextBreak = content.indexOf('\n', end);
  const before = content.slice(lineStart, start);
  const after = content.slice(end, nextBreak === -1 ? content.length : nextBreak);
  const text = `${before.endsWith(']') ? ' ' : ''}[${chord}]`;
  const chordLine = [...tokenize(before), ...tokenize(after)].every(t => bracketInner(t.text) !== null);
  if (chordLine && start === end && after.trim() !== '') {
    const spaces = after.length - after.trimStart().length;
    if (spaces > 0) return { start, end: end + Math.min(text.length, spaces - 1), text };
  }
  return { start, end, text };
};

/** Edit inserting a chord in the "chords" pane, two spaces away from its neighbours. */
export const insertPaneEdit = (pane: string, start: number, end: number, chord: string): TextEdit => {
  const before = pane.slice(pane.lastIndexOf('\n', start - 1) + 1, start);
  const after = pane.slice(end).split('\n')[0];
  const lead = before.trim() === '' ? '' : ' '.repeat(Math.max(0, 2 - (before.length - before.trimEnd().length)));
  const trail = after.trim() === '' ? '' : ' '.repeat(Math.max(0, 2 - (after.length - after.trimStart().length)));
  return { start, end, text: lead + paneToken(chord) + trail };
};
