# SamePage

Find a reading buddy for the book you're reading. Built with Expo SDK 58, Expo Router,
Supabase and the Open Library API for CS 147L.

## Run it (for graders)

1. Use **Node.js 22.23.3** (see `.nvmrc`) and install dependencies:

   ```sh
   npm ci
   ```

2. Put the `.env` file from our Canvas submission in this folder (next to `package.json`).
   It holds the Supabase URL and anon key. `.env.example` shows the format.

3. Start the app and open it in the SamePage development build (or Expo Go):

   ```sh
   npm run start:dev   # development build
   npm start           # Expo Go
   ```

4. Tap **Sign up** to make an account (any email and a password of 6+ characters), or log in with an
   account we gave you. Every new account starts with a starter shelf and three buddy requests from
   demo readers, so all of our tasks can be tried right away.

Without a `.env`, the app skips sign-in and runs on built-in demo data (nothing is saved between launches).

## Set up the database (team only, once)

1. Create a Supabase project.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and run it. This creates the tables
   and the demo data (Katie H.'s shelf and three incoming buddy requests).
3. Copy `.env.example` to `.env` and fill in the URL and publishable (anon) key from the
   project's **Connect** dialog or **Settings → API Keys**.
4. Sign-in uses Supabase Auth with email + password. Under **Authentication → Sign In / Providers →
   Email**, keep Email enabled and turn **Confirm email** off, so testers can log in right after
   signing up. (With it on, the app tells new users to tap the link in their email first.)
5. Updating a database made from an older `schema.sql`? Run the files in `supabase/migrations/`
   instead, oldest date first; they keep existing data and are safe to run twice.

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
only a proposal: **both readers have to accept it** before it becomes a meetup. If either one
declines, the app skips that reader and looks for the next one. If no one qualifies, the request
waits; the app tries again each time it opens, or when the requester taps **Try Matching Again**.
"Where" is turned into a map point with the free [Open-Meteo geocoding API](https://open-meteo.com/en/docs/geocoding-api)
(cities and neighborhoods, not individual cafés).

Once both have accepted, the two readers can chat in the app. The chat closes, and its messages are
deleted, two hours after the meetup starts. The demo readers (Maria, Jordan, Priya) aren't real
people, so the app accepts matches for them after a few seconds and sends a short automatic chat reply.

## What's where

```text
src/app/                 Screens (Expo Router). (tabs)/ is the bottom navigation bar.
  (tabs)/index.tsx         Home
  (tabs)/profile.tsx       Profile
  (tabs)/availability/     Calendar: weekly free time → saved confirmation
  (tabs)/books/            Your Shelf → To Be Read list, book search
  (tabs)/buddies/          Request a Buddy hub → request form → sent → chat; How SamePage Works
src/components/          Shared UI (buttons, chips, book covers, week table, pickers, sheets)
src/data/                App state (AppDataContext), database calls (repository), time + chat helpers
src/lib/                 Supabase client, Open Library API client, matching, place lookup,
                         profile photo + accessibility helpers
tests/                   Matching and chat-timing checks (npm run test:matching)
src/theme/               Colors, fonts and spacing from our Figma design system
supabase/schema.sql      Tables, policies and demo data
supabase/migrations/     Changes for databases made from an earlier schema.sql
```

## Libraries beyond the starter

- `@supabase/supabase-js`: database
- `expo-image`: cached book covers from Open Library
- `@react-native-community/slider`: meeting distance on Profile
- `expo-haptics`: feedback when picking time blocks
- `expo-image-picker`: take or choose a profile picture
- `expo-file-system`: keep the chosen profile picture in the app's documents folder
- `@expo-google-fonts/inter`, `@expo-google-fonts/instrument-serif`: typography
- `@expo/vector-icons`: icons (Feather set used by our Figma design system)

## Move to your group's development build

**Before shared or EAS builds, the teaching team must configure your group.**
The `com.example.cs147lfinalstarter` identifiers in `app.json` are placeholders
for local native builds. The teaching team will push a commit that replaces both `ios.bundleIdentifier` and
`android.package` with your group's unique identifiers and sets the Expo owner,
EAS project ID (`extra.eas.projectId`), slug, and URL scheme. Do not register the
placeholder identifiers for your group's app.

After that configuration, one build leader installs the development client:

```sh
npx expo install expo-dev-client
```

Commit both `package.json` and `package-lock.json`. Teammates pull those changes
and run `npm ci`. Build and install the matching development app as described
below, then start its server:

```sh
npm run start:dev
```

Scan the QR code to open your installed development app. 

## For build leaders: generate builds

After the teaching team configures your EAS project and you have installed
`expo-dev-client`, sign in with **your own invited Expo account**:

```sh
npx eas-cli@latest login
npx eas-cli@latest whoami
npx eas-cli@latest project:info
```

Confirm that the owner and project are your assigned group. Run only the command
for the platform and kind of build you need:

```sh
# Development app for a physical device; loads code from a development server.
npx eas-cli@latest build --profile development --platform ios
npx eas-cli@latest build --profile development --platform android

# Standalone preview; bundles the current code for independent testing.
npx eas-cli@latest build --profile preview --platform ios
npx eas-cli@latest build --profile preview --platform android
```

Share the resulting installation link. Physical iOS devices must be registered
in the class Apple Developer account's provisioning profile, which the teaching team will contact you about.

**One app identity:** The profiles use the same app identifiers. Installing a
preview replaces the development app on that device. Reinstall the development
app before returning to `npm run start:dev`.

### Development builds for simulators

An iPhone build cannot run in an iOS Simulator. For a simulator development app,
use the separate profile, then install the completed simulator build:

```sh
npx eas-cli@latest build --profile development-simulator --platform ios
npx eas-cli@latest build:run --platform ios
```

Select the simulator build when prompted, then use `npm run start:dev` and press
`i`. For Android, install the development APK on your emulator and press `a`.

Alternatively, with the native development tools installed and your group's
configuration ready, build and install locally:

```sh
npx expo run:ios
npx expo run:android
```

These commands compile native apps. They differ from `npm run ios` and
`npm run android`, which open Expo Go. Rebuild your development app after adding
native libraries or changing native configuration.

## Branding

`assets/icon.png`, `assets/adaptive-icon.png` and `assets/splash-icon.png` hold the SamePage
icon and splash image (cream `#F1E1CF` background, green "SP" monogram). To change them,
edit `expo.name` in `app.json` if needed and replace `assets/icon.png`,
`assets/adaptive-icon.png`, and `assets/splash-icon.png` with your own PNGs. The
included images are all 1024 x 1024; the app icon is opaque and the adaptive/splash
images have transparent backgrounds. Adjust the splash plugin's background color
and image width in `app.json` as needed.

Verify the installed icon and splash screen in a **preview build**. Rebuild after
changing these native assets.

## Checks and credentials

```sh
npm run typecheck
npm run test:matching
npx expo install --check
npx expo-doctor@latest
```

Keep passwords, signing files, and server-side keys out of the repository.

## Reference

- [Expo CLI launch targets](https://docs.expo.dev/more/expo-cli/)
- [Start developing and Expo Go sign-in](https://docs.expo.dev/get-started/start-developing/)
- [SDK 58 release notes and tunnels](https://expo.dev/changelog/sdk-58)
- [Expo Router setup](https://docs.expo.dev/router/installation/)
- [Development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [Build profiles](https://docs.expo.dev/build/eas-json/)
- [iOS Simulator builds](https://docs.expo.dev/build-reference/simulators/)
- [Internal distribution](https://docs.expo.dev/build/internal-distribution/)
- [Splash screen and app icon](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/)
- [Environment variables](https://docs.expo.dev/guides/environment-variables/)
