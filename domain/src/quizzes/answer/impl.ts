import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItem, GetItems } from 'taj-data-services';
import { ListBooks } from '../../books/index.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { Def, serviceName } from './def.js';
import { GetPractice } from '../../practices/index.js';
import { UpdateQuizQuestion } from '../update-question/index.js';
import { UID_SCHEMA } from '../../config.js';
import { PracticeM, QuizPractice } from '../../entities/Practice.js';
import { QuizAnswer, QuizQuestionE, QuizSolution } from '../../entities/QuizQuestion.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItems: Service<GetItems>;
            getItem: Service<GetItem>;
        };
        updateQuizQuestion: Service<UpdateQuizQuestion>;
        getPractice: Service<GetPractice>;
    },
) =>
    createBaseService<Def>(serviceName, ["uid", "answer"], async (params, scope, errorout, warn) => {

        const pk = UID_SCHEMA.quizQuestions.parse(params.uid)

        const questionE = (await depends.tajData.getItem({
            pk: UID_SCHEMA.quizQuestions.parse(params.uid)
        }, scope)).data.item as QuizQuestionE

        let result = grade(params.answer!, questionE.data.solution)

        await depends.updateQuizQuestion({
            uid: params.uid,
            answer: params.answer,
            answeredAt: new Date().toISOString(),
            hintUsed: params.hintUsed,
            result,
        }, scope)

        const practiceAfter = (await depends.getPractice({uid: UID_SCHEMA.practices.toUid({...pk.parent!, pid: pk.pid})}, scope)).data.item as PracticeM<QuizPractice>

        return {
            practice: practiceAfter,
        };
    });


/**


## Rules

- singleChoice, trueFalse: all or nothing.
- multipleChoice: exactly the right set (none missing, no extra).
- fillBlank, order, match: by parts (each blank / position / pair); score = share right, correct = all right.
- shortAnswer: never graded by the app (the fallback marks it wrong); the server's result is relied on.

## To check against the backend

- fillBlank compares the learner's blank value to the blank's `choiceId` (trimmed, case-insensitive): right only if the answer holds the chosen option's id.
- order: an item is right only in its exact position (one misplaced item also marks the next one wrong).


 */
// A question answered as the screens read it: with its `result`, whose
// solution has its type. The server may send the answer and the solution on
// the question (its `solution` coming once answered) without a `result`:
// then one is made from them (an explanation only the server can give).
// export function withResult(question: QuizQuestionE["data"]): QuizQuestionE["data"] {
//     // Not answered (a restarted copy clears the answer, its time and skipped,
//     // and may leave the old result): no result.
//     // Not answered (a restarted copy's answers are null; an old result there
//     // isn't this one's): no result.
//     if (!questionDone(question)) {
//       return question.result ? { ...question, result: undefined } : question;
//     }
//     const typed = question.solution ? ({ ...question.solution, type: question.content.type } as QuizSolution) : undefined;
//     if (question.result) {
//       return question.result.solution?.type || !typed ? question : { ...question, result: { ...question.result, solution: typed } };
//     }
//     if (!typed || question.skipped || question.answer == null) return question;
//     return { ...question, result: { ...grade(question.answer, typed), solution: typed, explanation: '' } };
//   }
  
//   // Done: answered (its answer set; null until then) or skipped.
//   export function questionDone(question: QuizQuestionE["data"]): boolean {
//     return question.answer != null || !!question.skipped;
//   }
  
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  
  // How an answer went against the solution (score 0..1, parts by id).
  /*
Two things to check against the backend:
- Fill in the blank: the app compares what the learner gave against the blank's choiceId, as text and ignoring case. That only works if the answer holds the chosen option's id. If the backend expects typed text, or compares against the option's label, this fallback will mark right answers wrong.
- Order: an item counts as right only in its exact position. A single item out of place therefore marks the item after it wrong too.
  */
  function grade(answer: QuizAnswer, solution: QuizSolution): { score: number; correct: boolean; parts?: Record<string, boolean>, explaination?: string } {
    const whole = (ok: boolean) => ({ score: ok ? 1 : 0, correct: ok });
    const byParts = (parts: Record<string, boolean>) => {
      const marks = Object.values(parts);
      const score = marks.length ? marks.filter(Boolean).length / marks.length : 0;
      return { score, correct: score === 1, parts };
    };
    if (answer.type === 'singleChoice' && solution.type === 'singleChoice') return whole(answer.optionId === solution.optionId);
    if (answer.type === 'multipleChoice' && solution.type === 'multipleChoice') {
      const right = new Set(solution.optionIds);
      return whole(answer.optionIds.length === right.size && answer.optionIds.every(id => right.has(id)));
    }
    if (answer.type === 'trueFalse' && solution.type === 'trueFalse') return whole(answer.value === solution.value);
    if (answer.type === 'fillBlank' && solution.type === 'fillBlank') {
      return byParts(Object.fromEntries(solution.blanks.map(blank => [blank.id, same(answer.blanks[blank.id] ?? '', blank.choiceId)])));
    }
    if (answer.type === 'order' && solution.type === 'order') {
      return byParts(Object.fromEntries(answer.optionIds.map((id, i) => [id, solution.optionIds[i] === id])));
    }
    if (answer.type === 'match' && solution.type === 'match') {
      return byParts(Object.fromEntries(solution.pairs.map(pair => [pair.leftId, answer.pairs[pair.leftId] === pair.rightId])));
    }
    // A short answer is marked by the server alone.
    return whole(false);
  }