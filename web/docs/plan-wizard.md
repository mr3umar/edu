# Plan and practice wizards

**Status: built on the web (2026-11-07) and the phone (2026-11-13); the Tasks step on both (2026-11-28).** Mocks: the design canvas, pages "Plan creation" (`PlanScope*`) and "Plan tasks" (`PlanTasks1–4`, generator `design/plan-wizard/tasks.py`).

## General
- **Code**: core `hooks/useScopeSteps.ts` (the scope's steps), `usePlanWizard.ts`, `usePracticeWizard.ts`, `lib/scopeLines.ts` (step titles, the footer line, the scope card's tags), `lib/planWizardWords.ts`, `lib/practiceHere.ts`. Web: `components/h/scope/ScopeSteps.tsx`, `plan/PlanWizard.tsx`, `practice/PracticeWizard.tsx`. Phone: `components/scope/ScopeSteps.tsx`, `app/plan-wizard.tsx`, `app/practice-start.tsx` (tall native sheets).
- **Frame**: Back, "step n of m", the title, ×; a progress bar in groups (a skipped step striped); the footer says what's picked, then Next / Create / Start.
- **Scope steps**: subject → books (several) → one book's sections or a page range (skipped with several books) → topics. Subject and topics hidden for now (2026-11-30, the user; core's `SCOPE_SUBJECT_STEP`, `SCOPE_TOPICS_STEP`, kept for later). Where it's opened settles the first steps: home starts at the subject, a book at its sections, the reader's open section (+ menu) at its topics, a topic or a plan (a fixed scope) goes straight to the options.
- **Tasks step** (the plan wizard, between the scope and Your plan; core `lib/planTasks.ts`, `usePlanWizard`'s `withTasks`; web `plan/PlanTasksStep.tsx`, phone `components/plan/PlanTasksStep.tsx`): what the learner does at each stop. «قراءة ذاتية» / Read on your own (no tasks; the default, on its own; «تقرأ بطريقتك بلا مهام، ورفيقك معك متى احتجته») or one or more tasks: «ادرس مع رفيقك» (Quick / Detailed: key topics and some of the book's exercises, or every topic and all of them), flashcards and a quiz (how many: 5–30 by 5, 10 by default). Picking a task turns Read on your own off; unpicking every task turns it back on; a task's options open under it. The footer says «قراءة ذاتية · بلا مهام» or «3 مهام في كل محطة»; Your plan shows a Tasks card (Edit goes back to Tasks). In every look.
- **The tasks aren't sent yet** (waiting.md): the backend has no field for them; it will make these tasks for every stop of the plan. The new plan page shows a sample plan meanwhile (plan-trail.md).
- **Kids' theme**: its own layout of both wizards (kids-theme.md, The practice and plan wizards).
- **Edit plan** still uses the plan form (the web's `TargetDialog`, the phone's `app/plan-form.tsx`).

## User Story: Make a plan
Home's «خططي» offers the kinds of plan to start (core `lib/planKinds`; 2026-11-30, the user): «أنشئ خطة للاستعداد لاختبار» (a target, what exists), «أنشئ خطة لمتابعة يومية» (a routine with a calendar instead of a trail: not built, «قريباً»), «أنشئ خطة مخصصة». With no plans, as start cards in one row (practice's size); with plans, one grouped list under them. Exam and custom open the plan wizard: the scope, then Tasks (Read on your own, or the tasks to do at each stop), then the plan's name (a suggestion filled in), what it covers (Edit goes back), the tasks (Edit goes back), how long (days, weeks, months), the end date and the pace. Create saves it.

Leaving a wizard with something picked asks first (overlays.md, Form sheets).

## User Story: Start practice
Practise (home, all practice, a subject, a book, a topic card, a plan, an island) opens the practice wizard: a quiz or cards, the scope from where it was opened, then which items and how many; Start opens the session. In the reader, the + menu's Flashcards / Quiz open it with the type picked, on the open section's topics.
