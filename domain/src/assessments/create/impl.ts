import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { KnowledgeItemAssessmentE } from '../../entities/KnowledgeItemAssessment.js';
import { GetKnowledge } from '../../knowledge/index.js';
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
        getKnowledge: Service<GetKnowledge>;
    },
) =>
    createBaseService<Def>(serviceName, ["knowledgeItemUid", "level", "justification", "userUid"], async (params, scope, errorout, warn) => {
        
        const [knowldgeUid, conceptId] = params.knowledgeItemUid.split("/")
        const knowledge = (await depends.getKnowledge({
            uid: knowldgeUid
        }, {
            ...scope,
            cache: {
                    key: `knowldge-${knowldgeUid}`,
                    ttl: 1000 * 60 * 1,
            },
        })).data.item

        const concept = knowledge.items.find(c => c.uid == params.knowledgeItemUid)

        if(!concept){
            throw errorout({
                code: 'NotFound'
            })
        }
            
        const data: KnowledgeItemAssessmentE['data'] = {
            knowledgeItemUid: params.knowledgeItemUid,
            level: params.level,
            justification: params.justification,
        };

        const parentPk  = UID_SCHEMA.knowledgeAssessments.generate().pk
        parentPk.pid    = params.userUid
        parentPk.id     = knowldgeUid
        // parentPk.id     = concept.subjectKey

        const {pk, uid} = UID_SCHEMA.assessmentItems.generate(parentPk)

        console.log(`creating a new assessment item uid: ${uid}`)
        
        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );
    
        return {
            uid,
        };
    });
