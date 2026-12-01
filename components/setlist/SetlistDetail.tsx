import React, { useEffect, useRef, useState } from 'react';
import { Edit2, Heart, MoreVertical, Play, Plus, Trash2 } from 'lucide-react';
import { Group, NotationMode, Setlist, Song } from '../../types';
import { SetlistItemsApi } from '../../hooks/useSetlistItems';
import { SetlistDocumentEditor } from '../setlist-document/SetlistDocumentEditor';
import { Segmented } from '../ui/Segmented';
import { NEW_NOTE, NoteDialog, NoteDraft } from './NoteDialog';
import { RenameSetlistDialog } from './SetlistDialogs';
import { LibrarySource, SetlistLibrary } from './SetlistLibrary';
import { SetlistOrderList } from './SetlistOrderList';
import { SetlistPdfExport } from './SetlistPdfExport';
import { SetlistStage } from './SetlistStage';
import { FAVORITES_ID, btnSm, morceaux, plural } from './shared';

const fmtLong = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

interface SetlistDetailProps {
  setlist: Setlist;
  itemsApi: SetlistItemsApi;
  allSongs: Song[];
  groups: Group[];
  notationMode: NotationMode;
  onNotationModeChange: React.Dispatch<React.SetStateAction<NotationMode>>;
  /** Ouvre le mode scène dès que les morceaux sont chargés. */
  playOnLoad: boolean;
  onBack: () => void;
  /** Renvoie false si le nouveau titre n'a pas pu être enregistré. */
  onRename: (title: string) => Promise<boolean>;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onSaveSong?: (song: Song, onSuccess?: () => void) => Promise<void>;
}

/**
 * Détail d'une setlist. À monter avec `key={setlist.id}` : l'état local
 * (recherche, dialogues, mode scène) repart de zéro à chaque setlist ouverte.
 */
export const SetlistDetail: React.FC<SetlistDetailProps> = ({
  setlist, itemsApi, allSongs, groups, notationMode, onNotationModeChange, playOnLoad,
  onBack, onRename, onDuplicate, onDelete, onSaveSong,
}) => {
  const { items } = itemsApi;
  const loaded = itemsApi.loadedFor === setlist.id;
  const isVirtual = setlist.id === FAVORITES_ID;

  const [performing, setPerforming] = useState(false);
  const [pendingPlay, setPendingPlay] = useState(playOnLoad);

  const [searchQuery, setSearchQuery] = useState('');
  const [librarySource, setLibrarySource] = useState<LibrarySource>('all');

  const [showRename, setShowRename] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [noteDraft, setNoteDraft] = useState<NoteDraft | null>(null);
  const [showPdf, setShowPdf] = useState(false);
  const [pdfTitle, setPdfTitle] = useState('');
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  const libraryRef = useRef<HTMLElement>(null);
  const actionsMenuRef = useRef<HTMLDivElement>(null);
  const jumpToLibrary = () => {
    libraryRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    setRenameValue(setlist.title);
    setPdfTitle(`${setlist.title} - ${new Date().toLocaleDateString('fr-FR')}`);
  }, [setlist]);

  // Ouverture depuis le bouton « Défilement » de la liste : on attend le chargement.
  useEffect(() => {
    if (!pendingPlay || !loaded) return;
    setPendingPlay(false);
    if (items.length > 0) setPerforming(true);
  }, [pendingPlay, loaded, items.length]);

  useEffect(() => {
    if (!showActionsMenu) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setShowActionsMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showActionsMenu]);

  const start = () => {
    if (items.length > 0) setPerforming(true);
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isVirtual || !renameValue.trim()) return;
    if (await onRename(renameValue.trim())) setShowRename(false);
  };

  const handleSaveNote = async () => {
    const draft = noteDraft;
    setNoteDraft(null);
    if (!draft || !draft.content.trim() || isVirtual) return;
    // Échec : on rouvre l'édition avec le texte saisi pour pouvoir réessayer.
    if (!(await itemsApi.saveNote(draft))) setNoteDraft(draft);
  };

  if (performing) {
    return (
      <SetlistStage
        setlist={setlist}
        items={items}
        allSongs={allSongs}
        groups={groups}
        notationMode={notationMode}
        onNotationModeChange={onNotationModeChange}
        onSaveSong={onSaveSong}
        onSongUpdated={itemsApi.replaceSong}
        onExit={() => setPerforming(false)}
      />
    );
  }

  const songCount = items.filter(i => i.type === 'song').length;
  const detailMeta = isVirtual
    ? `Liste dynamique · ${plural(songCount, 'chanson')}`
    : [
        `Créée le ${fmtLong(setlist.created_at)}`,
        (setlist.group_id && groups.find(g => g.id === setlist.group_id)?.name) || 'Personnelle',
        morceaux(songCount)
      ].join(' · ');

  return (
    <div className="flex flex-col gap-5">
      {showRename && (
        <RenameSetlistDialog title={renameValue} onTitleChange={setRenameValue} onClose={() => setShowRename(false)} onSubmit={handleRename} />
      )}

      {noteDraft && (
        <NoteDialog draft={noteDraft} onChange={setNoteDraft} onClose={() => setNoteDraft(null)} onSave={handleSaveNote} />
      )}

      {showPdf && (
        <SetlistPdfExport
          setlist={setlist}
          items={items}
          title={pdfTitle}
          onTitleChange={setPdfTitle}
          withSongDetails={itemsApi.withSongDetails}
          onClose={() => setShowPdf(false)}
        />
      )}

      <nav aria-label="Fil d'Ariane" className="text-sm text-slate-500 dark:text-slate-400">
        <button type="button" onClick={() => onBack()} className="text-slate-600 dark:text-slate-400 underline underline-offset-[3px] decoration-1 hover:text-ink dark:hover:text-slate-100">Setlists</button>
        <span aria-hidden="true"> / </span>
        <span className="text-ink dark:text-slate-100 font-semibold">{setlist.title}</span>
      </nav>

      <header className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b-[1.5px] border-ink dark:border-slate-300">
        <div className="flex flex-col gap-1.5 min-w-0">
          <h1 className="m-0 font-display font-extrabold text-3xl md:text-4xl leading-[1.05] flex items-center gap-3 break-words" style={{ letterSpacing: '-0.025em' }}>
            {isVirtual && <Heart size={28} className="text-red-500 dark:text-red-400 shrink-0" fill="currentColor" aria-hidden="true" />}
            {setlist.title}
          </h1>
          <p className="m-0 text-slate-600 dark:text-slate-400 first-letter:uppercase">{detailMeta}</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <Segmented
            label="Notation"
            value={notationMode}
            onChange={onNotationModeChange}
            options={[{ value: NotationMode.LETTERS, label: 'Lettres' }, { value: NotationMode.DEGREES, label: 'Degrés' }]}
          />
          {!isVirtual && (
            <button type="button" onClick={() => onDuplicate(setlist.id)} className={btnSm}>Dupliquer</button>
          )}
          <button type="button" onClick={() => setShowPdf(true)} disabled={items.length === 0} className={btnSm}>Export PDF</button>
          {!isVirtual && (
            <div className="relative" ref={actionsMenuRef}>
              <button
                type="button"
                onClick={() => setShowActionsMenu(v => !v)}
                aria-label="Autres actions"
                aria-expanded={showActionsMenu}
                className={btnSm + ' w-[38px] px-0'}
              >
                <MoreVertical size={18} />
              </button>
              {showActionsMenu && (
                <div className="absolute right-0 mt-1.5 w-48 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-xl z-40">
                  <button
                    type="button"
                    onClick={() => { setShowActionsMenu(false); setShowRename(true); }}
                    className="w-full flex items-center gap-2.5 px-3 h-10 text-sm font-semibold text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit2 size={15} /> Renommer
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowActionsMenu(false); onDelete(setlist.id); }}
                    className="w-full flex items-center gap-2.5 px-3 h-10 text-sm font-semibold text-left text-red-700 dark:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Trash2 size={15} /> Supprimer
                  </button>
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={start}
            disabled={items.length === 0}
            aria-label="Défilement, ouvrir le mode scène"
            title="Défilement"
            className="inline-flex items-center justify-center gap-2 h-[38px] px-4 rounded-md bg-red-500 hover:bg-red-600 text-white text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play size={12} fill="currentColor" /> <span className="hidden sm:inline">Défilement</span>
          </button>
        </div>
      </header>

      {setlist.mode === 'list' || isVirtual ? (
        <div className="flex flex-wrap items-start gap-6 lg:gap-8">
          <section aria-label="Ordre de passage" className="flex-[999_1_520px] min-w-0 flex flex-col gap-4">
            {!isVirtual && (
              <button type="button" onClick={jumpToLibrary} className={btnSm + ' self-start lg:hidden'}>
                <Plus size={16} /> Ajouter une chanson
              </button>
            )}

            <SetlistOrderList
              items={items}
              loaded={loaded}
              isVirtual={isVirtual}
              onMove={itemsApi.moveItem}
              onRemove={itemsApi.removeItem}
              onTransposeChange={itemsApi.setTranspose}
              onEditNote={({ id, content, color, size }) => setNoteDraft({ id, content, color, size })}
            />

            {!isVirtual && (
              <button
                type="button"
                onClick={() => setNoteDraft(NEW_NOTE)}
                className="self-start inline-flex items-center gap-1.5 h-[38px] px-3 rounded-md border border-dashed border-slate-400 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:border-slate-600 hover:text-ink dark:hover:text-slate-100"
              >
                <Plus size={16} /> Ajouter une note
              </button>
            )}
          </section>

          {!isVirtual ? (
            <SetlistLibrary
              ref={libraryRef}
              setlist={setlist}
              items={items}
              allSongs={allSongs}
              query={searchQuery}
              onQueryChange={setSearchQuery}
              source={librarySource}
              onSourceChange={setLibrarySource}
              onAdd={itemsApi.addSong}
            />
          ) : (
            <aside className="flex-[1_1_300px] min-w-0 lg:max-w-[380px] flex flex-col gap-2 p-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
              <h2 className="m-0 font-display font-bold text-lg">Liste dynamique</h2>
              <p className="m-0 text-sm text-slate-600 dark:text-slate-400">
                Elle se met à jour quand vous ajoutez ou retirez une chanson de vos favoris. Les changements de ton faits ici ne sont pas enregistrés.
              </p>
            </aside>
          )}
        </div>
      ) : loaded ? (
        <SetlistDocumentEditor
          key={setlist.id}
          setlist={setlist}
          setlistItems={items}
          allSongs={allSongs}
          onSongOrderChange={itemsApi.reorderSongs}
          onSongRemoved={itemsApi.removeItem}
          onSongTransposeChange={itemsApi.setTranspose}
          onSongInserted={itemsApi.appendSong}
          onLayoutDocumentChange={itemsApi.setLayoutDocument}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-slate-500 text-sm py-20">
          Chargement du document…
        </div>
      )}
    </div>
  );
};
