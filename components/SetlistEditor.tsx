import React, { useEffect, useState } from 'react';
import { Group, NotationMode, Setlist, Song } from '../types';
import { useSetlistItems } from '../hooks/useSetlistItems';
import { NewSetlist, useSetlists } from '../hooks/useSetlists';
import { SetlistDetail } from './setlist/SetlistDetail';
import { DeleteSetlistDialog, DuplicateSetlistDialog } from './setlist/SetlistDialogs';
import { SetlistFilter, SetlistIndex } from './setlist/SetlistIndex';
import { FAVORITES_ID } from './setlist/shared';

interface SetlistEditorProps {
  user: any;
  allSongs: Song[];
  groups: Group[];
  onBack: () => void;
  onSaveSong?: (song: Song, onSuccess?: () => void) => Promise<void>;
  /** Charge le texte des chansons venues de la liste allégée (voir useAppData). */
  loadSongDetails?: (songs: Song[]) => Promise<Song[]>;
}

/** Page Setlists : passe de la liste au détail (et au mode scène) et garde l'état commun. */
const SetlistEditor: React.FC<SetlistEditorProps> = ({ user, allSongs, groups, onSaveSong, loadSongDetails }) => {
  const { setlists, loading, patchSetlist, createSetlist, updateIcon, renameSetlist, duplicateSetlist, deleteSetlist } = useSetlists(user);
  const [currentSetlist, setCurrentSetlist] = useState<Setlist | null>(null);
  const [playOnLoad, setPlayOnLoad] = useState(false);
  const itemsApi = useSetlistItems({ currentSetlist, setCurrentSetlist, allSongs, loadSongDetails });
  const { items, loadedFor } = itemsApi;

  // Conservés ici pour survivre aux allers-retours entre la liste et le détail.
  const [indexFilter, setIndexFilter] = useState<SetlistFilter>('all');
  const [indexQuery, setIndexQuery] = useState('');
  const [notationMode, setNotationMode] = useState<NotationMode>(NotationMode.LETTERS);

  const [setlistToDelete, setSetlistToDelete] = useState<string | null>(null);
  const [setlistToDuplicate, setSetlistToDuplicate] = useState<string | null>(null);

  // Garde le nombre de morceaux affiché dans la liste à jour avec le détail.
  useEffect(() => {
    if (!currentSetlist || currentSetlist.id === FAVORITES_ID || loadedFor !== currentSetlist.id) return;
    patchSetlist(currentSetlist.id, { song_count: items.filter(i => i.type === 'song').length });
  }, [items, loadedFor, currentSetlist?.id]);

  const openSetlist = (setlist: Setlist, play = false) => {
    setCurrentSetlist(setlist);
    setPlayOnLoad(play);
    itemsApi.load(setlist.id);
  };

  const handleCreate = async (values: NewSetlist) => {
    const created = await createSetlist(values);
    if (created) openSetlist(created);
  };

  const handleRename = async (title: string): Promise<boolean> => {
    if (!currentSetlist || !(await renameSetlist(currentSetlist.id, title))) return false;
    setCurrentSetlist({ ...currentSetlist, title });
    return true;
  };

  const handleDuplicate = async () => {
    if (!setlistToDuplicate) return;
    const copy = await duplicateSetlist(setlistToDuplicate);
    if (copy) openSetlist(copy);
    setSetlistToDuplicate(null);
  };

  const handleDelete = async () => {
    if (!setlistToDelete) return;
    if (await deleteSetlist(setlistToDelete) && currentSetlist?.id === setlistToDelete) setCurrentSetlist(null);
    setSetlistToDelete(null);
  };

  const favoriteSetlist: Setlist = {
    id: FAVORITES_ID,
    user_id: user.id,
    title: 'Mes favoris',
    created_at: new Date().toISOString(),
    mode: 'list'
  };
  const favoriteCount = allSongs.filter(s => s.is_favorite).length;

  return (
    <>
      {currentSetlist ? (
        <SetlistDetail
          key={currentSetlist.id}
          setlist={currentSetlist}
          itemsApi={itemsApi}
          allSongs={allSongs}
          groups={groups}
          notationMode={notationMode}
          onNotationModeChange={setNotationMode}
          playOnLoad={playOnLoad}
          onBack={() => setCurrentSetlist(null)}
          onRename={handleRename}
          onDuplicate={setSetlistToDuplicate}
          onDelete={setSetlistToDelete}
          onSaveSong={onSaveSong}
        />
      ) : (
        <SetlistIndex
          setlists={setlists}
          loading={loading}
          groups={groups}
          favoriteSetlist={favoriteSetlist}
          favoriteCount={favoriteCount}
          filter={indexFilter}
          onFilterChange={setIndexFilter}
          query={indexQuery}
          onQueryChange={setIndexQuery}
          onOpen={openSetlist}
          onCreate={handleCreate}
          onDuplicate={setSetlistToDuplicate}
          onDelete={setSetlistToDelete}
          onIconChange={updateIcon}
        />
      )}

      {setlistToDelete && <DeleteSetlistDialog onClose={() => setSetlistToDelete(null)} onConfirm={handleDelete} />}
      {setlistToDuplicate && <DuplicateSetlistDialog onClose={() => setSetlistToDuplicate(null)} onConfirm={handleDuplicate} />}
    </>
  );
};

export default SetlistEditor;
