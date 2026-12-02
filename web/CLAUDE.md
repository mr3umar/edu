

# Design Rules:
Follow **docs/design-system.md** (the chosen look, tokens, patterns). Built today with shadcn/ui + Radix + Tailwind on Material 3 principles; the UI system may change later.

**Know the look before you touch it.** Before changing or adding UI in a look (the default H, or a theme such as Sailor), read that look's design system and the mock boards for that screen: docs/design-system.md (H) or docs/kids-theme.md (Sailor), with their tokens. Follow their rules for shape, borders, elevation, colour roles and type. Never carry one look's styling into another (e.g. Sailor's hairlines or shadows into H, or H's 12px text and borders into Sailor) unless asked. Take every value (colour, size, border, shadow) from that look's tokens and its doc's Rules, never from memory, from the other look, or copied from another mock or generator. Sailor's mock boards are generated through `design/sailor-v2/sailor_tokens.py`, whose check refuses values outside Sailor's rules. Where the doc and the boards disagree, ask; don't pick one yourself.

A clean, premium, friendly interface with:

* Rounded corners and subtle elevation
* Generous whitespace
* Clear visual hierarchy
* Minimal, tasteful motion
* Modern typography
* Accessible contrast and touch targets
* Scrollbars sit near their container's edge (a few px in), with a gap between them and the content (padding on the inline-end side, so it follows the scrollbar to the left in RTL); nothing touches the scrollbar, and it never floats in by the content
* No borders or rings when something is tapped, pressed or opened (no outline as a "selected/active" state after a touch); press feedback is a slight scale or tint. Hover rings only under `@media (hover: hover)`, as touch screens keep `:hover` after a tap. No focus rings either, keyboard ones included: keyboard focus (`:focus-visible`) shows as the shared brightness shift in styles.css, never a ring or the browser's outline
* A form in a sheet (anything filled in, then saved or started) asks before it's left with changes: «تجاهل التغييرات؟» (Discard / Keep editing) on a swipe, a tap outside, Back or ✕; untouched, it closes at once. Core's hook gives `dirty` (picks included) and lib/discard the words; the web's `Sheet confirmClose`, the phone's `SheetFrame form` (on an Android phone the app draws the sheet, as the native one can't be held). New form sheets use them
* No accent-coloured (blue) borders or rings on fields being typed in: a focused input shows a neutral cue (its edge a step stronger in the border grey, its fill a touch lighter), never the accent
* Loading indicators (spinners, placeholders) never flicker: don't show one straight away, give the request a moment first (~150–300ms; a quick load goes straight to the content); once shown, keep it up a minimum time (~300ms) even if the request finishes sooner, then fade it out; content arriving after a placeholder fades in once, without its own entrance animation. Use `useLoadingPlaceholder` (packages/core/src/lib)
* Status changes shown by animation (the AI icon's states, connecting/offline) never flicker or rush: don't show a state straight away (a blip shouldn't flash it); once shown, keep it up long enough for its animation to read (at least one cycle); change one face at a time (old out, then new in, never both on top of each other); let a state's own animation (a welcome, a bounce) finish before the next. See docs/theme.md, "Status changes", and docs/design-system.md, "Waiting and status"

The main experience is a **textbook reader + AI companion**, with the textbook as the primary content area and the AI companion panel. In user-facing text it's a companion, never a teacher or tutor (its name is to be decided).
Support **Arabic RTL and English LTR** properly.
The result should feel like a **premium, modern AI learning product**, not a generic Material or component-library demo.

# Shared logic:
* Logic lives once, in `packages/core`: what happens and when (rules, timing, state machines, what's sent and in what order, how data is worked out, wording that must match). The apps (web, mobile) only draw, lay out, animate and navigate, and give core what's truly platform-specific (audio engines, gestures, pickers, dialogs).
* Before writing logic in one app, check whether the other has it. If it does, move it into core and use it from both; never port it by reading the other app's code.
* Logic you touch that exists in both apps moves to core in the same change.
* How: docs/code-sharing.md, "Sharing logic".

# Order of work:
* Every change starts on the web. Once it's tested there, it's rolled out to the mobile app.
* Shared logic still goes into `packages/core` in the web change, so the mobile rollout only draws it.

# Status: not in production yet
* The app isn't in production: no need to support old data or old API shapes. When the backend changes a field, switch to the new one and drop the old (no fallbacks, no optional "legacy" fields).

# API Specs:
* Check ./packages/core/src/domain.d.ts for types and the ./packages/core/src/api folder (the web-only API code is in ./apps/web/src/api). The repo is a monorepo: see docs/code-sharing.md.
* Each payload of api like this:  {"params": {...}}
* Service Def contains error enum codes. if error happend rersponse will be 500 with json object like { "app": "taj-data", "service": "getItem", "warnings": [], "data": {}, "error": { "code": "NotFound", "description": "No data available" }, "instanceId": "edu-ai" }. Read the error codes and handle them properly.


## User Flow:

- Sign in using Google/Apple/Custom Sign-in. 
Api for custom sign-in: api/signIn
After sign-in regardless the method, user object includes verifiedEmail flag, if not verified, call sendEmailOtp, and navigate user to otp form. OTP is 6 digits then call verifyEmailOtp. User included in the response and data should be saved in local storage.

- SignUp: api/signUp, then route use to verify email as in sign-in step. User included in the response and data should be saved in local storage.

- refreshAccessToken: Called when an api responds with unauthorized status. Call this api to optain new access key. or call this whenever the access key reach the exiry time that is identified after sign-in/refresh response.

- sendResetPassword: User can request reset password, email send to him. reset password page should have form to type his new password. then call resetPassword with the token and new password.

- changeMyPassword: User can change his password from his profile.
- updateMyInfo: User can change his info from his profile

# Docs
* Docs live in `./docs`: one file per functionality (e.g. `profiles.md`), indexed in `docs/README.md`. Read the relevant doc before changing a feature.
* Inside each file: a `## General` section (concepts, code locations, non-obvious decisions), then one `## User Story: ...` section per user story.
* When you add or change a feature, update its file (or add one + index entry) in the same change. Record knowledge and decisions, not chat history. Keep it short; no code dumps.
* Keep docs short: a few lines per point (what, where, why). Leave out step-by-step build logs, pixel values, bug-hunt history and restating the code.
* Never drop a decision when shortening: the user's calls, rules, choices made over alternatives, what's planned but not built, and why. Cut wording, not facts.
* Remove what's no longer true (replace it, don't keep both). Keep anything still valid, even if it's old.

# Experiments
* Bug fixes only (not styling or design changes): when a fix is tried and the user rejects or reverts it, add one line for it to a "Tried and rejected" comment beside that code: what was tried, the outcome, the date. Also keep open issues there. Read it before changing that code, and don't retry a rejected idea without asking.

# Checking work
* Don't run the app in a browser (Chromium, Playwright, screenshots) to check a change on your own. Ask first; the user checks the visuals. Type-checks and reading the code are fine.
