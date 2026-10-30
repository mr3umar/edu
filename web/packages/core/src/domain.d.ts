import * as _dija_gormic_service_kit_domain from '@dija/gormic-service-kit-domain';
import { Fetch as Fetch$1, ListQueryParams as ListQueryParams$1 } from '@dija/gormic-service-kit-domain';
import * as _gormic_utils_public from '@gormic/utils-public';
import * as _dija_taj_data_services from '@dija/taj-data-services';
import { ItemPK, MetaData } from '@dija/taj-data-services';
import OpenAI from 'openai';
import { ResponsesWS } from 'openai/resources/responses/ws';
import * as _dija_gormic_cloud_public from '@dija/gormic-cloud-public';

type Def$2b = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: 'UNAUTHORIZED';
    WarningCodes: never;
};

/**
 * Restores an archived user.
 */
type Def$2a = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

/**
 * Archives a specific user.
 */
type Def$29 = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$28 = {
    Params: {
        uid: string;
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: never;
};

type PageE = {
    pk: ItemPK;
    data: {
        pageNumber?: string;
        width: number;
        height: number;
        fileSize: number;
        sectionId?: string;
        textExtracted?: boolean;
    };
    meta: MetaData;
    links: {
        analysisTask?: ItemPK;
    };
};
declare enum PageLinkKeys {
    analysisTask = "analysisTask"
}
declare enum PageChildsKeys {
}
type PageM = PageE['data'] & PageE['meta'] & {
    uid: string;
    id: string;
    index: number;
    imageUrl: string;
    analysisTaskUid?: string;
};
declare const mapPage: (entity: PageE, host: string) => PageM;
declare const PageId: {
    parse: (uid: string) => {
        bookUid: string;
        pageIndex: number;
    };
    toUid: (bookUid: string, index: number) => string;
};

type SectionE = {
    pk: ItemPK;
    data: {
        title?: string;
    };
    meta: MetaData;
    links: {};
};
type SectionM = SectionE['data'] & SectionE['meta'] & {
    uid: string;
    id: string;
    index: number;
};

type BookE = {
    pk: ItemPK;
    data: {
        title?: string;
        language?: 'en' | 'ar';
        pagesCount?: number;
        archivedAt?: string | null;
        archivedBy?: string | null;
        archivedVia?: string | null;
    };
    meta: MetaData;
    links: {
        user: ItemPK;
        pdf?: ItemPK;
    };
    childs: {
        sections: SectionE[];
        pages: PageE[];
    };
};
declare enum BookLinkKeys {
    pdf = "pdf",
    user = "user"
}
declare enum BookChildsKeys {
    sections = "sections",
    pages = "pages"
}
type BookM = BookE['data'] & BookE['meta'] & {
    uid: string;
    userUid: string;
    pdfUploadUid?: string;
    sections: SectionM[];
    pages: PageM[];
    thumbnailUrl: string;
    status: 'parsing' | 'analyzing' | 'finalizing' | 'completed';
    /**
     * out of 100
     */
    statusProgress: number;
};
declare const STATUS_PORTION: {
    uploading: number;
    parsing: number;
    extracting: number;
    analyzing: number;
};
declare const mapBook: (item: BookE, host: string) => BookM;

type UploadE = {
    pk: ItemPK;
    data: {
        fileName?: string;
        size?: number;
        type: 'pdf' | 'conv-image' | 'assistant-audio';
    };
    meta: MetaData;
    links: {
        book?: ItemPK;
        conversation?: ItemPK;
    };
};
type UploadM = UploadE['data'] & UploadE['meta'] & {
    uid: string;
    bookUid?: string;
    conversationUid?: string;
    url: string;
};

type Errors = 'UnknownError' | 'ParamMissingError' | 'NotFoundError' | 'InvalidOTP' | 'InvalidMobile' | 'HTTPError' | 'CancelReservation' | 'GetReservation';
type ServiceError<ServiceDefT extends ServiceDef, ServerErrorT = any> = {
    code: 'UnknownError' | 'ParamMissingError' | 'InvalidParamError' | 'ServerError' | 'Locked' | ServiceDefT['ErrorCodes'] | keyof ServerErrorT;
    description?: string;
    details?: string;
    missingParams?: ('*' | keyof ServiceDefT['Params'])[];
    origin?: any;
    serverError?: ServerErrorT;
} & ServiceDefT["Errors"];
declare class HTTPError extends Error implements ServiceError<any> {
    code: number;
    description: string;
    origin: any;
    service: string;
    type: Errors;
    constructor(code: number, description: string, origin: any);
}
type Service<ServiceT extends {
    Params: any;
    Data: any;
    ErrorCodes?: any;
    WarningCodes?: any;
}, ServerErrorT = any, ScopeT = any> = (params: ServiceT['Params'], scope: ScopeT, options?: ServiceOptions) => Promise<ServiceResult<ServiceT, ServerErrorT>>;
type ServiceOptions = {
    cache?: {
        key?: string;
        keyParam?: string;
        fallback: 'last';
        ttl: number;
    };
};
type ServiceResultOld = {
    app: string;
    service: string;
};
type ServiceResult<ServiceT extends {
    Params: any;
    Data: any;
    ErrorCodes?: any;
    WarningCodes?: any;
}, ServerErrorT = any> = {
    app: string;
    service: string;
    data: ServiceT['Data'];
    requestId?: string;
    error?: {
        code: 'UnknownError' | 'ParamMissingError' | 'ServerError' | 'Locked' | ServiceT['ErrorCodes'];
        description?: string;
        missingParams?: ('*' | keyof ServiceT['Params'])[];
        origin?: any;
        serverError?: ServerErrorT;
    };
    warnings: ServiceWarning<ServiceT>[];
    info?: {
        description?: string;
        data?: any;
    }[];
};
type Fetch = <T>(options: {
    url?: string;
    method: 'POST' | 'GET' | 'PUT' | 'PATCH';
    path: string;
    headers: {
        [key: string]: string;
    };
    body?: any;
    returnType?: 'string' | 'buffer' | 'base64';
}) => Promise<{
    statusCode?: number;
    data?: T;
    error?: HTTPError;
}>;
type ServiceDef = {
    Params: any;
    Data: any;
    ErrorCodes?: any;
    WarningCodes?: any;
    Errors?: any;
};
type ServiceWarning<ServiceDefT extends ServiceDef, ServerErrorT = any> = {
    code: 'Unknown' | ServiceDefT['WarningCodes'];
    description?: string;
    origin?: any;
};
declare class ServiceErrorImpl<ServiceDefT extends ServiceDef, T2> extends Error {
    result: ServiceResult<ServiceDefT, T2>;
    params?: any | undefined;
    constructor(result: ServiceResult<ServiceDefT, T2>, params?: any | undefined);
}
declare function isServiceError<ServiceDefT extends ServiceDef>(error: ServiceErrorImpl<ServiceDefT, any> | Error): error is ServiceErrorImpl<ServiceDefT, any>;
declare function isServiceResult<ServiceDefT extends ServiceDef>(result: ServiceResult<ServiceDefT, any> | Error): result is ServiceResult<ServiceDefT, any>;
type AddLog = {
    Params: {
        app: string;
        service: string;
        requestId?: string;
        scope?: any;
        params?: any;
        data?: ServiceResult<any>['data'];
        error?: ServiceResult<any>['error'];
        warnings?: ServiceResult<any>['warnings'];
        info?: ServiceResult<any>['info'];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: never;
};
type ListQueryParams<TFilter extends Record<string, string | number | string[]>, TSort extends string> = {
    offset?: string;
    limit?: number;
    filter?: TFilter;
    sortBy?: TSort;
    sort?: 'ASC' | 'DESC';
};
type ListQueryResult<TFilter extends Record<string, string | number | string[]>, TSort extends string> = ListQueryParams<TFilter, TSort> & {
    total?: number;
};
type Scope = Record<string, any>;
type ExcelBook = {
    addWorksheet: (name: string, options?: {
        pageSetup: {
            paperSize: 9;
            orientation: "landscape" | "portrait";
        };
    }) => ExcelWorksheet;
    generateFile: () => Promise<ArrayBuffer>;
};
type ExcelWorksheet = {
    getRow: (index: number) => ExcelRow;
    getColumn: (index: number) => ExcelColumn;
    eachRow: (cb: (row: ExcelRow, rowNumber: number) => void) => void;
    addImage: (image: string, options: {
        tl: {
            col: number;
            row: number;
        };
        ext: {
            width: number;
            height: number;
        };
    }) => void;
    mergeCells: (top: number, left: number, bottom: number, right: number) => void;
};
type ExcelRow = {
    setValues: (values: string[]) => void;
    getFont: () => {
        bold?: boolean;
        size?: number;
    };
    setFont: (options: {
        bold?: boolean;
        size?: number;
    }) => void;
    setHeight: (value: number) => void;
    getCell: (letter: string) => ExcelCell;
    eachCell: (cb: (cell: ExcelCell, columnNumber: number) => void) => void;
};
type ExcelColumn = {
    setWidth: (value: number) => void;
};
type ExcelCell = {
    setValue: (value: any) => void;
    setBorder: (options: {
        top?: ExcelBorderStyle;
        bottom?: ExcelBorderStyle;
    }) => void;
    setAlignment: (options: {
        wrapText?: true;
        horizontal?: 'left' | 'center' | 'right' | 'fill' | 'justify' | 'centerContinuous' | 'distributed';
        vertical?: 'top' | 'middle' | 'bottom' | 'distributed' | 'justify';
    }) => void;
    setFill: (options: {
        type: 'pattern';
        pattern: 'solid';
        fgColor?: string;
        bgColor?: string;
    }) => void;
    setColor: (value: string) => void;
};
type ExcelBorderStyle = {
    style?: 'thin' | 'medium' | 'thick';
    color?: {
        argb: string;
    };
};
type SocketNewStepMessage = {
    event: "new-step";
    requestId: string;
    stepId: string;
    stepIndex: number;
    linesIds: string[];
    boardData?: {
        type: "general" | 'math.longDivision';
        content: {
            html: string;
        } | any;
    };
};
type SocketNewAudioStreamMessage = {
    event: "new-audio-stream";
    requestId: string;
    stepId: string;
    /**
     * Local ID
     */
    lineId: string;
    /**
     * html support like step text before
     */
    text: string;
    lang: "ar" | "en";
    wordsIds: string[];
    lineClassName?: string;
    partId?: string;
};
type SocketAudioChunkMessage = {
    event: "audio";
    requestId: string;
    data?: string;
    seq: number;
    stepId: string;
    lineId: string;
    completed: boolean;
};
type SocketShowOptionsMessage = {
    event: "show-options";
    requestId: string;
    options: string[];
};
/** IANA time zone of the learner's device, e.g. "Asia/Riyadh". Decides where days and weeks start. */
type TimeZone = string;
/** ISO 8601 date-time. */
type DateTime = string;
/** A calendar date in the learner's time zone, "YYYY-MM-DD". */
type LocalDate = string;
type RichText = string;
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

declare namespace Context {
    type GetEnvTarget = (scope: Scope) => 'PROD' | 'TEST' | 'DEV';
    type GetUserId = (scope: Scope) => Promise<string | undefined>;
    type getProfileUid = (scope: Scope) => Promise<string | undefined>;
    type GetClientIamId = (scope: any) => Promise<string>;
    type GetClientUserId = (scope: any) => Promise<string>;
    type getClientLanguage = (scope: any) => Promise<string>;
    type GetSource = (scope: any) => Promise<string | undefined>;
    type Fetch = Fetch$1;
    type Encrypt = (scope: any, data: Record<string, any>, options: {
        expiresIn?: number;
    }) => Promise<string>;
    type Decrypt = <T>(scope: any, token: string) => Promise<{
        data?: T;
        expired: boolean;
    }>;
    type CacheRepo = {
        set: (scope: Scope, key: string, value: any, ttl: number) => Promise<void>;
        get: <T>(scope: Scope, key: string) => Promise<T>;
        delete: (scope: Scope, key: string) => Promise<void>;
    };
    type CreateExcelWorkbook = (scope: any) => ExcelBook;
    type GetIAMInstanceId = (scope: any) => Promise<string>;
    type CallService = (scope: any, instanceId: string, serviceName: string, params: ServiceDef["Params"]) => Promise<ServiceResult<ServiceDef>>;
    type AppendFile = (scope: any, type: "pdf" | 'conv-image' | 'assistant-audio', fileId: string, fileName: string | undefined, fileSize: number | undefined, isCompleted: boolean, chunkIndex?: number, data?: Buffer) => Promise<void>;
    type PdfToImages = (scope: any, fileId: string) => Promise<void>;
    type extractText = (scope: any, bookUid: string, pageIndex: number) => Promise<string>;
    type generateBookStructure = (scope: any, pageText: string[]) => Promise<{
        language: BookE["data"]["language"];
        bookTitle: string;
        sections: {
            sectionIndex: number;
            title: string;
        }[];
        pages: {
            pageIndex: number;
            sectionIndex: number;
        }[];
    }>;
    type sendToClient = (scope: any, data: Record<string, any>) => Promise<void>;
    type getOpenaiSession = (scope: any) => Promise<OpenAI>;
    type getOpenaiWS = (scope: any) => Promise<ResponsesWS>;
    type getPageImageBase64 = (scope: any, bookUid: string, pageIndex: number) => Promise<string>;
    type getUploadBase64 = (scope: any, type: UploadE["data"]["type"], uploadUid: string) => Promise<string>;
    type startTask = (scope: any, taskUid: string) => Promise<void>;
    type cancelTask = (scope: any, taskUid: string) => Promise<void>;
    type pauseTaskGroup = (scope: any, taskGroupUid: string) => Promise<void>;
    type resumeTaskGroup = (scope: any, taskGroupUid: string) => Promise<void>;
    type getTaskAbortContoller = (scope: any, taskUid: string) => Promise<AbortController>;
    type getHost = (scope: any) => Promise<string>;
}

/**
 * Lists all journeys for a specific customer
 */
type Def$27 = {
    Params: {
        userUid: string;
        query?: ListQueryParams$1<never, never>;
    };
    Data: {
        items: BookM[];
        next?: string;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type ListBooks = Def$27;
declare const listBooks: (context: {
    getUserId: Context.GetUserId;
    getHost: Context.getHost;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
}) => (params: {
    userUid: string;
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$27, any>>;

/**
 * Lists all journeys for a specific customer
 */
type Def$26 = {
    Params: {
        query?: ListQueryParams$1<never, never>;
    };
    Data: ListBooks["Data"];
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$25 = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type UserE = {
    pk: ItemPK;
    data: {
        name?: string;
        gender?: 'm' | 'f';
        /**
         * format YYYY
         */
        birthdYear?: string;
        preferedLang?: 'ar' | 'en';
        usageAnchorAt?: DateTime;
    };
    meta: MetaData;
    links: {
        email?: ItemPK;
        additionalProfiles?: ItemPK[];
        mainUser?: ItemPK;
    };
    childs: {};
};
declare enum UserLinkKeys {
    email = "email",
    mainUser = "mainUser"
}
declare enum UserChildsKeys {
}
type UserM = UserE['data'] & UserE['meta'] & {
    uid: string;
    email?: string;
    mainUser?: string;
    additionalProfileUids?: string[];
    usageAnchorAt: string;
};
declare const mapUser: (item: UserE) => UserM;

type PageAnalysisE1 = {
    pk: ItemPK;
    data: {
        parts: {
            id: string;
            type: "question" | "question_group";
            content: string;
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
        }[];
        words: {
            id: string;
            partId: string;
            text: string;
            x?: number;
            y?: number;
            width: number;
            height: number;
        }[];
    };
    meta: MetaData;
    links: {
        task: ItemPK;
    };
};
type PageAnalysisM = PageAnalysisE1['data'] & PageAnalysisE1['meta'] & {
    uid: string;
    taskUid?: string;
};
declare const mapPageAnalysis1: (item: PageAnalysisE1) => PageAnalysisM;

type BoardContentType = "general" | "math.longDivision";

type StepE<ChunkT = any> = {
    pk: ItemPK;
    data: {
        type: 'step';
        chunk: ChunkT;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type StepM = StepE['data'] & StepE['meta'] & {
    uid: string;
};

type KnowledgeItemE = {
    pk: ItemPK;
    data: {
        subjectKey: string;
        topicId?: string;
        type: KnowledgeItemType;
        name: string;
        description: string;
        importance: 'core' | 'important' | 'supporting' | 'incidental';
        translated?: {
            [key: string]: {
                name: string;
                description: string;
            };
        };
        pageIndexes?: number[];
    } & KnowledgeItemData;
    meta: MetaData;
    links: {};
    childs: {};
};
type KnowledgeItemM = KnowledgeItemE['data'] & KnowledgeItemE['meta'] & {
    uid: string;
    topicUid: string;
    resourceUid: string;
};
type KnowledgeItemType = 'term' | 'concept' | 'formula' | 'rule' | 'skill';
/**
 * Type-specific content of an item. Only `data` differs by type; everything the
 * lists and filters use is on the item itself.
 */
type KnowledgeItemData = {
    type: 'term';
} | {
    type: 'concept';
} | {
    type: 'formula';
    /** MathML, or plain text when it has no maths markup. */
    expression?: string;
} | {
    type: 'rule';
    statement?: string;
    example?: string;
} | {
    type: 'skill';
    steps?: string[];
};

type FlashcardE = {
    pk: ItemPK;
    data: {
        knowledgeItemUids: string[];
        /** 0-based position in the session. */
        order: number;
        front: FlashcardFace;
        back: FlashcardFace;
        /** Reversed: the description on the front, the name on the back. */
        reversed?: boolean;
        /** Set once rated. */
        rating?: FlashcardRating | null;
        ratedAt?: DateTime;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
declare enum FlashcardLinkKeys {
}
declare enum FlashcardChildsKeys {
    topics = "topics",
    items = "items"
}
type FlashcardM = FlashcardE['data'] & FlashcardE['meta'] & {
    uid: string;
};
declare const mapFlashcard: (item: FlashcardE) => FlashcardM;
/**
 * One side of a card. What goes on each side by item type (the server's):
 * - term: its name ↔ its description.
 * - concept: its name ↔ its description.
 * - formula: its name (and what it's for) ↔ the expression, with what each symbol means.
 * - rule: its name ↔ the statement, with the example.
 * - skill: its name ↔ the steps.
 * A card may also be reversed (description → name) for variety.
 */
type FlashcardFace = {
    text: RichText;
    /** A short line under the text, e.g. "Physics · Motion" on the front, the example on the back. */
    note?: RichText;
};
/**
 * How well the learner recalled the back, by their own rating after turning it.
 * - again: didn't know it (it comes back in this session, once, at the end).
 * - hard / good / easy: knew it, with that much effort.
 */
type FlashcardRating = 'again' | 'hard' | 'good' | 'easy';

type QuizQuestionE = {
    pk: ItemPK;
    data: {
        /** The items it checks (usually one; a match question may cover several). */
        knowledgeItemUids: string[];
        /** 0-based position in the session. */
        order: number;
        prompt: RichText;
        /** A nudge the learner can open before answering; using it is recorded. */
        hint?: RichText;
        content: QuizQuestionContent;
        /** The right answer, by type, returned once a question is answered. */
        solution: DistributiveOmit<QuizSolution, 'type'>;
        /** Set once answered or skipped. */
        answer?: QuizAnswer | null;
        result?: QuizResult | null;
        hintUsed?: boolean | null;
        skipped?: boolean | null;
        answeredAt?: DateTime | null;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
declare enum QuizQuestionLinkKeys {
}
declare enum QuizQuestionChildsKeys {
    topics = "topics",
    items = "items"
}
type QuizQuestionM = DistributiveOmit<QuizQuestionE['data'], 'solution'> & QuizQuestionE['meta'] & {
    uid: string;
    solution?: DistributiveOmit<QuizSolution, 'type'>;
};
declare const mapQuizQuestion: (item: QuizQuestionE) => QuizQuestionM;
/**
 * The question types known today. Open-ended like the item types: a client
 * that doesn't know one skips it (SkipQuizQuestion).
 * - singleChoice: one right option.
 * - multipleChoice: every right option (the question says how many).
 * - trueFalse: a statement; options are true and false.
 * - fillBlank: a sentence with blanks, each typed (or chosen from `choices`).
 * - order: put the options in order (a skill's steps, a process).
 * - match: pair each left item with a right one (terms ↔ meanings, symbols ↔ quantities).
 * - shortAnswer: a sentence or two, graded by the AI against the item.
 */
type QuizQuestionType = 'singleChoice' | 'multipleChoice' | 'trueFalse' | 'fillBlank' | 'order' | 'match' | 'shortAnswer';
/** An option to choose, order or match; its id is what an answer sends. */
type QuizOption = {
    id: string;
    text: RichText;
};
/**
 * What a question shows, by type. No answer key: answers are checked by the
 * server (AnswerQuizQuestion), so the right answer only comes back once
 * answered.
 */
type QuizQuestionContent = {
    type: 'singleChoice';
    options: QuizOption[];
} | {
    type: 'multipleChoice';
    options: QuizOption[];
    /** How many are right, for "Choose 2". */
    correctCount: number;
} | {
    type: 'trueFalse';
} | {
    type: 'fillBlank';
    /** The prompt with each blank as {{blankId}}, e.g. "Speed = {{b1}} ÷ {{b2}}". */
    template: RichText;
    blanks: {
        id: string;
        /** When set, the blank is chosen from these instead of typed. */
        choices?: QuizOption[];
    }[];
} | {
    type: 'order';
    /** Shuffled. */
    options: QuizOption[];
} | {
    type: 'match';
    /** Shuffled, each side. */
    left: QuizOption[];
    right: QuizOption[];
} | {
    type: 'shortAnswer';
    /** A guide to its length, in characters. */
    maxLength?: number;
};
/** What the learner answered, by type. */
type QuizAnswer = {
    type: 'singleChoice';
    optionId: string;
} | {
    type: 'multipleChoice';
    optionIds: string[];
} | {
    type: 'trueFalse';
    value: boolean;
} | {
    type: 'fillBlank';
    /** By blank id: the text typed, or a choice's id. */
    blanks: Record<string, string>;
} | {
    type: 'order';
    /** Every option id, in the learner's order. */
    optionIds: string[];
} | {
    type: 'match';
    /** Left id → right id. */
    pairs: Record<string, string>;
} | {
    type: 'shortAnswer';
    text: string;
};
/** The right answer, by type, returned once a question is answered. */
type QuizSolution = {
    type: 'singleChoice';
    optionId: string;
} | {
    type: 'multipleChoice';
    optionIds: string[];
} | {
    type: 'trueFalse';
    value: boolean;
} | {
    type: 'fillBlank';
    /** By blank id: the accepted answer shown (others may be accepted too). */
    blanks: {
        id: string;
        choiceId: string;
    }[];
} | {
    type: 'order';
    optionIds: string[];
} | {
    type: 'match';
    pairs: {
        leftId: string;
        rightId: string;
    }[];
} | {
    type: 'shortAnswer';
    /** A model answer. */
    text: RichText;
};
/** How an answer went. */
type QuizResult = {
    /** 1 right, 0 wrong; in between for part of it (some pairs, some blanks, a partly right short answer). */
    score: number;
    correct: boolean;
    solution: QuizSolution;
    /** Why, in the session's language: what was right, what wasn't, from the item. */
    explanation: RichText;
    /**
     * Per part, where the type has parts: option, blank or left ids → right or
     * not, so the client marks each one.
     */
    parts?: Record<string, boolean>;
};

type TaskE<InputT = Record<string, any>, OutputT = Record<string, any>> = {
    pk: ItemPK;
    data: {
        type: 'text-steps' | 'step-processing' | 'tts-prepare' | 'validate-board' | 'pre-tts' | 'tts' | 'uploaded-image' | 'analyze-page' | 'validate-page-part-analysis' | 'analyze-page-knowledge' | 'generate-flashcards' | 'generate-quiz';
        when: "next" | "immediate";
        status: 'pending' | 'running' | 'completed' | 'canceled' | 'failed';
        predecessorUids?: string[];
        input?: InputT;
        output?: OutputT;
        error?: {
            code: string;
            description: string;
        };
    };
    meta: MetaData;
    links: {};
    childs: {
        steps: StepE[];
    };
};
declare enum TaskLinkKeys {
}
declare enum TaskChildsKeys {
    steps = "steps"
}
type TaskM<InputT = any, OutputT = any> = TaskE<InputT, OutputT>['data'] & TaskE['meta'] & {
    uid: string;
    taskGroupUid: string;
    steps?: StepM[];
};
declare const mapTask: (item: TaskE) => TaskM<any, any>;
type TextStepsInput = {
    bookUid?: string;
    pageIndex?: number;
    stepUid?: string;
    userReqType?: 'clarify-part' | 'clarify-concept' | 'clarify-question' | 'options' | 'audio' | 'explain-term' | 'explain-concept';
    userText?: string;
    userAudioChunks?: string[];
    instructions?: string;
    assistant?: string;
    mode?: 'options';
};
type TextStepsOutput = {
    steps: TextStepOutputChunk[];
    options?: string[];
    title?: string;
    assessments?: {
        knowledgeItemId: string;
        understandingLevel: 'not-begin' | 'low' | 'medium' | 'high';
        justification: string;
    }[];
};
type TextStepOutputChunk = {
    stepIndex: number;
    stepId: string;
    lines: {
        lineId: string;
        lang: "ar" | "en";
        textToSay?: string;
        className?: string;
        partId?: string;
    }[];
    boardContent?: {
        type: BoardContentType;
        richHtmlWithSVGAndMathML?: string;
        content?: any;
    };
};
type TextStepInput = TextStepOutputChunk & {};
type TextStepOutput = {
    processedLines: {
        lineId: string;
        textToSay: string;
        wordsIds: string[];
    }[];
    options: string[];
};
type TTSPrepareInput = {
    lineId: string;
    text: string;
};
type TTSPrepareOutput = {
    text: string;
};
type ValidateBoardInput = {
    html: string;
};
type PreTTSInput = {
    lineId: string;
    text: string;
};
type PreTTSOutput = {
    text: string;
    cc: string;
};
type TTSInput = {
    lineId: string;
    text: string;
};
type TTSOutput = {
    uploadUid: string;
};
type UploadedImageInput = {
    uploadUid: string;
};
type AnalyzePageInput = {
    pageUid: string;
    imageWidth: number;
    imageHeight: number;
};
type AnalyzePageOutput = {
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
        }[];
        versions?: {
            key: string;
            content: string;
            rendered?: string;
            updateNote?: string;
            validCount?: number;
        }[];
        dir: "rtl" | "ltr";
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
        crop?: string;
    }[];
    words: {
        id: string;
        partId: string;
        text: string;
        x?: number;
        y?: number;
        width: number;
        height: number;
    }[];
};
type ValidatePageAnalysisInput = {
    pageUid: string;
};
type ValidatePageAnalysisOutput = {
    correctedParts: {
        id: string;
        content: string;
    }[];
};
type ValidatePagePartAnalysisInput = {
    pageUid: string;
    partId: string;
};
type ValidatePagePartAnalysisOutput = {
    crop: string;
    attempts: {
        key: string;
        content: AnalyzePageOutput["parts"]["0"]["content"];
        rendered: NonNullable<AnalyzePageOutput["parts"]["0"]["rendered"]>;
        updateNote: string;
        validCount: number;
    }[];
};
type AnalyzePageKnowledgeInput = {};
type AnalyzePageKnowledgeOutput = {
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
        importance: KnowledgeItemE["data"]["importance"];
    }[];
};
type MatchKnowledgeInput = {};
type MatchKnowledgeOutput = {
    topics: {
        id: string;
        matchId?: string;
    }[];
    knowledgeItems: {
        id: string;
        matchId?: string;
    }[];
};
type GenerateFlashcardsInput = {
    practiceUid: string;
};
type GenerateFlashcardsOutput = {
    flashcards: {
        front: FlashcardE["data"]["front"];
        back: FlashcardE["data"]["back"];
        reversed: FlashcardE["data"]["reversed"];
        relatedKnowledgeItemIds: string[];
    }[];
};
type GenerateQuizInput = {
    practiceUid: string;
};
type GenerateQuizOutput = {
    questions: {
        prompt: string;
        hint: string;
        relatedKnowledgeItemIds: string[];
        content: QuizQuestionContent & {
            solution: DistributiveOmit<QuizSolution, 'type'>;
        };
    }[];
};

type KnowledgeItemAssessmentE = {
    pk: ItemPK;
    data: {
        knowledgeItemUid: string;
        level: 'low' | 'medium' | 'high';
        justification: string;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type KnowledgeItemAssessmentM = KnowledgeItemAssessmentE['data'] & KnowledgeItemAssessmentE['meta'] & {
    uid: string;
    knowledgeUid: string;
    score: number;
};

type PracticeE = {
    pk: ItemPK;
    data: {
        kind: PracticeKind;
        scope?: PracticeScope;
        focus?: PracticeFocus;
        /** The app's language at start (instructions, feedback, explanations). */
        language: string;
        timeZone: TimeZone;
        status: PracticeStatus;
        /** The items picked, in order (≤ the count asked for). */
        knowledgeItemUids: string[];
        finishedAt?: DateTime | null;
        error?: {
            code: 'NoItems' | 'GenerationFailed';
            description: string;
        } | null;
        count: number;
        questionTypes?: QuizQuestionType[];
    };
    meta: MetaData;
    links: {};
    childs: {
        flashcards?: FlashcardE[];
        quizQuestions?: QuizQuestionE[];
    };
};
declare enum PracticeLinkKeys {
}
declare enum PracticeChildsKeys {
    flashcards = "flashcards",
    quizQuestions = "quizQuestions"
}
type PracticeM<ExtraT> = PracticeE['data'] & PracticeE['meta'] & {
    uid: string;
    userUid: string;
    /** Seconds from start to the last answer. */
    durationSeconds: number;
    extra?: ExtraT;
};
declare const mapPractice: (item: PracticeE) => PracticeM<any>;
type PracticeKind = 'flashcards' | 'quiz';
/**
 * Which items to practise. The fields narrow each other (a topic within a
 * plan…); none at all means across everything the learner has.
 */
type PracticeScope = {
    subjectKey?: string;
    topicUid?: string;
    resourceUid?: string;
    /** With resourceUid: a page range (the reader's), inclusive. */
    fromPageIndex?: number;
    toPageIndex?: number;
    targetUid?: string;
    /** Exactly these items (the item sheet's "Test me": one). */
    knowledgeItemUids?: string[];
};
/**
 * Which of the scope's items, before `count` picks from them.
 * - due (TBD): flashcards due for review (FlashcardScheduleE.dueAt ≤ now), then new ones.
 * - weak: the lowest levels first (low, then medium), then not yet assessed.
 * - learned: medium or high only.
 * - all: every item in the scope, learned or not.
 * Default: 'due' for flashcards, 'weak' for a quiz.
 */
type PracticeFocus = 'weak' | 'learned' | 'all';
/**
 * - preparing: the cards or questions are being written (by the AI, from the
 *   items); a 'practice' socket message says when it's ready or failed.
 * - ready: nothing answered yet.
 * - inProgress: at least one card rated or question answered.
 * - finished: FinishPractice was called, or the last one was answered.
 * - abandoned: not finished within 24h of its last answer.
 * - failed: couldn't be prepared (see `failure`).
 */
type PracticeStatus = 'preparing' | 'ready' | 'inProgress' | 'finished' | 'abandoned' | 'failed';
/** A finished session in numbers, for its last screen. */
type FlashcardsPractice = {
    flashcards?: FlashcardM[];
    total: number;
    done: number;
    /** Flashcards': how many of each rating (first ratings, not repeats). */
    ratings?: Record<FlashcardRating, number>;
    /** Per item: its level before and after (a quiz may change it). */
    items: {
        knowledgeItemUid: string;
        from?: KnowledgeItemAssessmentE["data"]["level"];
        to?: KnowledgeItemAssessmentE["data"]["level"];
    }[];
    /** Items that became learned (medium or high) in it. */
    newlyLearned: number;
};
/** A finished session in numbers, for its last screen. */
type QuizPractice = {
    quizQuestions?: QuizQuestionM[];
    total: number;
    done: number;
    /** A quiz's. */
    score?: number;
    /** Per item: its level before and after (a quiz may change it). */
    items: {
        knowledgeItemUid: string;
        from?: KnowledgeItemAssessmentE["data"]["level"];
        to?: KnowledgeItemAssessmentE["data"]["level"];
    }[];
    /** Items that became learned (medium or high) in it. */
    newlyLearned: number;
};

/**
 * Returns a specific book
 */
type Def$24 = {
    Params: {
        uid: string;
    };
    Data: {
        item: BookM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$23 = {
    Params: {
        uid: string;
        title?: BookE["data"]["title"];
        language?: BookE["data"]["language"];
        pagesCount?: BookE["data"]["pagesCount"];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type Def$22 = {
    Params: {
        id?: string;
        title?: BookE["data"]["title"];
        language?: BookE["data"]["language"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

/**
 * Returns a specific book
 */
type Def$21 = {
    Params: {
        uid: string;
    };
    Data: {
        knowledgeItems: KnowledgeItemM[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$20 = {
    Params: {
        pageUid: string;
        partId: string;
    };
    Data: {
        taskUid: string;
    };
    ErrorCodes: never;
};

/**
 * Returns a specific book
 */
type Def$1$ = {
    Params: {
        uid: string;
        include?: ("versions" | "rendered" | "crop")[];
    };
    Data: {
        task: TaskM<AnalyzePageInput, AnalyzePageOutput>;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$1_ = {
    Params: {
        uid: string;
    };
    Data: {
        taskUid: string;
    };
    ErrorCodes: 'LOCKED';
};

type Def$1Z = {
    Params: {
        uid: string;
        width?: PageE["data"]["width"];
        height?: PageE["data"]["height"];
        fileSize?: PageE["data"]["fileSize"];
        pageNumber?: PageE["data"]["pageNumber"];
        sectionId?: PageE["data"]["sectionId"];
        textExtracted?: PageE["data"]["textExtracted"];
        analysisTaskUid?: string;
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type Def$1Y = {
    Params: {
        bookUid: string;
        pageIndex: number;
        width: PageE["data"]["width"];
        height: PageE["data"]["height"];
        fileSize: PageE["data"]["fileSize"];
        pageNumber?: PageE["data"]["pageNumber"];
        sectionId?: PageE["data"]["sectionId"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$1X = {
    Params: {
        uploadUid: string;
        fileName: string;
        fileSize: number;
        chunkIndex?: number;
        chunk?: any;
        completed?: boolean;
    };
    Data: {
        uploadUid?: string;
        progressPercent: number;
    };
    ErrorCodes: never;
};

type Def$1W = {
    Params: {
        uploadUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$1V = {
    Params: {
        uploadUid: string;
        pageIndex: number;
        width: number;
        height: number;
        fileSize: number;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$1U = {
    Params: {
        uploadUid: string;
        title?: string;
        pagesCount: number;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$1T = {
    Params: {
        bookUid: string;
        uploadUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$1S = {
    Params: {
        uploadUid: string;
        fileName: string;
        fileSize: number;
        chunkIndex?: number;
        chunk?: any;
        completed?: boolean;
    };
    Data: {
        uploadUid?: string;
        progressPercent: number;
        bookUid?: string;
    };
    ErrorCodes: never;
};

/**
 * Returns a specific book
 */
type Def$1R = {
    Params: {
        uid: string;
    };
    Data: {
        item: UploadM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$1Q = {
    Params: {
        fileName?: UploadE["data"]["fileName"];
        fileSize?: UploadE["data"]["size"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$1P = {
    Params: {
        fileName: string;
        conversationUid: string;
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$1O = {
    Params: {
        fileName: string;
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$1N = {
    Params: {
        userUid: string;
    };
    Data: {
        weeklyUsagePercent: number;
    };
    ErrorCodes: never;
};

type Def$1M = {
    Params: {
        userUid: string;
        name: UserE["data"]["gender"];
        birthdYear: UserE["data"]["birthdYear"];
        gender: UserE["data"]["gender"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type Def$1L = {
    Params: {
        query?: ListQueryParams$1<never, never>;
    };
    Data: {
        items: UserM[];
        next?: string;
    };
    ErrorCodes: never;
};

type Def$1K = {
    Params: {
        uid: string;
        name?: UserE["data"]["gender"];
        gender?: UserE["data"]["gender"];
        birthdYear?: UserE["data"]["birthdYear"];
        preferedLang?: UserE["data"]["preferedLang"];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type UpdateUser = Def$1K;
declare const updateUser: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    uid: string;
    name?: UserE["data"]["gender"];
    gender?: UserE["data"]["gender"];
    birthdYear?: UserE["data"]["birthdYear"];
    preferedLang?: UserE["data"]["preferedLang"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1K, any>>;

type Def$1J = {
    Params: {
        name?: UserE["data"]["gender"];
        gender?: UserE["data"]["gender"];
        birthdYear?: UserE["data"]["birthdYear"];
        preferedLang?: UserE["data"]["preferedLang"];
    };
    Data: UpdateUser["Data"];
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type Def$1I = {
    Params: {
        oldPassword: string;
        newPassword: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1H = {
    Params: {
        token: string;
        newPassword: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1G = {
    Params: {
        email: string;
        token: string;
        otp: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1F = {
    Params: {
        email: string;
    };
    Data: {
        token: string;
    };
    ErrorCodes: never;
};

type Def$1E = {
    Params: {
        email: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1D = {
    Params: {
        refreshToken: string;
    };
    Data: {
        accessToken: string;
        /**
         * expiresIn in seconds
         */
        expiresIn: number;
    };
    ErrorCodes: never;
};

type Def$1C = {
    Params: {
        uid: string;
    };
    Data: {
        user: UserM;
        emailVerified: boolean;
    };
    ErrorCodes: never;
};

type GetUser = Def$1C;
declare const getUser: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1C, any>>;

type Def$1B = {
    Params: {};
    Data: GetUser["Data"];
    ErrorCodes: 'MISSING_TOKEN';
};

type Def$1A = {
    Params: {
        email: string;
    };
    Data: {
        user: UserM;
    };
    ErrorCodes: 'NOT_FOUND';
};

type Def$1z = {
    Params: {
        email: string;
        password: string;
    };
    Data: {
        user: UserM;
        emailVerified: boolean;
        accessToken: string;
        /**
         * expiresIn in seconds
         */
        expiresIn: number;
        refreshToken: string;
    };
    ErrorCodes: 'NOT_FOUND' | 'INCORRECT_CREDENTIAL';
};

type Def$1y = {
    Params: {
        email: string;
        password: string;
    };
    Data: {
        user: UserM;
        emailVerified: boolean;
    };
    ErrorCodes: 'ALREADY_REGISTERED';
};

type Def$1x = {
    Params: {
        bookUid: string;
        pageIndex: number;
        taskUid: string;
        parts: PageAnalysisE1["data"]["parts"];
        words: PageAnalysisE1["data"]["words"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type PageTextE = {
    pk: ItemPK;
    data: {
        text: string;
    };
    meta: MetaData;
    links: {};
};
type PageTextM = PageTextE['data'] & PageTextE['meta'] & {
    uid: string;
    index: number;
};

type BookTextE = {
    pk: ItemPK;
    data: {};
    meta: MetaData;
    links: {};
    childs: {
        pages: PageTextE[];
    };
};
type BookTextM = BookTextE['data'] & BookTextE['meta'] & {
    uid: string;
    pages: PageTextM[];
};

/**
 * Returns a specific book
 */
type Def$1w = {
    Params: {
        uid: string;
    };
    Data: {
        item: BookTextM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$1v = {
    Params: {
        bookUid: string;
        pageIndex: number;
        text: PageTextE["data"]["text"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$1u = {
    Params: {
        bookUid: string;
        sectionIndex: number;
        title: SectionE["data"]["title"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

/**
 * Lists all journeys for a specific customer
 */
type Def$1t = {
    Params: {
        conversationUid: string;
        userUid?: string;
    };
    Data: {
        messages: {
            uid: string;
            addedAt: string;
            bookUid?: string;
            pageIndex?: number;
            type: "page-image" | "page-analysis" | "user-text" | "instructions" | "assistant" | 'user-audio' | 'user-upload-image' | 'page-knowledge' | 'user-info';
            content?: string;
            imageUid?: string;
            imageBase64?: string;
            stepsCount?: number;
        }[];
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type ConversationE = {
    pk: ItemPK;
    data: {
        language: 'ar' | 'en';
        title?: string;
    };
    meta: MetaData;
    links: {
        user: ItemPK;
    };
    childs: {};
};
type ConversationM = ConversationE['data'] & ConversationE['meta'] & {
    uid: string;
    userUid: string;
};

/**
 * Returns a specific book
 */
type Def$1s = {
    Params: {
        uid: string;
    };
    Data: {
        item: ConversationM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/**
 * Lists all journeys for a specific customer
 */
type Def$1r = {
    Params: {
        query?: ListQueryParams$1<never, never>;
    };
    Data: {
        items: ConversationM[];
        next?: string;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

/**
 * Lists all journeys for a specific customer
 */
type Def$1q = {
    Params: {
        conversationUid: string;
    };
    Data: {
        messages: {
            uid: string;
            type: "user-text" | "assistant" | 'user-audio' | 'user-uploaded-image';
            userText?: string;
            assistant?: {
                bookUid?: string;
                pageIndex?: number;
                steps: TextStepOutputChunk[];
                options?: string[];
            };
            userUpload?: {
                type: "image";
                uid: string;
                url: string;
            };
            linesAudio?: {
                lineId: string;
                url: string;
            }[];
        }[];
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$1p = {
    Params: {
        uid: string;
        language?: ConversationE["data"]["language"];
        title?: ConversationE["data"]["title"];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type Def$1o = {
    Params: {
        language: ConversationE["data"]["language"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type MessageE = {
    pk: ItemPK;
    data: {
        bookUid?: string;
        pageIndex?: number;
        stepUid?: string;
        userReqType?: 'clarify-part' | 'clarify-concept' | 'clarify-question' | 'options' | 'audio';
        userText?: string;
        instructions?: string;
        assistant?: string;
    };
    meta: MetaData;
    links: {};
    childs: {};
};

type Def$1n = {
    Params: {
        conversationUid: string;
        requestId: string;
        language: ConversationE['data']["language"];
        bookUid?: MessageE['data']["bookUid"];
        pageIndex?: MessageE['data']["pageIndex"];
        stepId?: MessageE['data']["stepUid"];
        event?: 'audio' | 'json' | 'cancel' | 'pause' | 'resume';
        recordingId?: boolean;
        preroll?: boolean;
        data?: string;
        ended?: boolean;
        avgIsSpeech: number;
        loudnessDbfs: number;
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: never;
};

type TaskGroupE = {
    pk: ItemPK;
    data: {
        clientRequestId?: string;
        status: 'running' | 'completed' | 'canceled' | 'paused';
        completedAt?: string;
    };
    meta: MetaData;
    links: {
        conversation?: ItemPK;
    };
    childs: {
        tasks: TaskE[];
    };
};
type TaskGroupM = TaskGroupE['data'] & TaskGroupE['meta'] & {
    uid: string;
    conversationUid?: string;
    tasks: TaskM[];
};

/**
 * Lists all journeys for a specific customer
 */
type Def$1m = {
    Params: {
        conversationUid: string;
        query?: ListQueryParams$1<never, never>;
    };
    Data: {
        items: TaskGroupM[];
        next?: string;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

/**
 * Lists all journeys for a specific customer
 */
type Def$1l = {
    Params: {
        conversationUid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

/**
 * Lists all journeys for a specific customer
 */
type Def$1k = {
    Params: {
        conversationUid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

/**
 * Lists all journeys for a specific customer
 */
type Def$1j = {
    Params: {
        conversationUid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$1i = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1h = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1g = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

/**
 * Returns a specific book
 */
type Def$1f = {
    Params: {
        uid: string;
    };
    Data: {
        item: TaskGroupM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$1e = {
    Params: {
        uid: string;
        status: TaskGroupE["data"]["status"];
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1d = {
    Params: {
        conversationUid?: string;
        clientRequestId?: TaskGroupE["data"]["clientRequestId"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$1c = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1b = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$1a = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$19 = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$18 = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$17 = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$16 = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$15 = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$14 = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$13 = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$12 = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$11 = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$10 = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$$ = {
    Params: {
        taskUid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: 'UNSUPPORTED_TASK_TYPE';
};

/**
 * Returns a specific book
 */
type Def$_ = {
    Params: {
        uid: string;
        include?: ("taskGroup" | "predecessors")[];
    };
    Data: {
        task: TaskM;
        taskGroup?: TaskGroupM;
        predecessors?: TaskM[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$Z = {
    Params: {
        uid: string;
        status?: TaskE["data"]["status"];
        input?: TaskE["data"]["input"];
        output?: TaskE["data"]["output"];
        error?: TaskE["data"]["error"];
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$Y = {
    Params: {
        taskGroupUid: string;
        type: TaskE["data"]["type"];
        predecessorUids?: string[];
        when: TaskE["data"]["when"];
        input: TaskE["data"]["input"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$X = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$W = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: {
            text: string;
            cc: string;
        };
    };
    ErrorCodes: never;
};

type Def$V = {
    Params: {
        taskUid: string;
        chunkIndex: number;
        chunk?: Buffer<ArrayBuffer>;
        completed: boolean;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$U = {
    Params: {
        taskUid: string;
        conversationUid: string;
        type: StepE["data"]["type"];
        chunk: TextStepOutputChunk;
    };
    Data: {};
    ErrorCodes: never;
};

type UsageEntryE = {
    pk: ItemPK;
    data: {
        profileUid: string;
        model: string;
        task: 'stt' | 'tts' | 'tts-prepare' | 'teaching' | 'book-structure' | 'board-content-validate' | 'board-html-prettier' | 'board-long-div' | 'board-long-multiply' | 'analyze-page' | 'validate-page-analysis' | 'analyze-knowldge' | 'match-knowldge' | 'simple-answer' | 'validate-part-analysis';
        type: 'tokens' | 'per-audio' | 'per-charachter';
        cost: number;
        tokens?: {
            input: number;
            cachedInput: number;
            output: number;
        };
        charactersCount?: number;
        audioMin?: number;
        info?: string;
    };
    meta: MetaData;
    links: {};
    childs: {};
};

type Def$T = {
    Params: {
        userUid?: string;
        profileUid?: string;
        model: UsageEntryE["data"]["model"];
        task: UsageEntryE["data"]["task"];
        type: UsageEntryE["data"]["type"];
        cost: UsageEntryE["data"]["cost"];
        tokens?: UsageEntryE["data"]["tokens"];
        charactersCount?: UsageEntryE["data"]["charactersCount"];
        audioMin?: UsageEntryE["data"]["audioMin"];
        info?: UsageEntryE["data"]["info"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type UsageDailySummaryE = {
    pk: ItemPK;
    data: {};
    meta: MetaData;
    links: {};
    childs: {};
};
type UsageDailySummaryM = UsageDailySummaryE['data'] & UsageDailySummaryE['meta'] & {
    uid: string;
    userUid: string;
    keyTime: string;
};

type Def$S = {
    Params: {
        userUid: string;
        query?: ListQueryParams$1<never, never>;
    };
    Data: {
        items: UsageDailySummaryM[];
        next?: string;
    };
    ErrorCodes: never;
};

type KnowledgeTopicE = {
    pk: ItemPK;
    data: {
        subjectKey: string;
        name: string;
        description: string;
        translated?: {
            [key: string]: {
                name: string;
                description: string;
            };
        };
        order?: number;
        pageIndexes?: number[];
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type KnowledgeTopicM = KnowledgeTopicE['data'] & KnowledgeTopicE['meta'] & {
    uid: string;
};

type Def$R = {
    Params: {
        userUid: string;
        groupBy?: 'topic';
        query?: ListQueryParams$1<ListKnowledgeItemsFilter, 'learnedAt' | 'title'>;
        include?: ("topics")[];
    };
    Data: {
        items: KnowledgeItemM[];
        groups?: {
            subjectKey: string;
            topicUid?: string;
            count: number;
        }[];
        next?: string;
        topics?: KnowledgeTopicM[];
        assessmentItems: KnowledgeItemAssessmentM[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
type ListKnowledgeItemsFilter = {
    subjectKey?: string;
    topicUid?: string;
    type?: string;
    resourceUid?: string;
    /** Default: medium and high. */
    level?: KnowledgeItemAssessmentE["data"]["level"];
    /** learnedAt range, e.g. a week from the journey. */
    learnedFrom?: DateTime;
    learnedTo?: DateTime;
    targetUid?: string;
};

type Def$Q = {
    Params: {
        uid: string;
        name?: KnowledgeItemE["data"]["name"];
        description?: KnowledgeItemE["data"]["description"];
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type Def$P = {
    Params: {
        uid: string;
        name?: KnowledgeItemE["data"]["name"];
        description?: KnowledgeItemE["data"]["description"];
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type Def$O = {
    Params: {
        knowledgeUid: string;
        subjectKey: string;
        id: string;
        name: KnowledgeTopicE["data"]["name"];
        description: KnowledgeTopicE["data"]["description"];
        pageIndexes?: KnowledgeTopicE["data"]["pageIndexes"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$N = {
    Params: {
        knowledgeUid: string;
        subjectKey: string;
        topicId: string;
        id: string;
        type: KnowledgeItemType;
        name: KnowledgeItemE["data"]["name"];
        description: KnowledgeItemE["data"]["description"];
        importance: KnowledgeItemE["data"]["importance"];
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$M = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$L = {
    Params: {
        resourceUid: string;
        resourceType: 'book' | 'image';
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type KnowledgeE = {
    pk: ItemPK;
    data: {
        resourceType: 'book' | 'image';
    };
    meta: MetaData;
    links: {};
    childs: {
        topics: KnowledgeTopicE[];
        items: KnowledgeItemE[];
    };
};
type KnowledgeM = KnowledgeE['data'] & KnowledgeE['meta'] & {
    uid: string;
    topics: KnowledgeTopicM[];
    items: KnowledgeItemM[];
};

/**
 * Returns a specific book
 */
type Def$K = {
    Params: {
        uid: string;
    };
    Data: {
        item: KnowledgeM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$J = {
    Params: {
        /** The active profile, else the account. */
        userUid: string;
        timeZone: TimeZone;
    };
    Data: {
        week: {
            start: LocalDate;
            learned: number;
            /** The week before, for "+8 vs last week". */
            previous: number;
        };
        streak: {
            /** Consecutive days with at least one item learned, today or yesterday included. */
            current: number;
            best: number;
            /** The current week, one per day, in order. */
            days: {
                date: LocalDate;
                active: boolean;
            }[];
        };
        learned: number;
        continue?: {
            resourceUid: string;
            resourceTitle: string;
            pageIndex: number;
            at: DateTime;
        };
        subjects: {
            subjectKey: string;
            learned: number;
            /** Topics with at least one learned item. */
            topics: number;
        }[];
        resources: {
            resourceUid: string;
            learned: number;
        }[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$I = {
    Params: {
        userUid: string;
        timeZone: TimeZone;
        granularity: 'week' | 'month';
        /** How many periods, up to now. Default 8, max 52. */
        count?: number;
        subjectKey?: string;
        resourceUid?: string;
    };
    Data: {
        /** Learned since the first item. */
        total: number;
        since?: DateTime;
        buckets: {
            start: LocalDate;
            end: LocalDate;
            learned: number;
        }[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/**
 * Lists all journeys for a specific customer
 */
type Def$H = {
    Params: {
        userUid: string;
        resourceUid: string;
        include?: ('topics')[];
    };
    Data: {
        knowledgeItems: (KnowledgeItemM & {
            level?: KnowledgeItemAssessmentE['data']["level"];
        })[];
        topics?: KnowledgeTopicM[];
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type KnowledgeAssessmentE = {
    pk: ItemPK;
    data: {};
    meta: MetaData;
    links: {};
    childs: {
        items: KnowledgeItemAssessmentE[];
    };
};
type KnowledgeAssessmentM = KnowledgeAssessmentE['data'] & KnowledgeAssessmentE['meta'] & {
    uid: string;
    items: KnowledgeItemAssessmentM[];
    aggItems: KnowledgeItemAssessmentM[];
};

/**
 * Lists all journeys for a specific customer
 */
type Def$G = {
    Params: {
        userUid: string;
        query?: ListQueryParams$1<never, never>;
    };
    Data: {
        items: KnowledgeAssessmentM[];
        next?: string;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

/**
 * Returns a specific book
 */
type Def$F = {
    Params: {
        uid: string;
    };
    Data: {
        item: KnowledgeAssessmentM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$E = {
    Params: {
        userUid: string;
        knowledgeItemUid: string;
        level: KnowledgeItemAssessmentE["data"]["level"];
        justification: KnowledgeItemAssessmentE["data"]["justification"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$D = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type TargetDurationUnit = 'day' | 'week' | 'month';
type TargetStatus = 'ahead' | 'onTrack' | 'behind' | 'overdue' | 'done';
type TargetE = {
    pk: ItemPK;
    data: {
        /**
         * currently only book targets supported
         */
        type: 'book';
        /**
         * when type is book
         */
        fromPageIndex?: number;
        /**
         * when type is book
         */
        toPageIndex?: number;
        duration: {
            value: number;
            unit: TargetDurationUnit;
        };
        startAt: DateTime;
        /** startAt + duration, end of that day in the learner's time zone. */
        dueAt: DateTime;
        timeZone: TimeZone;
        completedAt?: DateTime;
        archived?: boolean;
    };
    meta: MetaData;
    links: {
        book: ItemPK;
    };
    childs: {};
};
type TargetM = TargetE['data'] & TargetE['meta'] & {
    uid: string;
    userUid: string;
    /**
     * when type is book
     */
    bookUid?: string;
    daysElapsed: number;
    daysLeft: number;
};
type TargetProgress = {
    targetUid: string;
    /** Items on the page range: fixed at creation, updated if the pages are analysed again. */
    total: number;
    /** Of those, learned (medium or high). */
    learned: number;
    /** Items learned per day in this target, averaged over the last 7 days. */
    pacePerDay: number;
    /** (total − learned) ÷ days left; 0 when done. */
    neededPerDay: number;
    status: TargetStatus;
};

/**
 * Returns a specific target
 */
type Def$C = {
    Params: {
        uid: string;
        include?: ('book' | 'progress')[];
    };
    Data: {
        item: TargetM;
        book?: BookM;
        targetProgress?: TargetProgress;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$B = {
    Params: {
        userUid: string;
        timeZone?: TimeZone;
        query?: ListQueryParams$1<ListTargetsFilter, never>;
        include?: ('books' | 'progress')[];
    };
    Data: {
        items: TargetM[];
        next?: string;
        books?: BookM[];
        targetProgresses?: TargetProgress[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
type ListTargetsFilter = {
    status?: TargetStatus[];
    resourceUid?: string;
    archived?: boolean;
};

type Def$A = {
    Params: {
        uid: string;
        fromPageIndex?: TargetE["data"]["fromPageIndex"];
        toPageIndex?: TargetE["data"]["toPageIndex"];
        duration?: TargetE["data"]["duration"];
        startAt?: TargetE["data"]["startAt"];
        dueAt?: TargetE["data"]["dueAt"];
        timeZone?: TargetE["data"]["timeZone"];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type Def$z = {
    Params: {
        profileUid: string;
        type: TargetE["data"]["type"];
        bookUid?: string;
        fromPageIndex?: TargetE["data"]["fromPageIndex"];
        toPageIndex?: TargetE["data"]["toPageIndex"];
        duration: TargetE["data"]["duration"];
        startAt: TargetE["data"]["startAt"];
        dueAt: TargetE["data"]["dueAt"];
        timeZone: TargetE["data"]["timeZone"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type SubjectE = {
    pk: ItemPK;
    data: {
        uid: string;
        key: string;
        name?: {
            [key: string]: string;
        };
        color: string;
        tints: {
            "light": {
                "tint": string;
                "ink": string;
            };
            "dark": {
                "tint": string;
                "ink": string;
            };
        };
        icon?: string;
        order: number;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type SubjectM = SubjectE['data'] & SubjectE['meta'] & {
    uid: string;
};

type Def$y = {
    Params: {
        userUid: string;
        query?: ListQueryParams$1<never, never>;
    };
    Data: {
        items: SubjectM[];
        next?: string;
    };
    ErrorCodes: never;
};

type Def$x = {
    Params: {
        taskUid: string;
        count: number;
        userInput: string;
    };
    Data: GenerateQuizOutput & {};
    ErrorCodes: never;
};

type Def$w = {
    Params: {
        taskUid: string;
        count: number;
        userInput: string;
    };
    Data: GenerateFlashcardsOutput & {};
    ErrorCodes: never;
};

type Def$v = {
    Params: {
        cacheKey: string;
        base64: string;
    };
    Data: {
        fileId: string;
    };
    ErrorCodes: never;
};

type Def$u = {
    Params: {
        taskUid: string;
    };
    Data: AnalyzePageKnowledgeOutput & {
        partId?: string;
        skill?: string;
    };
    ErrorCodes: never;
};

type Def$t = {
    Params: {
        taskUid: string;
    };
    Data: AnalyzePageKnowledgeOutput & {
        textToSay: string;
        lang: string;
        partId?: string;
        continuationPlan?: {
            strategy: 'quick-discovery' | 'teach-and-test' | 'step-by-step';
            partId?: string;
            visiual?: 'general' | 'math.longDivision';
        };
        options?: string[];
        assessments?: TextStepsOutput["assessments"];
    };
    ErrorCodes: never;
};

type Def$s = {
    Params: {
        taskUid: string;
        existingKnowledge: KnowledgeM;
        newKnowledge: AnalyzePageKnowledgeOutput;
    };
    Data: MatchKnowledgeOutput & {};
    ErrorCodes: never;
};

type Def$r = {
    Params: {
        taskUid: string;
        pageContent: string;
    };
    Data: AnalyzePageKnowledgeOutput & {};
    ErrorCodes: never;
};

type Def$q = {
    Params: {
        taskUid: string;
        parts: AnalyzePageOutput["parts"];
        prevValidations?: ValidatePageAnalysisOutput["correctedParts"][];
    };
    Data: {
        correctedParts: ValidatePageAnalysisOutput["correctedParts"];
    };
    ErrorCodes: never;
};

type Def$p = {
    Params: {
        taskUid: string;
        stepIndexFrom?: number;
        lang?: 'ar' | 'en';
        continuationPlan?: {
            textToSay: string;
            strategy: 'quick-discovery' | 'teach-and-test' | 'step-by-step';
            visualType?: 'general' | 'math.longDivision';
        };
    };
    Data: {
        output: TextStepsOutput;
    };
    ErrorCodes: never;
};

type Def$o = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: TaskE["data"]["output"];
    };
    ErrorCodes: never;
};

type Def$n = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: TTSPrepareOutput;
    };
    ErrorCodes: never;
};

type Def$m = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: TextStepsOutput;
    };
    ErrorCodes: never;
};

type Def$l = {
    Params: {
        taskUid: string;
    };
    Data: {
        chunks: Buffer[];
    };
    ErrorCodes: never;
};

type Def$k = {
    Params: {
        taskUid: string;
        cropedSourceBase64: string;
        coordinates: AnalyzePageOutput["parts"]["0"]["coordinates"];
        attempts: {
            key: string;
            content: AnalyzePageOutput["parts"]["0"]["content"];
            rendered: NonNullable<AnalyzePageOutput["parts"]["0"]["rendered"]>;
            updateNote: string;
            validCount: number;
        }[];
    };
    Data: {
        correctedContent?: {
            content: string;
            reasonToRewrite: string;
        };
        isValid: boolean;
    };
    ErrorCodes: never;
};

type Def$j = {
    Params: {
        taskUid: string;
        parts: AnalyzePageOutput["parts"];
        prevValidations?: ValidatePageAnalysisOutput["correctedParts"][];
    };
    Data: {
        correctedParts: ValidatePageAnalysisOutput["correctedParts"];
    };
    ErrorCodes: never;
};

type Def$i = {
    Params: {
        taskUid: string;
    };
    Data: {
        parts: AnalyzePageOutput["parts"];
    };
    ErrorCodes: never;
};

type Def$h = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: TextStepsOutput;
    };
    ErrorCodes: never;
};

type Def$g = {
    Params: {
        name: string;
        args: any[];
    };
    Data: {
        output: any;
    };
    ErrorCodes: never;
};

type CallTool = Def$g;

type Def$f = {
    Params: {
        uid: string;
        status?: PracticeE["data"]["status"];
        finishedAt?: PracticeE["data"]["finishedAt"];
        error?: PracticeE["data"]["error"];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

/**
 * Ends a session (its last card or question also ends it) and sums it up.
 * What's left is left unanswered.
 */
type Def$e = {
    Params: {
        uid: string;
    };
    Data: {
        item: PracticeM<any>;
    };
    ErrorCodes: never;
};

/**
 * A session with its cards or questions, to show it, resume it, or look back
 * at it. Questions not yet answered have no answer, result or solution.
 */
type Def$d = {
    Params: {
        uid: string;
        include?: ('knowledge')[];
    };
    Data: {
        item: PracticeM<any>;
        knowledgeItems?: KnowledgeItemM[];
        knowledgeTopics?: KnowledgeTopicM[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/** The learner's sessions, newest first: to resume one, or to look back. */
type Def$c = {
    Params: {
        userUid: string;
        query?: ListQueryParams<ListPracticeSessionsFilter, 'createdAt'>;
    };
    Data: {
        items: PracticeM<any>[];
        next?: string;
    };
    ErrorCodes: never;
};
type ListPracticeSessionsFilter = {
    kind?: PracticeKind;
    status?: PracticeStatus[];
    subjectKey?: string;
    topicUid?: string;
    resourceUid?: string;
    targetUid?: string;
};

type Def$b = {
    Params: {
        practiceUid: string;
    };
    Data: {
        newPractice: PracticeM<FlashcardsPractice>;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$a = {
    Params: {
        practiceUid: string;
        knowledgeItemUids: FlashcardE["data"]["knowledgeItemUids"];
        order: FlashcardE["data"]["order"];
        front: FlashcardE["data"]["front"];
        back: FlashcardE["data"]["back"];
        reversed?: FlashcardE["data"]["reversed"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

/**
 * Rates a card once turned. Updates the item's schedule. 'again' puts the
 * card once more at the end of this session.
 */
type Def$9 = {
    Params: {
        uid: string;
        rating: FlashcardE["data"]["rating"];
    };
    Data: {
        practice: PracticeM<FlashcardsPractice>;
        /** With 'again': the card added at the end. */
        repeat?: FlashcardM;
    };
    /** SessionFinished: the session is finished or abandoned. */
    ErrorCodes: 'NotFound' | 'SessionFinished';
    WarningCodes: never;
};

/**
 * Starts a session over the scope. The cards or questions may take a moment to
 * write: then the session comes back 'preparing', with none yet, and a
 * 'practice' socket message says when it's 'ready' (GetPracticeSession then
 * has them). An unfinished session of the same kind and scope is abandoned.
 */
type Def$8 = {
    Params: {
        userUid: string;
        scope: PracticeE["data"]["scope"];
        focus: PracticeE["data"]["focus"];
        /** Cards or questions. Default 10 (flashcards 20); max 50. */
        count: PracticeE["data"]["count"];
        /** The app's language. */
        language: PracticeE["data"]["language"];
        timeZone: PracticeE["data"]["timeZone"];
    };
    Data: {
        item: PracticeM<FlashcardsPractice>;
    };
    /**
     * - NotFound: the scope's subject, topic, book, plan or items don't exist.
     * - NoItems: nothing to practise in that scope with that focus (e.g. no cards due).
     * - InvalidScope: a page range without a book, or from > to.
     * - LOCKED: not on the learner's plan, or out of energy (as page analysis).
     */
    ErrorCodes: 'NotFound' | 'NoItems' | 'InvalidScope' | 'LOCKED';
    /** FewerItems: fewer items than `count` (the session has what there is). */
    WarningCodes: 'FewerItems' | 'PagesNotAnalysed';
};

type Def$7 = {
    Params: {
        practiceUid: string;
    };
    Data: {
        newPractice: PracticeM<QuizPractice>;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$6 = {
    Params: {
        practiceUid: string;
        knowledgeItemUids: QuizQuestionE["data"]["knowledgeItemUids"];
        order: QuizQuestionE["data"]["order"];
        prompt: QuizQuestionE["data"]["prompt"];
        hint?: QuizQuestionE["data"]["hint"];
        content: QuizQuestionE["data"]["content"];
        solution: QuizQuestionE["data"]["solution"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$5 = {
    Params: {
        uid: string;
        order?: QuizQuestionE["data"]["order"];
        answer?: QuizQuestionE["data"]["answer"];
        hintUsed?: QuizQuestionE["data"]["hintUsed"];
        skipped?: QuizQuestionE["data"]["skipped"];
        answeredAt?: QuizQuestionE["data"]["answeredAt"];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

/** Skips a question (or one the client can't show): it counts as not answered, score 0, no assessment. */
type Def$4 = {
    Params: {
        uid: string;
    };
    Data: {
        practice: PracticeM<QuizPractice>;
    };
    ErrorCodes: 'NotFound' | 'SessionFinished' | 'AlreadyAnswered';
    WarningCodes: never;
};

type Def$3 = {
    Params: {
        uid: string;
        answer: QuizQuestionE["data"]["answer"];
        /** Whether the hint was opened. */
        hintUsed?: QuizQuestionE["data"]["hintUsed"];
    };
    Data: {
        practice: PracticeM<QuizPractice>;
    };
    /**
     * - AlreadyAnswered: one answer per question (the stored one comes back in `item`).
     * - InvalidAnswer: the answer's type isn't the question's, or names ids it doesn't have.
     */
    ErrorCodes: 'NotFound' | 'SessionFinished' | 'AlreadyAnswered' | 'InvalidAnswer';
    WarningCodes: never;
};

/**
 * Starts a session over the scope. The cards or questions may take a moment to
 * write: then the session comes back 'preparing', with none yet, and a
 * 'practice' socket message says when it's 'ready' (GetPracticeSession then
 * has them). An unfinished session of the same kind and scope is abandoned.
 */
type Def$2 = {
    Params: {
        userUid: string;
        scope?: PracticeE["data"]["scope"];
        focus?: PracticeE["data"]["focus"];
        /** Cards or questions. Default 10 (flashcards 20); max 50. */
        count?: PracticeE["data"]["count"];
        /** A quiz's question types to use; default: the server picks per item. */
        questionTypes?: PracticeE["data"]["questionTypes"];
        /** The app's language. */
        language: PracticeE["data"]["language"];
        timeZone: PracticeE["data"]["timeZone"];
    };
    Data: {
        item: PracticeM<QuizPractice>;
    };
    /**
     * - NotFound: the scope's subject, topic, book, plan or items don't exist.
     * - NoItems: nothing to practise in that scope with that focus (e.g. no cards due).
     * - InvalidScope: a page range without a book, or from > to.
     * - LOCKED: not on the learner's plan, or out of energy (as page analysis).
     */
    ErrorCodes: 'NotFound' | 'NoItems' | 'InvalidScope' | 'LOCKED';
    /** FewerItems: fewer items than `count` (the session has what there is). */
    WarningCodes: 'FewerItems' | 'PagesNotAnalysed';
};

type PeriodStatus = "scheduled" | "active" | "completed" | "superseded";
type SubscriptionPeriodE = {
    pk: ItemPK;
    data: {
        /** Verified subscription billing period from the provider. */
        startsAt: DateTime;
        endsAt: DateTime;
        status: PeriodStatus;
    };
    meta: MetaData;
    links: {
        plan: ItemPK;
    };
    childs: {};
};
type SubscriptionPeriodM = SubscriptionPeriodE['data'] & SubscriptionPeriodE['meta'] & {
    uid: string;
    subscriptionUid: string;
    planUid: string;
};

type SubscriptionTransactionE = {
    pk: ItemPK;
    data: {
        providerTransactionId?: string;
        productId: string;
        price?: number;
        currency?: string;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type SubscriptionTransactionM = SubscriptionTransactionE['data'] & SubscriptionTransactionE['meta'] & {
    uid: string;
    subscriptionUid: string;
};

type SubscriptionProvider = "apple" | "google" | "manual";
type SubscriptionStatus = "active" | "grace_period" | "billing_retry" | "expired" | "revoked";
type SubscriptionChangeType = "upgrade" | "downgrade";
type SubscriptionE = {
    pk: ItemPK;
    data: {
        provider: SubscriptionProvider;
        providerSubscriptionId?: string;
        status: SubscriptionStatus;
        /** Optional scheduled plan change, such as a downgrade.
         * Flow
            1. User selects Basic while currently subscribed to Pro.
            2. Your app initiates the plan change through StoreKit.
            3. Apple confirms the preference change.
            4. Your backend receives the updated verified subscription information.
            5. Save pendingPlanChange on your subscription record.
            6. At renewal, verify the new transaction and then apply the new plan.
        */
        pendingChange?: {
            planId: string;
            type: SubscriptionChangeType;
            effectiveAt: Date;
        };
        /** Whether the subscription is set to renew. */
        autoRenewEnabled: boolean;
    };
    meta: MetaData;
    links: {
        user: ItemPK;
    };
    childs: {
        periods: SubscriptionPeriodE[];
        transactions: SubscriptionTransactionE[];
    };
};
type SubscriptionM = SubscriptionE['data'] & SubscriptionE['meta'] & {
    uid: string;
    periods: SubscriptionPeriodM[];
    transactions: SubscriptionTransactionM[];
};

type Def$1 = {
    Params: {
        userUid: string;
    };
    Data: {
        subscription: SubscriptionM;
    };
    ErrorCodes: 'NOT_FOUND';
};

type Def = {
    Params: {
        userUid: string;
        planUid: string;
        provider: SubscriptionE["data"]["provider"];
        providerSubscriptionId?: SubscriptionE["data"]["providerSubscriptionId"];
        status?: SubscriptionE["data"]["status"];
        autoRenewEnabled: SubscriptionE["data"]["autoRenewEnabled"];
        endsAt: SubscriptionPeriodE["data"]["endsAt"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type CreateBook = Def$22;
declare const createBook: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    id?: string;
    title?: BookE["data"]["title"];
    language?: BookE["data"]["language"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$22, any>>;

type UpdateBook = Def$23;
declare const updateBook: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    uid: string;
    title?: BookE["data"]["title"];
    language?: BookE["data"]["language"];
    pagesCount?: BookE["data"]["pagesCount"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$23, any>>;

type GetBook = Def$24;
declare const getBook: (context: {
    getHost: Context.getHost;
}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$24, any>>;

type DeleteBook = Def$25;
declare const deleteBook: (context: {}, depends: {
    tajData: {
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$25, any>>;

type ListMyBooks = Def$26;
declare const listMyBooks: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
}) => (params: {
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$26, any>>;

type AnalyzeBook = Def$28;
declare const analyzeBook: (context: {
    getUserId: Context.GetUserId;
    generateBookStructure: Context.generateBookStructure;
}, depends: {
    getBookText: _dija_gormic_service_kit_domain.Service<GetBookText>;
    createSection: _dija_gormic_service_kit_domain.Service<CreateSection>;
    updateBook: _dija_gormic_service_kit_domain.Service<UpdateBook>;
    updatePage: _dija_gormic_service_kit_domain.Service<UpdatePage>;
    tajData: {
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$28, any>>;

type ArchiveBook = Def$29;
declare const archiveBook: (context: {
    getClientIamId: Context.GetClientIamId;
    getClientUserId: Context.GetClientUserId;
    getSource: Context.GetSource;
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItem: Service<_dija_taj_data_services.GetItem>;
        updateItem: Service<_dija_taj_data_services.UpdateItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<ServiceResult<Def$29>>;

type RestoreBook = Def$2a;
declare const restoreBook: (context: {}, depends: {
    tajData: {
        getItem: Service<_dija_taj_data_services.GetItem>;
        updateItem: Service<_dija_taj_data_services.UpdateItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<ServiceResult<Def$2a>>;

type DeleteMyBook = Def$2b;
declare const deleteMyBook: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
    };
    archiveBook: _dija_gormic_service_kit_domain.Service<ArchiveBook>;
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$2b, any>>;

type CreatePdfUpload = Def$1O;
declare const createPdfUpload: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    fileName: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1O, any>>;

type CreateConversationImageUpload = Def$1P;
declare const createConversationImageUpload: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    fileName: string;
    conversationUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1P, any>>;

type CreateAssistantAudioFile = Def$1Q;
declare const createAssistantAudioFile: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    fileName?: UploadE["data"]["fileName"];
    fileSize?: UploadE["data"]["size"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1Q, any>>;

type GetUpload = Def$1R;
declare const getUpload: (context: {
    getHost: Context.getHost;
}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1R, any>>;

type UploadPdf = Def$1S;
declare const uploadPdf: (context: {
    appendFile: Context.AppendFile;
    pdfToImages: Context.PdfToImages;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    createBook: _dija_gormic_service_kit_domain.Service<CreateBook>;
    processPdf: _dija_gormic_service_kit_domain.Service<ProcessPdf>;
}) => (params: {
    uploadUid: string;
    fileName: string;
    fileSize: number;
    chunkIndex?: number;
    chunk?: any;
    completed?: boolean;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1S, any>>;

type ProcessPdf = Def$1T;
declare const processPdf: (context: {
    pdfToImages: Context.PdfToImages;
}, depends: {
    createPage: _dija_gormic_service_kit_domain.Service<CreatePage>;
    getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    bookUid: string;
    uploadUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1T, any>>;

type onPdfParsed = Def$1U;
declare const onPdfParsed: (context: {
    pdfToImages: Context.PdfToImages;
}, depends: {
    createPage: _dija_gormic_service_kit_domain.Service<CreatePage>;
    getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
    updateBook: _dija_gormic_service_kit_domain.Service<UpdateBook>;
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    uploadUid: string;
    title?: string;
    pagesCount: number;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1U, any>>;

type OnPdfPageParsed = Def$1V;
declare const onPdfPageParsed: (context: {
    pdfToImages: Context.PdfToImages;
    extractText: Context.extractText;
}, depends: {
    createPage: _dija_gormic_service_kit_domain.Service<CreatePage>;
    getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
    updateBook: _dija_gormic_service_kit_domain.Service<UpdateBook>;
    createPageText: _dija_gormic_service_kit_domain.Service<CreatePageText>;
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    uploadUid: string;
    pageIndex: number;
    width: number;
    height: number;
    fileSize: number;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1V, any>>;

type OnPdfParseEnd = Def$1W;
declare const onPdfParseEnd: (context: {
    pdfToImages: Context.PdfToImages;
    extractText: Context.extractText;
}, depends: {
    createPage: _dija_gormic_service_kit_domain.Service<CreatePage>;
    getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    updateBook: _dija_gormic_service_kit_domain.Service<UpdateBook>;
    createPageText: _dija_gormic_service_kit_domain.Service<CreatePageText>;
    analyzeBook: _dija_gormic_service_kit_domain.Service<AnalyzeBook>;
    updatePage: _dija_gormic_service_kit_domain.Service<UpdatePage>;
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    uploadUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1W, any>>;

type OnTextStepChunk = Def$U;

type OnTTSChunk = Def$V;

type PreTTS = Def$W;

type CheckCompletion = Def$X;

type CreateTask = Def$Y;

type UpdateTask = Def$Z;

type GetTask = Def$_;

type StartTask = Def$$;

type CancelTask = Def$10;

type ExecutePreTTS = Def$11;

type ExecuteProcessTextStep = Def$12;

type ExecuteSendText = Def$13;

type ExecuteTTS = Def$14;

type ExecuteTTSPrepare = Def$15;

type ExecuteValidateBoard = Def$16;

type ExecuteValidatePartAnalysis = Def$18;

type UploadImageToConversation = Def$1X;
declare const uploadImageToConversation: (context: {
    appendFile: Context.AppendFile;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
    createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
    getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
}) => (params: {
    uploadUid: string;
    fileName: string;
    fileSize: number;
    chunkIndex?: number;
    chunk?: any;
    completed?: boolean;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1X, any>>;

type CreatePage = Def$1Y;
declare const createPage: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    bookUid: string;
    pageIndex: number;
    width: PageE["data"]["width"];
    height: PageE["data"]["height"];
    fileSize: PageE["data"]["fileSize"];
    pageNumber?: PageE["data"]["pageNumber"];
    sectionId?: PageE["data"]["sectionId"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1Y, any>>;

type UpdatePage = Def$1Z;
declare const updatePage: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    uid: string;
    width?: PageE["data"]["width"];
    height?: PageE["data"]["height"];
    fileSize?: PageE["data"]["fileSize"];
    pageNumber?: PageE["data"]["pageNumber"];
    sectionId?: PageE["data"]["sectionId"];
    textExtracted?: PageE["data"]["textExtracted"];
    analysisTaskUid?: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1Z, any>>;

type AnalyzePage = Def$1_;
declare const analyzePage: (context: {}, depends: {
    tajData: {
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        lock: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Lock>;
    };
    createPageAnalysis: _dija_gormic_service_kit_domain.Service<CreatePageAnalysis>;
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
    createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
    updatePage: _dija_gormic_service_kit_domain.Service<UpdatePage>;
    startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1_, any>>;

type GetPageAnalysis = Def$1$;
declare const getPageAnalysis: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    uid: string;
    include?: ("versions" | "rendered" | "crop")[];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1$, any>>;

type ValidatePagePartAnalysis = Def$20;
declare const validatePagePartAnalysis: (context: {}, depends: {
    tajData: {
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    createPageAnalysis: _dija_gormic_service_kit_domain.Service<CreatePageAnalysis>;
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
    createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
    updatePage: _dija_gormic_service_kit_domain.Service<UpdatePage>;
    startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
}) => (params: {
    pageUid: string;
    partId: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$20, any>>;

type GetPageKnowledge = Def$21;
declare const getPageKnowledge: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$21, any>>;

type SignUp = Def$1y;
declare const signUp: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
}) => (params: {
    email: string;
    password: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1y, any>>;

type SignIn = Def$1z;
declare const signIn: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
    cloud: {
        signAccessKey: _dija_gormic_service_kit_domain.Service<_dija_gormic_cloud_public.SignAccessKey>;
    };
}) => (params: {
    email: string;
    password: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1z, any>>;

type GetUserByEmail = Def$1A;
declare const getUserByEmail: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
}) => (params: {
    email: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1A, any>>;

type GetCurrentUser = Def$1B;
declare const getCurrentUser: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
}) => (params: {}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1B, any>>;

type RefreshAccessToken = Def$1D;
declare const refreshAccessToken: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
    cloud: {
        signAccessKey: _dija_gormic_service_kit_domain.Service<_dija_gormic_cloud_public.SignAccessKey>;
    };
}) => (params: {
    refreshToken: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1D, any>>;

type SendResetPassword = Def$1E;
declare const sendResetPassword: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
}) => (params: {
    email: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1E, any>>;

type SendEmailOtp = Def$1F;
declare const sendEmailOtp: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
    };
    getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
}) => (params: {
    email: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1F, any>>;

type VerifyEmailOtp = Def$1G;
declare const verifyEmailOtp: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
    };
    getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
}) => (params: {
    email: string;
    token: string;
    otp: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1G, any>>;

type ResetPassword = Def$1H;
declare const resetPassword: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
    };
    getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
}) => (params: {
    token: string;
    newPassword: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1H, any>>;

type ChangePassword = Def$1I;
declare const changePassword: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
    };
    getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
}) => (params: {
    oldPassword: string;
    newPassword: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1I, any>>;

type UpdateMyInfo = Def$1J;
declare const updateMyInfo: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
    updateUser: _dija_gormic_service_kit_domain.Service<UpdateUser>;
}) => (params: {
    name?: UserE["data"]["gender"];
    gender?: UserE["data"]["gender"];
    birthdYear?: UserE["data"]["birthdYear"];
    preferedLang?: UserE["data"]["preferedLang"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1J, any>>;

type ListUsers = Def$1L;
declare const listUsers: (context: {}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
    };
}) => (params: {
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1L, any>>;

type CreateProfile = Def$1M;
declare const createProfile: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    userUid: string;
    name: UserE["data"]["gender"];
    birthdYear: UserE["data"]["birthdYear"];
    gender: UserE["data"]["gender"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1M, any>>;

type GetUserBalance = Def$1N;
declare const getUserBalance: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getUserSubscription: _dija_gormic_service_kit_domain.Service<GetUserSubscription>;
    listUsageDailySummaries: _dija_gormic_service_kit_domain.Service<ListUsageDailySummaries>;
}) => (params: {
    userUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1N, any>>;

type CreatePageAnalysis = Def$1x;
declare const createPageAnalysis: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    bookUid: string;
    pageIndex: number;
    taskUid: string;
    parts: PageAnalysisE1["data"]["parts"];
    words: PageAnalysisE1["data"]["words"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1x, any>>;

type GetBookText = Def$1w;
declare const getBookText: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1w, any>>;

type CreatePageText = Def$1v;
declare const createPageText: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    bookUid: string;
    pageIndex: number;
    text: PageTextE["data"]["text"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1v, any>>;

type CreateSection = Def$1u;
declare const createSection: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    bookUid: string;
    sectionIndex: number;
    title: SectionE["data"]["title"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1u, any>>;

type HandleMsg = Def$1n;
declare const handleMsg: (context: {
    getUserId: Context.GetUserId;
    generateBookStructure: Context.generateBookStructure;
    sendToClient: Context.sendToClient;
    cacheRepo: Context.CacheRepo;
    getPageImageBase64: Context.getPageImageBase64;
}, depends: {
    tajData: {
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    createConversation: _dija_gormic_service_kit_domain.Service<CreateConversation>;
    updateConversation: _dija_gormic_service_kit_domain.Service<UpdateConversation>;
    createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
    startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
    openaiSendText: _dija_gormic_service_kit_domain.Service<OpenaiSendText>;
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    getPageAnalysis: _dija_gormic_service_kit_domain.Service<GetPageAnalysis>;
    analyzePage: _dija_gormic_service_kit_domain.Service<AnalyzePage>;
    cancelCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<CancelCoversationTaskGroups>;
    listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
    pauseCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<PauseCoversationTaskGroups>;
    resumeCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ResumeCoversationTaskGroups>;
    createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
    executeValidatePartAnalysis: _dija_gormic_service_kit_domain.Service<ExecuteValidatePartAnalysis>;
    openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
}) => (params: {
    conversationUid: string;
    requestId: string;
    language: ConversationE["data"]["language"];
    bookUid?: MessageE["data"]["bookUid"];
    pageIndex?: MessageE["data"]["pageIndex"];
    stepId?: MessageE["data"]["stepUid"];
    event?: "audio" | "json" | "cancel" | "pause" | "resume";
    recordingId?: boolean;
    preroll?: boolean;
    data?: string;
    ended?: boolean;
    avgIsSpeech: number;
    loudnessDbfs: number;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1n, any>>;

type CreateConversation = Def$1o;
declare const createConversation: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    language: ConversationE["data"]["language"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1o, any>>;

type UpdateConversation = Def$1p;
declare const updateConversation: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    uid: string;
    language?: ConversationE["data"]["language"];
    title?: ConversationE["data"]["title"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1p, any>>;

type GetConversationLite = Def$1q;
declare const getConversationLite: (context: {
    getUserId: Context.GetUserId;
    getPageImageBase64: Context.getPageImageBase64;
    sendToClient: Context.sendToClient;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        lock: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Lock>;
    };
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
    getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
}) => (params: {
    conversationUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1q, any>>;

type ListConversations = Def$1r;
declare const listConversations: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
}) => (params: {
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1r, any>>;

type GetConversation = Def$1s;
declare const getConversation: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1s, any>>;

type CompactForTextSteps = Def$1t;
declare const compactForTextSteps: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
    getPageImageBase64: Context.getPageImageBase64;
    getUploadBase64: Context.getUploadBase64;
    sendToClient: Context.sendToClient;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        lock: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Lock>;
    };
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    getPageAnalysis: _dija_gormic_service_kit_domain.Service<GetPageAnalysis>;
    getPageKnowledge: _dija_gormic_service_kit_domain.Service<GetPageKnowledge>;
    getResourceAssessmentSummary: _dija_gormic_service_kit_domain.Service<GetResourceAssessmentSummary>;
    analyzePage: _dija_gormic_service_kit_domain.Service<AnalyzePage>;
    listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
    getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
    getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
}) => (params: {
    conversationUid: string;
    userUid?: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1t, any>>;

type CreateTaskGroup = Def$1d;
declare const createTaskGroup: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    conversationUid?: string;
    clientRequestId?: TaskGroupE["data"]["clientRequestId"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1d, any>>;

type UpdateTaskGroup = Def$1e;
declare const updateTaskGroup: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    uid: string;
    status: TaskGroupE["data"]["status"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1e, any>>;

type GetTaskGroup = Def$1f;
declare const getTaskGroup: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1f, any>>;

type CancelTaskGroup = Def$1g;
declare const cancelTaskGroup: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
    cancelTask: _dija_gormic_service_kit_domain.Service<CancelTask>;
    updateTaskGroup: _dija_gormic_service_kit_domain.Service<UpdateTaskGroup>;
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1g, any>>;

type PauseTaskGroup = Def$1h;
declare const pauseTaskGroup: (context: {
    pauseTaskGroup: Context.pauseTaskGroup;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
    updateTaskGroup: _dija_gormic_service_kit_domain.Service<UpdateTaskGroup>;
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1h, any>>;

type ResumeTaskGroup = Def$1i;
declare const resumeTaskGroup: (context: {
    resumeTaskGroup: Context.resumeTaskGroup;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
    updateTaskGroup: _dija_gormic_service_kit_domain.Service<UpdateTaskGroup>;
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1i, any>>;

type CancelCoversationTaskGroups = Def$1j;
declare const cancelCoversationTaskGroups: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
    listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
    cancelTaskGroup: _dija_gormic_service_kit_domain.Service<CancelTaskGroup>;
}) => (params: {
    conversationUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1j, any>>;

type PauseCoversationTaskGroups = Def$1k;
declare const pauseCoversationTaskGroups: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
    listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
    pauseTaskGroup: _dija_gormic_service_kit_domain.Service<PauseTaskGroup>;
}) => (params: {
    conversationUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1k, any>>;

type ResumeCoversationTaskGroups = Def$1l;
declare const resumeCoversationTaskGroups: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
    listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
    resumeTaskGroup: _dija_gormic_service_kit_domain.Service<ResumeTaskGroup>;
}) => (params: {
    conversationUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1l, any>>;

type ListCoversationTaskGroups = Def$1m;
declare const listCoversationTaskGroups: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
}) => (params: {
    conversationUid: string;
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1m, any>>;

type CreateUsage = Def$T;
declare const createUsage: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
}) => (params: {
    userUid?: string;
    profileUid?: string;
    model: UsageEntryE["data"]["model"];
    task: UsageEntryE["data"]["task"];
    type: UsageEntryE["data"]["type"];
    cost: UsageEntryE["data"]["cost"];
    tokens?: UsageEntryE["data"]["tokens"];
    charactersCount?: UsageEntryE["data"]["charactersCount"];
    audioMin?: UsageEntryE["data"]["audioMin"];
    info?: UsageEntryE["data"]["info"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$T, any>>;

type ListUsageDailySummaries = Def$S;
declare const listUsageDailySummaries: (context: {}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
    };
}) => (params: {
    userUid: string;
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$S, any>>;

type GetKnowledge = Def$K;
declare const getKnowledge: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$K, any>>;

type CreateKnowledge = Def$L;
declare const createKnowledge: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    resourceUid: string;
    resourceType: "book" | "image";
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$L, any>>;

type DeleteKnowledge = Def$M;
declare const deleteKnowledge: (context: {}, depends: {
    tajData: {
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$M, any>>;

type CreateKnowledgeItem = Def$N;
declare const createKnowledgeItem: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    knowledgeUid: string;
    subjectKey: string;
    topicId: string;
    id: string;
    type: KnowledgeItemType;
    name: KnowledgeItemE["data"]["name"];
    description: KnowledgeItemE["data"]["description"];
    importance: KnowledgeItemE["data"]["importance"];
    pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$N, any>>;

type CreateKnowledgeTopic = Def$O;
declare const createKnowledgeTopic: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    knowledgeUid: string;
    subjectKey: string;
    id: string;
    name: KnowledgeTopicE["data"]["name"];
    description: KnowledgeTopicE["data"]["description"];
    pageIndexes?: KnowledgeTopicE["data"]["pageIndexes"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$O, any>>;

type UpdateKnowledgeItem = Def$P;
declare const updateKnowledgeItem: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    uid: string;
    name?: KnowledgeItemE["data"]["name"];
    description?: KnowledgeItemE["data"]["description"];
    pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$P, any>>;

type UpdateKnowledgeTopic = Def$Q;
declare const updateKnowledgeTopic: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    uid: string;
    name?: KnowledgeItemE["data"]["name"];
    description?: KnowledgeItemE["data"]["description"];
    pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Q, any>>;

type ListUserKnowledgeItems = Def$R;
declare const listUserKnowledgeItems: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
    listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
}) => (params: {
    userUid: string;
    groupBy?: "topic";
    query?: _dija_gormic_service_kit_domain.ListQueryParams<{
        subjectKey?: string;
        topicUid?: string;
        type?: string;
        resourceUid?: string;
        level?: KnowledgeItemAssessmentE["data"]["level"];
        learnedFrom?: DateTime;
        learnedTo?: DateTime;
        targetUid?: string;
    }, "learnedAt" | "title">;
    include?: ("topics")[];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$R, any>>;

type CreateAssessment = Def$E;
declare const createAssessment: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
}) => (params: {
    userUid: string;
    knowledgeItemUid: string;
    level: KnowledgeItemAssessmentE["data"]["level"];
    justification: KnowledgeItemAssessmentE["data"]["justification"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$E, any>>;

type GetKnowledgeAssessment = Def$F;
declare const getKnowledgeAssessment: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$F, any>>;

type ListUserKnowledgeAssessments = Def$G;
declare const listUserKnowledgeAssessments: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
}) => (params: {
    userUid: string;
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$G, any>>;

type GetResourceAssessmentSummary = Def$H;
declare const getResourceAssessmentSummary: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
    listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
}) => (params: {
    userUid: string;
    resourceUid: string;
    include?: ("topics")[];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$H, any>>;

type GetLearningHistory = Def$I;
declare const getLearningHistory: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
    listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
}) => (params: {
    userUid: string;
    timeZone: TimeZone;
    granularity: "week" | "month";
    count?: number;
    subjectKey?: string;
    resourceUid?: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$I, any>>;

type GetLearningProgress = Def$J;
declare const getLearningProgress: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
    listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
}) => (params: {
    userUid: string;
    timeZone: TimeZone;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$J, any>>;

type ListPractices = Def$c;
declare const listPractices: (context: {}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
    };
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
}) => (params: {
    userUid: string;
    query?: ListQueryParams<{
        kind?: PracticeKind;
        status?: PracticeStatus[];
        subjectKey?: string;
        topicUid?: string;
        resourceUid?: string;
        targetUid?: string;
    }, "createdAt">;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$c, any>>;

type GetPractice = Def$d;
declare const getPractice: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
}) => (params: {
    uid: string;
    include?: ("knowledge")[];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$d, any>>;

type FinishPractice = Def$e;
declare const finishPractice: (context: {}, depends: {
    tajData: {};
    updatePractice: _dija_gormic_service_kit_domain.Service<UpdatePractice>;
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$e, any>>;

type UpdatePractice = Def$f;
declare const updatePractice: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    uid: string;
    status?: PracticeE["data"]["status"];
    finishedAt?: PracticeE["data"]["finishedAt"];
    error?: PracticeE["data"]["error"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$f, any>>;

type CreateFlashcardsPractice = Def$8;
declare const createFlashcardsPractice: (context: {}, depends: {
    tajData: {
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
    createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
    startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
}) => (params: {
    userUid: string;
    scope: PracticeE["data"]["scope"];
    focus: PracticeE["data"]["focus"];
    count: PracticeE["data"]["count"];
    language: PracticeE["data"]["language"];
    timeZone: PracticeE["data"]["timeZone"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$8, any>>;

type RateFlashcard = Def$9;
declare const rateFlashcard: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
    };
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    createFlashcard: _dija_gormic_service_kit_domain.Service<CreateFlashcard>;
}) => (params: {
    uid: string;
    rating: FlashcardE["data"]["rating"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$9, any>>;

type CreateFlashcard = Def$a;
declare const createFlashcard: (context: {}, depends: {
    tajData: {
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
}) => (params: {
    practiceUid: string;
    knowledgeItemUids: FlashcardE["data"]["knowledgeItemUids"];
    order: FlashcardE["data"]["order"];
    front: FlashcardE["data"]["front"];
    back: FlashcardE["data"]["back"];
    reversed?: FlashcardE["data"]["reversed"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$a, any>>;

type RestartFlashcardsPractice = Def$b;
declare const restartFlashcardsPractice: (context: {}, depends: {
    tajData: {
        cloneItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CloneItem>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
    createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
    startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
}) => (params: {
    practiceUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$b, any>>;

type CreateQuizPractice = Def$2;
declare const createQuizPractice: (context: {}, depends: {
    tajData: {
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
    createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
    startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
}) => (params: {
    userUid: string;
    scope?: PracticeE["data"]["scope"];
    focus?: PracticeE["data"]["focus"];
    count?: PracticeE["data"]["count"];
    questionTypes?: PracticeE["data"]["questionTypes"];
    language: PracticeE["data"]["language"];
    timeZone: PracticeE["data"]["timeZone"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$2, any>>;

type AnswerQuizQuestion = Def$3;
declare const answerQuizQuestion: (context: {}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
    };
    updateQuizQuestion: _dija_gormic_service_kit_domain.Service<UpdateQuizQuestion>;
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
}) => (params: {
    uid: string;
    answer: QuizQuestionE["data"]["answer"];
    hintUsed?: QuizQuestionE["data"]["hintUsed"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$3, any>>;

type SkipQuizQuestion = Def$4;
declare const skipQuizQuestion: (context: {}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
    };
    updateQuizQuestion: _dija_gormic_service_kit_domain.Service<UpdateQuizQuestion>;
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$4, any>>;

type UpdateQuizQuestion = Def$5;
declare const updateQuizQuestion: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    uid: string;
    order?: QuizQuestionE["data"]["order"];
    answer?: QuizQuestionE["data"]["answer"];
    hintUsed?: QuizQuestionE["data"]["hintUsed"];
    skipped?: QuizQuestionE["data"]["skipped"];
    answeredAt?: QuizQuestionE["data"]["answeredAt"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$5, any>>;

type CreateQuizQuestion = Def$6;
declare const createQuizQuestion: (context: {}, depends: {
    tajData: {
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
}) => (params: {
    practiceUid: string;
    knowledgeItemUids: QuizQuestionE["data"]["knowledgeItemUids"];
    order: QuizQuestionE["data"]["order"];
    prompt: QuizQuestionE["data"]["prompt"];
    hint?: QuizQuestionE["data"]["hint"];
    content: QuizQuestionE["data"]["content"];
    solution: QuizQuestionE["data"]["solution"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$6, any>>;

type RestartQuizPractice = Def$7;
declare const restartQuizPractice: (context: {}, depends: {
    tajData: {
        cloneItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CloneItem>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
    createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
    startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
}) => (params: {
    practiceUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$7, any>>;

type Subscribe = Def;
declare const subscribe: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
    getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
}) => (params: {
    userUid: string;
    planUid: string;
    provider: SubscriptionE["data"]["provider"];
    providerSubscriptionId?: SubscriptionE["data"]["providerSubscriptionId"];
    status?: SubscriptionE["data"]["status"];
    autoRenewEnabled: SubscriptionE["data"]["autoRenewEnabled"];
    endsAt: SubscriptionPeriodE["data"]["endsAt"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def, any>>;

type GetUserSubscription = Def$1;
declare const getUserSubscription: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    userUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1, any>>;

type OpenaiSendText = Def$m;
declare const openaiSendText: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getTaskAbortContoller: Context.getTaskAbortContoller;
}, depends: {
    onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
    callTool: _dija_gormic_service_kit_domain.Service<CallTool>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$m, any>>;

type OpenaiTTSPrepare = Def$n;
declare const openaiTTSPrepare: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$n, any>>;

type OpenaiValidateBoard = Def$o;
declare const openaiValidateBoard: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$o, any>>;

type OpenaiGenerateStepsWithLines = Def$p;
declare const openaiGenerateStepsWithLines: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getTaskAbortContoller: Context.getTaskAbortContoller;
    fetch: Context.Fetch;
}, depends: {
    onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
    callTool: _dija_gormic_service_kit_domain.Service<CallTool>;
    openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
}) => (params: {
    taskUid: string;
    stepIndexFrom?: number;
    lang?: "ar" | "en";
    continuationPlan?: {
        textToSay: string;
        strategy: "quick-discovery" | "teach-and-test" | "step-by-step";
        visualType?: "general" | "math.longDivision";
    };
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$p, any>>;

type OpenaiValidatePageAnalysis = Def$q;
declare const openaiValidatePageAnalysis: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getPageImageBase64: Context.getPageImageBase64;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
    parts: AnalyzePageOutput["parts"];
    prevValidations?: ValidatePageAnalysisOutput["correctedParts"][];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$q, any>>;

type OpenaiAnalyzeKnowledge = Def$r;
declare const openaiAnalyzeKnowledge: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
    pageContent: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$r, any>>;

type OpenaiMatchKnowledge = Def$s;
declare const openaiMatchKnowledge: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
    existingKnowledge: KnowledgeM;
    newKnowledge: AnalyzePageKnowledgeOutput;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$s, any>>;

type OpenaiSimpleAnswer = Def$t;
declare const openaiSimpleAnswer: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getOpenaiWS: Context.getOpenaiWS;
    getTaskAbortContoller: Context.getTaskAbortContoller;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
    onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
    openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$t, any>>;

type OpenaiAnalyzeQuestion = Def$u;
declare const openaiAnalyzeQuestion: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getTaskAbortContoller: Context.getTaskAbortContoller;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
    openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$u, any>>;

type OpenaiUploadFile = Def$v;
declare const openaiUploadFile: (context: {
    getOpenaiSession: Context.getOpenaiSession;
    cacheRepo: Context.CacheRepo;
}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    cacheKey: string;
    base64: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$v, any>>;

type OpenaiGenerateFlashcards = Def$w;
declare const openaiGenerateFlashcards: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
    count: number;
    userInput: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$w, any>>;

type OpenaiGenerateQuiz = Def$x;
declare const openaiGenerateQuiz: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
    count: number;
    userInput: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$x, any>>;

type GrokTTS = Def$l;
declare const grokTTS: (context: {
    getUserId: Context.GetUserId;
    getTaskAbortContoller: Context.getTaskAbortContoller;
}, depends: {
    onTTSChunk: _dija_gormic_service_kit_domain.Service<OnTTSChunk>;
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$l, any>>;

type GeminiSendText = Def$h;
declare const geminiSendText: (context: {
    getUserId: Context.GetUserId;
    getTaskAbortContoller: Context.getTaskAbortContoller;
}, depends: {
    onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
    callTool: _dija_gormic_service_kit_domain.Service<CallTool>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$h, any>>;

type GeminiAnalyzePage = Def$i;
declare const geminiAnalyzePage: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getPageImageBase64: Context.getPageImageBase64;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$i, any>>;

type GeminiValidatePageAnalysis = Def$j;
declare const geminiValidatePageAnalysis: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getPageImageBase64: Context.getPageImageBase64;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
    parts: AnalyzePageOutput["parts"];
    prevValidations?: ValidatePageAnalysisOutput["correctedParts"][];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$j, any>>;

type GeminiValidatePagePart = Def$k;
declare const geminiValidatePagePart: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getPageImageBase64: Context.getPageImageBase64;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
    cropedSourceBase64: string;
    coordinates: AnalyzePageOutput["parts"]["0"]["coordinates"];
    attempts: {
        key: string;
        content: AnalyzePageOutput["parts"]["0"]["content"];
        rendered: NonNullable<AnalyzePageOutput["parts"]["0"]["rendered"]>;
        updateNote: string;
        validCount: number;
    }[];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$k, any>>;

type CreateTarget = Def$z;
declare const createTarget: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    profileUid: string;
    type: TargetE["data"]["type"];
    bookUid?: string;
    fromPageIndex?: TargetE["data"]["fromPageIndex"];
    toPageIndex?: TargetE["data"]["toPageIndex"];
    duration: TargetE["data"]["duration"];
    startAt: TargetE["data"]["startAt"];
    dueAt: TargetE["data"]["dueAt"];
    timeZone: TargetE["data"]["timeZone"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$z, any>>;

type UpdateTarget = Def$A;
declare const updateTarget: (context: {}, depends: {
    tajData: {
        updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    uid: string;
    fromPageIndex?: TargetE["data"]["fromPageIndex"];
    toPageIndex?: TargetE["data"]["toPageIndex"];
    duration?: TargetE["data"]["duration"];
    startAt?: TargetE["data"]["startAt"];
    dueAt?: TargetE["data"]["dueAt"];
    timeZone?: TargetE["data"]["timeZone"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$A, any>>;

type ListTargets = Def$B;
declare const listTargets: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
}) => (params: {
    userUid: string;
    timeZone?: TimeZone;
    query?: _dija_gormic_service_kit_domain.ListQueryParams<{
        status?: TargetStatus[];
        resourceUid?: string;
        archived?: boolean;
    }, never>;
    include?: ("books" | "progress")[];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$B, any>>;

type GetTarget = Def$C;
declare const getTarget: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
}) => (params: {
    uid: string;
    include?: ("book" | "progress")[];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$C, any>>;

type DeleteTarget = Def$D;
declare const deleteTarget: (context: {}, depends: {
    tajData: {
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$D, any>>;

type ListSubjects = Def$y;
declare const listSubjects: (context: {}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
    };
    listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
}) => (params: {
    userUid: string;
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$y, any>>;

type LongDivisionContent = {
    parts: {
        type: "dividend" | "divisor" | "quotient" | "product" | "difference" | "bringDown";
        value: string;
    }[];
};

type LongMultiplicationContent = {
    type: "longMultiplication";
    parts: {
        type: "multiplicand" | "multiplier" | "partialProduct" | "sum";
        value: number;
    }[];
};

declare const APP_ID = "edu-ai";
declare const DEPLOYMENT_ID = "edu-ai-v1-1";
declare const MAX_INPUT_TOKENS = 250000;
declare const STT_MODE: 'separate' | 'gemini';
declare const DEFAULT_COUNTRY_CODE = "SA";
declare const DATA_SCHEMA: {
    collections: {
        books: string;
        pages: string;
        sections: string;
        pageAnalysis: string;
        bookText: string;
        pageText: string;
        uploads: string;
        users: string;
        credentials: string;
        conversations: string;
        messages: string;
        taskGroups: string;
        tasks: string;
        steps: string;
        usageEntries: string;
        usageDailySummaries: string;
        knowledges: string;
        topics: string;
        knowledgeTopics: string;
        knowledgeItems: string;
        concepts: string;
        terms: string;
        knowledgeAssessments: string;
        assessmentItems: string;
        conceptAssessments: string;
        termAssessments: string;
        openaiUploads: string;
        targets: string;
        practices: string;
        flashcards: string;
        quizzes: string;
        subscriptions: string;
        subscriptionPeriods: string;
        subscriptionTransactions: string;
        plans: string;
    };
    links: {
        user_book: string;
        book_pdf: string;
        credentials_user: string;
        taskGroup_conversation: string;
        user_conversation: string;
        upload_conversation: string;
        profile_user: string;
        analysisTask_page: string;
        target_book: string;
        user_subscription: string;
        subscriptionPeriod_plan: string;
    };
    sequences: {};
};
declare const UID_SCHEMA: {
    books: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    pageAnalysis: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    bookText: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    pageText: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    sections: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    uploads: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    users: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    conversations: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    messages: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    taskGroups: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    tasks: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    usageDailySummaries: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    usageEntries: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    steps: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    knowledges: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    topics: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    knowledgeTopics: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    knowledgeItems: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    knowledgeAssessments: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    assessmentItems: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    targets: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    practices: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    flashcards: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    quizQuestions: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    subscriptions: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    subscriptionPeriods: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
    subscriptionTransactions: {
        toUid: (pk: _dija_taj_data_services.ItemPK) => string;
        parse: (uid: string) => _dija_taj_data_services.ItemPK;
        generate: (parent?: _dija_taj_data_services.ItemPK, opts?: {
            msecs?: number;
        }) => {
            pk: {
                cid: string;
                pid: string | undefined;
                id: string;
                parent: _dija_taj_data_services.ItemPK | undefined;
                childKey: string | undefined;
            };
            uid: string;
            id: string;
        };
    };
};
declare const SUBJECTS: {
    key: string;
    description: string;
}[];

type ServicesT = {
    [key: string]: (context: any, services: any) => Service<any>;
};
type CacheRule<ServiceNameT> = {
    cache: ServiceOptions['cache'];
    services: ServiceNameT[];
    repo: Context.CacheRepo;
};
declare const initServices: <T extends ServicesT>(appId: string, services: T, opts: {
    addLog?: Service<AddLog>;
    cacheRepo?: Context.CacheRepo;
    cacheRules?: CacheRule<string>[];
}) => (context: { [K in keyof T]: (x: Parameters<T[K]>["0"]) => void; }[keyof T] extends (x: infer I) => void ? I : never, depends: Omit<{ [K_1 in keyof T]: (x: Parameters<T[K_1]>["1"]) => void; }[keyof T] extends (x: infer I_1) => void ? I_1 : never, keyof T> & Partial<T>) => { [K_2 in keyof T]: ReturnType<T[K_2]>; };

declare const createCacheRepo: (instanceId: string) => Context.CacheRepo;

declare const createBaseService: <ServiceT extends ServiceDef>(serviceFilePath: string, requiredParams: (keyof ServiceT["Params"])[], serviceHandler: (params: ServiceT["Params"], scope: any, errorout: (error: ServiceError<ServiceT>) => ServiceErrorImpl<any, any>, warn: (warning: ServiceWarning<ServiceT>) => void) => Promise<ServiceT["Data"]>) => (params: ServiceT["Params"], scope: any) => Promise<ServiceResult<ServiceT>>;

declare const PK: {
    toUid: (pk: ItemPK) => string;
    parse: (uid: string, collectionHeirarchy: string[]) => ItemPK;
};

declare const checkMissingParams: <ParamsT>(params: ParamsT, mandatory: (keyof ParamsT)[]) => ("*" | keyof ParamsT)[];

declare function embeddedUuidV7(timeMs?: number): string;

declare const servicesLib: {
    subscribe: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
    }) => (params: {
        userUid: string;
        planUid: string;
        provider: SubscriptionE["data"]["provider"];
        providerSubscriptionId?: SubscriptionE["data"]["providerSubscriptionId"];
        status?: SubscriptionE["data"]["status"];
        autoRenewEnabled: SubscriptionE["data"]["autoRenewEnabled"];
        endsAt: SubscriptionPeriodE["data"]["endsAt"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def, any>>;
    getUserSubscription: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        userUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1, any>>;
    createQuizPractice: (context: {}, depends: {
        tajData: {
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
        createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
    }) => (params: {
        userUid: string;
        scope?: PracticeE["data"]["scope"];
        focus?: PracticeE["data"]["focus"];
        count?: PracticeE["data"]["count"];
        questionTypes?: PracticeE["data"]["questionTypes"];
        language: PracticeE["data"]["language"];
        timeZone: PracticeE["data"]["timeZone"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$2, any>>;
    answerQuizQuestion: (context: {}, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        };
        updateQuizQuestion: _dija_gormic_service_kit_domain.Service<UpdateQuizQuestion>;
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    }) => (params: {
        uid: string;
        answer: QuizQuestionE["data"]["answer"];
        hintUsed?: QuizQuestionE["data"]["hintUsed"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$3, any>>;
    skipQuizQuestion: (context: {}, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        };
        updateQuizQuestion: _dija_gormic_service_kit_domain.Service<UpdateQuizQuestion>;
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$4, any>>;
    updateQuizQuestion: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        uid: string;
        order?: QuizQuestionE["data"]["order"];
        answer?: QuizQuestionE["data"]["answer"];
        hintUsed?: QuizQuestionE["data"]["hintUsed"];
        skipped?: QuizQuestionE["data"]["skipped"];
        answeredAt?: QuizQuestionE["data"]["answeredAt"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$5, any>>;
    createQuizQuestion: (context: {}, depends: {
        tajData: {
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    }) => (params: {
        practiceUid: string;
        knowledgeItemUids: QuizQuestionE["data"]["knowledgeItemUids"];
        order: QuizQuestionE["data"]["order"];
        prompt: QuizQuestionE["data"]["prompt"];
        hint?: QuizQuestionE["data"]["hint"];
        content: QuizQuestionE["data"]["content"];
        solution: QuizQuestionE["data"]["solution"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$6, any>>;
    restartQuizPractice: (context: {}, depends: {
        tajData: {
            cloneItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CloneItem>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
        createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
    }) => (params: {
        practiceUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$7, any>>;
    createFlashcardsPractice: (context: {}, depends: {
        tajData: {
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
        createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
    }) => (params: {
        userUid: string;
        scope: PracticeE["data"]["scope"];
        focus: PracticeE["data"]["focus"];
        count: PracticeE["data"]["count"];
        language: PracticeE["data"]["language"];
        timeZone: PracticeE["data"]["timeZone"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$8, any>>;
    rateFlashcard: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        };
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
        createFlashcard: _dija_gormic_service_kit_domain.Service<CreateFlashcard>;
    }) => (params: {
        uid: string;
        rating: FlashcardE["data"]["rating"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$9, any>>;
    createFlashcard: (context: {}, depends: {
        tajData: {
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    }) => (params: {
        practiceUid: string;
        knowledgeItemUids: FlashcardE["data"]["knowledgeItemUids"];
        order: FlashcardE["data"]["order"];
        front: FlashcardE["data"]["front"];
        back: FlashcardE["data"]["back"];
        reversed?: FlashcardE["data"]["reversed"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$a, any>>;
    restartFlashcardsPractice: (context: {}, depends: {
        tajData: {
            cloneItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CloneItem>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        getKnowledgeAssessment: _dija_gormic_service_kit_domain.Service<GetKnowledgeAssessment>;
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
        createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
    }) => (params: {
        practiceUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$b, any>>;
    listPractices: (context: {}, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        };
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    }) => (params: {
        userUid: string;
        query?: ListQueryParams<{
            kind?: PracticeKind;
            status?: PracticeStatus[];
            subjectKey?: string;
            topicUid?: string;
            resourceUid?: string;
            targetUid?: string;
        }, "createdAt">;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$c, any>>;
    getPractice: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    }) => (params: {
        uid: string;
        include?: ("knowledge")[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$d, any>>;
    finishPractice: (context: {}, depends: {
        tajData: {};
        updatePractice: _dija_gormic_service_kit_domain.Service<UpdatePractice>;
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$e, any>>;
    updatePractice: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        uid: string;
        status?: PracticeE["data"]["status"];
        finishedAt?: PracticeE["data"]["finishedAt"];
        error?: PracticeE["data"]["error"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$f, any>>;
    geminiSendText: (context: {
        getUserId: Context.GetUserId;
        getTaskAbortContoller: Context.getTaskAbortContoller;
    }, depends: {
        onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
        callTool: _dija_gormic_service_kit_domain.Service<CallTool>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$h, any>>;
    geminiAnalyzePage: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$i, any>>;
    geminiValidatePageAnalysis: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
        parts: AnalyzePageOutput["parts"];
        prevValidations?: ValidatePageAnalysisOutput["correctedParts"][];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$j, any>>;
    geminiValidatePagePart: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
        cropedSourceBase64: string;
        coordinates: AnalyzePageOutput["parts"]["0"]["coordinates"];
        attempts: {
            key: string;
            content: AnalyzePageOutput["parts"]["0"]["content"];
            rendered: NonNullable<AnalyzePageOutput["parts"]["0"]["rendered"]>;
            updateNote: string;
            validCount: number;
        }[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$k, any>>;
    grokTTS: (context: {
        getUserId: Context.GetUserId;
        getTaskAbortContoller: Context.getTaskAbortContoller;
    }, depends: {
        onTTSChunk: _dija_gormic_service_kit_domain.Service<OnTTSChunk>;
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$l, any>>;
    openaiSendText: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getTaskAbortContoller: Context.getTaskAbortContoller;
    }, depends: {
        onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
        callTool: _dija_gormic_service_kit_domain.Service<CallTool>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$m, any>>;
    openaiTTSPrepare: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$n, any>>;
    openaiValidateBoard: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$o, any>>;
    openaiGenerateStepsWithLines: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getTaskAbortContoller: Context.getTaskAbortContoller;
        fetch: Context.Fetch;
    }, depends: {
        onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
        callTool: _dija_gormic_service_kit_domain.Service<CallTool>;
        openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
    }) => (params: {
        taskUid: string;
        stepIndexFrom?: number;
        lang?: "ar" | "en";
        continuationPlan?: {
            textToSay: string;
            strategy: "quick-discovery" | "teach-and-test" | "step-by-step";
            visualType?: "general" | "math.longDivision";
        };
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$p, any>>;
    openaiValidatePageAnalysis: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
        parts: AnalyzePageOutput["parts"];
        prevValidations?: ValidatePageAnalysisOutput["correctedParts"][];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$q, any>>;
    openaiAnalyzeKnowledge: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
        pageContent: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$r, any>>;
    openaiMatchKnowledge: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
        existingKnowledge: KnowledgeM;
        newKnowledge: AnalyzePageKnowledgeOutput;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$s, any>>;
    openaiSimpleAnswer: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getOpenaiWS: Context.getOpenaiWS;
        getTaskAbortContoller: Context.getTaskAbortContoller;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
        onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
        openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$t, any>>;
    openaiAnalyzeQuestion: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getTaskAbortContoller: Context.getTaskAbortContoller;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
        openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$u, any>>;
    openaiUploadFile: (context: {
        getOpenaiSession: Context.getOpenaiSession;
        cacheRepo: Context.CacheRepo;
    }, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        cacheKey: string;
        base64: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$v, any>>;
    openaiGenerateFlashcards: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
        count: number;
        userInput: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$w, any>>;
    openaiGenerateQuiz: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
        count: number;
        userInput: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$x, any>>;
    listSubjects: (context: {}, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        };
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    }) => (params: {
        userUid: string;
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$y, any>>;
    createTarget: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        profileUid: string;
        type: TargetE["data"]["type"];
        bookUid?: string;
        fromPageIndex?: TargetE["data"]["fromPageIndex"];
        toPageIndex?: TargetE["data"]["toPageIndex"];
        duration: TargetE["data"]["duration"];
        startAt: TargetE["data"]["startAt"];
        dueAt: TargetE["data"]["dueAt"];
        timeZone: TargetE["data"]["timeZone"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$z, any>>;
    updateTarget: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        uid: string;
        fromPageIndex?: TargetE["data"]["fromPageIndex"];
        toPageIndex?: TargetE["data"]["toPageIndex"];
        duration?: TargetE["data"]["duration"];
        startAt?: TargetE["data"]["startAt"];
        dueAt?: TargetE["data"]["dueAt"];
        timeZone?: TargetE["data"]["timeZone"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$A, any>>;
    listTargets: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
    }) => (params: {
        userUid: string;
        timeZone?: TimeZone;
        query?: _dija_gormic_service_kit_domain.ListQueryParams<{
            status?: TargetStatus[];
            resourceUid?: string;
            archived?: boolean;
        }, never>;
        include?: ("books" | "progress")[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$B, any>>;
    getTarget: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
    }) => (params: {
        uid: string;
        include?: ("book" | "progress")[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$C, any>>;
    deleteTarget: (context: {}, depends: {
        tajData: {
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$D, any>>;
    createAssessment: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    }) => (params: {
        userUid: string;
        knowledgeItemUid: string;
        level: KnowledgeItemAssessmentE["data"]["level"];
        justification: KnowledgeItemAssessmentE["data"]["justification"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$E, any>>;
    getKnowledgeAssessment: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$F, any>>;
    listUserKnowledgeAssessments: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
    }) => (params: {
        userUid: string;
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$G, any>>;
    getResourceAssessmentSummary: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
        listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    }) => (params: {
        userUid: string;
        resourceUid: string;
        include?: ("topics")[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$H, any>>;
    getLearningHistory: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
        listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    }) => (params: {
        userUid: string;
        timeZone: TimeZone;
        granularity: "week" | "month";
        count?: number;
        subjectKey?: string;
        resourceUid?: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$I, any>>;
    getLearningProgress: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
        listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    }) => (params: {
        userUid: string;
        timeZone: TimeZone;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$J, any>>;
    getKnowledge: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$K, any>>;
    createKnowledge: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        resourceUid: string;
        resourceType: "book" | "image";
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$L, any>>;
    deleteKnowledge: (context: {}, depends: {
        tajData: {
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$M, any>>;
    createKnowledgeItem: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        knowledgeUid: string;
        subjectKey: string;
        topicId: string;
        id: string;
        type: KnowledgeItemType;
        name: KnowledgeItemE["data"]["name"];
        description: KnowledgeItemE["data"]["description"];
        importance: KnowledgeItemE["data"]["importance"];
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$N, any>>;
    createKnowledgeTopic: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        knowledgeUid: string;
        subjectKey: string;
        id: string;
        name: KnowledgeTopicE["data"]["name"];
        description: KnowledgeTopicE["data"]["description"];
        pageIndexes?: KnowledgeTopicE["data"]["pageIndexes"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$O, any>>;
    updateKnowledgeItem: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        uid: string;
        name?: KnowledgeItemE["data"]["name"];
        description?: KnowledgeItemE["data"]["description"];
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$P, any>>;
    updateKnowledgeTopic: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        uid: string;
        name?: KnowledgeItemE["data"]["name"];
        description?: KnowledgeItemE["data"]["description"];
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Q, any>>;
    listUserKnowledgeItems: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
        listUserKnowledgeAssessments: _dija_gormic_service_kit_domain.Service<ListUserKnowledgeAssessments>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    }) => (params: {
        userUid: string;
        groupBy?: "topic";
        query?: _dija_gormic_service_kit_domain.ListQueryParams<{
            subjectKey?: string;
            topicUid?: string;
            type?: string;
            resourceUid?: string;
            level?: KnowledgeItemAssessmentE["data"]["level"];
            learnedFrom?: DateTime;
            learnedTo?: DateTime;
            targetUid?: string;
        }, "learnedAt" | "title">;
        include?: ("topics")[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$R, any>>;
    listUsageDailySummaries: (context: {}, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        };
    }) => (params: {
        userUid: string;
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$S, any>>;
    createUsage: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
    }) => (params: {
        userUid?: string;
        profileUid?: string;
        model: UsageEntryE["data"]["model"];
        task: UsageEntryE["data"]["task"];
        type: UsageEntryE["data"]["type"];
        cost: UsageEntryE["data"]["cost"];
        tokens?: UsageEntryE["data"]["tokens"];
        charactersCount?: UsageEntryE["data"]["charactersCount"];
        audioMin?: UsageEntryE["data"]["audioMin"];
        info?: UsageEntryE["data"]["info"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$T, any>>;
    onTextStepChunk: (context: {
        getClientLanguage: Context.getClientLanguage;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
    }) => (params: {
        taskUid: string;
        conversationUid: string;
        type: StepE["data"]["type"];
        chunk: TextStepOutputChunk;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$U, any>>;
    onTTSChunk: (context: {
        getClientLanguage: Context.getClientLanguage;
        sendToClient: Context.sendToClient;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
    }) => (params: {
        taskUid: string;
        chunkIndex: number;
        chunk?: Buffer<ArrayBuffer>;
        completed: boolean;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$V, any>>;
    preTTS: (context: {
        getClientLanguage: Context.getClientLanguage;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$W, any>>;
    checkCompletion: (context: {
        getClientLanguage: Context.getClientLanguage;
        sendToClient: Context.sendToClient;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTaskGroup: _dija_gormic_service_kit_domain.Service<UpdateTaskGroup>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$X, any>>;
    createTask: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        taskGroupUid: string;
        type: TaskE["data"]["type"];
        predecessorUids?: string[];
        when: TaskE["data"]["when"];
        input: TaskE["data"]["input"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Y, any>>;
    updateTask: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        uid: string;
        status?: TaskE["data"]["status"];
        input?: TaskE["data"]["input"];
        output?: TaskE["data"]["output"];
        error?: TaskE["data"]["error"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Z, any>>;
    getTask: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
    }) => (params: {
        uid: string;
        include?: ("taskGroup" | "predecessors")[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$_, any>>;
    startTask: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        startTask: Context.startTask;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        openaiSendText: _dija_gormic_service_kit_domain.Service<OpenaiSendText>;
        openaiTTSPrepare: _dija_gormic_service_kit_domain.Service<OpenaiTTSPrepare>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        openaiValidateBoard: _dija_gormic_service_kit_domain.Service<OpenaiValidateBoard>;
        executeSendText: _dija_gormic_service_kit_domain.Service<ExecuteSendText>;
        executeProcessTextStep: _dija_gormic_service_kit_domain.Service<ExecuteProcessTextStep>;
        executeTTSPrepare: _dija_gormic_service_kit_domain.Service<ExecuteTTSPrepare>;
        executeValidateBoard: _dija_gormic_service_kit_domain.Service<ExecuteValidateBoard>;
        executePreTTS: _dija_gormic_service_kit_domain.Service<ExecutePreTTS>;
        executeTTS: _dija_gormic_service_kit_domain.Service<ExecuteTTS>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$$, any>>;
    cancelTask: (context: {
        cancelTask: Context.cancelTask;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$10, any>>;
    executePreTTS: (context: {
        getClientLanguage: Context.getClientLanguage;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        openaiValidateBoard: _dija_gormic_service_kit_domain.Service<OpenaiValidateBoard>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$11, any>>;
    executeProcessTextStep: (context: {
        getClientLanguage: Context.getClientLanguage;
        sendToClient: Context.sendToClient;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        checkCompletion: _dija_gormic_service_kit_domain.Service<CheckCompletion>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$12, any>>;
    executeSendText: (context: {
        getClientLanguage: Context.getClientLanguage;
        getUserId: Context.GetUserId;
        cacheRepo: Context.CacheRepo;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        openaiSendText: _dija_gormic_service_kit_domain.Service<OpenaiSendText>;
        openaiGenerateStepsWithLines: _dija_gormic_service_kit_domain.Service<OpenaiGenerateStepsWithLines>;
        geminiSendText: _dija_gormic_service_kit_domain.Service<GeminiSendText>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
        checkCompletion: _dija_gormic_service_kit_domain.Service<CheckCompletion>;
        updateConversation: _dija_gormic_service_kit_domain.Service<UpdateConversation>;
        createAssessment: _dija_gormic_service_kit_domain.Service<CreateAssessment>;
        openaiSimpleAnswer: _dija_gormic_service_kit_domain.Service<OpenaiSimpleAnswer>;
        getPageAnalysis: _dija_gormic_service_kit_domain.Service<GetPageAnalysis>;
        executeValidatePartAnalysis: _dija_gormic_service_kit_domain.Service<ExecuteValidatePartAnalysis>;
        openaiAnalyzeQuestion: _dija_gormic_service_kit_domain.Service<OpenaiAnalyzeQuestion>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$13, any>>;
    executeTTS: (context: {
        getClientLanguage: Context.getClientLanguage;
        sendToClient: Context.sendToClient;
        appendFile: Context.AppendFile;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        grokTTS: _dija_gormic_service_kit_domain.Service<GrokTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        checkCompletion: _dija_gormic_service_kit_domain.Service<CheckCompletion>;
        createAssistantAudioFile: _dija_gormic_service_kit_domain.Service<CreateAssistantAudioFile>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$14, any>>;
    executeTTSPrepare: (context: {
        getClientLanguage: Context.getClientLanguage;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        openaiTTSPrepare: _dija_gormic_service_kit_domain.Service<OpenaiTTSPrepare>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$15, any>>;
    executeValidateBoard: (context: {
        getClientLanguage: Context.getClientLanguage;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        openaiValidateBoard: _dija_gormic_service_kit_domain.Service<OpenaiValidateBoard>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$16, any>>;
    executeAnalyzePage: (context: {
        getClientLanguage: Context.getClientLanguage;
        sendToClient: Context.sendToClient;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        geminiAnalyzePage: _dija_gormic_service_kit_domain.Service<GeminiAnalyzePage>;
        geminiValidatePageAnalysis: _dija_gormic_service_kit_domain.Service<GeminiValidatePageAnalysis>;
        geminiValidatePagePart: _dija_gormic_service_kit_domain.Service<GeminiValidatePagePart>;
        openaiValidatePageAnalysis: _dija_gormic_service_kit_domain.Service<OpenaiValidatePageAnalysis>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$17, any>>;
    executeValidatePartAnalysis: (context: {
        getClientLanguage: Context.getClientLanguage;
        sendToClient: Context.sendToClient;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        geminiAnalyzePage: _dija_gormic_service_kit_domain.Service<GeminiAnalyzePage>;
        geminiValidatePageAnalysis: _dija_gormic_service_kit_domain.Service<GeminiValidatePageAnalysis>;
        geminiValidatePagePart: _dija_gormic_service_kit_domain.Service<GeminiValidatePagePart>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        getPageAnalysis: _dija_gormic_service_kit_domain.Service<GetPageAnalysis>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$18, any>>;
    executeAnalyzePageKnowledge: (context: {
        getClientLanguage: Context.getClientLanguage;
        sendToClient: Context.sendToClient;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        openaiAnalyzeKnowledge: _dija_gormic_service_kit_domain.Service<OpenaiAnalyzeKnowledge>;
        openaiMatchKnowledge: _dija_gormic_service_kit_domain.Service<OpenaiMatchKnowledge>;
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
        createKnowledge: _dija_gormic_service_kit_domain.Service<CreateKnowledge>;
        createKnowledgeTopic: _dija_gormic_service_kit_domain.Service<CreateKnowledgeTopic>;
        createKnowledgeItem: _dija_gormic_service_kit_domain.Service<CreateKnowledgeItem>;
        updateKnowledgeTopic: _dija_gormic_service_kit_domain.Service<UpdateKnowledgeTopic>;
        updateKnowledgeItem: _dija_gormic_service_kit_domain.Service<UpdateKnowledgeItem>;
        updatePage: _dija_gormic_service_kit_domain.Service<UpdatePage>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$19, any>>;
    executeGenerateFlashcards: (context: {
        getClientLanguage: Context.getClientLanguage;
        sendToClient: Context.sendToClient;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        tajData: {};
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        openaiGenerateFlashcards: _dija_gormic_service_kit_domain.Service<OpenaiGenerateFlashcards>;
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
        createFlashcard: _dija_gormic_service_kit_domain.Service<CreateFlashcard>;
        updatePractice: _dija_gormic_service_kit_domain.Service<UpdatePractice>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1a, any>>;
    executeGenerateQuiz: (context: {
        getClientLanguage: Context.getClientLanguage;
        sendToClient: Context.sendToClient;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        tajData: {};
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        openaiGenerateQuiz: _dija_gormic_service_kit_domain.Service<OpenaiGenerateQuiz>;
        getPractice: _dija_gormic_service_kit_domain.Service<GetPractice>;
        createQuizQuestion: _dija_gormic_service_kit_domain.Service<CreateQuizQuestion>;
        updatePractice: _dija_gormic_service_kit_domain.Service<UpdatePractice>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1b, any>>;
    callTool: (context: {}, depends: {}) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1c, any>>;
    createTaskGroup: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        conversationUid?: string;
        clientRequestId?: TaskGroupE["data"]["clientRequestId"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1d, any>>;
    updateTaskGroup: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        uid: string;
        status: TaskGroupE["data"]["status"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1e, any>>;
    getTaskGroup: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1f, any>>;
    cancelTaskGroup: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
        cancelTask: _dija_gormic_service_kit_domain.Service<CancelTask>;
        updateTaskGroup: _dija_gormic_service_kit_domain.Service<UpdateTaskGroup>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1g, any>>;
    pauseTaskGroup: (context: {
        pauseTaskGroup: Context.pauseTaskGroup;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
        updateTaskGroup: _dija_gormic_service_kit_domain.Service<UpdateTaskGroup>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1h, any>>;
    resumeTaskGroup: (context: {
        resumeTaskGroup: Context.resumeTaskGroup;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
        updateTaskGroup: _dija_gormic_service_kit_domain.Service<UpdateTaskGroup>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1i, any>>;
    cancelCoversationTaskGroups: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
        listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
        cancelTaskGroup: _dija_gormic_service_kit_domain.Service<CancelTaskGroup>;
    }) => (params: {
        conversationUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1j, any>>;
    pauseCoversationTaskGroups: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
        listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
        pauseTaskGroup: _dija_gormic_service_kit_domain.Service<PauseTaskGroup>;
    }) => (params: {
        conversationUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1k, any>>;
    resumeCoversationTaskGroups: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
        listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
        resumeTaskGroup: _dija_gormic_service_kit_domain.Service<ResumeTaskGroup>;
    }) => (params: {
        conversationUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1l, any>>;
    listCoversationTaskGroups: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
    }) => (params: {
        conversationUid: string;
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1m, any>>;
    handleMsg: (context: {
        getUserId: Context.GetUserId;
        generateBookStructure: Context.generateBookStructure;
        sendToClient: Context.sendToClient;
        cacheRepo: Context.CacheRepo;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        tajData: {
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        createConversation: _dija_gormic_service_kit_domain.Service<CreateConversation>;
        updateConversation: _dija_gormic_service_kit_domain.Service<UpdateConversation>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
        openaiSendText: _dija_gormic_service_kit_domain.Service<OpenaiSendText>;
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        getPageAnalysis: _dija_gormic_service_kit_domain.Service<GetPageAnalysis>;
        analyzePage: _dija_gormic_service_kit_domain.Service<AnalyzePage>;
        cancelCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<CancelCoversationTaskGroups>;
        listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
        pauseCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<PauseCoversationTaskGroups>;
        resumeCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ResumeCoversationTaskGroups>;
        createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
        executeValidatePartAnalysis: _dija_gormic_service_kit_domain.Service<ExecuteValidatePartAnalysis>;
        openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
    }) => (params: {
        conversationUid: string;
        requestId: string;
        language: ConversationE["data"]["language"];
        bookUid?: MessageE["data"]["bookUid"];
        pageIndex?: MessageE["data"]["pageIndex"];
        stepId?: MessageE["data"]["stepUid"];
        event?: "audio" | "json" | "cancel" | "pause" | "resume";
        recordingId?: boolean;
        preroll?: boolean;
        data?: string;
        ended?: boolean;
        avgIsSpeech: number;
        loudnessDbfs: number;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1n, any>>;
    createConversation: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        language: ConversationE["data"]["language"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1o, any>>;
    updateConversation: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        uid: string;
        language?: ConversationE["data"]["language"];
        title?: ConversationE["data"]["title"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1p, any>>;
    getConversationLite: (context: {
        getUserId: Context.GetUserId;
        getPageImageBase64: Context.getPageImageBase64;
        sendToClient: Context.sendToClient;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            lock: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Lock>;
        };
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
        getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
    }) => (params: {
        conversationUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1q, any>>;
    listConversations: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
    }) => (params: {
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1r, any>>;
    getConversation: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1s, any>>;
    compactForTextSteps: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
        getPageImageBase64: Context.getPageImageBase64;
        getUploadBase64: Context.getUploadBase64;
        sendToClient: Context.sendToClient;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            lock: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Lock>;
        };
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        getPageAnalysis: _dija_gormic_service_kit_domain.Service<GetPageAnalysis>;
        getPageKnowledge: _dija_gormic_service_kit_domain.Service<GetPageKnowledge>;
        getResourceAssessmentSummary: _dija_gormic_service_kit_domain.Service<GetResourceAssessmentSummary>;
        analyzePage: _dija_gormic_service_kit_domain.Service<AnalyzePage>;
        listCoversationTaskGroups: _dija_gormic_service_kit_domain.Service<ListCoversationTaskGroups>;
        getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
        getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
    }) => (params: {
        conversationUid: string;
        userUid?: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1t, any>>;
    createSection: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        bookUid: string;
        sectionIndex: number;
        title: SectionE["data"]["title"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1u, any>>;
    createPageText: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        bookUid: string;
        pageIndex: number;
        text: PageTextE["data"]["text"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1v, any>>;
    getBookText: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1w, any>>;
    createPageAnalysis: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        bookUid: string;
        pageIndex: number;
        taskUid: string;
        parts: PageAnalysisE1["data"]["parts"];
        words: PageAnalysisE1["data"]["words"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1x, any>>;
    signUp: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
    }) => (params: {
        email: string;
        password: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1y, any>>;
    signIn: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
        cloud: {
            signAccessKey: _dija_gormic_service_kit_domain.Service<_dija_gormic_cloud_public.SignAccessKey>;
        };
    }) => (params: {
        email: string;
        password: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1z, any>>;
    getUser: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1C, any>>;
    getUserByEmail: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
    }) => (params: {
        email: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1A, any>>;
    getCurrentUser: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
    }) => (params: {}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1B, any>>;
    refreshAccessToken: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
        cloud: {
            signAccessKey: _dija_gormic_service_kit_domain.Service<_dija_gormic_cloud_public.SignAccessKey>;
        };
    }) => (params: {
        refreshToken: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1D, any>>;
    sendResetPassword: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
    }) => (params: {
        email: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1E, any>>;
    sendEmailOtp: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        };
        getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
    }) => (params: {
        email: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1F, any>>;
    verifyEmailOtp: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        };
        getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
    }) => (params: {
        email: string;
        token: string;
        otp: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1G, any>>;
    resetPassword: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        };
        getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
    }) => (params: {
        token: string;
        newPassword: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1H, any>>;
    changePassword: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
        };
        getUserByEmail: _dija_gormic_service_kit_domain.Service<GetUserByEmail>;
    }) => (params: {
        oldPassword: string;
        newPassword: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1I, any>>;
    updateUser: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        uid: string;
        name?: UserE["data"]["gender"];
        gender?: UserE["data"]["gender"];
        birthdYear?: UserE["data"]["birthdYear"];
        preferedLang?: UserE["data"]["preferedLang"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1K, any>>;
    updateMyInfo: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
        updateUser: _dija_gormic_service_kit_domain.Service<UpdateUser>;
    }) => (params: {
        name?: UserE["data"]["gender"];
        gender?: UserE["data"]["gender"];
        birthdYear?: UserE["data"]["birthdYear"];
        preferedLang?: UserE["data"]["preferedLang"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1J, any>>;
    listUsers: (context: {}, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        };
    }) => (params: {
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1L, any>>;
    createProfile: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        userUid: string;
        name: UserE["data"]["gender"];
        birthdYear: UserE["data"]["birthdYear"];
        gender: UserE["data"]["gender"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1M, any>>;
    getUserBalance: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getUserSubscription: _dija_gormic_service_kit_domain.Service<GetUserSubscription>;
        listUsageDailySummaries: _dija_gormic_service_kit_domain.Service<ListUsageDailySummaries>;
    }) => (params: {
        userUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1N, any>>;
    createPdfUpload: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        fileName: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1O, any>>;
    createConversationImageUpload: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        fileName: string;
        conversationUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1P, any>>;
    createAssistantAudioFile: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        fileName?: UploadE["data"]["fileName"];
        fileSize?: UploadE["data"]["size"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1Q, any>>;
    getUpload: (context: {
        getHost: Context.getHost;
    }, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1R, any>>;
    uploadPdf: (context: {
        appendFile: Context.AppendFile;
        pdfToImages: Context.PdfToImages;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        createBook: _dija_gormic_service_kit_domain.Service<CreateBook>;
        processPdf: _dija_gormic_service_kit_domain.Service<ProcessPdf>;
    }) => (params: {
        uploadUid: string;
        fileName: string;
        fileSize: number;
        chunkIndex?: number;
        chunk?: any;
        completed?: boolean;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1S, any>>;
    processPdf: (context: {
        pdfToImages: Context.PdfToImages;
    }, depends: {
        createPage: _dija_gormic_service_kit_domain.Service<CreatePage>;
        getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        bookUid: string;
        uploadUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1T, any>>;
    onPdfParsed: (context: {
        pdfToImages: Context.PdfToImages;
    }, depends: {
        createPage: _dija_gormic_service_kit_domain.Service<CreatePage>;
        getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
        updateBook: _dija_gormic_service_kit_domain.Service<UpdateBook>;
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        uploadUid: string;
        title?: string;
        pagesCount: number;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1U, any>>;
    onPdfPageParsed: (context: {
        pdfToImages: Context.PdfToImages;
        extractText: Context.extractText;
    }, depends: {
        createPage: _dija_gormic_service_kit_domain.Service<CreatePage>;
        getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
        updateBook: _dija_gormic_service_kit_domain.Service<UpdateBook>;
        createPageText: _dija_gormic_service_kit_domain.Service<CreatePageText>;
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        uploadUid: string;
        pageIndex: number;
        width: number;
        height: number;
        fileSize: number;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1V, any>>;
    onPdfParseEnd: (context: {
        pdfToImages: Context.PdfToImages;
        extractText: Context.extractText;
    }, depends: {
        createPage: _dija_gormic_service_kit_domain.Service<CreatePage>;
        getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        updateBook: _dija_gormic_service_kit_domain.Service<UpdateBook>;
        createPageText: _dija_gormic_service_kit_domain.Service<CreatePageText>;
        analyzeBook: _dija_gormic_service_kit_domain.Service<AnalyzeBook>;
        updatePage: _dija_gormic_service_kit_domain.Service<UpdatePage>;
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        uploadUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1W, any>>;
    uploadImageToConversation: (context: {
        appendFile: Context.AppendFile;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        getUpload: _dija_gormic_service_kit_domain.Service<GetUpload>;
    }) => (params: {
        uploadUid: string;
        fileName: string;
        fileSize: number;
        chunkIndex?: number;
        chunk?: any;
        completed?: boolean;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1X, any>>;
    createPage: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        bookUid: string;
        pageIndex: number;
        width: PageE["data"]["width"];
        height: PageE["data"]["height"];
        fileSize: PageE["data"]["fileSize"];
        pageNumber?: PageE["data"]["pageNumber"];
        sectionId?: PageE["data"]["sectionId"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1Y, any>>;
    updatePage: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        uid: string;
        width?: PageE["data"]["width"];
        height?: PageE["data"]["height"];
        fileSize?: PageE["data"]["fileSize"];
        pageNumber?: PageE["data"]["pageNumber"];
        sectionId?: PageE["data"]["sectionId"];
        textExtracted?: PageE["data"]["textExtracted"];
        analysisTaskUid?: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1Z, any>>;
    analyzePage: (context: {}, depends: {
        tajData: {
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            lock: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Lock>;
        };
        createPageAnalysis: _dija_gormic_service_kit_domain.Service<CreatePageAnalysis>;
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        updatePage: _dija_gormic_service_kit_domain.Service<UpdatePage>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1_, any>>;
    getPageAnalysis: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        uid: string;
        include?: ("versions" | "rendered" | "crop")[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1$, any>>;
    validatePagePartAnalysis: (context: {}, depends: {
        tajData: {
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
        createPageAnalysis: _dija_gormic_service_kit_domain.Service<CreatePageAnalysis>;
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        createTaskGroup: _dija_gormic_service_kit_domain.Service<CreateTaskGroup>;
        createTask: _dija_gormic_service_kit_domain.Service<CreateTask>;
        updatePage: _dija_gormic_service_kit_domain.Service<UpdatePage>;
        startTask: _dija_gormic_service_kit_domain.Service<StartTask>;
    }) => (params: {
        pageUid: string;
        partId: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$20, any>>;
    getPageKnowledge: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$21, any>>;
    createBook: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        id?: string;
        title?: BookE["data"]["title"];
        language?: BookE["data"]["language"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$22, any>>;
    updateBook: (context: {}, depends: {
        tajData: {
            updateItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.UpdateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        uid: string;
        title?: BookE["data"]["title"];
        language?: BookE["data"]["language"];
        pagesCount?: BookE["data"]["pagesCount"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$23, any>>;
    getBook: (context: {
        getHost: Context.getHost;
    }, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$24, any>>;
    listBooks: (context: {
        getUserId: Context.GetUserId;
        getHost: Context.getHost;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
    }) => (params: {
        userUid: string;
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$27, any>>;
    deleteBook: (context: {}, depends: {
        tajData: {
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$25, any>>;
    listMyBooks: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
        listBooks: _dija_gormic_service_kit_domain.Service<ListBooks>;
    }) => (params: {
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$26, any>>;
    analyzeBook: (context: {
        getUserId: Context.GetUserId;
        generateBookStructure: Context.generateBookStructure;
    }, depends: {
        getBookText: _dija_gormic_service_kit_domain.Service<GetBookText>;
        createSection: _dija_gormic_service_kit_domain.Service<CreateSection>;
        updateBook: _dija_gormic_service_kit_domain.Service<UpdateBook>;
        updatePage: _dija_gormic_service_kit_domain.Service<UpdatePage>;
        tajData: {
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$28, any>>;
    archiveBook: (context: {
        getClientIamId: Context.GetClientIamId;
        getClientUserId: Context.GetClientUserId;
        getSource: Context.GetSource;
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItem: Service<_dija_taj_data_services.GetItem>;
            updateItem: Service<_dija_taj_data_services.UpdateItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<ServiceResult<Def$29>>;
    restoreBook: (context: {}, depends: {
        tajData: {
            getItem: Service<_dija_taj_data_services.GetItem>;
            updateItem: Service<_dija_taj_data_services.UpdateItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<ServiceResult<Def$2a>>;
    deleteMyBook: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        };
        archiveBook: _dija_gormic_service_kit_domain.Service<ArchiveBook>;
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$2b, any>>;
};

export { APP_ID, BookChildsKeys, BookLinkKeys, Context, DATA_SCHEMA, DEFAULT_COUNTRY_CODE, DEPLOYMENT_ID, FlashcardChildsKeys, FlashcardLinkKeys, HTTPError, MAX_INPUT_TOKENS, PK, PageChildsKeys, PageId, PageLinkKeys, PracticeChildsKeys, PracticeLinkKeys, QuizQuestionChildsKeys, QuizQuestionLinkKeys, STATUS_PORTION, STT_MODE, SUBJECTS, ServiceErrorImpl, TaskChildsKeys, TaskLinkKeys, UID_SCHEMA, UserChildsKeys, UserLinkKeys, analyzeBook, analyzePage, answerQuizQuestion, archiveBook, cancelCoversationTaskGroups, cancelTaskGroup, changePassword, checkMissingParams, compactForTextSteps, createAssessment, createAssistantAudioFile, createBaseService, createBook, createCacheRepo, createConversation, createConversationImageUpload, createFlashcard, createFlashcardsPractice, createKnowledge, createKnowledgeItem, createKnowledgeTopic, createPage, createPageAnalysis, createPageText, createPdfUpload, createProfile, createQuizPractice, createQuizQuestion, createSection, createTarget, createTaskGroup, createUsage, deleteBook, deleteKnowledge, deleteMyBook, deleteTarget, embeddedUuidV7, finishPractice, geminiAnalyzePage, geminiSendText, geminiValidatePageAnalysis, geminiValidatePagePart, getBook, getBookText, getConversation, getConversationLite, getCurrentUser, getKnowledge, getKnowledgeAssessment, getLearningHistory, getLearningProgress, getPageAnalysis, getPageKnowledge, getPractice, getResourceAssessmentSummary, getTarget, getTaskGroup, getUpload, getUser, getUserBalance, getUserByEmail, getUserSubscription, grokTTS, handleMsg, initServices, isServiceError, isServiceResult, listBooks, listConversations, listCoversationTaskGroups, listMyBooks, listPractices, listSubjects, listTargets, listUsageDailySummaries, listUserKnowledgeAssessments, listUserKnowledgeItems, listUsers, mapBook, mapFlashcard, mapPage, mapPageAnalysis1, mapPractice, mapQuizQuestion, mapTask, mapUser, onPdfPageParsed, onPdfParseEnd, onPdfParsed, openaiAnalyzeKnowledge, openaiAnalyzeQuestion, openaiGenerateFlashcards, openaiGenerateQuiz, openaiGenerateStepsWithLines, openaiMatchKnowledge, openaiSendText, openaiSimpleAnswer, openaiTTSPrepare, openaiUploadFile, openaiValidateBoard, openaiValidatePageAnalysis, pauseCoversationTaskGroups, pauseTaskGroup, processPdf, rateFlashcard, refreshAccessToken, resetPassword, restartFlashcardsPractice, restartQuizPractice, restoreBook, resumeCoversationTaskGroups, resumeTaskGroup, sendEmailOtp, sendResetPassword, servicesLib, signIn, signUp, skipQuizQuestion, subscribe, updateBook, updateConversation, updateKnowledgeItem, updateKnowledgeTopic, updateMyInfo, updatePage, updatePractice, updateQuizQuestion, updateTarget, updateTaskGroup, updateUser, uploadImageToConversation, uploadPdf, validatePagePartAnalysis, verifyEmailOtp };
export type { AddLog, AnalyzeBook, AnalyzePage, AnalyzePageInput, AnalyzePageKnowledgeInput, AnalyzePageKnowledgeOutput, AnalyzePageOutput, AnswerQuizQuestion, ArchiveBook, BookE, BookM, CacheRule, CancelCoversationTaskGroups, CancelTaskGroup, ChangePassword, CompactForTextSteps, CreateAssessment, CreateAssistantAudioFile, CreateBook, CreateConversation, CreateConversationImageUpload, CreateFlashcard, CreateFlashcardsPractice, CreateKnowledge, CreateKnowledgeItem, CreateKnowledgeTopic, CreatePage, CreatePageAnalysis, CreatePageText, CreatePdfUpload, CreateProfile, CreateQuizPractice, CreateQuizQuestion, CreateSection, CreateTarget, CreateTaskGroup, CreateUsage, DateTime, DeleteBook, DeleteKnowledge, DeleteMyBook, DeleteTarget, DistributiveOmit, Errors, ExcelBook, ExcelBorderStyle, ExcelCell, ExcelColumn, ExcelRow, ExcelWorksheet, Fetch, FinishPractice, FlashcardE, FlashcardM, FlashcardRating, FlashcardsPractice, GeminiAnalyzePage, GeminiSendText, GeminiValidatePageAnalysis, GeminiValidatePagePart, GenerateFlashcardsInput, GenerateFlashcardsOutput, GenerateQuizInput, GenerateQuizOutput, GetBook, GetBookText, GetConversation, GetConversationLite, GetCurrentUser, GetKnowledge, GetKnowledgeAssessment, GetLearningHistory, GetLearningProgress, GetPageAnalysis, GetPageKnowledge, GetPractice, GetResourceAssessmentSummary, GetTarget, GetTaskGroup, GetUpload, GetUser, GetUserBalance, GetUserByEmail, GetUserSubscription, GrokTTS, HandleMsg, ListBooks, ListConversations, ListCoversationTaskGroups, ListMyBooks, ListPractices, ListQueryParams, ListQueryResult, ListSubjects, ListTargets, ListUsageDailySummaries, ListUserKnowledgeAssessments, ListUserKnowledgeItems, ListUsers, LocalDate, LongDivisionContent, LongMultiplicationContent, MatchKnowledgeInput, MatchKnowledgeOutput, OnPdfPageParsed, OnPdfParseEnd, OpenaiAnalyzeKnowledge, OpenaiAnalyzeQuestion, OpenaiGenerateFlashcards, OpenaiGenerateQuiz, OpenaiGenerateStepsWithLines, OpenaiMatchKnowledge, OpenaiSendText, OpenaiSimpleAnswer, OpenaiTTSPrepare, OpenaiUploadFile, OpenaiValidateBoard, OpenaiValidatePageAnalysis, PageAnalysisE1, PageAnalysisM, PageE, PageM, PauseCoversationTaskGroups, PauseTaskGroup, PracticeE, PracticeFocus, PracticeKind, PracticeM, PracticeScope, PracticeStatus, PreTTSInput, PreTTSOutput, ProcessPdf, QuizAnswer, QuizOption, QuizPractice, QuizQuestionContent, QuizQuestionE, QuizQuestionM, QuizQuestionType, QuizSolution, RateFlashcard, RefreshAccessToken, ResetPassword, RestartFlashcardsPractice, RestartQuizPractice, RestoreBook, ResumeCoversationTaskGroups, ResumeTaskGroup, RichText, Scope, SendEmailOtp, SendResetPassword, Service, ServiceDef, ServiceError, ServiceOptions, ServiceResult, ServiceResultOld, ServiceWarning, ServicesT, SignIn, SignUp, SkipQuizQuestion, SocketAudioChunkMessage, SocketNewAudioStreamMessage, SocketNewStepMessage, SocketShowOptionsMessage, Subscribe, TTSInput, TTSOutput, TTSPrepareInput, TTSPrepareOutput, TaskE, TaskM, TextStepInput, TextStepOutput, TextStepOutputChunk, TextStepsInput, TextStepsOutput, TimeZone, UpdateBook, UpdateConversation, UpdateKnowledgeItem, UpdateKnowledgeTopic, UpdateMyInfo, UpdatePage, UpdatePractice, UpdateQuizQuestion, UpdateTarget, UpdateTaskGroup, UpdateUser, UploadImageToConversation, UploadPdf, UploadedImageInput, UserE, UserM, ValidateBoardInput, ValidatePageAnalysisInput, ValidatePageAnalysisOutput, ValidatePagePartAnalysis, ValidatePagePartAnalysisInput, ValidatePagePartAnalysisOutput, VerifyEmailOtp };
