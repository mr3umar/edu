// SHIPPED 2026-11-07 (title on the target, createTarget and updateTarget;
// clearing it fixed on the backend). The web uses it. Nothing open.
//
// Proposal: a plan's own title, chosen when it's made and changed later
// (docs/plan-wizard.md). Today a plan is named by its book (several books:
// the first's and "+n"; core's planTitle). With a title the learner gives
// it (or keeps the one suggested), that title heads its card, its sheet and
// the practice sessions on it; none: the app names it as today.
// Same payload pattern as every API: { "params": { ... } }.

// --- TargetE.data (changed): one more field --------------------------------------
type TargetTitle = {
    /**
     * The learner's name for the plan, trimmed, 1–60 characters. Omitted or
     * null: none (the app names it by its books).
     */
    title?: string | null;
};

// --- createTarget (changed) --------------------------------------------------------
// Params gain `title?: string` (as above). The wizard sends the one shown on
// its last step: suggested (the book's title, or the subject's name for
// several books), or as the learner changed it.
type CreateTargetTitle = {
    Params: {
        title?: string;
    };
    /** InvalidTitle: empty after trimming, or longer than 60. */
    ErrorCodes: 'InvalidTitle';
};

// --- updateTarget (changed) ----------------------------------------------------------
// Params gain `title?: string | null` (null clears it: named by its books
// again), and `scope` becomes optional: renaming a plan sends its uid and
// title only (today every update must send the whole scope).
type UpdateTargetTitle = {
    Params: {
        uid: string;
        title?: string | null;
        /** Optional now; sent when the pages or sections change. */
        scope?: unknown;
    };
    ErrorCodes: 'NoChanges' | 'InvalidTitle';
};

// --- listTargets / getTarget ----------------------------------------------------------
// TargetM carries `title` when it has one.

export type { TargetTitle, CreateTargetTitle, UpdateTargetTitle };
