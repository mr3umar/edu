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
    createBaseService<Def>(serviceName, ["practiceUid", "knowledgeItemUids", "order", "front", "back"], async (params, scope, errorout, warn) => {

        const data: FlashcardE['data'] = {
            knowledgeItemUids: params.knowledgeItemUids,
            order: params.order,
            front: params.front,
            back: params.back,
            reversed: params.reversed,
        };

        const {pk} = UID_SCHEMA.flashcards.generate(UID_SCHEMA.practices.parse(params.practiceUid))

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );
        
        return {
            uid: UID_SCHEMA.flashcards.toUid(pk),
        };
    });
