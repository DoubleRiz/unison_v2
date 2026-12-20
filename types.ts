
/** classic: chords above the lyrics; columns: lyrics on the left, chords of the line on the right. */
export type SongDisplayMode = 'classic' | 'columns';

export interface Song {
  id: string;
  user_id?: string;
  title: string;
  artist: string;
  bpm: number | null;
  key: string; 
  content: string;
  /** `false` quand seule la fiche de liste est chargée (content/notes vides). Absent = complet. */
  contentLoaded?: boolean;
  notes?: string; // Performance notes, verses, effect settings
  youtubeUrl?: string;
  audioUrl?: string;
  is_public: boolean;
  is_favorite?: boolean;
  shared_with_group_id?: string | null;
  genres?: string[];
  tags?: string[];
  forked_from?: string | null;
  /** Date d'ajout (ISO). */
  created_at?: string;
  /** Mode chosen by the creator. null: deduced from the content. */
  displayMode?: SongDisplayMode | null;
}

export interface Comment {
  id: string;
  song_id: string;
  user_id: string;
  content: string;
  created_at: string;
  user?: {
    username: string;
    avatar_url: string;
  };
}

export interface SetlistTextNote {
  id: string;
  content: string;
  color: string;
  size: 'sm' | 'md' | 'lg';
  position: number;
}

export interface Setlist {
  id: string;
  user_id: string;
  group_id?: string | null;
  title: string;
  icon?: string | null;
  created_at: string;
  mode: 'list' | 'document';
  text_notes?: SetlistTextNote[];
  layout_document?: TiptapDoc | null;
  songs?: Song[]; // Optional, used for UI display only
}

export interface SetlistSong {
  id: string;
  setlist_id: string;
  song_id: string;
  position: number;
}

export interface SongItem {
  type: 'song';
  id: string;
  song: Song;
  transpose: number;
}

export interface TextItem {
  type: 'text';
  id: string;
  content: string;
  color: string;
  size: 'sm' | 'md' | 'lg';
}

export type SetlistItem = SongItem | TextItem;

export interface TiptapMark {
  type: string;
  attrs?: Record<string, any>;
}

export interface TiptapNode {
  type: string;
  attrs?: Record<string, any>;
  content?: TiptapNode[];
  text?: string;
  marks?: TiptapMark[];
}

export interface TiptapDoc {
  type: 'doc';
  content: TiptapNode[];
}

export interface SongBlockAttrs {
  setlistSongId: string;
  songId: string;
  transpose: number;
}

export interface Group {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  status: 'pending' | 'accepted';
  role: 'member' | 'admin';
  group?: Group; // Joined data
  user?: { username: string; avatar_url: string }; // Joined data
}

export enum NotationMode {
  LETTERS = 'LETTERS',
  DEGREES = 'DEGREES'
}

export interface Segment {
  chord: string | null;
  lyrics: string;
}

export interface Line {
  segments: Segment[];
}

export const GENRES = ['Rock', 'Blues', 'Country', 'Pop', 'Worship', 'Metal', 'Rap', 'Rn\'B', 'Soul', 'Jazz','Gospel'];
