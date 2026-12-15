import React, { useState } from 'react';
import { Copy, Heart, Play, Plus, Search, Trash2 } from 'lucide-react';
import { Group, Setlist } from '../../types';
import { DEFAULT_SETLIST_ICON, getSetlistIcon } from '../../constants/setlistIcons';
import { NewSetlist } from '../../hooks/useSetlists';
import { SetlistIconPicker } from '../SetlistIconPicker';
import { Modal } from '../ui/Modal';
import { Segmented } from '../ui/Segmented';
import { CreateSetlistDialog } from './CreateSetlistDialog';
import { SetlistWithCount, btnSm, iconBtn, morceaux, plural, primarySm } from './shared';

const fmtShort = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

export type SetlistFilter = 'all' | 'personal' | 'group';

interface SetlistIndexProps {
  setlists: SetlistWithCount[];
  loading: boolean;
  groups: Group[];
  favoriteSetlist: Setlist;
  favoriteCount: number;
  filter: SetlistFilter;
  onFilterChange: (filter: SetlistFilter) => void;
  query: string;
  onQueryChange: (query: string) => void;
  /** `play` ouvre directement le mode scène. */
  onOpen: (setlist: Setlist, play?: boolean) => void;
  onCreate: (values: NewSetlist) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  /** Renvoie false si l'icône n'a pas pu être enregistrée. */
  onIconChange: (id: string, icon: string) => Promise<boolean>;
}

/** Liste de toutes les setlists. */
export const SetlistIndex: React.FC<SetlistIndexProps> = ({
  setlists, loading, groups, favoriteSetlist, favoriteCount, filter, onFilterChange, query, onQueryChange,
  onOpen, onCreate, onDuplicate, onDelete, onIconChange,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [iconEditId, setIconEditId] = useState<string | null>(null);
  const [iconError, setIconError] = useState<string | null>(null);
  const iconEditSetlist = iconEditId ? setlists.find(s => s.id === iconEditId) : undefined;

  const handleIconChange = async (id: string, icon: string) => {
    setIconError(null);
    if (await onIconChange(id, icon)) setIconEditId(null);
    else setIconError('Impossible d\'enregistrer l\'icône.');
  };

  const groupName = (id?: string | null) => (id ? groups.find(g => g.id === id)?.name : undefined);
  const q = query.trim().toLowerCase();
  const visible = setlists.filter(s => {
    if (filter === 'personal' && s.group_id) return false;
    if (filter === 'group' && !s.group_id) return false;
    if (!q) return true;
    return s.title.toLowerCase().includes(q) || (groupName(s.group_id) || '').toLowerCase().includes(q);
  });
  const showFavorites = filter !== 'group' && (!q || 'mes favoris'.includes(q));
  const groupCount = setlists.filter(s => s.group_id).length;

  return (
    <div className="max-w-[1080px] mx-auto flex flex-col gap-6">
      {iconEditSetlist && (
        <Modal title="Changer l'icône" onClose={() => setIconEditId(null)} width="md">
          <SetlistIconPicker
            value={iconEditSetlist.icon || DEFAULT_SETLIST_ICON}
            onChange={(name) => handleIconChange(iconEditSetlist.id, name)}
          />
          {iconError && <p role="alert" className="m-0 px-3 py-2.5 rounded-md bg-red-50 text-red-700 dark:bg-red-900 dark:text-red-300 text-sm">{iconError}</p>}
        </Modal>
      )}

      {showCreate && (
        <CreateSetlistDialog groups={groups} onCreate={onCreate} onClose={() => setShowCreate(false)} />
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display font-extrabold text-4xl leading-tight" style={{ letterSpacing: '-0.025em' }}>Setlists</h1>
          <p className="mt-1.5 mb-0 text-slate-600 dark:text-slate-400">
            {loading ? 'Chargement…' : setlists.length === 0 ? 'Préparez l\'ordre de vos concerts et répétitions.' : `${plural(setlists.length, 'setlist')}${groupCount ? `, dont ${groupCount} de groupe` : ''}.`}
          </p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className={primarySm}>
          <Plus size={18} /> Nouvelle setlist
        </button>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <Segmented
          label="Filtrer"
          value={filter}
          onChange={onFilterChange}
          options={[
            { value: 'all', label: 'Toutes' },
            { value: 'personal', label: 'Personnelles' },
            { value: 'group', label: 'Groupes' }
          ]}
        />
        <label className="flex-[1_1_240px] flex items-center gap-2.5 h-10 px-3 rounded-md border border-slate-400 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus-within:border-cyan-600 dark:focus-within:border-cyan-400">
          <Search size={16} className="text-slate-500 shrink-0" aria-hidden="true" />
          <input
            type="search"
            aria-label="Filtrer les setlists"
            placeholder="Filtrer par nom ou groupe"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            className="flex-1 min-w-0 bg-transparent border-0 outline-none placeholder:text-slate-500"
          />
        </label>
      </div>

      <ul className="list-none m-0 p-0 border-t-[1.5px] border-ink dark:border-slate-300">
        {showFavorites && (
          <li className="flex flex-wrap items-center gap-x-5 gap-y-3 px-1 py-4 border-b border-slate-200 dark:border-slate-800">
            <span aria-hidden="true" className="w-16 h-[58px] flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-800 bg-red-50 dark:bg-red-900 text-red-500 dark:text-red-400">
              <Heart size={22} fill="currentColor" />
            </span>
            <button type="button" onClick={() => onOpen(favoriteSetlist)} className="flex-[1_1_260px] min-w-0 flex flex-col gap-0.5 text-left">
              <span className="font-display font-bold text-[21px] leading-tight hover:underline underline-offset-[3px] decoration-1">Mes favoris</span>
              <span className="text-sm text-slate-600 dark:text-slate-400">Liste dynamique · {plural(favoriteCount, 'chanson')}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpen(favoriteSetlist, true)}
              disabled={favoriteCount === 0}
              aria-label="Défilement, ouvrir Mes favoris en mode scène"
              title="Défilement"
              className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-red-500 text-red-600 dark:border-red-400 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900 disabled:opacity-40"
            >
              <Play size={12} fill="currentColor" />
            </button>
          </li>
        )}

        {visible.map(s => {
          const SetlistIcon = getSetlistIcon(s.icon);
          const meta = [
            `Créée le ${fmtShort(s.created_at)}`,
            groupName(s.group_id) || 'Personnelle',
            s.song_count !== undefined ? morceaux(s.song_count) : null,
            s.mode === 'document' ? 'Document' : null
          ].filter(Boolean).join(' · ');
          return (
            <li key={s.id} className="group flex flex-wrap items-center gap-x-5 gap-y-3 px-1 py-4 border-b border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => { setIconError(null); setIconEditId(s.id); }}
                aria-label={`Changer l'icône de ${s.title}`}
                title="Changer l'icône"
                className="w-16 h-[58px] flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 hover:border-cyan-600 dark:hover:border-cyan-400 transition-colors"
              >
                <SetlistIcon size={24} />
              </button>
              <button type="button" onClick={() => onOpen(s)} className="flex-[1_1_260px] min-w-0 flex flex-col gap-0.5 text-left">
                <span className="font-display font-bold text-[21px] leading-tight hover:underline underline-offset-[3px] decoration-1 break-words">{s.title}</span>
                <span className="text-sm text-slate-600 dark:text-slate-400">{meta}</span>
              </button>
              <span className="flex items-center gap-1">
                <button type="button" onClick={() => onDuplicate(s.id)} aria-label={`Dupliquer ${s.title}`} title="Dupliquer" className={iconBtn + ' w-10 h-10'}>
                  <Copy size={17} />
                </button>
                <button type="button" onClick={() => onDelete(s.id)} aria-label={`Supprimer ${s.title}`} title="Supprimer" className={iconBtn + ' w-10 h-10 hover:text-red-600 dark:hover:text-red-400'}>
                  <Trash2 size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpen(s, true)}
                  disabled={s.song_count === 0}
                  aria-label={`Défilement, ouvrir ${s.title} en mode scène`}
                  title="Défilement"
                  className="ml-1 inline-flex items-center justify-center w-10 h-10 rounded-md border border-red-500 text-red-600 dark:border-red-400 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900 disabled:opacity-40"
                >
                  <Play size={12} fill="currentColor" />
                </button>
              </span>
            </li>
          );
        })}

        {!loading && visible.length === 0 && (
          <li className="py-10 px-1 flex flex-col items-start gap-3">
            {setlists.length === 0 ? (
              <>
                <h2 className="m-0 font-display font-extrabold text-[28px] leading-tight" style={{ letterSpacing: '-0.02em' }}>Aucune setlist pour l'instant</h2>
                <p className="m-0 text-slate-600 dark:text-slate-400">Une setlist, c'est l'ordre de passage d'un concert ou d'une répétition. Vous pourrez la jouer en mode scène.</p>
                <button type="button" onClick={() => setShowCreate(true)} className={primarySm}><Plus size={18} /> Créer une setlist</button>
              </>
            ) : (
              <>
                <h2 className="m-0 font-display font-bold text-[21px]">Aucune setlist ne correspond</h2>
                <button type="button" onClick={() => { onQueryChange(''); onFilterChange('all'); }} className={btnSm}>Effacer les filtres</button>
              </>
            )}
          </li>
        )}
      </ul>
    </div>
  );
};
