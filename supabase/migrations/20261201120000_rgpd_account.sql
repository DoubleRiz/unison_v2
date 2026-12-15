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
