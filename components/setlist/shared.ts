import { Setlist } from '../../types';

/** Identifiant de la setlist virtuelle « Mes favoris », qui n'existe pas en base. */
export const FAVORITES_ID = 'virtual_favorites';

export type SetlistWithCount = Setlist & { song_count?: number };

export const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;
export const morceaux = (n: number) => `${n} morceau${n > 1 ? 'x' : ''}`;

export const btnSm = 'inline-flex items-center justify-center gap-1.5 h-[38px] px-3 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-semibold hover:border-slate-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
export const iconBtn = 'inline-flex items-center justify-center w-8 h-8 rounded text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-ink dark:hover:text-slate-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors';
export const primarySm = 'inline-flex items-center justify-center gap-2 h-11 px-4 rounded-md bg-cyan-600 hover:bg-cyan-700 text-white font-semibold transition-colors disabled:opacity-50';
export const dangerBtn = 'inline-flex items-center justify-center gap-2 h-11 px-4 rounded-md bg-red-500 hover:bg-red-600 text-white font-semibold transition-colors';
