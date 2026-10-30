import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItems } from 'taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { PracticeM, QuizPractice } from '../../entities/Practice.js';
import { GetPractice } from '../../practices/index.js';
import { UpdateQuizQuestion } from '../update-question/index.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItems: Service<GetItems>;
        };
        updateQuizQuestion: Service<UpdateQuizQuestion>;
        getPractice: Service<GetPractice>;
    },
) =>
    createBaseService<Def>(serviceName, ["uid"], async (params, scope, errorout, warn) => {

        await depends.updateQuizQuestion({
            uid: params.uid,
            skipped: true,
        }, scope)

        const pk = UID_SCHEMA.quizQuestions.parse(params.uid)

        const practiceAfter = (await depends.getPractice({uid: UID_SCHEMA.practices.toUid({...pk.parent!, pid: pk.pid})}, scope)).data.item as PracticeM<QuizPractice>


        return {
            practice: practiceAfter,
        };
    });
