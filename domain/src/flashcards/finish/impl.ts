import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { Def, serviceName } from './def.js';
import { UpdatePractice, GetPractice } from '../../practices/index.js';
import { FlashcardsPractice, PracticeE, PracticeM } from '../../entities/Practice.js';
import { groupBy } from '@dija/taj-data-services';
import { LearningLevel } from '../../entities/KnowledgeItemAssessment.js';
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

        const practiceBefore = (await depends.getPractice({uid: params.uid}, scope)).data.item as PracticeM<FlashcardsPractice>

        const flashcards = practiceBefore.extra?.flashcards ?? []
        const knowledgeItemsUidRating = flashcards
            .filter(fc => fc.rating)
            .map(fc => fc.knowledgeItemUids
                .map(knowledgeItemUid => ({
                    knowledgeItemUid,
                    rating: fc.rating!
                }))
            )
            .flat()
        
        const flashcardsByKnowledgeItemUid = groupBy(knowledgeItemsUidRating, fc => fc.knowledgeItemUid)

        const knowledgeItemsStates = practiceBefore.knowledgeItemsStates ?? []

        for(const knowledgeItemUid in flashcardsByKnowledgeItemUid) {
            const state = knowledgeItemsStates.find(s => s.uid == knowledgeItemUid)!

            const ratings = flashcardsByKnowledgeItemUid[knowledgeItemUid].map(o => o.rating)
            let level: LearningLevel | undefined
            if(ratings.includes("easy")) {
                level = "high"
            }
            else if(ratings.includes("good")) {
                level = "medium"
            }
            else if(ratings.includes("hard")) {
                level = "low"
            }

            if(level) {
                state.after = level
                await depends.createAssessment({
                    userUid: practiceBefore.userUid,
                    knowledgeItemUid,
                    level,
                    justification: `flashcards-rating`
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
