---
name: add-song
description: Ajouter ou corriger une chanson dans la base Unison avec le compte technique (accords alignés au-dessus des paroles). À utiliser quand l'utilisateur demande d'ajouter une chanson, d'importer une grille depuis un lien (worshiptogether.com, ultimate-guitar…) ou de remettre les accords d'une chanson existante au bon endroit.
---

# Ajouter ou corriger une chanson Unison

Toutes les écritures passent par `scripts/songs/songs.mjs`, connecté avec le compte
technique (`UNISON_BOT_EMAIL` / `UNISON_BOT_PASSWORD` dans `.env.local`).
Les chansons créées sont **publiques**.

## Règles de sécurité

- Ne jamais lire, afficher ni recopier `.env`, `.env.local` ou leurs valeurs : le script les lit lui-même.
- Ne jamais saisir le mot de passe du compte technique dans un navigateur.
- Si le script répond que les identifiants manquent ou sont refusés, s'arrêter et le dire à l'utilisateur.
- Ne pas recopier les paroles d'une chanson dans la conversation : elles vont dans un fichier puis en base.

## 1. Vérifier si la chanson existe

```bash
node scripts/songs/songs.mjs whoami          # connexion OK ? compte admin ?
node scripts/songs/songs.mjs find "<titre>"
```

- Trouvée et à corriger → `get <id>` pour lire le contenu actuel, puis étape 3 et `update`.
- Absente → étapes 2 à 4 puis `add`.
- Plusieurs versions (ex. « Hosanna » et « Hosanna 62/44 ») → demander laquelle.

## 2. Récupérer la grille

Il faut, pour chaque ligne, la liste des segments `[accord, texte qui suit]`.

- **Lien fourni** : l'ouvrir dans le navigateur intégré (les grilles sont souvent rendues en JS).
  Sur worshiptogether.com, chaque ligne est un `.chord-pro-line`, chaque segment un
  `.chord-pro-segment` avec l'accord dans `.chord-pro-note` (prendre tout son texte : la
  qualité `m`, `/G#` est dans un sous-élément) et le texte dans `.chord-pro-lyric`.
  Les titres de section sont les autres enfants du même parent.
- **Format ChordPro inline** (`[G]Amazing [C]grace`) : les segments se lisent directement.
- **Texte de l'utilisateur** : reprendre ses paroles telles quelles, n'ajouter que les accords.

Noter aussi la tonalité d'origine, le BPM et l'artiste.

## 3. Mettre au format Unison

Format attendu (voir CLAUDE.md) : sections `[Intro]`, `[Verse 1]`, `[Chorus]`, `[Bridge]`…,
puis une ligne d'accords au-dessus de chaque ligne de paroles.

**Alignement** : dans `SongSheet`, les crochets comptent dans la largeur. Le `[` d'un accord
doit donc être à la même colonne que la première lettre de sa syllabe.

Algorithme pour une ligne (segments `[accord, texte]`) :

1. `paroles = ""`, `accords = ""`.
2. Pour chaque segment : si l'accord existe, `pos = len(paroles)`. Si `pos` est inférieur
   à `len(accords) + 1` (l'accord toucherait le précédent), compléter `paroles` jusqu'à
   cette largeur : avec ` - ` si on coupe un mot (« Hosan - na »), avec des espaces sinon.
   Puis `accords = accords.ljust(pos) + "[" + accord + "]"`.
3. Ajouter le texte du segment à `paroles`.
4. Écrire `accords.rstrip()` puis `paroles.rstrip()`.

Une ligne sans paroles (intro, fin) : accords séparés par au moins un espace, jamais `][`.
Les indications comme `(Repeat Chorus)` restent sur leur propre ligne.

Écrire le résultat dans le dossier scratchpad de la session, avec un `song.json` à côté :

```json
{
  "title": "Hosanna",
  "artist": "Hillsong",
  "key": "E",
  "bpm": 76,
  "genres": ["Worship"],
  "content_file": "song.txt"
}
```

`key` : racine parmi C, C#, Db, D, D#, Eb, E, F, F#, Gb, G, G#, Ab, A, A#, Bb, B, suivie de
`m` si mineur. Genres possibles : Rock, Blues, Country, Pop, Worship, Metal, Rap, Rn'B,
Soul, Jazz, Gospel.

## 4. Vérifier puis écrire

```bash
node scripts/songs/songs.mjs check <scratchpad>/song.json
node scripts/songs/songs.mjs add <scratchpad>/song.json          # nouvelle chanson
node scripts/songs/songs.mjs update <id> <scratchpad>/song.json  # chanson existante
```

- `add` refuse un doublon (même titre et artiste) : passer à `update`, ou `--force` si
  l'utilisateur veut vraiment une deuxième version.
- `update` ne change que les champs présents dans le JSON et sauvegarde l'ancienne version
  dans `scripts/songs/backups/`.
- `update` sur une chanson d'un autre utilisateur ne passe que si le compte technique est admin.

## 5. Contrôler et rendre compte

Si l'app tourne (`preview_start` « dev »), ouvrir la chanson et faire une capture pour vérifier
l'alignement. Dire à l'utilisateur : titre, tonalité, id, création ou mise à jour, et
l'emplacement de la sauvegarde le cas échéant.
