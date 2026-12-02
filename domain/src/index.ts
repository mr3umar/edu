import * as books from './books/index.js';
import * as uploads from './uploads/index.js';
import * as pages from './pages/index.js';
import * as users from './users/index.js';
import * as pageAnalysis from './page-analysis/index.js';
import * as bookText from './book-text/index.js';
import * as pageText from './page-text/index.js';
import * as sections from './sections/index.js';
import * as conversations from './conversations/index.js';
import * as messages from './messages/index.js';
import * as taskGroups from './task-groups/index.js';
import * as tasks from './tasks/index.js';
import * as usageEntries from './usage-entries/index.js';
import * as usageDailySummaries from './usage-daily-summaries/index.js';
import * as knowldge from './knowledge/index.js';
import * as assessments from './assessments/index.js';
import * as targets from './targets/index.js';
import * as subjects from './subjects/index.js';
import * as practices from './practices/index.js';
import * as flashcards from './flashcards/index.js';
import * as quizzes from './quizzes/index.js';
import * as subscriptions from './subscriptions/index.js';
import * as openai from './openai/index.js';
import * as grok from './grok/index.js';
import * as gemini from './gemini/index.js';
import * as python from './python/index.js';
import * as reducto from './reducto/index.js';

export * from './books/index.js'
export * from './pages/index.js'
export * from './uploads/index.js'
export * from './users/index.js'
export * from './page-analysis/index.js'
export * from './book-text/index.js'
export * from './page-text/index.js'
export * from './sections/index.js'
export * from './conversations/index.js'
export * from './messages/index.js'
export * from './task-groups/index.js'
export * from './tasks/index.js'
export * from './usage-entries/index.js'
export * from './usage-entries/index.js'
export * from './usage-daily-summaries/index.js'
export * from './knowledge/index.js'
export * from './assessments/index.js'
export * from './targets/index.js'
export * from './subjects/index.js'
export * from './practices/index.js'
export * from './flashcards/index.js'
export * from './quizzes/index.js'
export * from './subscriptions/index.js'
export * from './openai/index.js'
export * from './grok/index.js'
export * from './gemini/index.js'
export * from './types.js'
export * from './board-content-types/index.js'
export * from './config.js'
export * from './common/index.js'
export * from './context.js'
export * from './functions/index.js'
export * from './entities/index.js'
export * from './python/index.js'
export * from './reducto/index.js'

export const servicesLib = {
        ...books,
        ...pages,
        ...uploads,
        ...users,
        ...pageAnalysis,
        ...bookText,
        ...pageText,
        ...sections,
        ...conversations,
        ...messages,
        ...taskGroups,
        ...tasks,
        ...usageEntries,
        ...usageDailySummaries,
        ...knowldge,
        ...assessments,
        ...targets,
        ...subjects,
        ...openai,
        ...grok,
        ...gemini,
        ...practices,
        ...flashcards,
        ...quizzes,
        ...subscriptions,
        ...python,
        ...reducto,
}