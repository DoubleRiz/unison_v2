import { useEffect, useState } from 'react';
import type React from 'react';
import { Setlist, SetlistItem, SetlistTextNote, Song, SongItem, TextItem, TiptapDoc } from '../types';
import { supabase } from '../lib/supabaseClient';
import { needsContent } from '../utils/songRows';
import { notifyError } from '../components/ui/Toast';
import { FAVORITES_ID } from '../components/setlist/shared';

interface UseSetlistItemsOptions {
  currentSetlist: Setlist | null;
  setCurrentSetlist: React.Dispatch<React.SetStateAction<Setlist | null>>;
  allSongs: Song[];
  /** Charge le texte des chansons venues de la liste allégée (voir useAppData). */
  loadSongDetails?: (songs: Song[]) => Promise<Song[]>;
}

export type SetlistItemsApi = ReturnType<typeof useSetlistItems>;

const generateId = () => `txt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

/** Morceaux et notes de la setlist ouverte : chargement et enregistrement. */
export function useSetlistItems({ currentSetlist, setCurrentSetlist, allSongs, loadSongDetails }: UseSetlistItemsOptions) {
  const [items, setItems] = useState<SetlistItem[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  const isVirtual = currentSetlist?.id === FAVORITES_ID;

  // Les morceaux venus de la liste allégée n'ont pas leur texte : on le charge
  // pour le mode scène, l'export PDF et l'édition.
  const withSongDetails = async (list: SetlistItem[]): Promise<SetlistItem[]> => {
    const pending = list.flatMap(i => (i.type === 'song' && needsContent(i.song) ? [i.song] : []));
    if (!loadSongDetails || pending.length === 0) return list;
    const loaded = new Map((await loadSongDetails(pending)).map(s => [s.id, s]));
    return list.map(i => (i.type === 'song' && needsContent(i.song) && loaded.has(i.song.id) ? { ...i, song: loaded.get(i.song.id)! } : i));
  };

  const pendingSongIds = items
    .flatMap(i => (i.type === 'song' && needsContent(i.song) ? [i.song.id] : []))
    .join(',');
  useEffect(() => {
    if (!pendingSongIds || !loadSongDetails) return;
    let cancelled = false;
    withSongDetails(items).then(loadedItems => {
      if (cancelled) return;
      const loaded = new Map(loadedItems.flatMap(i => (i.type === 'song' && !needsContent(i.song) ? [[i.song.id, i.song] as const] : [])));
      setItems(prev => prev.map(i => (i.type === 'song' && needsContent(i.song) && loaded.has(i.song.id) ? { ...i, song: loaded.get(i.song.id)! } : i)));
    });
    return () => { cancelled = true; };
  }, [pendingSongIds]);

  const fetchItems = async (setlistId: string) => {
    if (setlistId === FAVORITES_ID) {
      const favorites = allSongs
        .filter(s => s.is_favorite)
        .map(song => ({
          type: 'song' as const,
          id: `fav_${song.id}`,
          song: song,
          transpose: 0
        }));
      setItems(favorites);
      setLoadedFor(setlistId);
      return;
    }

    const [{ data, error }, { data: setlistRow, error: setlistError }] = await Promise.all([
      supabase
        .from('setlist_songs')
        .select('*')
        .eq('setlist_id', setlistId)
        .order('position', { ascending: true }),
      supabase
        .from('setlists')
        .select('text_notes')
        .eq('id', setlistId)
        .single()
    ]);

    if (!error && data && !setlistError) {
      const songItems = data.map((item: any) => {
        const song = allSongs.find(s => s.id === item.song_id);
        if (!song) return null;
        return { type: 'song' as const, id: item.id, song, transpose: item.transpose || 0, position: item.position };
      }).filter(Boolean) as (SongItem & { position: number })[];

      const textItems = ((setlistRow?.text_notes || []) as SetlistTextNote[]).map(note => ({
        type: 'text' as const,
        id: note.id,
        content: note.content,
        color: note.color,
        size: note.size,
        position: note.position,
      }));

      const merged = [...songItems, ...textItems]
        .sort((a, b) => a.position - b.position)
        .map(({ position, ...rest }) => rest as SetlistItem);

      setItems(merged);
    }
    setLoadedFor(setlistId);
  };

  /** À appeler à l'ouverture d'une setlist. */
  const load = (setlistId: string) => {
    setLoadedFor(null);
    fetchItems(setlistId);
  };

  // ── Notes ────────────────────────────────────────────────────────────────
  const persistTextNotes = async (nextItems: SetlistItem[]): Promise<boolean> => {
    if (!currentSetlist) return false;
    const textNotes: SetlistTextNote[] = nextItems
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.type === 'text')
      .map(({ item, index }) => {
        const t = item as TextItem;
        return { id: t.id, content: t.content, color: t.color, size: t.size, position: index };
      });
    const { error } = await supabase.from('setlists').update({ text_notes: textNotes }).eq('id', currentSetlist.id);
    if (error) {
      notifyError('Impossible d\'enregistrer les notes de la setlist.', error);
      return false;
    }
    setCurrentSetlist({ ...currentSetlist, text_notes: textNotes });
    return true;
  };

  /** Crée (id 'new') ou modifie une note ; renvoie false si l'enregistrement échoue. */
  const saveNote = async (note: Omit<TextItem, 'type'>): Promise<boolean> => {
    const previous = items;
    const content = note.content.trim();
    const newItems: SetlistItem[] = note.id === 'new'
      ? [...items, { ...note, type: 'text', id: generateId(), content }]
      : items.map(item =>
          item.id === note.id && item.type === 'text'
            ? { ...item, content, color: note.color, size: note.size }
            : item
        );
    setItems(newItems);
    if (await persistTextNotes(newItems)) return true;
    setItems(previous);
    return false;
  };

  // ── Morceaux ─────────────────────────────────────────────────────────────
  const addSong = async (song: Song) => {
    if (!currentSetlist || currentSetlist.id === FAVORITES_ID) return;

    if (items.some(item => item.type === 'song' && item.song.id === song.id)) return;
    const { data, error } = await supabase.from('setlist_songs')
      .insert({ setlist_id: currentSetlist.id, song_id: song.id, position: items.length, transpose: 0 })
      .select().single();
    if (error || !data) {
      notifyError(`Impossible d'ajouter « ${song.title} » à la setlist.`, error ?? undefined);
      return;
    }
    const newItems = [...items, { type: 'song' as const, id: data.id, song, transpose: 0 }];
    setItems(newItems);
  };

  const removeItem = async (itemId: string) => {
    if (isVirtual) return;

    const item = items.find(i => i.id === itemId);
    const newItems = items.filter(s => s.id !== itemId);
    setItems(newItems);

    const prevItems = items;
    if (item?.type === 'song') {
      const { error } = await supabase.from('setlist_songs').delete().eq('id', itemId);
      if (error) {
        notifyError('Impossible de retirer le morceau de la setlist.', error);
        setItems(prevItems);
      }
    } else if (item?.type === 'text') {
      if (!(await persistTextNotes(newItems))) setItems(prevItems);
    }
  };

  const setTranspose = async (itemId: string, newTranspose: number) => {
    const previous = items.find(item => item.id === itemId);
    const applyTranspose = (value: number) => setItems(prev => prev.map(item =>
      item.id === itemId ? { ...item, transpose: value } : item
    ));
    applyTranspose(newTranspose);

    if (!isVirtual) {
      const { error } = await supabase
        .from('setlist_songs')
        .update({ transpose: newTranspose })
        .eq('id', itemId);
      if (error) {
        notifyError('Impossible d\'enregistrer la transposition.', error);
        if (previous?.type === 'song') applyTranspose(previous.transpose);
      }
    }
  };

  /** Remplace une chanson modifiée ailleurs, sans écrire en base. */
  const replaceSong = (song: Song) => {
    setItems(prev => prev.map(item => item.type === 'song' && item.song.id === song.id ? { ...item, song } : item));
  };

  /** Ajoute un morceau déjà enregistré par l'éditeur de document. */
  const appendSong = (newItem: SongItem) => {
    setItems((prev) => [...prev, newItem]);
  };

  // ── Ordre ────────────────────────────────────────────────────────────────
  /** Enregistre l'ordre ; en cas d'échec, revient à `previous`. */
  const updateAllPositions = async (nextItems: SetlistItem[], previous: SetlistItem[]) => {
    if (!currentSetlist) return;
    const songUpdates = nextItems
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.type === 'song')
      .map(({ item, index }) => {
        const songItem = item as SongItem;
        return {
          id: songItem.id,
          setlist_id: currentSetlist.id,
          song_id: songItem.song.id,
          position: index,
          transpose: songItem.transpose
        };
      });

    if (!(await persistTextNotes(nextItems))) {
      setItems(previous);
      return;
    }
    if (songUpdates.length > 0) {
      const { error } = await supabase.from('setlist_songs').upsert(songUpdates);
      if (error) {
        notifyError('Impossible d\'enregistrer le nouvel ordre de la setlist.', error);
        setItems(previous);
        await persistTextNotes(previous);
      }
    }
  };

  const moveItem = async (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length || !currentSetlist || isVirtual) return;
    const newItems = [...items];
    const item = newItems[fromIndex];
    newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, item);
    const previous = items;
    setItems(newItems);
    await updateAllPositions(newItems, previous);
  };

  /** Ordre des morceaux changé dans l'éditeur de document. */
  const reorderSongs = async (orderedSetlistSongIds: string[]) => {
    const songItemsById = new Map(
      items.filter((item): item is SongItem => item.type === 'song').map((item) => [item.id, item])
    );
    const textItems = items.filter((item) => item.type === 'text');
    const reorderedSongs = orderedSetlistSongIds
      .map((id) => songItemsById.get(id))
      .filter((item): item is SongItem => item !== undefined);

    const newItems: SetlistItem[] = [...reorderedSongs, ...textItems];
    const previous = items;
    setItems(newItems);
    await updateAllPositions(newItems, previous);
  };

  const setLayoutDocument = (doc: TiptapDoc) => {
    setCurrentSetlist((prev) => (prev ? { ...prev, layout_document: doc } : prev));
  };

  return {
    items, loadedFor, load, withSongDetails, saveNote, addSong, removeItem, setTranspose,
    replaceSong, appendSong, moveItem, reorderSongs, setLayoutDocument,
  };
}
