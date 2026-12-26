-- ABR Supabase Database Schema & RLS Policies
-- Safe to re-run: drops existing policies/triggers before recreating them.
--
-- AFTER RUNNING THIS, make the writer an admin (once), or the admin panel will
-- refuse them. Create the user under Authentication > Users, then run:
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'writer@example.com'
--   on conflict do nothing;

-- 1. Novels Table
create table if not exists novels (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  synopsis text,
  cover_image_url text,
  category text not null,
  age_rating text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Episodes Table
create table if not exists episodes (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references novels(id) on delete cascade,
  title text not null,
  "order" integer not null,
  body text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Readers Table (Local device profiles)
create table if not exists readers (
  device_id text primary key,
  username text not null,
  created_at timestamptz not null default now()
);

-- 4. Favorites Table
create table if not exists favorites (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  novel_id uuid not null references novels(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint unique_device_novel_favorite unique (device_id, novel_id)
);

-- 5. Reading Progress Table
create table if not exists reading_progress (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  episode_id uuid not null references episodes(id) on delete cascade,
  progress_percent numeric not null default 0,
  scroll_position numeric not null default 0,
  last_read_at timestamptz not null default now(),
  constraint unique_device_episode_progress unique (device_id, episode_id)
);

-- 6. Ratings Table
create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  novel_id uuid not null references novels(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_device_novel_rating unique (device_id, novel_id)
);

-- 7. Notifications Table
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  related_novel_id uuid references novels(id) on delete set null,
  related_episode_id uuid references episodes(id) on delete set null,
  trigger_type text not null,
  created_at timestamptz not null default now()
);

-- 8. Admins Table
-- Who may manage content. Being signed in is not enough: Supabase lets anyone
-- with the public anon key create an account unless sign-ups are switched off.
-- Rows are only ever added from the SQL Editor.
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Columns, limits and indexes added after the first release. Limits are NOT VALID
-- so that they apply to new writes without failing on rows already stored.
alter table episodes add column if not exists text_align text not null default 'right';
alter table episodes drop constraint if exists episodes_text_align_check;
alter table episodes add constraint episodes_text_align_check
  check (text_align in ('left', 'center', 'right')) not valid;

-- How a work is read: in episodes, as a complete book with pages, or as one short piece
alter table novels add column if not exists format text not null default 'serial';
alter table novels drop constraint if exists novels_format_check;
alter table novels add constraint novels_format_check
  check (format in ('serial', 'book', 'short')) not valid;

alter table readers drop constraint if exists readers_limits;
alter table readers add constraint readers_limits
  check (char_length(device_id) between 16 and 64 and char_length(btrim(username)) between 1 and 40) not valid;
alter table favorites drop constraint if exists favorites_limits;
alter table favorites add constraint favorites_limits
  check (char_length(device_id) between 16 and 64) not valid;
alter table ratings drop constraint if exists ratings_limits;
alter table ratings add constraint ratings_limits
  check (char_length(device_id) between 16 and 64) not valid;
alter table reading_progress drop constraint if exists reading_progress_limits;
alter table reading_progress add constraint reading_progress_limits
  check (char_length(device_id) between 16 and 64
    and progress_percent between 0 and 100
    and scroll_position >= 0) not valid;

create index if not exists episodes_novel_order_idx on episodes (novel_id, "order");
create index if not exists favorites_novel_idx on favorites (novel_id);
create index if not exists ratings_novel_idx on ratings (novel_id);
create index if not exists notifications_recent_idx on notifications (created_at desc);
create index if not exists reading_progress_episode_idx on reading_progress (episode_id);
create index if not exists reading_progress_device_recent_idx on reading_progress (device_id, last_read_at desc);

-- Enable Row Level Security (RLS) on all tables
alter table admins enable row level security;
alter table novels enable row level security;
alter table episodes enable row level security;
alter table readers enable row level security;
alter table favorites enable row level security;
alter table reading_progress enable row level security;
alter table ratings enable row level security;
alter table notifications enable row level security;

-- Keep updated_at current on every row update
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql set search_path = '';

drop trigger if exists set_updated_at on novels;
create trigger set_updated_at before update on novels
  for each row execute function update_updated_at_column();
drop trigger if exists set_updated_at on episodes;
create trigger set_updated_at before update on episodes
  for each row execute function update_updated_at_column();
drop trigger if exists set_updated_at on ratings;
create trigger set_updated_at before update on ratings
  for each row execute function update_updated_at_column();

-- True when the signed-in user is listed in admins. SECURITY DEFINER because no
-- API role may read the admins table itself.
create or replace function is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on admins from anon, authenticated;

-- The reader's device ID, sent by the mobile app as the 'x-device-id' header.
-- Null when missing, which matches no rows.
create or replace function request_device_id()
returns text
language sql stable set search_path = ''
as $$
  select nullif(nullif(current_setting('request.headers', true), '')::json->>'x-device-id', '');
$$;

-- RLS Policies (drop first so this script is re-runnable and old
-- policies cannot linger alongside new ones)

-- Novels: Public can read published novels; admins can do all
drop policy if exists "Public can view published novels" on novels;
create policy "Public can view published novels" on novels
  for select using (status = 'published' or (select is_admin()));

drop policy if exists "Admin can insert novels" on novels;
create policy "Admin can insert novels" on novels
  for insert with check ((select is_admin()));

drop policy if exists "Admin can update novels" on novels;
create policy "Admin can update novels" on novels
  for update using ((select is_admin()));

drop policy if exists "Admin can delete novels" on novels;
create policy "Admin can delete novels" on novels
  for delete using ((select is_admin()));

-- Episodes: Public can read published episodes of published novels.
-- A published episode must never leak while its parent novel is still a draft.
-- Admins can read everything.
drop policy if exists "Public can view published episodes" on episodes;
create policy "Public can view published episodes" on episodes
  for select using (
    (status = 'published'
      and exists (
        select 1 from novels
        where novels.id = episodes.novel_id and novels.status = 'published'
      ))
    or (select is_admin())
  );

drop policy if exists "Admin can insert episodes" on episodes;
create policy "Admin can insert episodes" on episodes
  for insert with check ((select is_admin()));

drop policy if exists "Admin can update episodes" on episodes;
create policy "Admin can update episodes" on episodes
  for update using ((select is_admin()));

drop policy if exists "Admin can delete episodes" on episodes;
create policy "Admin can delete episodes" on episodes
  for delete using ((select is_admin()));

-- Readers / Favorites / Reading Progress / Ratings:
-- Access is scoped to matching custom HTTP header 'x-device-id' (sent by mobile app)
-- or to admins (for dashboard analytics).

-- Rating summary view, so the public can see averages without seeing whose rating
-- is whose. It deliberately runs with its owner's rights (not security_invoker).
create or replace view novel_rating_summaries as
select
  novel_id,
  count(*)::integer as rating_count,
  round(avg(rating)::numeric, 1)::float as avg_rating
from ratings
group by novel_id;
revoke all on novel_rating_summaries from anon, authenticated;
grant select on novel_rating_summaries to anon, authenticated;

-- How many readers each published work has, for "most read" on Home. Only the totals
-- are public, so this also runs with its owner's rights.
create or replace view novel_read_counts as
select
  n.id as novel_id,
  n.format,
  count(distinct p.device_id)::integer as readers
from novels n
join episodes e on e.novel_id = n.id
join reading_progress p on p.episode_id = e.id and p.progress_percent > 0
where n.status = 'published'
group by n.id;
revoke all on novel_read_counts from anon, authenticated;
grant select on novel_read_counts to anon, authenticated;

-- RLS policies checking x-device-id header or admin
drop policy if exists "Anyone can manage reader profile" on readers;
drop policy if exists "Anyone can manage their own reader profile" on readers;
drop policy if exists "Device-scoped reader profile" on readers;
create policy "Device-scoped reader profile" on readers
  for all using (
    device_id = (select request_device_id())
    or (select is_admin())
  )
  with check (
    device_id = (select request_device_id())
    or (select is_admin())
  );

drop policy if exists "Anyone can manage favorites" on favorites;
drop policy if exists "Anyone can manage their own favorites" on favorites;
drop policy if exists "Device-scoped favorites" on favorites;
create policy "Device-scoped favorites" on favorites
  for all using (
    device_id = (select request_device_id())
    or (select is_admin())
  )
  with check (
    device_id = (select request_device_id())
    or (select is_admin())
  );

drop policy if exists "Anyone can manage reading progress" on reading_progress;
drop policy if exists "Anyone can manage their own reading progress" on reading_progress;
drop policy if exists "Device-scoped reading progress" on reading_progress;
create policy "Device-scoped reading progress" on reading_progress
  for all using (
    device_id = (select request_device_id())
    or (select is_admin())
  )
  with check (
    device_id = (select request_device_id())
    or (select is_admin())
  );

drop policy if exists "Anyone can manage ratings" on ratings;
drop policy if exists "Anyone can manage their own ratings" on ratings;
drop policy if exists "Device-scoped ratings" on ratings;
create policy "Device-scoped ratings" on ratings
  for all using (
    device_id = (select request_device_id())
    or (select is_admin())
  )
  with check (
    device_id = (select request_device_id())
    or (select is_admin())
  );

-- Notifications: Public can view those about works that are still published
drop policy if exists "Public can view notifications" on notifications;
create policy "Public can view notifications" on notifications
  for select using (
    related_novel_id is null
    or exists (
      select 1 from novels
      where novels.id = notifications.related_novel_id and novels.status = 'published'
    )
    or (select is_admin())
  );

drop policy if exists "Admin can insert notifications" on notifications;
create policy "Admin can insert notifications" on notifications
  for insert with check ((select is_admin()));

-- Publishing something writes its notification, once: hiding a work and publishing it
-- again does not announce it twice. Only the triggers below can run these.
create or replace function notify_novel_published()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'published'
    and not exists (
      select 1 from public.notifications
      where trigger_type = 'new_novel' and related_novel_id = new.id
    )
  then
    insert into public.notifications (title, message, trigger_type, related_novel_id)
    values (new.title, new.author, 'new_novel', new.id);
  end if;
  return new;
end;
$$;

-- Episodes of a serial only: chapters of a book and short pieces come out as one work
create or replace function notify_episode_published()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  novel_title text;
begin
  if new.status = 'published' then
    select title into novel_title from public.novels
    where id = new.novel_id and status = 'published' and format = 'serial';
    if found and not exists (
      select 1 from public.notifications
      where trigger_type = 'new_episode' and related_episode_id = new.id
    ) then
      insert into public.notifications (title, message, trigger_type, related_novel_id, related_episode_id)
      values (novel_title, new.title, 'new_episode', new.novel_id, new.id);
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function notify_novel_published() from public, anon, authenticated;
revoke execute on function notify_episode_published() from public, anon, authenticated;

drop trigger if exists notify_published_insert on novels;
create trigger notify_published_insert after insert on novels
  for each row execute function notify_novel_published();
drop trigger if exists notify_published_update on novels;
create trigger notify_published_update after update of status on novels
  for each row when (old.status is distinct from new.status) execute function notify_novel_published();
drop trigger if exists notify_published_insert on episodes;
create trigger notify_published_insert after insert on episodes
  for each row execute function notify_episode_published();
drop trigger if exists notify_published_update on episodes;
create trigger notify_published_update after update of status on episodes
  for each row when (old.status is distinct from new.status) execute function notify_episode_published();

-- Storage: novel cover images.
-- The bucket is public so covers render for every reader without signing URLs;
-- only an admin may upload, replace, or delete covers.
-- SVG is left out on purpose: it can carry scripts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('novel-covers', 'novel-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Cover images are publicly readable" on storage.objects;
-- Public buckets serve files by URL without a policy; this one covers listing.
drop policy if exists "Admin can list cover images" on storage.objects;
create policy "Admin can list cover images" on storage.objects
  for select using (bucket_id = 'novel-covers' and (select is_admin()));

drop policy if exists "Authenticated users can upload cover images" on storage.objects;
drop policy if exists "Admin can upload cover images" on storage.objects;
create policy "Admin can upload cover images" on storage.objects
  for insert with check (bucket_id = 'novel-covers' and (select is_admin()));

drop policy if exists "Authenticated users can update cover images" on storage.objects;
drop policy if exists "Admin can update cover images" on storage.objects;
create policy "Admin can update cover images" on storage.objects
  for update using (bucket_id = 'novel-covers' and (select is_admin()));

drop policy if exists "Authenticated users can delete cover images" on storage.objects;
drop policy if exists "Admin can delete cover images" on storage.objects;
create policy "Admin can delete cover images" on storage.objects
  for delete using (bucket_id = 'novel-covers' and (select is_admin()));

-- Admin dashboard figures, computed here because the API returns at most 1,000
-- rows per request, which would silently cap totals counted in the browser.
create or replace function admin_dashboard_stats(tz text default 'UTC')
returns json
language plpgsql stable set search_path = ''
as $$
declare
  today date := (now() at time zone tz)::date;
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  return json_build_object(
    'total_novels', (select count(*) from public.novels),
    'novels_last_30_days', (select count(*) from public.novels where created_at >= now() - interval '30 days'),
    'total_episodes', (select count(*) from public.episodes),
    'episodes_last_7_days', (select count(*) from public.episodes where created_at >= now() - interval '7 days'),
    'total_reads', (select count(*) from public.reading_progress where progress_percent > 0),
    'reads_this_week', (
      select count(*) from public.reading_progress
      where progress_percent > 0 and last_read_at >= now() - interval '7 days'
    ),
    'reads_prior_week', (
      select count(*) from public.reading_progress
      where progress_percent > 0
        and last_read_at >= now() - interval '14 days' and last_read_at < now() - interval '7 days'
    ),
    'avg_rating', (select coalesce(round(avg(rating), 1), 0) from public.ratings),
    'rating_count', (select count(*) from public.ratings),
    'reads_by_day', (
      select json_agg(json_build_object('date', d.day, 'reads', (
        select count(*) from public.reading_progress p
        where p.progress_percent > 0 and (p.last_read_at at time zone tz)::date = d.day
      )) order by d.day)
      from (select today - n as day from generate_series(0, 6) n) d
    ),
    'categories', (
      select coalesce(json_agg(c order by c.value desc, c.name), '[]'::json)
      from (select category as name, count(*) as value from public.novels group by category) c
    ),
    'novels', (
      select coalesce(json_agg(n order by n.reads desc, n.title), '[]'::json)
      from (
        select
          nv.id,
          nv.title,
          (select count(*) from public.reading_progress p join public.episodes e on e.id = p.episode_id
            where e.novel_id = nv.id and p.progress_percent > 0) as reads,
          (select count(distinct p.device_id) from public.reading_progress p join public.episodes e on e.id = p.episode_id
            where e.novel_id = nv.id and p.progress_percent > 0) as readers,
          (select count(*) from public.favorites f where f.novel_id = nv.id) as favorites,
          (select round(avg(r.rating), 1) from public.ratings r where r.novel_id = nv.id) as avg_rating
        from public.novels nv
      ) n
    )
  );
end;
$$;

revoke execute on function admin_dashboard_stats(text) from public, anon;
grant execute on function admin_dashboard_stats(text) to authenticated;
