import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CloneItem, CreateItem, GetItem, UpdateItem } from 'taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { FlashcardsPractice, PracticeE, PracticeM } from '../../entities/Practice.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { GetPractice } from '../../practices/index.js';
import { Def, serviceName } from './def.js';
import { GetKnowledgeAssessment } from '../../assessments/index.js';
import { ListBooks } from '../../books/index.js';
import { notEmpty } from '../../functions/not-empty.js';
import { isServiceError } from '../../types.js';
import { GenerateFlashcardsInput } from '../../entities/Task.js';
import { CreateTaskGroup } from '../../task-groups/index.js';
import { CreateTask, StartTask } from '../../tasks/index.js';
import { FlashcardE } from '../../entities/Flashcard.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            cloneItem: Service<CloneItem>;
            updateItem: Service<UpdateItem>;
            getItem: Service<GetItem>;
        };
        getPractice: Service<GetPractice>;
        getKnowledge: Service<GetKnowledge>;
        getKnowledgeAssessment: Service<GetKnowledgeAssessment>;
        listBooks: Service<ListBooks>;
        createTaskGroup: Service<CreateTaskGroup>;
        createTask: Service<CreateTask>;
        startTask: Service<StartTask>;
    },
) =>
    createBaseService<Def>(serviceName, ["practiceUid"], async (params, scope, errorout, warn) => {

        const practice = (await depends.getPractice({uid: params.practiceUid}, scope)).data.item

        const newPk = UID_SCHEMA.practices.generate().pk
        newPk.pid = practice.userUid

        const sourcePk = UID_SCHEMA.practices.parse(params.practiceUid)

        await depends.tajData.cloneItem({
                sourcePk,
                destPk: newPk,
        }, scope)

        const clone = (await depends.tajData.getItem({pk: newPk}, scope)).data.item

        await Promise.all(
            (clone.childs?.flashcards ?? []).map(async fc => {
                const props: Partial<FlashcardE['data']> = {
                    rating: null,
                };
                await depends.tajData.updateItem({
                    pk: fc.pk,
                    props
                }, scope)
            })
        )

        const newProps: Partial<PracticeE['data']> = {
            status: "ready",
            finishedAt: null,
            error: null,
            knowledgeItemsStates: (practice.knowledgeItemsStates ?? []).map(s => ({
                ...s,
                after: undefined
            })),
        };
        await depends.tajData.updateItem({
            pk: newPk,
            props: newProps
        }, scope)

        
        const newPractice = (await depends.getPractice({
            uid: UID_SCHEMA.practices.toUid(newPk)
        }, scope)).data.item
        
        return {
            newPractice
        };
    });
