// What explaining an item sends (see books.ts, explainKnowledge).
// What the companion's Explain is about: one item, or a whole topic in a
// book (the topic page's header: 'explain-topic', specs/explain-topic.d.ts).
// An item's difficulty, as the backend gives it.
export type ItemDifficulty = 'basic' | 'intermediate' | 'advanced';

export type KnowledgeExplain = { knowledgeItemUid: string } | { knowledgeTopicUid: string }

// A knowledge item, as the backend sends it (domain.d.ts's KnowledgeItemM):
// written out here because the domain's resolves to `any` in this app (its
// MetaData comes from a backend package that isn't installed), which would
// let a renamed field through unnoticed. Keep in step with KnowledgeItemE.
//
// Any type (term, concept, formula, rule, skill, process, and more to come):
// `name` is every item's (no description since 2026-11-07: a card's line
// comes from the presentation, learningNames' itemLine); what else it holds
// is in `presentation`, whatever the type (a formula's expression, a rule's
// statement, a procedure's steps…: learningNames, itemDetails).
export type KnowledgeItem = {
  uid: string;
  // Not sent any more (2026-11-06): its topic's `subjectKey` says it
  // (itemSubjectKey). Kept for older items.
  subjectKey?: string;
  // Its topic: `topicUid` matches the topic's `uid` (global); `topicId` is
  // the topic's local id within the same knowledge, so it's no key across
  // books (docs/api.md).
  topicUid?: string;
  topicId?: string;
  type: string;
  name: string;
  // The name in other languages, by language code.
  translated?: Record<string, { name: string } | undefined>;
  // The pages it's on (0-based, as getCurrentPageIndex), each with what the
  // page does with it (introduces, explains, practises…).
  pageReferences?: PageReference[];
  presentation?: Presentation;
  importance?: string;
  // How hard it is (the item gem's colour: docs/gems.md).
  difficulty?: ItemDifficulty;
  cognitiveLevel?: string;
  learningObjectives?: string[];
  // Shown later (key takeaways and common mistakes aren't designed yet).
  misconceptions?: { description: string; correction: string }[];
  // The book it's from (the item view's page buttons).
  resourceUid?: string;
  // The learner's level and when it was learned (the assessment's
  // `createdAt`): joined from the list's `assessmentItems` (learning.ts,
  // withAssessments; the page summary sends `level` itself).
  level?: KnowledgeLevel;
  learnedAt?: string;
};

export type PageReference = {
  pageIndex: number;
  role?: 'introduced' | 'explained' | 'demonstrated' | 'practiced' | 'reinforced';
  evidence?: string;
};

// What an item holds beyond its name and description, by kind (domain.d.ts's
// Presentation). Only the fields the item view reads are written out; a kind
// not listed here shows nothing more.
export type Presentation =
  | { type: 'text'; content: string }
  | { type: 'vocabulary'; terms: { term: string; definition: string; pronunciation?: string | null; examples?: string[] }[] }
  | { type: 'definition'; term: string; definition: string; characteristics?: string[]; examples?: string[] }
  | { type: 'formula'; name?: string; expression: string; resultDescription?: string; variables?: { key?: string; symbol: string; meaning: string; unit?: string | null }[]; conditions?: string[] }
  | { type: 'rule'; name?: string | null; statement: string; explanation?: string; applications?: string[]; exceptions?: string[] }
  | { type: 'conditional'; conditions: { condition: string; outcome: string }[]; exceptions?: string[] }
  | { type: 'classification'; subject?: string; categories: { name: string; description?: string; examples?: string[] }[] }
  | { type: 'list'; title?: string | null; description?: string | null; items: { name: string; description?: string | null }[] }
  | { type: 'comparison'; subject?: string; items: { name: string; description?: string | null; properties?: { criterion: string; value: string }[] }[]; similarities?: string[]; differences?: string[] }
  | { type: 'causeEffect'; subject?: string; relationships: { cause: string; effect: string; explanation?: string | null }[] }
  | { type: 'process'; name?: string | null; description?: string; stages: { order: number; name: string; description?: string }[] }
  | { type: 'procedure'; name?: string | null; description?: string | null; steps: { order: number; instruction: string; explanation?: string | null }[]; expectedOutcome?: string }
  | { type: 'timeline'; title?: string | null; events: { date: string; title: string; description?: string | null }[] }
  | { type: 'analogy'; concept?: string; familiarExample: string; explanation?: string; mappings?: { conceptElement: string; analogyElement: string }[]; limitations?: string[] }
  | { type: 'proof'; statement: string; assumptions?: string[]; steps: { order: number; reasoning: string; justification?: string }[]; conclusion?: string }
  | { type: 'data'; title?: string; description?: string | null; observations: { label: string; value: number; unit?: string | null }[] }
  | { type: 'table'; title?: string | null; description?: string | null; columns: { key: string; label: string }[]; rows: { cells: string[] }[] }
  | { type: 'code'; language?: string; code: string; explanation?: string | null; steps?: string[] }
  | { type: string; [field: string]: unknown };

export type KnowledgeLevel = 'low' | 'medium' | 'high';

// A topic, under a subject, above items (domain.d.ts's KnowledgeTopicM,
// written out for the same reason as KnowledgeItem). Its text is `summary`
// (`description` is what older topics have; learningNames, topicSummary).
// `sectionIndexes`: the sections of its book it's in (specs/book-details.d.ts,
// to come from the backend).
export type KnowledgeTopic = {
  uid: string;
  subjectKey: string;
  name: string;
  summary?: string;
  keyTakeaways?: string[];
  description?: string;
  translated?: Record<string, { name: string; description: string } | undefined>;
  order?: number;
  sectionIndexes?: number[];
};

// A formula's expression with its placeholders filled: `{{key}}` becomes the
// symbol of the variable with that key (spaces inside the braces allowed). A
// key no variable has keeps its name, without the braces.
export function fillFormula(expression: string, variables: readonly { key?: string; symbol?: string }[] | undefined): string {
  const symbols = new Map((variables ?? []).filter(v => v.key).map(v => [v.key!.trim(), v.symbol ?? '']));
  return expression.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (_, key: string) => symbols.get(key) || key);
}

// An item's subject: its own key (older items), else its topic's.
export function itemSubjectKey(item: Pick<KnowledgeItem, 'subjectKey'>, topic?: Pick<KnowledgeTopic, 'subjectKey'>): string | undefined {
  return item.subjectKey || topic?.subjectKey || undefined;
}

// The pages an item is on, in book order, each once (its page references').
export function itemPageIndexes(item: Pick<KnowledgeItem, 'pageReferences'>): number[] {
  const pages = (item.pageReferences ?? []).map(ref => ref.pageIndex).filter(index => Number.isInteger(index) && index >= 0);
  return [...new Set(pages)].sort((a, b) => a - b);
}

// The tutor's explain request for an item: one action for every type
// (`explain-knowledge-item`, with its uid).
export function explainFor(item: KnowledgeItem): KnowledgeExplain {
  return { knowledgeItemUid: item.uid };
}

// A topic, explained whole ('explain-knowledge-topic').
export function explainTopicFor(topicUid: string): KnowledgeExplain {
  return { knowledgeTopicUid: topicUid };
}
