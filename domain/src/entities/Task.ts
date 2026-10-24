import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { mapStep, StepE, StepM } from './Step.js';
import { AgentLine, BoardContentType } from '../server/types.js';
import { KnowledgeItemType } from './KnowledgeItem.js';

export type TaskE<InputT = Record<string, any>, OutputT = Record<string, any>> = {
    pk: ItemPK;
    data: {
        type: 'text-steps' | 'step-processing' | 'tts-prepare' | 'validate-board' | 'pre-tts' | 'tts' | 'uploaded-image' | 'analyze-page' | 'validate-page-part-analysis' | 'analyze-page-knowledge'
        when: "next" | "immediate"
        status: 'pending' | 'running' | 'completed' | 'canceled' | 'failed'
        predecessorUids?: string[]
        input?: InputT
        output?: OutputT
    };
    meta: MetaData
    links: {
    };
    childs: {
        steps: StepE[]
    };
};


export enum TaskLinkKeys {
}

export enum TaskChildsKeys {
    steps = "steps"
}


export type TaskM<InputT = any, OutputT = any> = TaskE<InputT, OutputT>['data'] & TaskE['meta'] & {
    uid: string;
    taskGroupUid: string;
    steps?: StepM[]
};

export const mapTask = (item: TaskE) => {

    const uid = UID_SCHEMA.tasks.toUid(item.pk)
    const map: TaskM = {
        ...item.data,
        ...item.meta,
        uid,
        taskGroupUid: item.pk.parent?.id!,
        steps: item.childs?.steps ? item.childs?.steps.map(mapStep) : undefined,
    };

    return map;
};


export type TextStepsInput = {
    bookUid?: string
    pageIndex?: number
    stepUid?: string
    userReqType?: 'clarify-part' | 'clarify-concept' | 'clarify-question' | 'options' | 'audio' | 'explain-term' | 'explain-concept'
    userText?: string
    userAudioChunks?: string[]
    instructions?: string
    assistant?: string
    mode?: 'options'
}

export type TextStepsOutput = {
    steps: TextStepOutputChunk[];
    options?: string[];
    title?: string
    assessments?: {
        knowledgeItemId: string;
        understandingLevel: 'not-begin' | 'low' | 'medium' | 'high';
        justification: string;
    }[]
    // termsAssessments?: {
    //     termId: string;
    //     understandingLevel: 'not-begin' | 'low' | 'medium' | 'high';
    //     justification: string;
    // }[]
};

export type TextStepOutputChunk = {
    stepIndex: number, 
    stepId: string, 
    lines: {
      lineId: string;
      lang: "ar" | "en";
      textToSay?: string;
      className?: string;
      partId?: string;
    }[];
    boardContent?: {
        type: BoardContentType,
        richHtmlWithSVGAndMathML?: string;
        content?: any
    },
}
export type TextStepInput = TextStepOutputChunk & {
}

export type TextStepOutput = {
    processedLines: {
        lineId: string;
        textToSay: string;
        wordsIds: string[]
    }[];
    options: string[], 
}


export type TTSPrepareInput = {
    lineId: string
    text: string
}
export type TTSPrepareOutput = {
    text: string
}

export type ValidateBoardInput = {
    html: string;
}

export type PreTTSInput = {
    lineId: string
    text: string;
}
export type PreTTSOutput = {
    text: string;
    cc: string;
}

export type TTSInput = {
    lineId: string;
    text: string,
    // cc: string,
    // stepId: string,
    // wordsIds: string[],
    // options: string[]
    // boardData?: {type: BoardContentType, content: any}
}
export type TTSOutput = {
    uploadUid: string
}

export type UploadedImageInput = {
    uploadUid: string,
}


export type AnalyzePageInput = {
    pageUid: string
    imageWidth: number;
    imageHeight: number;
}
export type AnalyzePageOutput = {
    parts: {
        id: string;
        type: "question" | "question_group";
        content: string;
        lines?: {
            content: string;
            coordinates: {
                x: number;
                y: number;
                width: number;
                height: number;
            };
        }[]
        versions?: {
            key: string;
            content: string;
            rendered?: string;
            updateNote?: string;
            validCount?: number;
        }[]
        dir: "rtl" | "ltr"
        parentId?: string;
        coordinates: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
        transformedText?: {
            short: string;
            full: string;
        };
        checked?: boolean;
        rendered?: string;
        crop?: string
    }[]
    words: {
        id: string;
        partId: string;
        text: string;
        x?: number;
        y?: number;
        width: number;
        height: number;
    }[]
}


export type ValidatePageAnalysisInput = {
    pageUid: string
}
export type ValidatePageAnalysisOutput = {
    correctedParts: {
        id: string;
        content: string;
    }[]
}



export type ValidatePagePartAnalysisInput = {
    pageUid: string
    partId: string
}
export type ValidatePagePartAnalysisOutput = {
    crop: string;
    attempts: {
        key: string;
        content: AnalyzePageOutput["parts"]["0"]["content"];
        rendered: NonNullable<AnalyzePageOutput["parts"]["0"]["rendered"]>;
        updateNote: string;
        validCount: number;
    }[];
}



export type AnalyzePageKnowledgeInput = {
    
}
export type AnalyzePageKnowledgeOutput = {
    topics: {
        id: string;
        subjectKey: string;
        name: string;
        description: string;
    }[];
    knowledgeItems: {
        subjectKey: string;
        topicId: string;
        id: string;
        type: KnowledgeItemType;
        name: string;
        description: string;
        // matchesTo?: string;
    
    }[];
}

export type MatchKnowledgeInput = {
    
}
export type MatchKnowledgeOutput = {
    topics: {
        id: string;
        matchId?: string;
    }[];
    knowledgeItems: {
        id: string;
        matchId?: string;
    }[];
}