# Profiles (multi-profiles)

## General
- **User vs profile:** same shape (`UserM`). Only the main user signs in; additional profiles (usually family — never labelled as such) just hold their own data.
- **Profile list:** `UserM.additionalProfileUids` of the signed-in user.
- **Code:** shared in core (both apps): `api/profiles.ts` (APIs, cache, `useProfiles`), `lib/profileWords.ts` (every word), `hooks/useProfileForm.ts` (the fields and their checks), `hooks/useEditProfile.ts` (loading and saving the active profile), `hooks/useChangePassword.ts`, `lib/appThemeChoice.ts` (the theme chosen, saved under `app-theme`). The web: `hooks/useSwitchProfile.ts`, `components/ProfileMenu.tsx`, `components/ProfileForm.tsx`, `pages/Profile*View.tsx`, `pages/ChangePasswordView.tsx`, `lib/appTheme.ts` (applies it to `<html>`). The phone (mobile.md, Account): `app/account.tsx` (the web's menu and profile page in one sheet), `app/profile-edit.tsx`, `app/profile-new.tsx`, `app/change-password.tsx`, `components/ProfileFields.tsx`, `components/ProfileAvatar.tsx`, `hooks/useSwitchProfile.ts`, `lib/appTheme.ts` (applies it through `Appearance` and Uniwind).
- **Active profile:** localStorage `active-profile-uid` (`packages/core/src/api/rest/token.ts`); `undefined` = main account. Reset on sign-in/out and when the uid is no longer in `additionalProfileUids`.
- **Fields:** `name`, `birthdYear` (YYYY, per `domain.d.ts` — the old `birthdate` doesn't exist), `gender`. `domain.d.ts` types `name` as the gender enum (generator typo); fixed locally via `ProfileInfo`.

- **The look per profile**: the account sheet's «النمط» (القياسي / البحّار), after المظهر, is per profile (kids-theme.md); session-only until the backend keeps it (waiting.md).

## User Story: see profiles and switch
(Since 2026-10-30 the web's profile menu and profile page are one account sheet, as the phone's: profiles.md. What follows describes what it holds and does.)

- Home header avatar = active profile's initial (accent = main, neutral = additional). Click → menu.
- Menu lists main account first (name + "Main account" label, no email), then additional profiles (`getUser`, cached; skeleton while loading). Active one has a check.
- Picking another profile (`useSwitchProfile`):
  1. `resetTutor()` — stops the answer, clears board/caption/options/tasks. Runs **before** the switch so the cancel reaches the old conversation.
  2. `switchProfile(uid)` — sets active profile + `resetConversation()` (conversations belong to a profile).
  3. Navigate to `/`; library reloads (`loadBooks` depends on the active uid).
  4. Panel resets: `App.tsx` renders `<Panel key={profileUid ?? 'main'} />` (the phone's root layout keys `CompanionPanel` the same; its provider's `resetTutor` is step 1).
- Re-selecting the active profile does nothing.

## User Story: add a profile
- Menu → Add profile → `/profiles/new` (`ProfileCreateView`), shared `ProfileForm` with `requireAll`.
- `createProfile({ userUid: <main uid>, name, birthdYear, gender })` → refetch `getCurrentUser` (new uid list; appended locally if it lags) → switch to the new profile.

## User Story: edit / view a profile
- Menu → Edit profile → `/profile/edit`: edits the **active** profile — `updateMyInfo` for main, `updateUser({ uid, ... })` otherwise. `NoChanges` = success.
- `/profile` shows the active profile; email, verified badge and change password are main-only.
- Menu → Sign out signs out the whole account.

## User Story: See my energy balance
In the account sheet (the phone, 2026-10-30), the options list starts with «رصيد الطاقة» (before Edit profile and Change password, in the same row style): a battery icon and the name, nothing more there (the numbers are the sheet's). A tap opens its own sheet: «رصيد الطاقة», this week's left large ("58% متبقٍّ"), its bar, and "You've used 42% of this week's energy" (or "running low"). It loads as it opens (a placeholder only after a moment, no flicker; it changes with every use); an error shows with Try again. More details will go in the sheet later.
- `getUserBalance({ userUid })` → `{ weeklyUsagePercent }` (core `api/balance.ts`, `useUserBalance`; words, what's left and the low mark in `lib/balanceWords.ts`). **One balance shared** by the account and all its profiles (decided 2026-10-30): asked for the main account's uid; the row shows for every profile. The bar is orange at 20% or less left. The word: **رصيد الطاقة** (Energy balance; decided 2026-10-30). Phone: `app/balance.tsx` (the sheet), `components/Balance.tsx` (`BalanceView`). The web (2026-10-30): the same, the account sheet's first option row opening `components/h/account/BalanceSheet.tsx` (an H sheet) in its place.

## API calls while a profile is active
- Header `g-profile-uid: <uid>` (`profileHeaders()` in `token.ts`) on JSON calls (`http.ts`, incl. 401 retries), uploads (`uploadHttp.ts`), step audio (`stepAudio.ts`). Not sent for the main account.
- Account-level calls skip it (`asAccount: true`): `getCurrentUser`, `updateMyInfo`, `getUser`, `updateUser`, `createProfile` — else `getCurrentUser` could overwrite the stored main user.
- Socket: no headers, so `socket.ts` sends `profileUid` beside `accessToken`.
- CORS: a cross-origin API must allow `g-profile-uid` in `Access-Control-Allow-Headers`.
