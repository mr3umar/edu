import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem } from 'taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { PracticeE } from '../../entities/Practice.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { GetPractice } from '../../practices/index.js';
import { Def, serviceName } from './def.js';
import { GetKnowledgeAssessment } from '../../assessments/index.js';
import { ListBooks } from '../../books/index.js';
import { FlashcardE } from '../../entities/Flashcard.js';
import { QuizQuestionE } from '../../entities/QuizQuestion.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            createItem: Service<CreateItem>;
        };
        getPractice: Service<GetPractice>;
        getKnowledge: Service<GetKnowledge>;
        getKnowledgeAssessment: Service<GetKnowledgeAssessment>;
        listBooks: Service<ListBooks>;
    },
) =>
    createBaseService<Def>(serviceName, ["practiceUid", "knowledgeItemUids", "order", "prompt", "content", "solution"], async (params, scope, errorout, warn) => {

        const data: QuizQuestionE['data'] = {
            knowledgeItemUids: params.knowledgeItemUids,
            order: params.order,
            prompt: params.prompt,
            hint: params.hint,
            content: params.content,
            solution: params.solution,
        };

        const {pk} = UID_SCHEMA.quizQuestions.generate(UID_SCHEMA.practices.parse(params.practiceUid))

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );
        
        return {
            uid: UID_SCHEMA.quizQuestions.toUid(pk),
        };
    });
