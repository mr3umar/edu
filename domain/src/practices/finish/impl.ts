import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetPractice } from '../get/index.js';
import { UpdatePractice } from '../update/index.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            // updateItem: Service<UpdateItem>;
        };
        updatePractice: Service<UpdatePractice>;
        getPractice: Service<GetPractice>;
    },
) =>
    createBaseService<Def>(serviceName, ["uid"], async (params, scope, errorout, warn) => {

        await depends.updatePractice({
            uid: params.uid,
            status: 'finished'
        }, scope)

        // TODO: close remaining cars/questions

        const practice = (await depends.getPractice({uid: params.uid}, scope)).data.item

        return {
            item: practice
        };
    });
