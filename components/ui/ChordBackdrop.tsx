import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

/* Colours follow the Unison accent set. */
const TILE_COLORS = {
  violet: 'bg-[#6D3FC8] text-white',
  teal: 'bg-[#0E7C86] text-white',
  amber: 'bg-[#F5B83D] text-ink',
  green: 'bg-[#2C7A4B] text-white',
  blue: 'bg-[#2440D6] text-white',
  red: 'bg-[#D3402A] text-white'
};
const TILE_SEQUENCE: [string, keyof typeof TILE_COLORS][] = [
  ['Am', 'violet'], ['A', 'teal'], ['G7', 'teal'], ['D', 'amber'], ['E7', 'green'], ['C', 'blue'],
  ['F', 'blue'], ['C', 'amber'], ['Em', 'red'], ['Bm', 'red'], ['G', 'green'], ['Dm', 'violet']
];

/*
 * Tile (row, col) is SEQUENCE[(10 * row + col) % 12], so the pattern repeats exactly one row down
 * and two columns right. Sliding by that vector loops seamlessly with only one spare row and two
 * spare columns, instead of duplicating the whole grid. Sizes and keyframes live in index.html.
 */
const COLS = 12;
const ROWS = 11;
const TILES = Array.from({ length: COLS * ROWS }, (_, i) => {
  const row = Math.floor(i / COLS);
  const [chord, color] = TILE_SEQUENCE[(10 * row + (i % COLS)) % TILE_SEQUENCE.length];
  return (
    <span key={i} className={`aspect-square rounded-2xl flex items-end p-3 font-mono font-bold text-2xl md:text-[40px] leading-none ${TILE_COLORS[color]}`}>
      {chord}
    </span>
  );
});

const STORAGE_KEY = 'unison_hero_paused';
const readPaused = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

/** Endless drift of chord tiles. Parent must be `relative overflow-hidden` on the stage colour. */
const ChordBackdrop: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(readPaused);
  const [visible, setVisible] = useState(true);

  // No point drawing frames once the hero is scrolled away (hidden tabs are paused by the browser).
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => setVisible(entries[entries.length - 1].isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const togglePaused = () => {
    const next = !paused;
    setPaused(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      /* storage unavailable: the choice lasts for this visit */
    }
  };

  return (
    <>
      <div ref={rootRef} aria-hidden="true" className="chord-backdrop pointer-events-none select-none">
        <div className="chord-backdrop-grid" style={{ animationPlayState: paused || !visible ? 'paused' : 'running' }}>
          {TILES}
        </div>
      </div>
      <button
        type="button"
        onClick={togglePaused}
        aria-label={paused ? "Relancer l'animation du fond" : "Mettre en pause l'animation du fond"}
        title={paused ? "Relancer l'animation" : "Mettre en pause l'animation"}
        className="chord-backdrop-toggle absolute z-20 bottom-3 right-3 w-10 h-10 items-center justify-center rounded-md text-[#A9AEB8] hover:text-[#ECEDE9]"
      >
        {paused ? <Play size={18} /> : <Pause size={18} />}
      </button>
    </>
  );
};

// Memoised: typing in the hero search must not re-render the tiles.
export default React.memo(ChordBackdrop);
