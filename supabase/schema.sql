-- SamePage database schema + demo data.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run: it drops and recreates the tables.

drop table if exists messages;
drop function if exists buddy_requests_both_accepted() cascade;
drop table if exists buddy_requests;
drop table if exists availability;
drop table if exists shelf_books;
drop table if exists profiles;

create table profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  handle text not null unique,
  -- Profile photo. The app stores a file:// URI from the reader's own device,
  -- so the picture lives on that device; nothing is uploaded.
  avatar_uri text,
  meet_preference text not null default 'either'
    check (meet_preference in ('in_person', 'virtual', 'either')),
  neighborhood text default '',
  radius_miles int default 10,
  places text[] default '{}',
  updated_at timestamptz default now()
);

create table shelf_books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  book_key text not null,            -- Open Library work key, e.g. /works/OL82563W
  title text not null,
  author text,
  cover_id int,                      -- Open Library cover id (filled in by the app)
  first_publish_year int,
  rating numeric,
  status text not null check (status in ('reading', 'tbr', 'finished')),
  added_at timestamptz default clock_timestamp(),  -- clock_timestamp keeps insert order
  unique (user_id, book_key)
);

create table availability (
  user_id uuid not null references profiles(id) on delete cascade,
  week_start date not null,          -- Monday of the week
  time_zone text not null,
  block_minutes int not null default 30 check (block_minutes in (30, 60)),
  slots jsonb not null default '{}'::jsonb,  -- { "0": [0,1,2], ... } day → half-hour slots from 7:00 AM
  updated_at timestamptz default now(),
  primary key (user_id, week_start)
);

create table buddy_requests (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references profiles(id) on delete cascade,
  to_user uuid references profiles(id) on delete cascade,  -- null = open request waiting for a match
  book_key text,
  book_title text not null,
  cover_id int,
  proposed_at timestamptz,
  meet_preference text check (meet_preference in ('in_person', 'virtual', 'either')),
  location text,
  availability_summary text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz default now()
);

-- Row Level Security.
-- The app has no sign-in yet, so these policies let the public anon key read
-- and write everything. That's fine for a class demo with fake data, but
-- replace them with auth.uid()-based policies before storing real user data.
alter table profiles enable row level security;
alter table shelf_books enable row level security;
alter table availability enable row level security;
alter table buddy_requests enable row level security;

create policy "demo full access" on profiles for all using (true) with check (true);
create policy "demo full access" on shelf_books for all using (true) with check (true);
create policy "demo full access" on availability for all using (true) with check (true);
create policy "demo full access" on buddy_requests for all using (true) with check (true);

-- Newer Supabase projects don't let the app's key reach new tables until
-- they're granted explicitly (otherwise: "permission denied for table ...").
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete
  on table public.profiles, public.shelf_books, public.availability, public.buddy_requests
  to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Demo data (matches src/data/seed.ts)
-- ---------------------------------------------------------------------------

insert into profiles (id, name, handle, meet_preference, neighborhood, radius_miles, places) values
  ('00000000-0000-0000-0000-000000000001', 'Katie H.', 'katie_heff', 'in_person', 'Palo Alto', 10, '{Cafes}'),
  ('00000000-0000-0000-0000-000000000002', 'Maria', 'maria_reads', 'in_person', 'Stanford', 5, '{Cafes}'),
  ('00000000-0000-0000-0000-000000000003', 'Jordan', 'jordan_j', 'virtual', '', 10, '{}'),
  ('00000000-0000-0000-0000-000000000004', 'Priya', 'priya_p', 'either', 'Stanford', 8, '{Libraries}');

insert into shelf_books (user_id, book_key, title, author, first_publish_year, status) values
  ('00000000-0000-0000-0000-000000000001', 'seed:midnight-library', 'The Midnight Library', 'Matt Haig', 2020, 'reading'),
  ('00000000-0000-0000-0000-000000000001', 'seed:east-of-eden', 'East of Eden', 'John Steinbeck', 1952, 'reading'),
  ('00000000-0000-0000-0000-000000000001', 'seed:correspondent', 'The Correspondent', 'Virginia Evans', 2025, 'reading'),
  ('00000000-0000-0000-0000-000000000001', 'seed:my-friends', 'My Friends', 'Fredrik Backman', 2025, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:deacon-king-kong', 'Deacon King Kong', 'James McBride', 2020, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:anxious-people', 'Anxious People', 'Fredrik Backman', 2019, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:writers-lovers', 'Writers & Lovers', 'Lily King', 2020, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:cursed-child', 'Harry Potter and the Cursed Child', 'J. K. Rowling', 2016, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:into-the-blue', 'Into the Blue', 'Emma Brodie', null, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:heart-the-lover', 'Heart the Lover', 'Lily King', 2025, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:these-hills', 'How Much of These Hills Is Gold', 'C Pam Zhang', 2020, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:lost-hours', 'The Book of Lost Hours', 'Hayley Gelfuso', 2025, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:fruit-fly', 'Fruit Fly', 'Josh Silver', null, 'tbr'),
  ('00000000-0000-0000-0000-000000000001', 'seed:tomorrow', 'Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin', 2022, 'finished'),
  ('00000000-0000-0000-0000-000000000001', 'seed:lessons-chemistry', 'Lessons in Chemistry', 'Bonnie Garmus', 2022, 'finished'),
  -- Other readers' shelves (used for "Read by Most Reading Buddies")
  ('00000000-0000-0000-0000-000000000002', 'seed:fruit-fly', 'Fruit Fly', 'Josh Silver', null, 'reading'),
  ('00000000-0000-0000-0000-000000000002', 'seed:anxious-people', 'Anxious People', 'Fredrik Backman', 2019, 'tbr'),
  ('00000000-0000-0000-0000-000000000002', 'seed:my-friends', 'My Friends', 'Fredrik Backman', 2025, 'tbr'),
  ('00000000-0000-0000-0000-000000000003', 'seed:midnight-library', 'The Midnight Library', 'Matt Haig', 2020, 'reading'),
  ('00000000-0000-0000-0000-000000000003', 'seed:anxious-people', 'Anxious People', 'Fredrik Backman', 2019, 'tbr'),
  ('00000000-0000-0000-0000-000000000003', 'seed:cursed-child', 'Harry Potter and the Cursed Child', 'J. K. Rowling', 2016, 'tbr'),
  ('00000000-0000-0000-0000-000000000004', 'seed:anxious-people', 'Anxious People', 'Fredrik Backman', 2019, 'reading'),
  ('00000000-0000-0000-0000-000000000004', 'seed:writers-lovers', 'Writers & Lovers', 'Lily King', 2020, 'tbr'),
  ('00000000-0000-0000-0000-000000000004', 'seed:east-of-eden', 'East of Eden', 'John Steinbeck', 1952, 'tbr');

-- Request times are in Pacific time so they read naturally on campus (e.g. 4 PM).
insert into buddy_requests (from_user, to_user, book_key, book_title, proposed_at, meet_preference, location) values
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'seed:fruit-fly', 'Fruit Fly',
     (date_trunc('day', now() at time zone 'America/Los_Angeles') + interval '2 days 16 hours') at time zone 'America/Los_Angeles',
     'in_person', 'Coupa Cafe, Stanford, CA'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'seed:midnight-library', 'The Midnight Library',
     (date_trunc('day', now() at time zone 'America/Los_Angeles') + interval '3 days 19 hours') at time zone 'America/Los_Angeles',
     'virtual', 'Video call'),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'seed:anxious-people', 'Anxious People',
     (date_trunc('day', now() at time zone 'America/Los_Angeles') + interval '5 days 10 hours') at time zone 'America/Los_Angeles',
     'in_person', 'Green Library, Stanford, CA');

-- ---------------------------------------------------------------------------
-- Matching and chat (same as supabase/migrations/2026-12-02-matching-and-chat.sql)
-- ---------------------------------------------------------------------------
-- 1. Map location of each reader's "Where" (filled in by the app), used by matching
--    to check that two readers are in the same region.
alter table profiles add column if not exists lat double precision;
alter table profiles add column if not exists lng double precision;

-- 2. Why the matching algorithm paired two readers (shown on the match details).
alter table buddy_requests add column if not exists match_reason text;

-- 3. Both readers accept a match before it becomes a meetup.
--    from_accepted = the sender's answer, to_accepted = the matched reader's answer,
--    skip_users = readers who said no to this request (matching skips them).
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'buddy_requests'
                   and column_name = 'from_accepted') then
    alter table buddy_requests add column from_accepted boolean not null default false;
    -- Requests from before this change were sent straight to a reader,
    -- so their senders already said yes.
    update buddy_requests set from_accepted = true where to_user is not null;
  end if;
end $$;
alter table buddy_requests add column if not exists to_accepted boolean not null default false;
alter table buddy_requests add column if not exists skip_users uuid[] not null default '{}';

-- Once both have said yes, the match becomes a meetup (this also covers both
-- readers tapping Accept at the same moment).
create or replace function buddy_requests_both_accepted() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'pending' and new.to_user is not null and new.from_accepted and new.to_accepted then
    new.status := 'accepted';
  end if;
  return new;
end;
$$;
drop trigger if exists both_accepted on buddy_requests;
create trigger both_accepted before insert or update on buddy_requests
  for each row execute function buddy_requests_both_accepted();

-- 4. Chat messages between matched readers. The app hides a chat, and deletes its
--    messages, 2 hours after the meetup time.
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references buddy_requests(id) on delete cascade,
  sender uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists messages_request_idx on messages (request_id, created_at);
alter table messages enable row level security;
drop policy if exists "demo full access" on messages;
create policy "demo full access" on messages for all using (true) with check (true);
grant select, insert, update, delete on table public.messages to anon, authenticated;

-- 5. Demo readers: where they are, when they're free, and more books on their
--    shelves, so the matching algorithm has someone to match with.
update profiles set neighborhood = 'Stanford', lat = 37.4275, lng = -122.1697
  where id = '00000000-0000-0000-0000-000000000002';                       -- Maria
update profiles set neighborhood = 'Palo Alto', lat = 37.4419, lng = -122.1430
  where id = '00000000-0000-0000-0000-000000000003';                       -- Jordan
update profiles set neighborhood = 'Stanford', lat = 37.4275, lng = -122.1697
  where id = '00000000-0000-0000-0000-000000000004';                       -- Priya

-- Slots are half hours from 7:00 AM (0) to 9:30 PM (29); days are 0 = Monday ... 6 = Sunday.
-- Matching only uses each reader's Calendar for THIS week. The demo readers are the exception
-- (the app reuses their saved week), so these keep working week after week.
insert into availability (user_id, week_start, time_zone, block_minutes, slots) values
  ('00000000-0000-0000-0000-000000000002', date_trunc('week', now())::date, 'America/Los_Angeles', 30,
   '{"0":[20,21,22,23,24,25,26,27],"1":[20,21,22,23,24,25,26,27],"2":[20,21,22,23,24,25,26,27],"3":[20,21,22,23,24,25,26,27],"4":[20,21,22,23,24,25,26,27],"5":[6,7,8,9,10,11,12,13,14,15,16,17],"6":[6,7,8,9,10,11,12,13,14,15,16,17]}'),
  ('00000000-0000-0000-0000-000000000003', date_trunc('week', now())::date, 'America/Los_Angeles', 30,
   '{"0":[24,25,26,27,28,29],"1":[24,25,26,27,28,29],"2":[24,25,26,27,28,29],"3":[24,25,26,27,28,29],"4":[24,25,26,27,28,29],"5":[14,15,16,17,18,19,24,25,26,27],"6":[14,15,16,17,18,19]}'),
  ('00000000-0000-0000-0000-000000000004', date_trunc('week', now())::date, 'America/Los_Angeles', 30,
   '{"0":[4,5,6,7,8,9],"1":[16,17,18,19,20,21],"2":[4,5,6,7,8,9],"3":[16,17,18,19,20,21],"4":[4,5,6,7,8,9],"5":[4,5,6,7,8,9]}')
on conflict (user_id, week_start) do update set slots = excluded.slots, time_zone = excluded.time_zone;

insert into shelf_books (user_id, book_key, title, author, first_publish_year, status) values
  ('00000000-0000-0000-0000-000000000002', 'seed:correspondent', 'The Correspondent', 'Virginia Evans', 2025, 'tbr'),
  ('00000000-0000-0000-0000-000000000002', 'seed:lost-hours', 'The Book of Lost Hours', 'Hayley Gelfuso', 2025, 'tbr'),
  ('00000000-0000-0000-0000-000000000002', 'seed:heart-the-lover', 'Heart the Lover', 'Lily King', 2025, 'reading'),
  ('00000000-0000-0000-0000-000000000002', 'seed:tomorrow', 'Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin', 2022, 'finished'),
  ('00000000-0000-0000-0000-000000000003', 'seed:deacon-king-kong', 'Deacon King Kong', 'James McBride', 2020, 'tbr'),
  ('00000000-0000-0000-0000-000000000003', 'seed:these-hills', 'How Much of These Hills Is Gold', 'C Pam Zhang', 2020, 'tbr'),
  ('00000000-0000-0000-0000-000000000003', 'seed:into-the-blue', 'Into the Blue', 'Emma Brodie', null, 'reading'),
  ('00000000-0000-0000-0000-000000000003', 'seed:fruit-fly', 'Fruit Fly', 'Josh Silver', null, 'tbr'),
  ('00000000-0000-0000-0000-000000000004', 'seed:midnight-library', 'The Midnight Library', 'Matt Haig', 2020, 'tbr'),
  ('00000000-0000-0000-0000-000000000004', 'seed:lessons-chemistry', 'Lessons in Chemistry', 'Bonnie Garmus', 2022, 'finished'),
  ('00000000-0000-0000-0000-000000000004', 'seed:correspondent', 'The Correspondent', 'Virginia Evans', 2025, 'reading'),
  ('00000000-0000-0000-0000-000000000004', 'seed:my-friends', 'My Friends', 'Fredrik Backman', 2025, 'tbr')
on conflict (user_id, book_key) do nothing;

-- Katie H. (demo account) lives in Palo Alto too.
update profiles set lat = 37.4419, lng = -122.1430
  where id = '00000000-0000-0000-0000-000000000001';
