import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItems } from 'taj-data-services';
import { ListBooks } from '../../books/index.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { Def, serviceName } from './def.js';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { mapPractice, PracticeE } from '../../entities/Practice.js';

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

        const getRes = await depends.tajData.getItems({
            fromPK: {
                cid: DATA_SCHEMA.collections.practices,
                pid: params.userUid,
                id: params.query?.offset
            },
            samePartition: true,
            sort: params.query?.sort ?? 'DESC'
        }, scope)

        let items = (getRes.data.items as unknown as PracticeE[]).map(mapPractice)
            .filter(p => p.kind) // filter temp workaround after data issue
            .filter(p => !(p.status == "preparing" && p.createdAt! < new Date(Date.now() - 1000 * 60 * 5).toISOString()))

        if(params.query?.filter?.kind) {
            items = items.filter(it => it.kind == params.query?.filter?.kind)
        }
        if(params.query?.filter?.status) {
            items = items.filter(it => params.query?.filter?.status?.includes(it.status))
        }
        if(params.query?.filter?.subjectKey) {
            items = items.filter(it => it.scope?.subjectKey == params.query?.filter?.subjectKey)
        }
        if(params.query?.filter?.topicUids) {
            items = items.filter(it => it.scope?.topicUids?.some(uid => params.query?.filter?.topicUids!.includes(uid)))
        }
        if(params.query?.filter?.targetUid) {
            items = items.filter(it => it.scope?.targetUid == params.query?.filter?.targetUid)
        }
        if(params.query?.filter?.bookUid) {
            items = items.filter(it => (it.scope?.books ?? []).find(b => b.bookUid == params.query?.filter?.bookUid))
        }


        return {
            items,
            next: getRes?.data?.next?.id
        };
    });
