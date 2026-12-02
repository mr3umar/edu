import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { KnowledgeItemE } from '../../entities/KnowledgeItem.js';
import { Def, serviceName } from './def.js';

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
    createBaseService<Def>(serviceName, ["knowledgeUid", "topicId", "id", "name"], async (params, scope, errorout, warn) => {
        const data: KnowledgeItemE['data'] = {
            // subjectKey: params.subjectKey,
            topicId: params.topicId,
            type: params.type,
            name: params.name,
            // description: params.description,
            importance: params.importance,
        //     dependsOn: params.dependsOn,
        //     relatedTerms: params.relatedTerms,
            pageReferences: params.pageReferences,
            difficulty: params.difficulty,
            cognitiveLevel: params.cognitiveLevel,
            learningObjectives: params.learningObjectives,
            misconceptions: params.misconceptions,
            presentation: params.presentation,
        };
        
        const parentPk = UID_SCHEMA.knowledges.generate().pk
        parentPk.id = params.knowledgeUid

        const {pk} = UID_SCHEMA.knowledgeItems.generate(parentPk)
        pk.id = params.id

        console.log(`creating a new knowledge item in ${params.topicId}`)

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
