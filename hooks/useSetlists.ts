import { useEffect, useState } from 'react';
import { Setlist, TiptapDoc } from '../types';
import { supabase } from '../lib/supabaseClient';
import { notifyError } from '../components/ui/Toast';
import { SetlistWithCount } from '../components/setlist/shared';

export interface NewSetlist {
  title: string;
  /** Chaîne vide : setlist personnelle. */
  groupId: string;
  mode: 'list' | 'document';
  icon: string;
}

/** Liste des setlists de l'utilisateur : chargement, création, copie, suppression. */
export function useSetlists(user: any) {
  const [setlists, setSetlists] = useState<SetlistWithCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchSetlists(); }, [user]);

  const fetchSetlists = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('setlists')
      .select('*, setlist_songs(count)')
      .order('created_at', { ascending: false });
    if (error) console.error('Error fetching setlists:', error);
    if (!error && data) {
      setSetlists(data.map((s: any) => {
        const { setlist_songs, ...rest } = s;
        return { ...rest, song_count: setlist_songs?.[0]?.count };
      }));
    }
    setLoading(false);
  };

  /** Met à jour la copie locale d'une setlist, sans écrire en base. */
  const patchSetlist = (id: string, patch: Partial<SetlistWithCount>) => {
    setSetlists(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));
  };

  const createSetlist = async ({ title, groupId, mode, icon }: NewSetlist): Promise<Setlist | null> => {
    const payload: any = { title, user_id: user.id, mode, icon };
    if (groupId) payload.group_id = groupId;
    const { data, error } = await supabase.from('setlists').insert([payload]).select().single();
    if (error || !data) {
      notifyError('Impossible de créer la setlist.', error ?? undefined);
      return null;
    }
    setSetlists(prev => [{ ...data, song_count: 0 }, ...prev]);
    return data;
  };

  const updateIcon = async (id: string, icon: string): Promise<boolean> => {
    const { error } = await supabase.from('setlists').update({ icon }).eq('id', id);
    if (error) {
      console.error('Error updating setlist icon:', error);
      return false;
    }
    patchSetlist(id, { icon });
    return true;
  };

  const renameSetlist = async (id: string, title: string): Promise<boolean> => {
    const { error } = await supabase
      .from('setlists')
      .update({ title })
      .eq('id', id);

    if (error) {
      notifyError('Impossible de renommer la setlist.', error);
      return false;
    }
    patchSetlist(id, { title });
    return true;
  };

  const duplicateSetlist = async (id: string): Promise<Setlist | null> => {
    const original = setlists.find(s => s.id === id);
    if (!original) return null;

    const { data: newSetlist, error } = await supabase
      .from('setlists')
      .insert([{
        title: `${original.title} (copie)`,
        user_id: user.id,
        group_id: original.group_id ?? null,
        ...(original.icon ? { icon: original.icon } : {}),
        mode: original.mode,
        text_notes: original.mode === 'list' ? (original.text_notes || []) : [],
        layout_document: null, // patched below once setlist_songs are duplicated, if mode === 'document'
      }])
      .select()
      .single();

    if (error || !newSetlist) {
      notifyError('Impossible de dupliquer la setlist.', error ?? undefined);
      return null;
    }

    const { data: originalSongs, error: readError } = await supabase
      .from('setlist_songs')
      .select('id, song_id, position, transpose')
      .eq('setlist_id', original.id)
      .order('position', { ascending: true });

    let copyFailed = !!readError;
    let idMap = new Map<string, string>();
    if (originalSongs && originalSongs.length > 0) {
      const { data: insertedSongs, error: insertError } = await supabase
        .from('setlist_songs')
        .insert(
          originalSongs.map(s => ({
            setlist_id: newSetlist.id,
            song_id: s.song_id,
            position: s.position,
            transpose: s.transpose,
          }))
        )
        .select('id, song_id, position, transpose')
        .order('position', { ascending: true });

      if (insertError) copyFailed = true;
      idMap = new Map(
        originalSongs.map((s, index) => [s.id, insertedSongs?.[index]?.id]).filter(([, v]) => v) as [string, string][]
      );
    }

    if (original.mode === 'document' && original.layout_document) {
      const remapped: TiptapDoc = {
        ...original.layout_document,
        content: original.layout_document.content.map((node) =>
          node.type === 'songBlock'
            ? { ...node, attrs: { ...node.attrs, setlistSongId: idMap.get(node.attrs?.setlistSongId as string) ?? node.attrs?.setlistSongId } }
            : node
        ),
      };
      const { error: layoutError } = await supabase.from('setlists').update({ layout_document: remapped }).eq('id', newSetlist.id);
      if (layoutError) copyFailed = true;
      else newSetlist.layout_document = remapped;
    }
    if (copyFailed) {
      notifyError('La copie a été créée, mais certains morceaux ou la mise en page n\'ont pas pu être copiés.');
    }

    setSetlists(prev => [{ ...newSetlist, song_count: originalSongs?.length ?? 0 }, ...prev]);
    return newSetlist;
  };

  const deleteSetlist = async (id: string): Promise<boolean> => {
    const { error } = await supabase.from('setlists').delete().eq('id', id);
    if (error) {
      notifyError('Impossible de supprimer la setlist.', error);
      return false;
    }
    setSetlists(prev => prev.filter(s => s.id !== id));
    return true;
  };

  return { setlists, loading, patchSetlist, createSetlist, updateIcon, renameSetlist, duplicateSetlist, deleteSetlist };
}
