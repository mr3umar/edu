# Waiting

## General
- What's held up by the backend or by a decision, not by work in the apps. One line each: what's waiting, on whom, and where it's parked in the code. A line goes once it's resolved (its feature's doc then says how it works).
- Things to try on a device are in device-checks.md, not here.

## User Story: Seeing what's held up
Before planning the next piece of work, the team reads this list to see what can't move yet, and who it waits on.

**On the backend**
- **Google and Apple sign-in**: no service yet that takes a Google or Apple sign-in token and returns a session; also needs the client IDs. Core's `signInWithSocial` (`api/auth.ts`) only simulates it (the web's buttons use it); the phone has no buttons yet. Then: the native SDKs, and a new development build.
- **Practice (flashcards and quizzes)**: the API shipped 2026-10-30 (core `api/practice.ts`, practice.md); built on the phone first (2026-10-30); the web to follow, in H. A preparing session is polled with getPractice. **Open: an answered question's `result`**: answerQuizQuestion sends the question with its `solution` but not always its `result`; the app marks the answer itself (`withResult`, practice.md), but the explanation and a short answer's mark need the server's `result` (with `explanation`); once it's always sent, the app's own marking can go. Still missing from the backend: the `due` focus, a home overview (due, resume), and `explain-quiz-question`.
- **Board thumbnails** (asked 2026-10-25): the backend making a picture of each step's board as it saves it, and sending its address with the conversation (`getConversationLite`'s steps). The chat would then show that image for each board instead of the board's own web view (about 235 KB of page each: heavier to open and scroll, and drawn as a black box over the messages at times, as a conversation opens). Until then each chat board is a web view. Making the pictures on the phone (one hidden board page, html-to-image, cached) was considered and set aside for this.
- **Reset-password link in the app**: the email links to the web page. Opening it in the phone app needs the link to be `eduai://reset-password?token=…`, or app links (an associated domain), to decide with the backend (mobile.md).

**On a decision**
- **The companion's name, and the product's brand**: user-facing text says «رفيقك» / "your companion" until then (`lib/companionWords`); the web's sign-in still shows «المعلّم الذكي» / "AI Tutor", the phone's none.
