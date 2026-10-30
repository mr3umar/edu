import { KnowledgeItemM } from "../../entities/KnowledgeItem.js";
import { KnowledgeTopicM } from "../../entities/KnowledgeTopic.js";
import { PracticeM } from "../../entities/Practice.js";

export const serviceName = 'getPractice';

/**
 * A session with its cards or questions, to show it, resume it, or look back
 * at it. Questions not yet answered have no answer, result or solution.
 */
export type Def = {
    Params: {
        uid: string;
        include?: ('knowledge')[];
    };
    Data: {
        item: PracticeM<any>;
        knowledgeItems?: KnowledgeItemM[]
        knowledgeTopics?: KnowledgeTopicM[]
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
