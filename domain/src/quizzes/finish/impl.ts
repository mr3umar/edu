import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { Def, serviceName } from './def.js';
import { UpdatePractice, GetPractice } from '../../practices/index.js';
import { FlashcardsPractice, PracticeE, PracticeM, QuizPractice } from '../../entities/Practice.js';
import { groupBy } from '@dija/taj-data-services';
import { calculateLevelToScore, LearningLevel, scoreToLevel } from '../../entities/KnowledgeItemAssessment.js';
import { CreateAssessment, GetResourceAssessmentSummary, ListUserKnowledgeAssessments } from '../../assessments/index.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            // updateItem: Service<UpdateItem>;
        };
        updatePractice: Service<UpdatePractice>;
        getPractice: Service<GetPractice>;
        createAssessment: Service<CreateAssessment>;
    },
) =>
    createBaseService<Def>(serviceName, ["uid"], async (params, scope, errorout, warn) => {

        const practiceBefore = (await depends.getPractice({uid: params.uid}, scope)).data.item as PracticeM<QuizPractice>

        const questions = practiceBefore.extra?.quizQuestions ?? []
        const knowledgeItemsUidRating = questions
            .filter(fc => fc)
            .map(fc => fc.knowledgeItemUids
                .map(knowledgeItemUid => ({
                    knowledgeItemUid,
                    question: fc
                }))
            )
            .flat()
        
        const questionsByKnowledgeItemUid = groupBy(knowledgeItemsUidRating, fc => fc.knowledgeItemUid)

        const knowledgeItemsStates = practiceBefore.knowledgeItemsStates ?? []

        for(const knowledgeItemUid in questionsByKnowledgeItemUid) {
            const state = knowledgeItemsStates.find(s => s.uid == knowledgeItemUid)!

            const questions = questionsByKnowledgeItemUid[knowledgeItemUid].map(o => o.question)
            const avgScore = questions.reduce((prev, next) => {
                return prev + (next.result?.score ?? 0)
            }, 0) / questions.length

            const level = scoreToLevel(avgScore)

            if(level) {
                state.after = level
                await depends.createAssessment({
                    userUid: practiceBefore.userUid,
                    knowledgeItemUid,
                    level,
                    justification: `quiz-assessment`
                }, scope)
            }
        }


        await depends.updatePractice({
            uid: params.uid,
            status: 'finished',
            knowledgeItemsStates,
        }, scope)

        // TODO: close remaining cars/questions

        const practice = (await depends.getPractice({uid: params.uid}, scope)).data.item

        return {
            item: practice
        };
    });
