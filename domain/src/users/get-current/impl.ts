import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItem } from 'taj-data-services';
import { Context } from '../../context.js';
import { GetUser } from '../get/index.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {
        getUserId: Context.GetUserId
        getProfileUid: Context.getProfileUid
    },
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
        getUser: Service<GetUser>;
    },
) =>
    createBaseService<Def>(serviceName, [], async (params, scope, errorout, warn) => {

        let userId = await context.getProfileUid(scope)
        if(!userId) {
            userId = await context.getUserId(scope)
        }

        if(!userId) {
            throw errorout({
                code: 'MISSING_TOKEN'
            })
        }

        return (await depends.getUser({
            uid: userId
        }, scope)).data
    });
