# Plan trail (mocks)

The plan page as a sea trail (docs/plan-trail.md). Boards on the design canvas (claude.ai/artifact/JFLPhnzasWqgXp7DBXshwj), page "H – chosen", row "Web · plan trail": `PlanTrailSimple` and `PlanIslandSheet` (light), `PlanTrailSimpleDark` and `PlanIslandSheetDark` (dark, 2026-11-07).

Regenerate all four: `python3 gen/dark.py <out-dir>` (runs `gen/simple.py`, which runs `gen/plan.py` and `gen/gen.py`). `boards/` holds the last generated copies.
