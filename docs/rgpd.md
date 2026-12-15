# RGPD — registre et décisions (AVN-166)

État au 1er décembre 2026. Responsable de traitement : Gautier Baleda, contact par le formulaire de l'application.
Version destinée aux utilisateurs : `components/LegalPage.tsx`.

## Données traitées

| Traitement | Données | Où | Finalité | Base légale | Conservation |
|---|---|---|---|---|---|
| Compte | e-mail, mot de passe haché, dates, `full_name` | `auth.users` | créer et sécuriser le compte | contrat | jusqu'à la suppression |
| Profil | nom affiché (public), avatar | `users` | identifier l'auteur, inviter | contrat | jusqu'à la suppression |
| Profils hérités | nom affiché, sans e-mail ni compte | `users` | garder l'auteur des contenus migrés | intérêt légitime | à fixer (voir « Reste à faire ») |
| Chansons | contenu, notes, tags, liens | `songs` | enregistrer, partager | contrat | privées : jusqu'à la suppression ; publiques ou partagées : anonymisées |
| Setlists | titres, notes, document | `setlists`, `setlist_songs` | préparer les concerts | contrat | personnelles : jusqu'à la suppression ; de groupe : transmises |
| Groupes et invitations | nom, rôle, statut, dates | `groups`, `group_members` | jouer à plusieurs | contrat | jusqu'à la suppression ; groupe transmis |
| Favoris, commentaires | chanson, texte, date | `favorites`, `comments` | retrouver, annoter | contrat | jusqu'à la suppression |
| Formulaire de contact | e-mail, message, type | n8n puis Gmail | répondre | intérêt légitime | 12 mois au plus |
| Anti-spam du formulaire | empreintes de l'e-mail et de l'IP | données statiques n8n | limiter les envois | intérêt légitime | 24 h de comptage, purgées à l'envoi suivant |
| Journaux | IP, requêtes | Supabase, Hostinger | exploitation, sécurité | intérêt légitime | durée du prestataire |

Pas de donnée sensible demandée, pas de mineurs ciblés, pas de profilage. Les administrateurs peuvent lire les chansons privées (règle RLS `songs_select`) ; c'est annoncé dans la politique.

## Sous-traitants et tiers

| Acteur | Rôle | Localisation | Transfert hors UE |
|---|---|---|---|
| Supabase Pte. Ltd. (Singapour) | base et comptes | `eu-west-1`, Irlande (vérifié par `supabase projects list`) | clauses contractuelles types (DPA Supabase) |
| Hostinger International Ltd. (Chypre) | site statique | centre de données à confirmer | — |
| Hostinger (VPS n8n) | formulaire de contact | France (whois de l'IP) | — |
| Google (Gmail) | réception des messages | UE et États-Unis | selon les conditions Google |
| YouTube | vidéo, seulement après clic, via `youtube-nocookie.com` | Google | consentement par l'action d'affichage |
| Notion | simple lien « Documentation » | — | hors de l'application |

Google Fonts, `cdn.tailwindcss.com` et `aistudiocdn.com` ne sont plus appelés : polices et CSS sont compilés dans `dist/`.

## Suppression de compte

Profil → « Mes données » → mot de passe → `public.delete_my_account()` (transaction unique).

| Contenu | Sort |
|---|---|
| Compte, sessions, profil, favoris, commentaires, appartenances | supprimés |
| Chansons privées, setlists personnelles | supprimées |
| Chansons publiques ou partagées avec un groupe | rattachées au profil `00000000-…-0000` « Compte supprimé » |
| Groupes créés | transmis : comptes actifs d'abord, puis plus ancien admin, sinon plus ancien membre accepté, qui devient admin ; supprimés si personne |
| Setlists de groupe | transmises au responsable du groupe |

Limites : le texte libre d'une chanson conservée (notes) n'est pas relu ; `updated_at` des chansons anonymisées change. Les journaux et sauvegardes Supabase expirent selon l'offre.

## Export

`public.export_my_data()` renvoie un JSON complet de la personne (compte, profil, chansons, favoris, commentaires, setlists, groupes), sans les données des autres membres.

## Stockage local

`theme` et session Supabase (`localStorage`), `pwa_banner_dismissed` (`sessionStorage`), cache du service worker. Strictement nécessaires ou de confort sans suivi : pas de bandeau de consentement.

## Demandes reçues par le formulaire

Répondre sous un mois. Vérifier l'identité par l'adresse e-mail du compte. Pour un compte inaccessible, l'exploitant supprime depuis le SQL Editor en appliquant les mêmes règles :

```sql
begin;
select set_config('request.jwt.claims', json_build_object('sub', '<id>')::text, true);
select public.delete_my_account();
commit;
```

## Reste à faire

- [ ] Appliquer `supabase/migrations/20261201120000_rgpd_account.sql` en production **avant** de déployer l'interface.
- [ ] Confirmer le centre de données Hostinger du site et le service d'envoi des e-mails de compte (SMTP Supabase ou autre).
- [ ] Accepter/archiver les DPA Supabase et Hostinger.
- [ ] Gmail : supprimer les messages de plus de 12 mois. n8n : les exécutions en erreur gardent la demande ; vérifier leur purge.
- [ ] Fixer une durée pour les comptes inactifs et les profils hérités sans compte.
- [ ] `supabase/migration-data/` : conservé pour l'instant (décision du 01/12/2026), à supprimer une fois les comptes hérités reliés.
