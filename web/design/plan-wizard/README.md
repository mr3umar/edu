# Plan creation wizard (mocks)

Design-canvas artboards for the plan scope wizard: subject → books (one or many) → sections or pages → topics → the plan's options; also starting from a book (at sections/pages) and from a topic (at the options). Published 2026-11-07 as its own page: https://claude.ai/artifact/VbyBuqn2ZMTUMKzVjPWXN8. On the design canvas (claude.ai/artifact/JFLPhnzasWqgXp7DBXshwj), page "Plan creation" (2026-11-07).

Regenerate: `python3 wizard.py <out-dir>` (uses `gen.py`).

Tasks step (2026-11-28, mock): `python3 tasks.py <out-dir>` writes PlanTasks1Free, PlanTasks2Picked, PlanTasks3Plan, PlanTasks4PlanFree and PlanTasksNotes, for a new canvas page "Plan tasks". The Tasks step comes before the plan step (now 6 steps).
