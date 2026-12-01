-- Run once in Supabase (SQL Editor → New query → Run) on a database made from
-- the earlier schema.sql. Keeps all existing data.

-- 1. Books can now be marked Finished.
alter table shelf_books drop constraint if exists shelf_books_status_check;
alter table shelf_books add constraint shelf_books_status_check
  check (status in ('reading', 'tbr', 'finished'));

-- 2. Sent requests and accepted meetups can now be cancelled.
alter table buddy_requests drop constraint if exists buddy_requests_status_check;
alter table buddy_requests add constraint buddy_requests_status_check
  check (status in ('pending', 'accepted', 'declined', 'cancelled'));

-- 3. Profile photo column used by the profile photo feature (does nothing if it already exists).
alter table profiles add column if not exists avatar_uri text;

-- 4. Optional: two finished books for the demo reader, so the new section isn't empty.
insert into shelf_books (user_id, book_key, title, author, first_publish_year, status) values
  ('00000000-0000-0000-0000-000000000001', 'seed:tomorrow', 'Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin', 2022, 'finished'),
  ('00000000-0000-0000-0000-000000000001', 'seed:lessons-chemistry', 'Lessons in Chemistry', 'Bonnie Garmus', 2022, 'finished')
on conflict (user_id, book_key) do nothing;
