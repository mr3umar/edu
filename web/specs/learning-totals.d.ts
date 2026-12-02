// Proposed API for the learner's learned totals (docs/kids-theme.md, Learned totals): the kids theme «البحّار» /
// Sailor's home shows what's learned in all beside the greeting, and what's learned this week on the week card. Same
// pattern as packages/core/src/domain.d.ts: one service Def with Params / Data / ErrorCodes. Every request is POST
// /api/<serviceName> with body { "params": {...} }.
//
// Status: PROPOSED. The app shows dummy numbers meanwhile (core's lib/learningTotals, useLearningTotals: 136 in all,
// 23 this week).
//
// Why from the backend: the app can't count them itself without fetching every item (listUserKnowledgeItems sends all
// of them, learned or not, and doesn't filter by date: learning.md), and "learned this week" needs when each item was
// first learned.
//
// What counts: an item is learned once its assessment is medium or high (the app's rule: learning.md). An item counts
// once, the first time it reaches that level; going back down later doesn't take it off the total.

type DateTime = string;

// --- getLearningTotals: the learner's totals ---------------------------------------
export interface GetLearningTotalsDef {
    Params: {
        profileUid?: string;     // a child profile's totals (the main account's otherwise)
        weekStart: DateTime;     // the week's first day as the app counts it (its locale's: lib/learningDays), local midnight
    };
    Data: {
        learned: number;         // items learned in all
        learnedThisWeek: number; // of them, first learned from weekStart to now
        updatedAt: DateTime;
    };
    ErrorCodes: never;
}
