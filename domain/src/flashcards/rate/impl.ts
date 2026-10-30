import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItems, UpdateItem } from 'taj-data-services';
import { ListBooks } from '../../books/index.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { Def, serviceName } from './def.js';
import { FlashcardE } from '../../entities/Flashcard.js';
import { UID_SCHEMA } from '../../config.js';
import { GetPractice } from '../../practices/index.js';
import { CreateFlashcard } from '../create-card/index.js';
import { FlashcardsPractice, PracticeM } from '../../entities/Practice.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            updateItem: Service<UpdateItem>;
        };
        getPractice: Service<GetPractice>;
        createFlashcard: Service<CreateFlashcard>;
    },
) =>
    createBaseService<Def>(serviceName, ["uid", "rating"], async (params, scope, errorout, warn) => {

        const props: Partial<FlashcardE['data']> = {
            rating: params.rating,
        };
        
        const pk = UID_SCHEMA.flashcards.parse(params.uid)

        const practice = (await depends.getPractice({uid: UID_SCHEMA.practices.toUid({...pk.parent!, pid: pk.pid})}, scope)).data.item as PracticeM<FlashcardsPractice>
        const flashcard = practice.extra?.flashcards?.find(f => f.uid == params.uid)!

        if(params.rating == "again") {
            await depends.createFlashcard({
                practiceUid: practice.uid,
                knowledgeItemUids: flashcard.knowledgeItemUids,
                order: practice.extra?.flashcards?.length!,
                front: flashcard.front,
                back: flashcard.back,
                reversed: flashcard.reversed,
            }, scope)
        }

        await depends.tajData.updateItem({
            pk,
            props
        }, scope)

        const practiceAfter = (await depends.getPractice({uid: UID_SCHEMA.practices.toUid({...pk.parent!, pid: pk.pid})}, scope)).data.item as PracticeM<FlashcardsPractice>

        return {
            practice: practiceAfter
        };
    });
