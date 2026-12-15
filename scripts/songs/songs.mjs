// Gestion des chansons Unison par le compte technique (skill add-song, agents).
//
//   node scripts/songs/songs.mjs whoami                    → vérifie la connexion et le rôle admin
//   node scripts/songs/songs.mjs find <texte>              → cherche par titre ou artiste
//   node scripts/songs/songs.mjs get <id>                  → affiche une chanson (JSON)
//   node scripts/songs/songs.mjs add <song.json>           → crée une chanson publique
//   node scripts/songs/songs.mjs update <id> <song.json>   → met à jour les champs fournis
//   node scripts/songs/songs.mjs check <song.json>         → valide le fichier sans rien écrire
//
// song.json : { title, artist, key, content, bpm?, genres?, tags?, notes?,
//               youtube_url?, audio_url?, display_mode? }
// `content` peut être remplacé par `content_file` (chemin relatif au JSON).
//
// Connexion avec le compte technique : UNISON_BOT_EMAIL / UNISON_BOT_PASSWORD,
// lus dans les variables d'environnement, puis .env.local, puis .env.
// Les règles RLS s'appliquent : le bot ne modifie que ses chansons, sauf s'il est admin.
// Avant chaque mise à jour, l'ancienne version est sauvegardée dans
// scripts/songs/backups/ (ignoré par git).
import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const ROOT = new URL('../../', import.meta.url);
const BACKUPS = new URL('./backups/', import.meta.url);

const KEYS = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];
const GENRES = ['Rock', 'Blues', 'Country', 'Pop', 'Worship', 'Metal', 'Rap', "Rn'B", 'Soul', 'Jazz', 'Gospel'];
const FIELDS = ['title', 'artist', 'bpm', 'content', 'notes', 'youtube_url', 'audio_url', 'genres', 'tags', 'display_mode'];

function readEnv() {
  const env = {};
  for (const file of ['.env', '.env.local']) {
    try {
      for (const line of readFileSync(new URL(file, ROOT), 'utf8').split('\n')) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
        if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    } catch {}
  }
  return { ...env, ...process.env };
}

function fail(message) {
  console.error(`Erreur : ${message}`);
  process.exit(1);
}

/** Lit et valide un fichier song.json ; renvoie la ligne à écrire (colonnes DB). */
function loadSong(path, { partial = false } = {}) {
  let song;
  try {
    song = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    fail(`lecture de ${path} impossible (${e.message})`);
  }
  if (song.content_file) {
    song.content = readFileSync(resolve(dirname(path), song.content_file), 'utf8');
  }

  const errors = [];
  if (!partial || 'title' in song) if (!song.title?.trim()) errors.push('title manquant');
  if (!partial || 'content' in song) if (!song.content?.trim()) errors.push('content manquant');
  if (!partial || 'key' in song) {
    const root = String(song.key ?? '').replace(/m$/, '');
    if (!KEYS.includes(root)) errors.push(`key invalide « ${song.key} » (ex. E, C#m, Bb)`);
  }
  if (song.bpm != null && !(Number.isInteger(song.bpm) && song.bpm > 0)) errors.push('bpm doit être un entier positif');
  for (const g of song.genres ?? []) if (!GENRES.includes(g)) errors.push(`genre inconnu « ${g} » (${GENRES.join(', ')})`);
  if (song.display_mode && !['classic', 'columns'].includes(song.display_mode)) errors.push('display_mode : classic ou columns');

  // Un accord ne doit jamais rester collé au précédent sur une ligne d'accords.
  (song.content ?? '').split('\n').forEach((line, i) => {
    if (/\]\[/.test(line) && line.replace(/\[[^\]]*\]/g, '').trim() === '') {
      errors.push(`ligne ${i + 1} : accords collés « ${line.trim()} »`);
    }
  });
  if (errors.length) fail(`${path}\n  - ${errors.join('\n  - ')}`);

  const row = {};
  for (const f of FIELDS) if (f in song) row[f] = song[f];
  if ('content' in row) row.content = row.content.replace(/\r\n/g, '\n').replace(/\s+$/, '');
  if ('key' in song) row.original_key = song.key;
  return row;
}

async function connect() {
  const env = readEnv();
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) fail('VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY absents (.env)');
  if (!env.UNISON_BOT_EMAIL || !env.UNISON_BOT_PASSWORD) {
    fail('UNISON_BOT_EMAIL / UNISON_BOT_PASSWORD absents (à renseigner dans .env.local)');
  }
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase.auth.signInWithPassword({
    email: env.UNISON_BOT_EMAIL,
    password: env.UNISON_BOT_PASSWORD,
  });
  if (error) fail(`connexion du compte technique refusée (${error.message})`);
  return { supabase, userId: data.user.id };
}

const summary = (s) => `${s.id}  ${s.title} — ${s.artist || '?'}  [${s.original_key}]${s.is_public ? '' : '  (privée)'}`;

async function main() {
  const [cmd, ...args] = process.argv.slice(2);

  if (cmd === 'check') {
    if (!args[0]) fail('usage : check <song.json>');
    const row = loadSong(args[0]);
    console.log(`OK : « ${row.title} » (${row.original_key}), ${row.content.split('\n').length} lignes.`);
    return;
  }

  if (!['whoami', 'find', 'get', 'add', 'update'].includes(cmd)) {
    console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'));
    process.exit(cmd ? 1 : 0);
  }

  const { supabase, userId } = await connect();

  if (cmd === 'whoami') {
    const { data: isAdmin, error } = await supabase.rpc('is_admin');
    if (error) fail(error.message);
    console.log(`Compte technique connecté : ${userId}\nAdmin : ${isAdmin ? 'oui (peut corriger toutes les chansons)' : 'non (ne modifie que ses chansons)'}`);
    return;
  }

  if (cmd === 'find') {
    const q = args.join(' ').trim().replace(/[%,()]/g, ' ');
    if (!q) fail('usage : find <texte>');
    const { data, error } = await supabase
      .from('songs')
      .select('id, title, artist, original_key, is_public')
      .or(`title.ilike.%${q}%,artist.ilike.%${q}%`)
      .order('title')
      .limit(30);
    if (error) fail(error.message);
    console.log(data.length ? data.map(summary).join('\n') : 'Aucune chanson trouvée.');
    return;
  }

  if (cmd === 'get') {
    if (!args[0]) fail('usage : get <id>');
    const { data, error } = await supabase.from('songs').select('*').eq('id', args[0]).maybeSingle();
    if (error) fail(error.message);
    if (!data) fail('chanson introuvable');
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'add') {
    if (!args[0]) fail('usage : add <song.json>');
    const row = loadSong(args[0]);
    const { data: dupes } = await supabase
      .from('songs')
      .select('id, title, artist, original_key, is_public')
      .ilike('title', row.title)
      .ilike('artist', row.artist ?? '');
    if (dupes?.length && !args.includes('--force')) {
      fail(`une chanson du même titre et artiste existe déjà :\n${dupes.map(summary).join('\n')}\n(--force pour créer quand même, ou update <id>)`);
    }
    const { data, error } = await supabase
      .from('songs')
      .insert({ ...row, user_id: userId, is_public: true })
      .select('id, title, artist, original_key, is_public')
      .single();
    if (error) fail(error.message);
    console.log(`Créée : ${summary(data)}`);
    return;
  }

  if (cmd === 'update') {
    if (!args[0] || !args[1]) fail('usage : update <id> <song.json>');
    const row = loadSong(args[1], { partial: true });
    const { data: old, error: readError } = await supabase.from('songs').select('*').eq('id', args[0]).maybeSingle();
    if (readError) fail(readError.message);
    if (!old) fail('chanson introuvable');
    mkdirSync(BACKUPS, { recursive: true });
    const backup = new URL(`${old.id}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`, BACKUPS);
    writeFileSync(backup, JSON.stringify(old, null, 2));
    const { data, error } = await supabase
      .from('songs')
      .update(row)
      .eq('id', old.id)
      .select('id, title, artist, original_key, is_public');
    if (error) fail(error.message);
    if (!data?.length) fail('mise à jour refusée (le compte technique n’a pas le droit de modifier cette chanson)');
    console.log(`Mise à jour : ${summary(data[0])}\nAncienne version : ${backup.pathname}`);
  }
}

main().catch((e) => fail(e.message));
