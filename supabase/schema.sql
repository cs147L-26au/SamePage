-- SamePage database schema + demo data.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run: it drops and recreates the tables.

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
