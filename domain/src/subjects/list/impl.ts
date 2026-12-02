import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItems } from 'taj-data-services';
import { DATA_SCHEMA } from '../../config.js';
import { mapUser, UserE } from '../../entities/User.js';
import { Def, serviceName } from './def.js';
import { SUBJECTS } from '../subjects.js';
import { ListBooks } from '../../books/index.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { isServiceError } from '../../types.js';
import { notEmpty } from '../../functions/not-empty.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItems: Service<GetItems>;
        };
        listBooks: Service<ListBooks>;
        getKnowledge: Service<GetKnowledge>;
    },
) =>
    createBaseService<Def>(serviceName, ["userUid"], async (params, scope, errorout, warn) => {


        const books = (await depends.listBooks({
            userUid: params.userUid
        }, scope)).data.items;
        
        const knowledgeUids = books.map(b => b.uid)

        const knowledges = (await Promise.all(
            knowledgeUids.map(async uid => {
                try {
                    return (await depends.getKnowledge({uid}, scope)).data.item
                }
                catch(err: any) {
                    if(isServiceError<GetKnowledge>(err) && err.result.error?.code == "NotFound") {
                        return
                    }
                    throw err
                }
            })
        )).filter(notEmpty)

        const subjectKeys = new Set([...knowledges.map(k => k.topics.map(it => it.subjectKey)).flat()])


        return {
            items: SUBJECTS.filter(s => subjectKeys.has(s.key)).map(s => ({...s, uid: s.key})),
        };
    });
