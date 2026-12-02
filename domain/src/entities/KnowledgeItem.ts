import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { AnalogyPresentation, CauseEffectPresentation, ChartPresentation, ClassificationPresentation, CodePresentation, ComparisonDiagramPresentation, ComparisonPresentation, ConditionalPresentation, CycleDiagramPresentation, DataPresentation, DefinitionPresentation, DrawingPresentation, FlowchartPresentation, FormulaPresentation, HierarchyPresentation, KnowledgeItem, ListPresentation, MapPresentation, NumberLinePresentation, PageReference, ProcedurePresentation, ProcessPresentation, ProofPresentation, RulePresentation, TablePresentation, TextPresentation, TimelinePresentation, VocabularyPresentation } from '../openai/analyze-book-text-step-1/types.js';

export type KnowledgeItemE = {
    pk: ItemPK;
    data: {
        // subjectKey: string;
        topicId?: string;
        type: KnowledgeItem["type"];
        name: string;
        // description?: string;
        importance?: KnowledgeItem["importance"];
        translated?: {
            [key: string]: {
                name: string;
                // description: string;
            }
        }
        // dependsOn: string[]
        pageReferences?: PageReference[];
        learningObjectives?: string[]
        difficulty?: KnowledgeItem["difficulty"];
        cognitiveLevel?: KnowledgeItem["cognitiveLevel"];
        misconceptions?: KnowledgeItem["misconceptions"];
        presentation?: Presentation;
    }// & KnowledgeItemData;
    meta: MetaData
    links: {
    };
    childs: {
    }
};

export enum KnowledgeItemLinkKeys {

}

export enum KnowledgeItemChildsKeys {
}

export type KnowledgeItemM = KnowledgeItemE['data'] & KnowledgeItemE['meta'] & {
    uid: string;
    id: string;
    topicUid: string;
    resourceUid: string;
};

export const mapKnowledgeItem = (item: KnowledgeItemE) => {
    const map: KnowledgeItemM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.knowledgeItems.toUid(item.pk),
        id: item.pk.id,
        topicUid: `${item.pk.parent?.id}/${item.data.topicId!}`,
        resourceUid: `${item.pk.parent?.id}`,
    };

    return map;
};


// export type KnowledgeItemType = 'term' | 'concept' | 'formula' | 'rule' | 'skill';

/**
 * Type-specific content of an item. Only `data` differs by type; everything the
 * lists and filters use is on the item itself.
 */
// type KnowledgeItemData = {
//     type: 'term';
// } | {
//     type: 'concept';
//     // dependsOn?: string[];
//     // relatedItems?: string[];
// } | {
//     type: 'formula';
//     /** MathML, or plain text when it has no maths markup. */
//     expression?: string;
// } | {
//     type: 'rule';
//     statement?: string;
//     example?: string;
// } | {
//     type: 'skill';
//     steps?: string[];
// };

export type Presentation =
  | TextPresentation
  | VocabularyPresentation
  | DefinitionPresentation
  | FormulaPresentation
  | RulePresentation
  | ConditionalPresentation
  | ClassificationPresentation
  | ListPresentation
  | ComparisonPresentation
  | CauseEffectPresentation
  | ProcessPresentation
  | ProcedurePresentation
  | TimelinePresentation
  | AnalogyPresentation
  | ProofPresentation
  | DataPresentation
  | ChartPresentation
  | TablePresentation
  | MapPresentation
  | CodePresentation
  | NumberLinePresentation
  | FlowchartPresentation
  | ComparisonDiagramPresentation
  | CycleDiagramPresentation
  | HierarchyPresentation
  | Pick<DrawingPresentation, 'type'>;