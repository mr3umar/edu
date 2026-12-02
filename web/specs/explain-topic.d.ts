// Proposal: the companion explains a whole topic (the topic page's header,
// «اشرح» / Explain), as it explains one item today. Same socket message as
// the item's (event 'json', its `data` a JSON string), a new action.
//
// Today (api/books.ts, explainKnowledge):
//   data: { action: 'explain-knowledge-item', knowledgeItemUid }
//
// Asked: a second action, for a topic in a book:
//   data: { action: 'explain-topic', topicUid, bookUid }
// with the message's usual currentBookUid / currentPageIndex / language.
//
// The companion answers as for an item (the live answer: steps, boards,
// voice), over the topic as a whole: what it's about, its key ideas, how its
// items connect, a worked example where one helps. The topic's items are the
// ones the learner's book has for it (getResourceAssessmentSummary's, the
// topic page's); the backend can look them up from topicUid + bookUid.
// Unknown topic or book: the usual error message on the socket.

type ExplainKnowledgeItem = {
    action: 'explain-knowledge-item';
    knowledgeItemUid: string;
};

type ExplainTopic = {
    action: 'explain-topic';
    topicUid: string;
    bookUid: string;
};

type ExplainAction = ExplainKnowledgeItem | ExplainTopic;

export type { ExplainKnowledgeItem, ExplainTopic, ExplainAction };
