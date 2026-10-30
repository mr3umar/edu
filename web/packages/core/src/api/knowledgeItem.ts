// What explaining an item sends (see books.ts, explainKnowledge).
export type KnowledgeExplain = { knowledgeItemUid: string }

// A knowledge item, as the backend sends it (domain.d.ts's KnowledgeItemM):
// written out here because the domain's resolves to `any` in this app (its
// MetaData comes from a backend package that isn't installed), which would
// let a renamed field through unnoticed. Keep in step with KnowledgeItemE.
//
// Any type (term, concept, formula, rule, skill, and more to come): `name`
// and `description` are every item's; the fields after them, by type.
export type KnowledgeItem = {
  uid: string;
  subjectKey: string;
  // Its topic: `topicUid` matches the topic's `uid` (global); `topicId` is
  // the topic's local id within the same knowledge, so it's no key across
  // books (docs/api.md).
  topicUid?: string;
  topicId?: string;
  type: string;
  name: string;
  description: string;
  // The name and description in other languages, by language code.
  translated?: Record<string, { name: string; description: string } | undefined>;
  // 0-based paging offsets, as getCurrentPageIndex.
  pageIndexes?: number[];
  // formula: MathML, or plain text when it has no maths markup.
  expression?: string;
  // rule
  statement?: string;
  example?: string;
  // skill
  steps?: string[];
  // The book it's from (the item view's Open page).
  resourceUid?: string;
  // The learner's level and when it was learned (the assessment's
  // `createdAt`): joined from the list's `assessmentItems` (learning.ts,
  // withAssessments; the page summary sends `level` itself).
  level?: KnowledgeLevel;
  learnedAt?: string;
};

export type KnowledgeLevel = 'low' | 'medium' | 'high';

// A topic, under a subject, above items (domain.d.ts's KnowledgeTopicM,
// written out for the same reason as KnowledgeItem).
export type KnowledgeTopic = {
  uid: string;
  subjectKey: string;
  name: string;
  description: string;
  translated?: Record<string, { name: string; description: string } | undefined>;
  order?: number;
  pageIndexes?: number[];
};

// The tutor's explain request for an item: one action for every type
// (`explain-knowledge-item`, with its uid).
export function explainFor(item: KnowledgeItem): KnowledgeExplain {
  return { knowledgeItemUid: item.uid };
}
