import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { mapStep, StepE, StepM } from './Step.js';
import { AgentLine, BoardContentType } from '../server/types.js';
import { KnowledgeItemE } from './KnowledgeItem.js';
import { FlashcardE } from './Flashcard.js';
import { QuizOption, QuizQuestionContent, QuizQuestionType, QuizSolution } from './QuizQuestion.js';
import { DistributiveOmit, Lang } from '../types.js';
import { KnowledgeItem, Page, Section, Topic } from '../openai/analyze-book-text-step-1/types.js';
import { BlockType } from '../reducto/reducto-parts.js';

export type TaskE<InputT = Record<string, any>, OutputT = Record<string, any>> = {
    pk: ItemPK;
    data: {
        type: 'text-steps' | 'step-processing' | 'tts-prepare' | 'validate-board' | 'pre-tts' | 'tts' | 'uploaded-image' | 'analyze-page' | 'validate-page-part-analysis' | 'analyze-page-knowledge' | 'generate-flashcards' | 'generate-quiz' | 'analyze-book-text'
        when: "next" | "immediate"
        status: 'pending' | 'running' | 'completed' | 'canceled' | 'failed'
        predecessorUids?: string[]
        input?: InputT
        output?: OutputT
        error?: {
            code: string;
            description: string;
        };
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
    lang?: Lang;
    bookUid?: string
    pageIndex?: number
    stepUid?: string
    userReqType?: 'clarify-part' | 'clarify-concept' | 'clarify-question' | 'options' | 'audio' | 'explain-term' | 'explain-concept'
    userText?: string
    userAudioChunks?: string[]
    instructions?: string
    assistant?: string
    mode?: 'options'
    partId?: string
    knowledgeTopicUid?: string;
    knowledgeItemUid?: string;
    flashcardUid?: string;
    quizQuestionUid?: string;
}

export type TextStepsOutput = {
    steps: TextStepOutputChunk[];
    options?: string[];
    title?: string;
    strategy?: 'quick-discovery' | 'teach-and-test' | 'step-by-step';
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
      /**
       * to switch to an existing visual of another step.
       */
      showVisualOfStepId?: string;
      effects?: {
          elementId: string
          animation: ({
              type: "replace";
              newElement: string;
          } | {
              type: "highlight";
          } | {
              type: "move";
              x: number;
              y: number;
          })
      }[]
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
    boardContent?: {
        type: BoardContentType,
        content?: any
    },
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
    correctionPatches: any,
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
        type: "question" | "question_group" | "unknown";
        blockType: BlockType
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
        parentId?: string | null;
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
        summary: string;
    }[];
    knowledgeItems: {
        subjectKey: string;
        topicId: string;
        id: string;
        type: KnowledgeItem["type"];
        name: string;
        presentation: string;
        importance: KnowledgeItemE["data"]["importance"];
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


export type GenerateFlashcardsInput = {
    practiceUid: string;
}
export type GenerateFlashcardsOutput = {
    flashcards: {
        front: FlashcardE["data"]["front"];
        back: FlashcardE["data"]["back"];
        reversed: FlashcardE["data"]["reversed"];
        relatedKnowledgeItemIds: string[];
    }[];
}

export type GenerateQuizInput = {
    practiceUid: string;
}
export type GenerateQuizOutput = {
    questions: {
        prompt: string;
        hint: string;
        relatedKnowledgeItemIds: string[];
        
        // type: QuizQuestionType;
        // options?: QuizOption;
        // correctCount?: number;
        // template?: string;
        // blanks?: {
        //     id: string;
        //     choices: QuizOption[]
        // }[]
        // left?: QuizOption[]
        // right?: QuizOption[]
        // maxLength?: number;

        content: QuizQuestionContent & {

            solution: DistributiveOmit<QuizSolution, 'type'>
        }

    }[];
}


export type AnalyzeBookTextStep1Input = {
    bookUid: string;
    
}
export type AnalyzeBookTextStep1Output = {
    language: Lang;
    bookTitle: string;
    bookSubtitle: string;
    sections: Section[];
    pages: Page[];
}

export type AnalyzeBookTextStep2Input = {
    bookUid: string;
    
}
export type AnalyzeBookTextStep2Output = {
    topics: Topic[];
}
