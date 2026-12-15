-- =============================================================================
-- Unison — schéma complet (baseline) pour un nouveau projet Supabase
-- Reconstruit à partir du code de l'app et des données de l'ancien projet.
-- Intègre les migrations de supabase/migrations/ (text_notes, layout_document, mode, icon,
-- harden_rls, rgpd_account).
--
-- À exécuter UNE fois dans : Dashboard Supabase > SQL Editor > New query.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- users : profils publics.
-- Pas de FK vers auth.users : les profils de l'ancienne base sont conservés
-- (« comptes hérités ») pour garder l'auteur des chansons/commentaires. Quand
-- quelqu'un se réinscrit, on relie son nouveau compte au profil hérité avec
-- public.relink_legacy_user() (voir en bas).
-- -----------------------------------------------------------------------------
create table public.users (
  id          uuid primary key,
  username    text not null unique,
  avatar_url  text,
  updated_at  timestamptz,
  is_admin    boolean not null default false
);

create table public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  created_by  uuid not null references public.users(id) on update cascade on delete cascade,
  created_at  timestamptz not null default now()
);

create table public.group_members (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.groups(id) on delete cascade,
  user_id     uuid not null references public.users(id) on update cascade on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'accepted')),
  role        text not null default 'member'  check (role in ('member', 'admin')),
  created_at  timestamptz not null default now(),
  unique (group_id, user_id)
);

create table public.songs (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references public.users(id) on update cascade on delete cascade,
  title                 text not null,
  artist                text not null default '',
  bpm                   integer,
  original_key          text not null default 'C',
  content               text not null default '',
  notes                 text,
  youtube_url           text,
  audio_url             text,
  is_public             boolean not null default false,
  shared_with_group_id  uuid references public.groups(id) on delete set null,
  genres                text[] not null default '{}',
  tags                  text[] not null default '{}',
  forked_from           uuid references public.songs(id) on delete set null,
  display_mode          text check (display_mode in ('classic', 'columns')),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index songs_user_id_idx on public.songs(user_id);
create index songs_public_idx on public.songs(is_public) where is_public;
create index songs_group_idx on public.songs(shared_with_group_id);

create table public.favorites (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users(id) on update cascade on delete cascade,
  song_id     uuid not null references public.songs(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (user_id, song_id)
);

create table public.comments (
  id          uuid primary key default gen_random_uuid(),
  song_id     uuid not null references public.songs(id) on delete cascade,
  user_id     uuid not null references public.users(id) on update cascade on delete cascade,
  content     text not null,
  created_at  timestamptz not null default now()
);
create index comments_song_idx on public.comments(song_id);

create table public.setlists (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.users(id) on update cascade on delete cascade,
  group_id         uuid references public.groups(id) on delete set null,
  title            text not null,
  icon             text,
  mode             text not null default 'list' check (mode in ('list', 'document')),
  text_notes       jsonb not null default '[]'::jsonb,
  layout_document  jsonb,
  created_at       timestamptz not null default now()
);
create index setlists_user_idx on public.setlists(user_id);
create index setlists_group_idx on public.setlists(group_id);

create table public.setlist_songs (
  id          uuid primary key default gen_random_uuid(),
  setlist_id  uuid not null references public.setlists(id) on delete cascade,
  song_id     uuid not null references public.songs(id) on delete cascade,
  position    integer not null default 0,
  transpose   integer not null default 0,
  created_at  timestamptz not null default now()
);
create index setlist_songs_setlist_idx on public.setlist_songs(setlist_id, position);

-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger songs_touch_updated_at before update on public.songs
  for each row execute function public.touch_updated_at();

-- Création automatique du profil à l'inscription (signUp envoie full_name).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  wanted text := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
begin
  -- Si le pseudo est déjà pris (ex. par un profil hérité), on suffixe.
  if exists (select 1 from public.users where username = wanted) then
    wanted := wanted || '_' || substr(new.id::text, 1, 4);
  end if;
  insert into public.users (id, username) values (new.id, wanted)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Fonctions d'aide pour les règles d'accès (security definer = pas de récursion RLS)
-- -----------------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.users where id = auth.uid()), false)
$$;

create or replace function public.is_group_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members
                 where group_id = gid and user_id = auth.uid() and status = 'accepted')
$$;

create or replace function public.is_group_admin(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members
                 where group_id = gid and user_id = auth.uid() and status = 'accepted' and role = 'admin')
      or exists (select 1 from public.groups where id = gid and created_by = auth.uid())
$$;

create or replace function public.has_group_membership(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  -- membre accepté OU invitation en attente (pour afficher le nom du groupe dans l'invitation)
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid())
$$;

create or replace function public.can_access_setlist(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.setlists s
    where s.id = sid
      and (s.user_id = auth.uid() or (s.group_id is not null and public.is_group_member(s.group_id)))
  )
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.users         enable row level security;
alter table public.groups        enable row level security;
alter table public.group_members enable row level security;
alter table public.songs         enable row level security;
alter table public.favorites     enable row level security;
alter table public.comments      enable row level security;
alter table public.setlists      enable row level security;
alter table public.setlist_songs enable row level security;

-- users : lisibles par tous (pseudos, invitations par pseudo), modifiables par soi.
create policy users_select on public.users for select using (true);
create policy users_update on public.users for update
  using (id = auth.uid()) with check (id = auth.uid());
-- is_admin non modifiable par l'utilisateur lui-même
revoke update on public.users from anon, authenticated;
grant update (username, avatar_url, updated_at) on public.users to authenticated;
-- is_admin non lisible directement (l'app passe par public.is_admin())
revoke select on public.users from anon, authenticated;
grant select (id, username, avatar_url, updated_at) on public.users to anon, authenticated;

-- songs
create policy songs_select on public.songs for select using (
  is_public
  or user_id = auth.uid()
  or (shared_with_group_id is not null and public.is_group_member(shared_with_group_id))
  or public.is_admin()
);
create policy songs_insert on public.songs for insert to authenticated
  with check (
    user_id = auth.uid()
    and (shared_with_group_id is null or public.is_group_member(shared_with_group_id))
  );
create policy songs_update on public.songs for update to authenticated using (
  user_id = auth.uid()
  or (shared_with_group_id is not null and public.is_group_member(shared_with_group_id))
  or public.is_admin()
);
create policy songs_delete on public.songs for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- favorites : privés
create policy favorites_all on public.favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- comments
-- visibles / ajoutables seulement si la chanson est visible (RLS de songs appliquée)
create policy comments_select on public.comments for select
  using (exists (select 1 from public.songs s where s.id = song_id));
create policy comments_insert on public.comments for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.songs s where s.id = song_id)
  );
create policy comments_delete on public.comments for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- groups
create policy groups_select on public.groups for select to authenticated
  using (created_by = auth.uid() or public.has_group_membership(id));
create policy groups_insert on public.groups for insert to authenticated
  with check (created_by = auth.uid());
create policy groups_update on public.groups for update to authenticated
  using (public.is_group_admin(id));
create policy groups_delete on public.groups for delete to authenticated
  using (created_by = auth.uid());

-- group_members
create policy gm_select on public.group_members for select to authenticated
  using (user_id = auth.uid() or public.is_group_member(group_id) or public.is_group_admin(group_id));
-- un admin ne crée que des invitations en attente ; le créateur s'ajoute lui-même
create policy gm_insert on public.group_members for insert to authenticated
  with check (
    (public.is_group_admin(group_id) and status = 'pending' and role = 'member')
    or (user_id = auth.uid()
        and exists (select 1 from public.groups g where g.id = group_id and g.created_by = auth.uid()))
  );
-- seule la personne invitée accepte son invitation
create policy gm_update on public.group_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy gm_delete on public.group_members for delete to authenticated
  using (user_id = auth.uid() or public.is_group_admin(group_id));
-- seul le statut est modifiable (accepter une invitation), pas le rôle
revoke update on public.group_members from anon, authenticated;
grant update (status) on public.group_members to authenticated;

-- setlists
create policy setlists_select on public.setlists for select to authenticated
  using (user_id = auth.uid() or (group_id is not null and public.is_group_member(group_id)));
create policy setlists_insert on public.setlists for insert to authenticated
  with check (user_id = auth.uid() and (group_id is null or public.is_group_member(group_id)));
create policy setlists_update on public.setlists for update to authenticated
  using (user_id = auth.uid() or (group_id is not null and public.is_group_member(group_id)));
create policy setlists_delete on public.setlists for delete to authenticated
  using (user_id = auth.uid() or (group_id is not null and public.is_group_admin(group_id)));

-- setlist_songs : mêmes droits que la setlist parente
create policy setlist_songs_all on public.setlist_songs for all to authenticated
  using (public.can_access_setlist(setlist_id)) with check (public.can_access_setlist(setlist_id));

-- -----------------------------------------------------------------------------
-- Garde-fous sur les modifications (ignorés quand auth.uid() est nul : SQL
-- Editor, service role, relink_legacy_user)
-- -----------------------------------------------------------------------------
-- Chansons : un membre de groupe modifie le contenu, mais ne peut ni s'approprier
-- la chanson, ni changer sa visibilité, ni la déplacer vers un autre groupe.
create or replace function public.guard_song_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.user_id is distinct from old.user_id then
    raise exception 'Impossible de changer le propriétaire d''une chanson.'
      using errcode = '42501';
  end if;

  if (new.is_public is distinct from old.is_public
      or new.shared_with_group_id is distinct from old.shared_with_group_id)
     and old.user_id <> auth.uid() then
    raise exception 'Seul le propriétaire peut changer la visibilité ou le groupe d''une chanson.'
      using errcode = '42501';
  end if;

  if new.shared_with_group_id is distinct from old.shared_with_group_id
     and new.shared_with_group_id is not null
     and not public.is_group_member(new.shared_with_group_id) then
    raise exception 'Vous n''êtes pas membre de ce groupe.'
      using errcode = '42501';
  end if;

  return new;
end $$;

create trigger songs_guard_update before update on public.songs
  for each row execute function public.guard_song_update();

-- Setlists : pas de changement de propriétaire ; seul le propriétaire change le
-- groupe, et seulement vers un groupe dont il est membre.
create or replace function public.guard_setlist_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.user_id is distinct from old.user_id then
    raise exception 'Impossible de changer le propriétaire d''une setlist.'
      using errcode = '42501';
  end if;

  if new.group_id is distinct from old.group_id then
    if old.user_id <> auth.uid() then
      raise exception 'Seul le propriétaire peut changer le groupe d''une setlist.'
        using errcode = '42501';
    end if;
    if new.group_id is not null and not public.is_group_member(new.group_id) then
      raise exception 'Vous n''êtes pas membre de ce groupe.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end $$;

create trigger setlists_guard_update before update on public.setlists
  for each row execute function public.guard_setlist_update();

-- -----------------------------------------------------------------------------
-- Relier un nouveau compte à un profil hérité de l'ancienne base.
-- Usage (SQL Editor, après que la personne s'est réinscrite) :
--   select public.relink_legacy_user('<ancien id>', '<nouvel id auth>');
-- Le nouvel id se trouve dans Authentication > Users. Le contenu éventuellement
-- créé avec le nouveau compte est fusionné, puis le profil hérité prend le nouvel
-- id (cascade sur chansons, setlists, groupes, favoris, commentaires).
-- -----------------------------------------------------------------------------
create or replace function public.relink_legacy_user(legacy_id uuid, new_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from auth.users where id = new_id) then
    raise exception 'Aucun compte auth avec l''id %', new_id;
  end if;
  if exists (select 1 from auth.users where id = legacy_id) then
    raise exception '% est déjà un vrai compte, pas un profil hérité', legacy_id;
  end if;

  -- Rapatrier sur le profil hérité ce que le nouveau compte a déjà créé.
  update public.songs     set user_id    = legacy_id where user_id    = new_id;
  update public.comments  set user_id    = legacy_id where user_id    = new_id;
  update public.setlists  set user_id    = legacy_id where user_id    = new_id;
  update public.groups    set created_by = legacy_id where created_by = new_id;
  delete from public.favorites f where f.user_id = new_id
    and exists (select 1 from public.favorites g where g.user_id = legacy_id and g.song_id = f.song_id);
  update public.favorites set user_id = legacy_id where user_id = new_id;
  delete from public.group_members m where m.user_id = new_id
    and exists (select 1 from public.group_members n where n.user_id = legacy_id and n.group_id = m.group_id);
  update public.group_members set user_id = legacy_id where user_id = new_id;

  -- Supprimer le profil auto-créé, puis donner le nouvel id au profil hérité.
  delete from public.users where id = new_id;
  update public.users set id = new_id where id = legacy_id;
end $$;

revoke execute on function public.relink_legacy_user(uuid, uuid) from public, anon, authenticated;

-- =============================================================================
-- RGPD : suppression de compte et export des données (AVN-166)
--
-- Sort des contenus à la suppression d'un compte :
--   * chansons publiques ou partagées avec un groupe : conservées, rattachées au
--     profil anonyme « Compte supprimé » (les setlists des autres restent intactes) ;
--   * chansons privées, favoris, commentaires, setlists personnelles : supprimés ;
--   * groupes créés : transmis (voir delete_my_account), supprimés s'il n'y a plus
--     aucun autre membre ;
--   * setlists de groupe : transmises au responsable du groupe.
-- =============================================================================

-- Profil anonyme unique, sans compte auth : personne ne peut s'y connecter.
insert into public.users (id, username)
values ('00000000-0000-0000-0000-000000000000', 'Compte supprimé')
on conflict (id) do nothing;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  ghost constant uuid := '00000000-0000-0000-0000-000000000000';
  g    record;
  heir uuid;
begin
  if uid is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  -- Les triggers guard_song_update / guard_setlist_update interdisent à un
  -- utilisateur de changer un propriétaire ; ils s'effacent quand auth.uid() est
  -- nul. Valable pour cette transaction uniquement.
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);

  -- Groupes créés : le plus ancien admin, sinon le plus ancien membre accepté.
  -- Les profils hérités sans compte ne passent qu'en dernier recours.
  for g in select id from public.groups where created_by = uid for update loop
    select m.user_id into heir
    from public.group_members m
    where m.group_id = g.id and m.status = 'accepted' and m.user_id not in (uid, ghost)
    order by exists (select 1 from auth.users a where a.id = m.user_id) desc,
             (m.role = 'admin') desc, m.created_at, m.id
    limit 1;

    if heir is null then
      -- Ses chansons et setlists redeviennent privées, donc supprimées plus bas.
      delete from public.groups where id = g.id;
    else
      update public.groups set created_by = heir where id = g.id;
      update public.group_members set role = 'admin' where group_id = g.id and user_id = heir;
    end if;
  end loop;

  update public.songs set user_id = ghost
  where user_id = uid and (is_public or shared_with_group_id is not null);

  update public.setlists s set user_id = gr.created_by
  from public.groups gr
  where s.user_id = uid and gr.id = s.group_id;

  -- Le reste part en cascade : chansons privées, setlists, favoris, commentaires,
  -- appartenances et invitations.
  delete from public.users where id = uid;
  -- Identité, sessions et jetons (cascade côté Supabase Auth).
  delete from auth.users where id = uid;
end $$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- -----------------------------------------------------------------------------
-- Export (droit d'accès et à la portabilité). Uniquement les données de la
-- personne : pas celles des autres membres, et pas le titre d'une chanson
-- d'autrui qu'elle ne peut plus voir.
-- -----------------------------------------------------------------------------
create or replace function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  return (
    with visible as (
      select s.id, s.title, s.artist from public.songs s
      where s.is_public or s.user_id = uid
         or (s.shared_with_group_id is not null and public.is_group_member(s.shared_with_group_id))
    )
    select jsonb_build_object(
      'format', 'unison-export-1',
      'exporte_le', now(),
      'compte', (select jsonb_build_object(
          'id', a.id, 'email', a.email, 'cree_le', a.created_at,
          'email_confirme_le', a.email_confirmed_at, 'derniere_connexion', a.last_sign_in_at,
          'metadonnees', a.raw_user_meta_data)
        from auth.users a where a.id = uid),
      'profil', (select jsonb_build_object('nom_affiche', u.username, 'avatar_url', u.avatar_url,
          'modifie_le', u.updated_at, 'administrateur', u.is_admin)
        from public.users u where u.id = uid),
      'chansons', coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at, s.id)
        from public.songs s where s.user_id = uid), '[]'::jsonb),
      'favoris', coalesce((select jsonb_agg(jsonb_build_object(
          'song_id', f.song_id, 'titre', v.title, 'artiste', v.artist, 'ajoute_le', f.created_at)
          order by f.created_at, f.id)
        from public.favorites f left join visible v on v.id = f.song_id
        where f.user_id = uid), '[]'::jsonb),
      'commentaires', coalesce((select jsonb_agg(jsonb_build_object(
          'song_id', c.song_id, 'titre', v.title, 'texte', c.content, 'publie_le', c.created_at)
          order by c.created_at, c.id)
        from public.comments c left join visible v on v.id = c.song_id
        where c.user_id = uid), '[]'::jsonb),
      'setlists', coalesce((select jsonb_agg(to_jsonb(sl) || jsonb_build_object(
          'chansons', coalesce((select jsonb_agg(jsonb_build_object(
              'song_id', ss.song_id, 'titre', v.title, 'artiste', v.artist,
              'position', ss.position, 'transposition', ss.transpose)
              order by ss.position, ss.id)
            from public.setlist_songs ss left join visible v on v.id = ss.song_id
            where ss.setlist_id = sl.id), '[]'::jsonb))
          order by sl.created_at, sl.id)
        from public.setlists sl where sl.user_id = uid), '[]'::jsonb),
      'groupes', coalesce((select jsonb_agg(jsonb_build_object(
          'group_id', gr.id, 'nom', gr.name, 'createur', gr.created_by = uid,
          'role', m.role, 'statut', m.status, 'depuis', m.created_at)
          order by gr.created_at, gr.id)
        from public.groups gr
        left join public.group_members m on m.group_id = gr.id and m.user_id = uid
        where m.user_id is not null or gr.created_by = uid), '[]'::jsonb)
    )
  );
end $$;

revoke execute on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
