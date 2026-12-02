// SHIPPED 2026-11-07: GetTarget { uid, timeZone, include?: ('progress' |
// 'milestones')[] } → { item, books?, targetProgress?, milestones?:
// TargetMilestone[] }, the milestone exactly as below. Nothing open (no live
// update: the plan page asks getTarget again when it opens or comes back into
// view). Not used yet: the plan trail page waits for the go after the dark mock.
//
// Proposal: a plan's milestones, the islands of its trail (docs/plan-trail.md).
// The backend works them out from the plan's scope and keeps their progress;
// the app only draws them in the order given (top to bottom). Any order to
// take them in: none is locked, none is "current".
// Same payload pattern as every API: { "params": { ... } }.

type LearningLevel = 'low' | 'medium' | 'high';

// --- One milestone -------------------------------------------------------------------
type TargetMilestone = {
    /** Stable within its plan (the app keys islands by it, and opens one by it). */
    id: string;
    /**
     * What it stands for. The backend decides:
     * - 'section': a top-level section of one of the plan's books (the usual case);
     * - 'topic': a topic, when the plan covers two sections or fewer, or less
     *   than one section (a page range inside a section), so the trail still
     *   has a few islands.
     */
    kind: 'section' | 'topic';
    /** Its name as the learner reads it: the section's title, or the topic's (in the app's language when translated). */
    title: string;
    bookUid: string;
    /** kind 'section': the section's `index`. kind 'topic': the section it sits in, when known (the app names sections in pills on the sea). */
    sectionIndex?: number;
    /** kind 'topic': the topic. */
    topicUid?: string;
    /** kind 'section' only: its pages in the plan, 0-based positions, inclusive (Read the section opens here). A topic island has none (its sheet opens the topic's page instead). */
    fromPageIndex?: number;
    toPageIndex?: number;
    /** The plan's items in it (only the plan's topics when the plan has topicUids). */
    itemsCount: number;
    /** Of those, learned (medium or high). */
    learnedCount: number;
    /** The average level over its items; null when none is started. */
    averageLevel: LearningLevel | null;
    /** Finished: its average level reached medium (the island's check). */
    done: boolean;
    /** When it became done, for a later celebration (not drawn yet). */
    doneAt?: string | null;
};

// --- Where they come back ---------------------------------------------------------------
// A milestone holds progress, so it isn't stored on TargetE.data as written;
// the backend keeps it with the target (TargetE.childs.milestones, or computed)
// and returns it:
//   - getTarget(uid, include: ['milestones']) → Data.milestones: TargetMilestone[]
//     (the plan page asks for this one plan);
//   - listTargets(include: ['milestones']) → Data.targetMilestones:
//     { targetUid: string; milestones: TargetMilestone[] }[] (optional; home
//     doesn't need it).
// In the order the trail draws them: book by book in the scope's order,
// sections (or topics) in the book's order.
type GetTargetMilestones = {
    Params: {
        uid: string;
        timeZone: string;
        include?: ('progress' | 'milestones')[];
    };
    Data: {
        /** The target as today. */
        item: unknown;
        targetProgress?: unknown;
        milestones?: TargetMilestone[];
    };
    ErrorCodes: 'NotFound';
};

// --- When they change ----------------------------------------------------------------------
// Worked out again when the scope changes (updateTarget), when a book's pages
// are analysed again, and their counts when an item's level changes. The app
// asks getTarget again when the plan page opens or comes back into view.

export type { TargetMilestone, GetTargetMilestones };
