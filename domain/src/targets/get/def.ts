import { BookM } from "../../entities/Book.js";
import { LearningLevel } from "../../entities/KnowledgeItemAssessment.js";
import { TargetM, TargetProgress } from "../../entities/Target.js";

export const serviceName = 'getTarget';
/**
 * Returns a specific target
 */
export type Def = {
    Params: {
        uid: string;
        timeZone: string;
        // include?: ('book' | 'progress')[]
        include?: ('progress' | 'milestones')[];
    };
    Data: {
        item: TargetM;
        books?: BookM[];
        targetProgress?: TargetProgress
        milestones?: TargetMilestone[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};


// --- One milestone -------------------------------------------------------------------
export type TargetMilestone = {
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
    /** Its pages in the plan, 0-based positions, inclusive (Read the section opens here). */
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