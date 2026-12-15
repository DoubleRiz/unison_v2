import React from 'react';
import { Plus, Search } from 'lucide-react';
import { Setlist, SetlistItem, Song, SongItem } from '../../types';
import { Segmented } from '../ui/Segmented';

export type LibrarySource = 'all' | 'favorites' | 'group';

interface SetlistLibraryProps {
  ref?: React.Ref<HTMLElement>;
  setlist: Setlist;
  items: SetlistItem[];
  allSongs: Song[];
  query: string;
  onQueryChange: (query: string) => void;
  source: LibrarySource;
  onSourceChange: (source: LibrarySource) => void;
  onAdd: (song: Song) => void;
}

/** Bibliothèque affichée à côté de l'ordre de passage, pour ajouter des chansons. */
export const SetlistLibrary: React.FC<SetlistLibraryProps> = ({
  ref, setlist, items, allSongs, query, onQueryChange, source, onSourceChange, onAdd,
}) => {
  const inSetlist = new Set(items.filter((i): i is SongItem => i.type === 'song').map(i => i.song.id));
  const lq = query.trim().toLowerCase();
  const librarySongs = allSongs
    .filter(s => {
      if (source === 'favorites' && !s.is_favorite) return false;
      if (source === 'group' && s.shared_with_group_id !== setlist.group_id) return false;
      if (!lq) return true;
      return s.title.toLowerCase().includes(lq) || (s.artist || '').toLowerCase().includes(lq);
    })
    .sort((a, b) => a.title.localeCompare(b.title, 'fr'))
    .slice(0, 40);

  return (
    <aside
      ref={ref}
      aria-label="Ajouter depuis la bibliothèque"
      className="flex-[1_1_300px] min-w-0 lg:max-w-[380px] lg:sticky lg:top-6 flex flex-col gap-3.5 p-6 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
    >
      <h2 className="m-0 font-display font-bold text-lg">Bibliothèque</h2>
      <label className="flex items-center gap-2 h-10 px-3 rounded-md border border-slate-400 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus-within:border-cyan-600 dark:focus-within:border-cyan-400">
        <Search size={16} className="text-slate-500 shrink-0" aria-hidden="true" />
        <input
          type="search"
          aria-label="Chercher dans la bibliothèque"
          placeholder="Chercher"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          className="flex-1 min-w-0 bg-transparent border-0 outline-none placeholder:text-slate-500"
        />
      </label>
      <Segmented
        label="Source"
        size="sm"
        value={source}
        onChange={onSourceChange}
        className="self-start"
        options={[
          { value: 'all', label: 'Toutes' },
          { value: 'favorites', label: 'Favoris' },
          ...(setlist.group_id ? [{ value: 'group' as const, label: 'Groupe' }] : [])
        ]}
      />
      <div className="flex flex-col lg:max-h-[60vh] lg:overflow-y-auto">
        {librarySongs.length === 0 && (
          <p className="m-0 py-4 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-500">Aucune chanson trouvée.</p>
        )}
        {librarySongs.map(song => {
          const added = inSetlist.has(song.id);
          return (
            <div key={song.id} className="flex items-center gap-2.5 py-2.5 border-t border-slate-200 dark:border-slate-800">
              <span className="flex-1 min-w-0 flex flex-col leading-tight">
                <span className="font-semibold truncate">{song.title}</span>
                <span className="text-sm text-slate-500 dark:text-slate-400 truncate">
                  {song.artist}
                  {song.key && <> · <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">{song.key}</span></>}
                </span>
              </span>
              {added ? (
                <span className="text-sm font-semibold text-green-600 dark:text-green-400">Ajoutée</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onAdd(song)}
                  aria-label={`Ajouter ${song.title} à la setlist`}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-cyan-600 hover:text-cyan-600 dark:hover:border-cyan-400 dark:hover:text-cyan-400"
                >
                  <Plus size={16} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
