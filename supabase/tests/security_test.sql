-- Checks who can read and write what. Stops with an error at the first failure.
-- Run on an empty database, after supabase_stub.sql and schema.sql (see run.sh).
\set ON_ERROR_STOP on
set client_min_messages = notice;

create function pg_temp.check_that(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', label; end if;
  raise notice 'ok: %', label;
end $$;

-- Runs a statement that must be refused, or must touch no rows
create function pg_temp.check_blocked(label text, statement text) returns void language plpgsql as $$
declare affected bigint;
begin
  begin
    execute statement;
    get diagnostics affected = row_count;
  exception when insufficient_privilege or check_violation then
    affected := 0;
  end;
  perform pg_temp.check_that(label, affected = 0);
end $$;

create function pg_temp.act_as(api_role text, user_id text, device text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', user_id, false);
  perform set_config('request.headers', case when device = '' then '{}' else json_build_object('x-device-id', device)::text end, false);
  perform set_config('role', api_role, false);
end $$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'writer@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'stranger@example.com');
insert into admins (user_id) values ('00000000-0000-0000-0000-00000000000a');

\echo '--- Writer (admin)'
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a', '');
insert into novels (id, title, author, category, status) values
  ('10000000-0000-0000-0000-000000000001', 'Published novel', 'A', 'Drama', 'published'),
  ('10000000-0000-0000-0000-000000000002', 'Draft novel', 'A', 'Drama', 'draft');
insert into episodes (id, novel_id, title, "order", body, status) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'E1', 1, 'x', 'published'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'E2', 2, 'x', 'draft'),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'E1', 1, 'x', 'published');
insert into storage.objects (bucket_id, name) values ('novel-covers', 'a.jpg');
select pg_temp.check_that('writer sees drafts', (select count(*) = 2 from novels));

\echo '--- Reader, device A'
select pg_temp.act_as('anon', '', 'device-aaaaaaaaaaaa');
select pg_temp.check_that('reader sees only the published novel', (select count(*) = 1 from novels));
select pg_temp.check_that('reader sees no draft episodes, nor episodes of a draft novel', (select count(*) = 1 from episodes));
insert into readers values ('device-aaaaaaaaaaaa', 'Reader A');
insert into favorites (device_id, novel_id) values ('device-aaaaaaaaaaaa', '10000000-0000-0000-0000-000000000001');
insert into ratings (device_id, novel_id, rating) values ('device-aaaaaaaaaaaa', '10000000-0000-0000-0000-000000000001', 5);
insert into reading_progress (device_id, episode_id, progress_percent) values ('device-aaaaaaaaaaaa', '20000000-0000-0000-0000-000000000001', 40);
insert into ratings (device_id, novel_id, rating) values ('device-aaaaaaaaaaaa', '10000000-0000-0000-0000-000000000001', 4)
  on conflict (device_id, novel_id) do update set rating = excluded.rating;
select pg_temp.check_that('rating again updates the first rating', (select count(*) = 1 and min(rating) = 4 from ratings));
select pg_temp.check_blocked('reader cannot add a novel', $$insert into novels (title, author, category) values ('x', 'x', 'x')$$);
select pg_temp.check_blocked('reader cannot edit a novel', $$update novels set title = 'hacked'$$);
select pg_temp.check_blocked('reader cannot delete episodes', $$delete from episodes$$);
select pg_temp.check_blocked('reader cannot write as another device', $$insert into favorites (device_id, novel_id) values ('device-bbbbbbbbbbbb', '10000000-0000-0000-0000-000000000001')$$);
select pg_temp.check_blocked('reader cannot make themselves admin', $$insert into admins values ('00000000-0000-0000-0000-00000000000b')$$);
select pg_temp.check_blocked('reader cannot read the admin list', $$select * from admins$$);
select pg_temp.check_blocked('reader cannot read dashboard figures', $$select admin_dashboard_stats('UTC')$$);
select pg_temp.check_blocked('reader cannot upload covers', $$insert into storage.objects (bucket_id, name) values ('novel-covers', 'x.jpg')$$);
select pg_temp.check_blocked('progress over 100 percent is refused', $$update reading_progress set progress_percent = 500$$);
select pg_temp.check_blocked('an overlong name is refused', $$update readers set username = repeat('x', 41)$$);

\echo '--- Reader, device B'
select pg_temp.act_as('anon', '', 'device-bbbbbbbbbbbb');
select pg_temp.check_that('device B cannot see any of device A''s data',
  (select count(*) from readers) + (select count(*) from favorites) + (select count(*) from ratings) + (select count(*) from reading_progress) = 0);
select pg_temp.check_blocked('device B cannot delete device A''s ratings', $$delete from ratings$$);
select pg_temp.check_that('device B still sees the public average', (select avg_rating = 4 and rating_count = 1 from novel_rating_summaries));

select pg_temp.check_that('device B sees how many readers a novel has, and no draft', (select count(*) = 1 and min(readers) = 1 from novel_read_counts));

\echo '--- No device header at all'
select pg_temp.act_as('anon', '', '');
select pg_temp.check_that('a caller with no device ID sees no reader data', (select count(*) = 0 from readers));

\echo '--- Stranger who signed up for an account'
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000b', '');
select pg_temp.check_that('stranger is not an admin', not is_admin());
select pg_temp.check_that('stranger sees no drafts', (select count(*) = 1 from novels));
select pg_temp.check_that('stranger sees no reader data', (select count(*) = 0 from readers));
select pg_temp.check_blocked('stranger cannot delete novels', $$delete from novels$$);
select pg_temp.check_blocked('stranger cannot make themselves admin', $$insert into admins values ('00000000-0000-0000-0000-00000000000b')$$);
select pg_temp.check_blocked('stranger cannot read dashboard figures', $$select admin_dashboard_stats('UTC')$$);
select pg_temp.check_blocked('stranger cannot upload covers', $$insert into storage.objects (bucket_id, name) values ('novel-covers', 'x.jpg')$$);

select pg_temp.check_blocked('stranger cannot add notifications', $$insert into notifications (title, message, trigger_type) values ('x', 'x', 'x')$$);

\echo '--- Writer, dashboard'
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a', '');
select pg_temp.check_that('dashboard totals are right',
  (select (s->>'total_novels')::int = 2 and (s->>'total_episodes')::int = 3 and (s->>'total_reads')::int = 1
     and (s->>'avg_rating')::numeric = 4 and json_array_length(s->'reads_by_day') = 7
     and (s->'reads_by_day'->6->>'reads')::int = 1
   from admin_dashboard_stats('Asia/Karachi') s));

\echo '--- Reader A deletes their data'
select pg_temp.act_as('anon', '', 'device-aaaaaaaaaaaa');
delete from favorites; delete from reading_progress; delete from ratings; delete from readers;
reset role;
select pg_temp.check_that('nothing is left on the server',
  (select count(*) from readers) + (select count(*) from favorites) + (select count(*) from ratings) + (select count(*) from reading_progress) = 0);

\echo '--- Notifications'
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a', '');
delete from novels;
insert into novels (id, title, author, category, format) values
  ('30000000-0000-0000-0000-000000000001', 'Serial', 'W', 'Drama', 'serial'),
  ('30000000-0000-0000-0000-000000000002', 'Book', 'W', 'Drama', 'book');
insert into episodes (id, novel_id, title, "order", body, status) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'One', 1, 'x', 'published'),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', 'Chapter', 1, 'x', 'published');
select pg_temp.check_that('drafts are not announced', (select count(*) = 0 from notifications where related_novel_id is not null));
update novels set status = 'published';
insert into episodes (id, novel_id, title, "order", body, status) values
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000001', 'Two', 2, 'x', 'published'),
  ('40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000002', 'Chapter 2', 2, 'x', 'published');
select pg_temp.act_as('anon', '', 'device-aaaaaaaaaaaa');
select pg_temp.check_that('readers are told of both works and the new episode, not of the book''s chapters',
  (select count(*) = 3 and count(*) filter (where trigger_type = 'new_episode') = 1 from notifications where related_novel_id is not null));
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a', '');
update novels set status = 'draft' where format = 'serial';
select pg_temp.act_as('anon', '', 'device-aaaaaaaaaaaa');
select pg_temp.check_that('a hidden work takes its notifications with it', (select count(*) = 1 from notifications where related_novel_id is not null));
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a', '');
update novels set status = 'published' where format = 'serial';
select pg_temp.check_that('publishing again does not announce it twice', (select count(*) = 3 from notifications where related_novel_id is not null));
select pg_temp.check_blocked('an unknown type is refused', $$update novels set format = 'film'$$);
reset role;
\echo 'All security checks passed.'
