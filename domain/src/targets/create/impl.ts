import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { BookChildsKeys, BookE } from '../../entities/Book.js';
import { Def, serviceName } from './def.js';
import { PageE } from '../../entities/Page.js';
import { SectionE } from '../../entities/Section.js';
import { TargetE, TargetLinkKeys } from '../../entities/Target.js';
import { ListBooks } from '../../books/index.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { isServiceError } from '../../types.js';
import { notEmpty } from '../../functions/not-empty.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getLinks: Service<GetLinks>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
        listBooks: Service<ListBooks>;
        getKnowledge: Service<GetKnowledge>;
    },
) =>
    createBaseService<Def>(serviceName, ["scope", "timeZone", "profileUid"], async (params, scope, errorout, warn) => {


        let resourceUids: string[] = []
        if(params.scope?.books) {
            resourceUids = [...resourceUids, ...params.scope.books.map(b => b.bookUid)]
        }
        else {
            resourceUids = (await depends.listBooks({userUid: params.profileUid}, scope)).data.items.map(it => it.uid)
        }
        
        const knowledgeItemUids = (await Promise.all(resourceUids.map(async resourceUid => {
            try {

                const [knowledgeRes] = await Promise.all([
                    depends.getKnowledge({uid: resourceUid}, scope),
                ])

                return knowledgeRes.data.item.items
                .map(it => {
                    const topic = knowledgeRes.data?.item.topics.find(t => t.id == it?.topicId)
                    return {
                        item: it,
                        topic, 
                    }
                })
                // .filter(obj => {
                //     const pageIndexes = obj.item.pageReferences?.map(p => p.pageIndex);
                //     if (params.scope?.fromPageIndex != null &&
                //         !pageIndexes?.some(pi => pi >= params.scope!.fromPageIndex!)) {
                //         return false;
                //     }
                //     if (params.scope?.toPageIndex != null &&
                //         !pageIndexes?.some(pi => pi <= params.scope!.toPageIndex!)) {
                //         return false;
                //     }
                //     return true;
                // })
                .filter(obj => {

                    if (params.scope?.subjectKey != null &&
                        (!obj.topic || params.scope?.subjectKey != obj.topic.subjectKey)) {
                        return false;
                    }
                    return true;
                })
                .filter(obj => {
                    if (params.scope?.topicUids != null &&
                        !params.scope?.topicUids.includes(obj.item.topicUid)) {
                        return false;
                    }
                    return true;
                })
            }
            catch(err: any) {
                if(isServiceError<GetKnowledge>(err) && err.result.error?.code == "NotFound") {
                    return
                }
                throw err
            }
        })))
        .filter(notEmpty)
        .flat()
        .map(it => it.item.uid)
        
        const data: TargetE['data'] = {
            title: params.title,
            scope: params.scope,
            duration: params.duration,
            startAt: params.startAt,
            dueAt: params.dueAt,
            timeZone: params.timeZone,
            knowledgeItemUids,
        };

        const {pk} = UID_SCHEMA.targets.generate()
        pk.pid = params.profileUid

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );
        
        // if(params.type == "book") {
        //     await depends.tajData.link({
        //         aPK: pk,
        //         bPK: UID_SCHEMA.books.parse(params.bookUid!),
        //         linkId: DATA_SCHEMA.links.target_book,
        //         bKey: TargetLinkKeys.book,
        //     }, scope)
        // }
        
        return {
            uid: `${params.profileUid}:${pk.id}`,
        };
    });
