import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { KnowledgeItemE } from '../../entities/KnowledgeItem.js';
import { Def, serviceName } from './def.js';
import { KnowledgeTopicE } from '../../entities/KnowledgeTopic.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getLinks: Service<GetLinks>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["knowledgeUid","subjectKey", "id", "name", "summary"], async (params, scope, errorout, warn) => {
        const data: KnowledgeTopicE['data'] = {
            subjectKey: params.subjectKey,
            name: params.name,
            summary: params.summary,
            keyTakeaways: params.keyTakeaways,
            sectionIndexes: params.sectionIndexes,
        };

        const parentPk = UID_SCHEMA.knowledges.generate().pk
        parentPk.id = params.knowledgeUid

        const {pk} = UID_SCHEMA.knowledgeTopics.generate(parentPk)
        pk.id = params.id

        console.log(`creating a new knowledge topic in ${params.subjectKey}`)

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );
        
        return {
            uid: `${params.knowledgeUid}/${params.id}`,
        };
    });
