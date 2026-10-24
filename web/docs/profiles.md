# Profiles (multi-profiles)

## General
- **User vs profile:** same shape (`UserM`). Only the main user signs in; additional profiles (usually family — never labelled as such) just hold their own data.
- **Profile list:** `UserM.additionalProfileUids` of the signed-in user.
- **Code:** `src/api/profiles.ts` (APIs, cache, `useProfiles`), `src/hooks/useSwitchProfile.ts`, `src/components/ProfileMenu.tsx`, `src/components/ProfileForm.tsx`, `src/pages/Profile*View.tsx`.
- **Active profile:** localStorage `active-profile-uid` (`src/api/rest/token.ts`); `undefined` = main account. Reset on sign-in/out and when the uid is no longer in `additionalProfileUids`.
- **Fields:** `name`, `birthdYear` (YYYY, per `domain.d.ts` — the old `birthdate` doesn't exist), `gender`. `domain.d.ts` types `name` as the gender enum (generator typo); fixed locally via `ProfileInfo`.

## User Story: see profiles and switch
- Home header avatar = active profile's initial (accent = main, neutral = additional). Click → menu.
- Menu lists main account first (name + "Main account" label, no email), then additional profiles (`getUser`, cached; skeleton while loading). Active one has a check.
- Picking another profile (`useSwitchProfile`):
  1. `resetTutor()` — stops the answer, clears board/caption/options/tasks. Runs **before** the switch so the cancel reaches the old conversation.
  2. `switchProfile(uid)` — sets active profile + `resetConversation()` (conversations belong to a profile).
  3. Navigate to `/`; library reloads (`loadBooks` depends on the active uid).
  4. Panel resets: `App.tsx` renders `<Panel key={profileUid ?? 'main'} />`.
- Re-selecting the active profile does nothing.

## User Story: add a profile
- Menu → Add profile → `/profiles/new` (`ProfileCreateView`), shared `ProfileForm` with `requireAll`.
- `createProfile({ userUid: <main uid>, name, birthdYear, gender })` → refetch `getCurrentUser` (new uid list; appended locally if it lags) → switch to the new profile.

## User Story: edit / view a profile
- Menu → Edit profile → `/profile/edit`: edits the **active** profile — `updateMyInfo` for main, `updateUser({ uid, ... })` otherwise. `NoChanges` = success.
- `/profile` shows the active profile; email, verified badge and change password are main-only.
- Menu → Sign out signs out the whole account.

## API calls while a profile is active
- Header `g-profile-uid: <uid>` (`profileHeaders()` in `token.ts`) on JSON calls (`http.ts`, incl. 401 retries), uploads (`uploadHttp.ts`), step audio (`stepAudio.ts`). Not sent for the main account.
- Account-level calls skip it (`asAccount: true`): `getCurrentUser`, `updateMyInfo`, `getUser`, `updateUser`, `createProfile` — else `getCurrentUser` could overwrite the stored main user.
- Socket: no headers, so `socket.ts` sends `profileUid` beside `accessToken`.
- CORS: a cross-origin API must allow `g-profile-uid` in `Access-Control-Allow-Headers`.
