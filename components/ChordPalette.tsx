import React, { useState } from 'react';
import { degreeToChord } from '../utils/degrees';
import { Segmented } from './ui/Segmented';

export type ChordInput = 'chords' | 'degrees';

interface ChordPaletteProps {
  /** Key of the song, e.g. "G" or "Am". */
  songKey: string;
  input: ChordInput;
  onInputChange: (input: ChordInput) => void;
  /** Receives a chord ("Am7/C") or a degree ("6m7/1") depending on `input`. */
  onInsert: (text: string) => void;
}

// Degrees of the key, then frequent borrowed chords.
const DIATONIC = { major: ['1', '2m', '3m', '4', '5', '6m', '7dim'], minor: ['1m', '2dim', 'b3', '4m', '5m', 'b6', 'b7'] };
const BORROWED = { major: ['2', '3', 'b3', '4m', 'b6', 'b7'], minor: ['1', '2m', '4', '5', '7dim'] };

const QUALITIES = [
  { value: '', label: 'maj' }, { value: 'm', label: 'm' }, { value: '7', label: '7' }, { value: 'm7', label: 'm7' },
  { value: 'maj7', label: 'maj7' }, { value: 'sus2', label: 'sus2' }, { value: 'sus4', label: 'sus4' },
  { value: 'add9', label: 'add9' }, { value: 'dim', label: 'dim' },
];
const BASSES = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

// Keeps the cursor (and the mobile keyboard) in the text while tapping the palette.
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

/** Chords of the key, inserted at the cursor. Quality and bass apply to the next chord only. */
export const ChordPalette: React.FC<ChordPaletteProps> = ({ songKey, input, onInputChange, onInsert }) => {
  const [quality, setQuality] = useState<string | null>(null);
  const [bass, setBass] = useState('');

  const mode = songKey.endsWith('m') ? 'minor' : 'major';
  const withOptions = (base: string) =>
    (quality === null ? base : base.match(/^b?\d/)![0] + quality) + (bass && `/${bass}`);
  const display = (degree: string) => (input === 'degrees' ? degree : degreeToChord(degree, songKey) ?? degree);
  const insert = (degree: string) => {
    onInsert(display(degree));
    setQuality(null);
    setBass('');
  };

  // With a quality chosen, "2m" and "2" give the same chord: show it once.
  const diatonic = DIATONIC[mode].map(withOptions);
  const borrowed = BORROWED[mode].map(withOptions).filter(d => !diatonic.includes(d));
  const accent = input === 'degrees' ? 'text-violet-600 dark:text-violet-400' : 'text-cyan-600 dark:text-cyan-400';
  const chordBtn = (degree: string, main: boolean) => (
    <button
      key={degree}
      type="button"
      onMouseDown={keepFocus}
      onClick={() => insert(degree)}
      className={`shrink-0 h-11 sm:h-9 min-w-[2.75rem] px-2.5 rounded-md border font-mono font-bold text-sm hover:border-slate-500 ${accent} ${
        main ? 'border-slate-400 dark:border-slate-600 bg-slate-50 dark:bg-slate-900' : 'border-dashed border-slate-300 dark:border-slate-700'
      }`}
    >
      {display(degree)}
    </button>
  );
  const row = 'flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap sm:overflow-visible';

  return (
    <div className="sticky top-0 z-10 flex flex-col gap-2 p-2 mb-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-100 dark:bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-600 dark:text-slate-400">
          Insérer au curseur, ton de <b className="font-mono">{songKey}</b>
        </span>
        <Segmented<ChordInput>
          label="Saisie des accords"
          size="sm"
          value={input}
          onChange={onInputChange}
          options={[{ value: 'chords', label: 'Accords' }, { value: 'degrees', label: 'Degrés' }]}
        />
      </div>
      <div role="group" aria-label="Accords à insérer" className={row}>
        {diatonic.map(d => chordBtn(d, true))}
        {borrowed.map(d => chordBtn(d, false))}
      </div>
      <div role="group" aria-label="Qualité et basse du prochain accord" className={row}>
        {QUALITIES.map(q => (
          <button
            key={q.label}
            type="button"
            aria-pressed={quality === q.value}
            onMouseDown={keepFocus}
            onClick={() => setQuality(quality === q.value ? null : q.value)}
            className={`shrink-0 h-9 sm:h-7 px-2 rounded font-mono text-xs font-semibold ${
              quality === q.value
                ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300'
                : 'text-slate-600 dark:text-slate-400 hover:text-ink dark:hover:text-slate-100'
            }`}
          >
            {q.label}
          </button>
        ))}
        <select
          aria-label="Basse"
          value={bass}
          onChange={e => setBass(e.target.value)}
          className="shrink-0 h-9 sm:h-7 px-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-base sm:text-xs text-slate-700 dark:text-slate-300"
        >
          <option value="">Basse</option>
          {BASSES.map(b => <option key={b} value={b}>/{display(b)}</option>)}
        </select>
      </div>
    </div>
  );
};
