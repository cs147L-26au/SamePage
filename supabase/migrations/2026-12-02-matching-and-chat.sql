-- Run once in Supabase (SQL Editor → New query → Run). Keeps all existing data.
-- Safe to run more than once.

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
