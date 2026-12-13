import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit2, Hash, PanelLeftClose, PanelLeftOpen, StickyNote, Type, X } from 'lucide-react';
import { Group, NotationMode, Setlist, SetlistItem, Song } from '../../types';
import { TEXT_COLORS, TEXT_SIZES } from '../../constants/textNoteStyles';
import { needsContent } from '../../utils/songRows';
import { transpose as transposeChord } from '../../utils/musicLogic';
import { KeyBadge } from '../ui/Brand';
import SongEditor from '../SongEditor';
import SongSheet from '../SongSheet';

interface SetlistStageProps {
  setlist: Setlist;
  items: SetlistItem[];
  allSongs: Song[];
  groups: Group[];
  notationMode: NotationMode;
  onNotationModeChange: React.Dispatch<React.SetStateAction<NotationMode>>;
  onSaveSong?: (song: Song, onSuccess?: () => void) => Promise<void>;
  /** Appelé quand une chanson modifiée depuis le mode scène est enregistrée. */
  onSongUpdated: (song: Song) => void;
  onExit: () => void;
}

/** Mode scène : les éléments de la setlist un par un, en plein écran. */
export const SetlistStage: React.FC<SetlistStageProps> = ({
  setlist, items, allSongs, groups, notationMode, onNotationModeChange, onSaveSong, onSongUpdated, onExit,
}) => {
  const [index, setIndex] = useState(0);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  // Liste des morceaux : ouverte par défaut sur grand écran, mémorisée ensuite.
  const [showList, setShowList] = useState(() => {
    const saved = localStorage.getItem('stageListOpen');
    return saved !== null ? saved === '1' : window.innerWidth >= 1024;
  });
  const contentRef = useRef<HTMLDivElement>(null);
  const activeRowRef = useRef<HTMLButtonElement>(null);

  const isWide = () => window.innerWidth >= 1024;

  const toggleList = () => setShowList(open => {
    if (isWide()) localStorage.setItem('stageListOpen', open ? '0' : '1');
    return !open;
  });

  const goTo = (i: number) => {
    setIndex(i);
    // Sur petit écran la liste recouvre la partition : on la referme.
    if (!isWide()) setShowList(false);
  };

  // Nouveau morceau : on repart du haut de la partition.
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    activeRowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  useEffect(() => {
    if (showList) activeRowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [showList]);

  const currentItem = items[index];
  let songNumber = 0;

  if (editingSong && onSaveSong) {
    const existingTags = [...new Set(allSongs.flatMap(s => s.tags || []))];
    return (
      <div className="fixed inset-0 bg-slate-100 dark:bg-slate-950 z-50 flex flex-col">
        <div className="h-16 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center px-6 shrink-0">
          <button onClick={() => setEditingSong(null)} className="text-slate-600 dark:text-slate-400 hover:text-ink dark:hover:text-white shrink-0 flex items-center gap-2">
            <ChevronLeft size={24} />
            <span className="text-sm">Retour au mode scène</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <SongEditor
            initialSong={editingSong}
            groups={groups}
            existingTags={existingTags}
            onSave={(song) => {
              onSaveSong(song, () => {
                onSongUpdated(song);
                setEditingSong(null);
              });
            }}
            onCancel={() => setEditingSong(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-slate-100 dark:bg-slate-950 z-50 flex flex-col">
      <div className="h-16 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 px-3 sm:px-6 shrink-0">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button onClick={() => onExit()} aria-label="Quitter le mode scène" className="text-slate-600 dark:text-slate-400 hover:text-ink dark:hover:text-white shrink-0"><X size={24} /></button>
          <button
            onClick={toggleList}
            aria-label={showList ? 'Masquer la liste des morceaux' : 'Afficher la liste des morceaux'}
            aria-expanded={showList}
            aria-controls="stage-setlist-nav"
            title={showList ? 'Masquer la liste' : 'Liste des morceaux'}
            className="text-slate-600 dark:text-slate-400 hover:text-ink dark:hover:text-white shrink-0"
          >
            {showList ? <PanelLeftClose size={22} /> : <PanelLeftOpen size={22} />}
          </button>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-ink dark:text-white leading-tight truncate">{setlist.title}</h2>
            <div className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400">{index + 1} / {items.length}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {currentItem.type === 'song' && onSaveSong && (
            <button
              onClick={() => setEditingSong(currentItem.song)}
              disabled={needsContent(currentItem.song)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-ink dark:hover:text-white transition-colors"
            >
              <Edit2 size={18} />
              <span className="hidden sm:inline">Modifier</span>
            </button>
          )}
          <button
            onClick={() => onNotationModeChange(m => m === NotationMode.LETTERS ? NotationMode.DEGREES : NotationMode.LETTERS)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-ink dark:hover:text-white transition-colors"
          >
            {notationMode === NotationMode.LETTERS ? <Hash size={18} /> : <Type size={18} />}
            <span className="hidden sm:inline">{notationMode === NotationMode.LETTERS ? 'Lettres' : 'Degrés'}</span>
          </button>
          <div className="h-8 w-px bg-slate-100 dark:bg-slate-800 mx-2" />
          <button disabled={index === 0} onClick={() => setIndex(p => p - 1)} aria-label="Morceau précédent"
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-ink dark:text-white disabled:opacity-30 hover:bg-cyan-600 transition-colors">
            <ChevronLeft size={24} />
          </button>
          <div className="text-xl font-mono text-cyan-600 dark:text-cyan-400 font-bold w-8 text-center">{index + 1}</div>
          <button disabled={index === items.length - 1} onClick={() => setIndex(p => p + 1)} aria-label="Morceau suivant"
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-ink dark:text-white disabled:opacity-30 hover:bg-cyan-600 transition-colors">
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
      <div className="flex-1 flex min-h-0 relative">
      {showList && (
        <>
          <div className="lg:hidden absolute inset-0 z-10 bg-ink/40" onClick={() => setShowList(false)} aria-hidden="true" />
          <nav
            id="stage-setlist-nav"
            aria-label="Morceaux de la setlist"
            className="absolute lg:static inset-y-0 left-0 z-20 w-72 max-w-[85vw] shrink-0 flex flex-col bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-xl lg:shadow-none"
          >
            <p className="px-4 pt-4 pb-2 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400" style={{ letterSpacing: '0.08em' }}>Ordre de passage</p>
            <ol className="flex-1 overflow-y-auto px-2 pb-4 scrollbar-hide">
              {items.map((item, i) => {
                const active = i === index;
                if (item.type === 'song') songNumber += 1;
                const shownKey = item.type === 'song' && item.song.key ? transposeChord(item.song.key, item.transpose) : '';
                return (
                  <li key={item.id}>
                    <button
                      ref={active ? activeRowRef : undefined}
                      onClick={() => goTo(i)}
                      aria-current={active ? 'true' : undefined}
                      className={`w-full flex items-center gap-3 px-2 py-2 rounded-md text-left transition-colors ${
                        active
                          ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300 shadow-[inset_3px_0_0_#2440D6] dark:shadow-[inset_3px_0_0_#93A5FF]'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="w-6 shrink-0 text-right font-mono text-sm text-slate-500">
                        {item.type === 'song' ? songNumber : <StickyNote size={14} className="inline" aria-label="Note" />}
                      </span>
                      {item.type === 'song' ? (
                        <>
                          <span className="flex-1 min-w-0">
                            <span className={`block truncate ${active ? 'font-semibold' : 'font-medium'}`}>{item.song.title}</span>
                            {item.song.artist && <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">{item.song.artist}</span>}
                          </span>
                          {shownKey && <KeyBadge outlined={item.transpose !== 0}>{shownKey}</KeyBadge>}
                        </>
                      ) : (
                        <span className="flex-1 min-w-0 text-sm italic truncate">{item.content}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </>
      )}
      <div ref={contentRef} className="flex-1 min-w-0 overflow-y-auto p-6 scroll-smooth bg-slate-100 dark:bg-slate-950">
        <div className="max-w-4xl mx-auto">
          {currentItem.type === 'song' && needsContent(currentItem.song) ? (
            <div className="min-h-[400px] flex items-center justify-center text-slate-500 text-sm">Chargement du morceau…</div>
          ) : currentItem.type === 'song' ? (
            <SongSheet
              song={currentItem.song}
              transposeSemitones={currentItem.transpose}
              notationMode={notationMode}
            />
          ) : (
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 min-h-[400px] flex items-center justify-center text-center">
              <div className="max-w-2xl">
                <div className={`text-2xl font-bold mb-4 ${TEXT_SIZES[currentItem.size]?.uiClass || ''}`} style={{ color: TEXT_COLORS[currentItem.color]?.hex || '#fff' }}>
                  {currentItem.content}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};
