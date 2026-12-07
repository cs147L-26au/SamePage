# SamePage

Find a reading buddy for the book you're reading. SamePage matches you with a reader who has the
same book, is free at the same time, and lives nearby, so you can read together in person or over
video. Built for CS 147L with Expo SDK 58, Expo Router, Supabase and the Open Library API.

## Run it (for graders)

**You need:** Node.js **22.23.3** (see `.nvmrc`), a phone with **Expo Go** (or the SamePage
development build) on the same Wi-Fi as your computer, and the `.env` file from our Canvas submission.

1. Clone the repo and install dependencies:

   ```sh
   git clone https://github.com/cs147L-26au/SamePage.git
   cd SamePage
   npm ci
   ```

2. Put the `.env` file in this folder, next to `package.json`. It holds the Supabase URL and the
   public (publishable) key. If it was uploaded as `env.txt`, rename it to `.env`.
   `.env.example` shows the format.

3. Start the app:

   ```sh
   npm start              # Expo Go
   npm run start:dev      # SamePage development build
   npm run start:tunnel   # Expo Go, if your phone can't reach your computer on the network
   ```

4. Scan the QR code with the phone's camera (iPhone) or from inside Expo Go (Android).
   SamePage opens on the sign-in screen.

5. Tap **Sign up** and enter a name, a username, any email address and a password of at least
   6 characters. No confirmation email is needed.

Every new account starts with 3 books in Currently Reading, 10 in To Be Read, 2 in Finished, and
3 buddy requests from our demo readers, so every task can be tried right away.

Without a `.env`, the app skips sign-in and runs on built-in demo data as the demo reader
"Katie H." Matching and chat still work, but nothing is saved between launches.

## Try it (about 5 minutes)

**Task 1 (simple): add a book.** Open the **Shelf** tab and tap the gray **+** at the end of the
To Be Read row. Search for a book and tap **Add to To Be Read**. It appears at the front of the row.
Tap any book for its summary and to move it to another section; tap the **›** next to a section
name to see all of its books.

**Task 2 (moderate): set your free time.** Open the **Calendar** tab, pick a day, tap the blocks
when you're free (30-minute or 1-hour blocks), and tap **Confirm**. A confirmation page reads your
times back.

**Task 3 (complex): request a buddy and get matched with our demo reader Maria.**

1. **Profile:** set **Where** to `Palo Alto` and tap **Save Changes**.
2. **Calendar:** on a day later this week, mark a time at least an hour from now when Maria is
   free (weekdays 5:00–9:00 PM, weekends 10:00 AM–4:00 PM). Tap **Confirm**.
3. **Buddies:** tap **Request a Buddy**, choose *The Book of Lost Hours* (only Maria has it),
   choose **Virtual**, and tap **Request a Buddy**.
4. "We found a match!" shows Maria and the time, with a **Why you matched** explanation in the
   match details. After about 3 seconds she accepts. Tap **Accept**, then **Message Maria**; she
   replies automatically. Tapping **Decline** instead looks for the next reader.

**Matching only uses the current week (Monday to Sunday), so late on a Sunday there may be no time
left to match. If that happens, try it on another day.**

**Also try:**

- **Answer a request:** on the **Buddies** tab, tap **Accept** on one of the 3 starter requests.
  The demo reader already said yes, so it becomes a meetup under Reading Buddies and on Home.
- **Two real accounts:** make two accounts (log out from Profile to switch). In both, mark the
  same weekday time when no demo reader is free, such as 1:00–2:00 PM, **before** the first
  account sends a request. Then request any starter book with **Virtual**. The second account sees
  the match under Requests; once both accept, they can chat.
- **Failure handling:** turn on airplane mode and add or move a book. The change shows right away,
  then is undone with a message explaining that it wasn't saved.

## How matching works

When someone sends a buddy request, the app looks for another reader who meets all three rules
(`src/lib/matching.ts`):

1. **Same book:** the book is on their shelf (To Be Read, Currently Reading or Finished).
2. **Same free time:** both readers marked the same half-hour free on **this week's** Calendar,
   at least one hour from now. (Readers who haven't filled in this week aren't matched; the demo
   readers' saved week is reused so the demo keeps working.)
3. **Same region:** they are within the requester's meeting distance from Profile, measured
   between the two "Where" places. Virtual requests skip this rule.

If several readers qualify, the earliest shared time wins, then the closest reader. The match is
only a proposal: **both readers have to accept it** before it becomes a meetup (a database trigger
flips it once both have said yes). If either one declines, the app skips that reader and looks for
the next one. If no one qualifies, the request waits; the app tries again each time it opens, or
when the requester taps **Try Matching Again**. "Where" is turned into a map point with the free
[Open-Meteo geocoding API](https://open-meteo.com/en/docs/geocoding-api) (cities and neighborhoods,
not individual cafés).

Once both have accepted, the two readers can chat in the app. The chat closes, and its messages are
deleted, two hours after the meetup starts. The demo readers (Maria, Jordan, Priya) aren't real
people, so the app accepts matches for them after a few seconds and sends a short automatic chat
reply.

## Known limitations

- Maria, Jordan and Priya are simulated readers (Wizard of Oz): their shelves, free times,
  automatic accepts and chat replies are built in.
- No push notifications. While waiting for a buddy to accept, the app checks every 10 seconds;
  other changes show when you open the Buddies tab or reload.
- No video call link for virtual meetups, no "add to calendar", and no password reset.
- Profile photos stay on the phone that added them, so other readers don't see them.
- The database's rules let anyone with the app's key read and change the demo data. Please use
  demo information only.

## What's where

```text
src/app/                 Screens (Expo Router). (tabs)/ is the bottom navigation bar.
  (tabs)/index.tsx         Home
  (tabs)/profile.tsx       Profile
  (tabs)/availability/     Calendar: weekly free time → saved confirmation
  (tabs)/books/            Your Shelf → each section's full list, book search
  (tabs)/buddies/          Request a Buddy hub → request form → sent → chat; How SamePage Works
src/components/          Shared UI (buttons, chips, book covers, week table, pickers, sheets)
src/data/                App state (AppDataContext), database calls (repository), time + chat helpers
src/lib/                 Supabase client, Open Library API client, matching, place lookup,
                         profile photo + accessibility helpers
src/theme/               Colors, fonts and spacing from our Figma design system
tests/                   Matching and chat-timing checks (npm run test:matching)
supabase/schema.sql      Tables, policies and demo data
supabase/migrations/     Changes for databases made from an earlier schema.sql
```

## Checks

```sh
npm run typecheck
npm run test:matching
npx expo install --check
npx expo-doctor@latest
```

## Libraries beyond the starter

- `@supabase/supabase-js`: database and sign-in
- `expo-image`: cached book covers from Open Library
- `@react-native-community/slider`: meeting distance on Profile
- `expo-haptics`: feedback when picking time blocks
- `expo-image-picker`: take or choose a profile picture
- `expo-file-system`: keep the profile picture and login session on the phone
- `@expo-google-fonts/inter`, `@expo-google-fonts/instrument-serif`: typography
- `@expo/vector-icons`: icons (Feather set used by our Figma design system)

## For our team

### Set up the database (once)

1. Create a Supabase project.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and run it. This creates the tables
   and the demo data.
3. Copy `.env.example` to `.env` and fill in the URL and publishable (anon) key from the
   project's **Connect** dialog or **Settings → API Keys**.
4. Under **Authentication → Sign In / Providers → Email**, keep Email enabled and turn
   **Confirm email** off, so testers can log in right after signing up.
5. Updating a database made from an older `schema.sql`? Run the files in `supabase/migrations/`
   instead, oldest date first; they keep existing data and are safe to run twice.

### Builds (build leader)

Sign in with your own invited Expo account and confirm the project:

```sh
npx eas-cli@latest login
npx eas-cli@latest project:info
```

EAS builds don't see `.env`, so push its values to EAS once (or add them under **Environment
variables** on expo.dev):

```sh
npx eas-cli@latest env:push preview --path .env
npx eas-cli@latest env:push production --path .env
```

Then build what you need:

```sh
# Development app for a physical device; loads code from a development server.
npx eas-cli@latest build --profile development --platform ios
npx eas-cli@latest build --profile development --platform android

# Standalone preview; bundles the current code for independent testing.
npx eas-cli@latest build --profile preview --platform ios
npx eas-cli@latest build --profile preview --platform android
```

Installing a preview replaces the development app on that device (they share one app identity).
Reinstall the development app before returning to `npm run start:dev`. Rebuild after adding native
libraries or changing native configuration, including the icon and splash screen.

### Branding

`assets/icon.png`, `assets/adaptive-icon.png` and `assets/splash-icon.png` hold the SamePage logo
(an open book with green and brown bookmark ribbons) on a cream `#F1E1CF` background. All are
1024 × 1024; the app icon is opaque and the adaptive/splash images have transparent backgrounds.
The splash background color and image width are set in `app.json`. Check the icon and splash
screen in a preview build.

Keep passwords, signing files, and server-side keys out of the repository.

## Reference

- [Expo CLI launch targets](https://docs.expo.dev/more/expo-cli/)
- [Start developing and Expo Go sign-in](https://docs.expo.dev/get-started/start-developing/)
- [SDK 58 release notes and tunnels](https://expo.dev/changelog/sdk-58)
- [Expo Router setup](https://docs.expo.dev/router/installation/)
- [Development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [Build profiles](https://docs.expo.dev/build/eas-json/)
- [Internal distribution](https://docs.expo.dev/build/internal-distribution/)
- [Splash screen and app icon](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/)
- [Environment variables](https://docs.expo.dev/guides/environment-variables/)
