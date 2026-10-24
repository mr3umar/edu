import * as _dija_gormic_service_kit_domain from '@dija/gormic-service-kit-domain';
import { Fetch as Fetch$1, ListQueryParams as ListQueryParams$1 } from '@dija/gormic-service-kit-domain';
import * as _gormic_utils_public from '@gormic/utils-public';
import * as _dija_taj_data_services from '@dija/taj-data-services';
import { ItemPK, MetaData } from '@dija/taj-data-services';
import OpenAI from 'openai';
import * as _dija_gormic_cloud_public from '@dija/gormic-cloud-public';

type Def$1R = {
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
type Def$1Q = {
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
type Def$1P = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$1O = {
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
declare const mapPage: (entity: PageE) => PageM;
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
declare const mapBook: (item: BookE) => BookM;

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
    type getPageImageBase64 = (scope: any, bookUid: string, pageIndex: number) => Promise<string>;
    type getUploadBase64 = (scope: any, type: UploadE["data"]["type"], uploadUid: string) => Promise<string>;
    type startTask = (scope: any, taskUid: string) => Promise<void>;
    type cancelTask = (scope: any, taskUid: string) => Promise<void>;
    type pauseTaskGroup = (scope: any, taskGroupUid: string) => Promise<void>;
    type resumeTaskGroup = (scope: any, taskGroupUid: string) => Promise<void>;
    type getTaskAbortContoller = (scope: any, taskUid: string) => Promise<AbortController>;
}

/**
 * Lists all journeys for a specific customer
 */
type Def$1N = {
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

type ListBooks = Def$1N;
declare const listBooks: (context: {
    getUserId: Context.GetUserId;
}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
    };
}) => (params: {
    userUid: string;
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1N, any>>;

/**
 * Lists all journeys for a specific customer
 */
type Def$1M = {
    Params: {
        query?: ListQueryParams$1<never, never>;
    };
    Data: ListBooks["Data"];
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$1L = {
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

type TaskE<InputT = Record<string, any>, OutputT = Record<string, any>> = {
    pk: ItemPK;
    data: {
        type: 'text-steps' | 'step-processing' | 'tts-prepare' | 'validate-board' | 'pre-tts' | 'tts' | 'uploaded-image' | 'analyze-page' | 'validate-page-part-analysis' | 'analyze-page-knowledge';
        when: "next" | "immediate";
        status: 'pending' | 'running' | 'completed' | 'canceled' | 'failed';
        predecessorUids?: string[];
        input?: InputT;
        output?: OutputT;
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

/**
 * Returns a specific book
 */
type Def$1K = {
    Params: {
        uid: string;
    };
    Data: {
        item: BookM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$1J = {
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

type Def$1I = {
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
type Def$1H = {
    Params: {
        uid: string;
    };
    Data: {
        knowledgeItems: KnowledgeItemM[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$1G = {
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
type Def$1F = {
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

type Def$1E = {
    Params: {
        uid: string;
    };
    Data: {
        taskUid: string;
    };
    ErrorCodes: 'LOCKED';
};

type Def$1D = {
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

type Def$1C = {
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

type Def$1B = {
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

type Def$1A = {
    Params: {
        uploadUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$1z = {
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

type Def$1y = {
    Params: {
        uploadUid: string;
        title?: string;
        pagesCount: number;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$1x = {
    Params: {
        bookUid: string;
        uploadUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$1w = {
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
type Def$1v = {
    Params: {
        uid: string;
    };
    Data: {
        item: UploadM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$1u = {
    Params: {
        fileName?: UploadE["data"]["fileName"];
        fileSize?: UploadE["data"]["size"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$1t = {
    Params: {
        fileName: string;
        conversationUid: string;
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$1s = {
    Params: {
        fileName: string;
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$1r = {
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

type Def$1q = {
    Params: {
        query?: ListQueryParams$1<never, never>;
    };
    Data: {
        items: UserM[];
        next?: string;
    };
    ErrorCodes: never;
};

type Def$1p = {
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

type UpdateUser = Def$1p;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1p, any>>;

type Def$1o = {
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

type Def$1n = {
    Params: {
        oldPassword: string;
        newPassword: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1m = {
    Params: {
        token: string;
        newPassword: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1l = {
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

type Def$1k = {
    Params: {
        email: string;
    };
    Data: {
        token: string;
    };
    ErrorCodes: never;
};

type Def$1j = {
    Params: {
        email: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$1i = {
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

type Def$1h = {
    Params: {
        uid: string;
    };
    Data: {
        user: UserM;
        emailVerified: boolean;
    };
    ErrorCodes: never;
};

type GetUser = Def$1h;
declare const getUser: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1h, any>>;

type Def$1g = {
    Params: {};
    Data: GetUser["Data"];
    ErrorCodes: 'MISSING_TOKEN';
};

type Def$1f = {
    Params: {
        email: string;
    };
    Data: {
        user: UserM;
    };
    ErrorCodes: 'NOT_FOUND';
};

type Def$1e = {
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

type Def$1d = {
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

type Def$1c = {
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
type Def$1b = {
    Params: {
        uid: string;
    };
    Data: {
        item: BookTextM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$1a = {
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

type Def$19 = {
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
type Def$18 = {
    Params: {
        conversationUid: string;
        userUid?: string;
    };
    Data: {
        messages: {
            uid: string;
            bookUid?: string;
            pageIndex?: number;
            type: "page-image" | "page-analysis" | "user-text" | "instructions" | "assistant" | 'user-audio' | 'user-upload-image' | 'page-knowledge' | 'user-info';
            content?: string;
            imageUid?: string;
            imageBase64?: string;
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
type Def$17 = {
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
type Def$16 = {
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
type Def$15 = {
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

type Def$14 = {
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

type Def$13 = {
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

type Def$12 = {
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
type Def$11 = {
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
type Def$10 = {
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
type Def$$ = {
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
type Def$_ = {
    Params: {
        conversationUid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$Z = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$Y = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$X = {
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
type Def$W = {
    Params: {
        uid: string;
    };
    Data: {
        item: TaskGroupM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$V = {
    Params: {
        uid: string;
        status: TaskGroupE["data"]["status"];
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$U = {
    Params: {
        conversationUid?: string;
        clientRequestId?: TaskGroupE["data"]["clientRequestId"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$T = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$S = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$R = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$Q = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$P = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$O = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$N = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$M = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$L = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$K = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$J = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$I = {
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
type Def$H = {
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

type Def$G = {
    Params: {
        uid: string;
        status?: TaskE["data"]["status"];
        input?: TaskE["data"]["input"];
        output?: TaskE["data"]["output"];
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$F = {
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

type Def$E = {
    Params: {
        taskUid: string;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$D = {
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

type Def$C = {
    Params: {
        taskUid: string;
        chunkIndex: number;
        chunk?: Buffer<ArrayBuffer>;
        completed: boolean;
    };
    Data: {};
    ErrorCodes: never;
};

type Def$B = {
    Params: {
        taskUid: string;
        conversationUid: string;
        type: StepE["data"]["type"];
        chunk: TextStepOutputChunk;
    };
    Data: {};
    ErrorCodes: never;
};

type UsageE = {
    pk: ItemPK;
    data: {
        model: string;
        task: 'stt' | 'tts' | 'tts-prepare' | 'teaching' | 'book-structure' | 'board-content-validate' | 'board-html-prettier' | 'board-long-div' | 'board-long-multiply' | 'analyze-page' | 'validate-page-analysis' | 'analyze-knowldge' | 'match-knowldge' | 'simple-answer';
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
    links: {
        user: ItemPK;
        pdf?: ItemPK;
    };
    childs: {
        sections: SectionE[];
        pages: PageE[];
    };
};

type Def$A = {
    Params: {
        model: UsageE["data"]["model"];
        task: UsageE["data"]["task"];
        type: UsageE["data"]["type"];
        cost: UsageE["data"]["cost"];
        tokens?: UsageE["data"]["tokens"];
        charactersCount?: UsageE["data"]["charactersCount"];
        audioMin?: UsageE["data"]["audioMin"];
        info?: UsageE["data"]["info"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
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

type Def$z = {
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

type Def$y = {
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

type Def$x = {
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

type Def$w = {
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

type Def$v = {
    Params: {
        knowledgeUid: string;
        subjectKey: string;
        topicId: string;
        id: string;
        type: KnowledgeItemType;
        name: KnowledgeItemE["data"]["name"];
        description: KnowledgeItemE["data"]["description"];
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$u = {
    Params: {
        uid: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type Def$t = {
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
type Def$s = {
    Params: {
        uid: string;
    };
    Data: {
        item: KnowledgeM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$r = {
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

type Def$q = {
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
type Def$p = {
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
};

/**
 * Lists all journeys for a specific customer
 */
type Def$o = {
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
type Def$n = {
    Params: {
        uid: string;
    };
    Data: {
        item: KnowledgeAssessmentM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$m = {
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

type Def$l = {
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
type Def$k = {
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

type Def$j = {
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

type Def$i = {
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

type Def$h = {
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

type Def$g = {
    Params: {
        cacheKey: string;
        base64: string;
    };
    Data: {
        fileId: string;
    };
    ErrorCodes: never;
};

type Def$f = {
    Params: {
        taskUid: string;
    };
    Data: AnalyzePageKnowledgeOutput & {
        partId?: string;
        skill?: string;
    };
    ErrorCodes: never;
};

type Def$e = {
    Params: {
        taskUid: string;
    };
    Data: AnalyzePageKnowledgeOutput & {
        textToSay: string;
        lang: string;
        partId?: string;
        continuationPlan?: {
            partId?: string;
            visiual?: 'general' | 'math.longDivision';
        };
        options?: string[];
        assessments?: TextStepsOutput["assessments"];
    };
    ErrorCodes: never;
};

type Def$d = {
    Params: {
        taskUid: string;
        existingKnowledge: KnowledgeM;
        newKnowledge: AnalyzePageKnowledgeOutput;
    };
    Data: MatchKnowledgeOutput & {};
    ErrorCodes: never;
};

type Def$c = {
    Params: {
        taskUid: string;
        pageContent: string;
    };
    Data: AnalyzePageKnowledgeOutput & {};
    ErrorCodes: never;
};

type Def$b = {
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

type Def$a = {
    Params: {
        taskUid: string;
        stepIndexFrom?: number;
        lang?: 'ar' | 'en';
        continuationPlan?: {
            textToSay: string;
            visualType?: 'general' | 'math.longDivision';
        };
    };
    Data: {
        output: TextStepsOutput;
    };
    ErrorCodes: never;
};

type Def$9 = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: TaskE["data"]["output"];
    };
    ErrorCodes: never;
};

type Def$8 = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: TTSPrepareOutput;
    };
    ErrorCodes: never;
};

type Def$7 = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: TextStepsOutput;
    };
    ErrorCodes: never;
};

type Def$6 = {
    Params: {
        taskUid: string;
    };
    Data: {
        chunks: Buffer[];
    };
    ErrorCodes: never;
};

type Def$5 = {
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

type Def$4 = {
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

type Def$3 = {
    Params: {
        taskUid: string;
    };
    Data: {
        parts: AnalyzePageOutput["parts"];
    };
    ErrorCodes: never;
};

type Def$2 = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: TextStepsOutput;
    };
    ErrorCodes: never;
};

type Def$1 = {
    Params: {
        name: string;
        args: any[];
    };
    Data: {
        output: any;
    };
    ErrorCodes: never;
};

type CallTool$1 = Def$1;

type CreateBook = Def$1I;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1I, any>>;

type UpdateBook = Def$1J;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1J, any>>;

type GetBook = Def$1K;
declare const getBook: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1K, any>>;

type DeleteBook = Def$1L;
declare const deleteBook: (context: {}, depends: {
    tajData: {
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1L, any>>;

type ListMyBooks = Def$1M;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1M, any>>;

type AnalyzeBook = Def$1O;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1O, any>>;

type ArchiveBook = Def$1P;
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
}, scope: any) => Promise<ServiceResult<Def$1P>>;

type RestoreBook = Def$1Q;
declare const restoreBook: (context: {}, depends: {
    tajData: {
        getItem: Service<_dija_taj_data_services.GetItem>;
        updateItem: Service<_dija_taj_data_services.UpdateItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<ServiceResult<Def$1Q>>;

type DeleteMyBook = Def$1R;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1R, any>>;

type CreatePdfUpload = Def$1s;
declare const createPdfUpload: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    fileName: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1s, any>>;

type CreateConversationImageUpload = Def$1t;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1t, any>>;

type CreateAssistantAudioFile = Def$1u;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1u, any>>;

type GetUpload = Def$1v;
declare const getUpload: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1v, any>>;

type UploadPdf = Def$1w;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1w, any>>;

type ProcessPdf = Def$1x;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1x, any>>;

type onPdfParsed = Def$1y;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1y, any>>;

type OnPdfPageParsed = Def$1z;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1z, any>>;

type OnPdfParseEnd = Def$1A;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1A, any>>;

type UploadImageToConversation = Def$1B;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1B, any>>;

type CreatePage = Def$1C;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1C, any>>;

type UpdatePage = Def$1D;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1D, any>>;

type AnalyzePage = Def$1E;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1E, any>>;

type GetPageAnalysis = Def$1F;
declare const getPageAnalysis: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    uid: string;
    include?: ("versions" | "rendered" | "crop")[];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1F, any>>;

type ValidatePagePartAnalysis = Def$1G;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1G, any>>;

type GetPageKnowledge = Def$1H;
declare const getPageKnowledge: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
    getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1H, any>>;

type SignUp = Def$1d;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1d, any>>;

type SignIn = Def$1e;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1e, any>>;

type GetUserByEmail = Def$1f;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1f, any>>;

type GetCurrentUser = Def$1g;
declare const getCurrentUser: (context: {
    getUserId: Context.GetUserId;
    getProfileUid: Context.getProfileUid;
}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
}) => (params: {}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1g, any>>;

type RefreshAccessToken = Def$1i;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1i, any>>;

type SendResetPassword = Def$1j;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1j, any>>;

type SendEmailOtp = Def$1k;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1k, any>>;

type VerifyEmailOtp = Def$1l;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1l, any>>;

type ResetPassword = Def$1m;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1m, any>>;

type ChangePassword = Def$1n;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1n, any>>;

type UpdateMyInfo = Def$1o;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1o, any>>;

type ListUsers = Def$1q;
declare const listUsers: (context: {}, depends: {
    tajData: {
        getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
    };
}) => (params: {
    query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1q, any>>;

type CreateProfile = Def$1r;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1r, any>>;

type CreatePageAnalysis = Def$1c;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1c, any>>;

type GetBookText = Def$1b;
declare const getBookText: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1b, any>>;

type CreatePageText = Def$1a;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1a, any>>;

type CreateSection = Def$19;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$19, any>>;

type HandleMsg = Def$12;
declare const handleMsg: (context: {
    getUserId: Context.GetUserId;
    generateBookStructure: Context.generateBookStructure;
    sendToClient: Context.sendToClient;
    cacheRepo: Context.CacheRepo;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$12, any>>;

type CreateConversation = Def$13;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$13, any>>;

type UpdateConversation = Def$14;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$14, any>>;

type GetConversationLite = Def$15;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$15, any>>;

type ListConversations = Def$16;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$16, any>>;

type GetConversation = Def$17;
declare const getConversation: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$17, any>>;

type CompactForTextSteps = Def$18;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$18, any>>;

type CreateTaskGroup = Def$U;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$U, any>>;

type UpdateTaskGroup = Def$V;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$V, any>>;

type GetTaskGroup = Def$W;
declare const getTaskGroup: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$W, any>>;

type CancelTaskGroup = Def$X;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$X, any>>;

type PauseTaskGroup = Def$Y;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Y, any>>;

type ResumeTaskGroup = Def$Z;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Z, any>>;

type CancelCoversationTaskGroups = Def$_;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$_, any>>;

type PauseCoversationTaskGroups = Def$$;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$$, any>>;

type ResumeCoversationTaskGroups = Def$10;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$10, any>>;

type ListCoversationTaskGroups = Def$11;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$11, any>>;

type OnTextStepChunk = Def$B;
declare const onTextStepChunk: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$B, any>>;

type OnTTSChunk = Def$C;
declare const onTTSChunk: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$C, any>>;

type PreTTS = Def$D;
declare const preTTS: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$D, any>>;

type Def = {
    Params: {
        taskUid: string;
    };
    Data: {
        output: {
            textToSay?: string;
            html?: string;
        };
    };
    ErrorCodes: never;
};

type ProcessTextStep = Def;

type CheckCompletion = Def$E;
declare const checkCompletion: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$E, any>>;

type CreateTask = Def$F;
declare const createTask: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$F, any>>;

type UpdateTask = Def$G;
declare const updateTask: (context: {}, depends: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$G, any>>;

type GetTask = Def$H;
declare const getTask: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
    getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
}) => (params: {
    uid: string;
    include?: ("taskGroup" | "predecessors")[];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$H, any>>;

type StartTask = Def$I;
declare const startTask: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$I, any>>;

type CancelTask = Def$J;
declare const cancelTask: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$J, any>>;

type ExecutePreTTS = Def$K;
declare const executePreTTS: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$K, any>>;

type ExecuteProcessTextStep = Def$L;
declare const executeProcessTextStep: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$L, any>>;

type ExecuteSendText = Def$M;
declare const executeSendText: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$M, any>>;

type ExecuteTTS = Def$N;
declare const executeTTS: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$N, any>>;

type ExecuteTTSPrepare = Def$O;
declare const executeTTSPrepare: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$O, any>>;

type ExecuteValidateBoard = Def$P;
declare const executeValidateBoard: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$P, any>>;

type ExecuteAnalyzePage = Def$Q;
declare const executeAnalyzePage: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Q, any>>;

type ExecuteValidatePartAnalysis = Def$R;
declare const executeValidatePartAnalysis: (context: {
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
    getPageAnalysis: _dija_gormic_service_kit_domain.Service<GetPageAnalysis>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$R, any>>;

type ExecuteAnalyzePageKnowledge = Def$S;
declare const executeAnalyzePageKnowledge: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$S, any>>;

type CallTool = Def$T;
declare const callTool: (context: {}, depends: {}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$T, any>>;

type CreateUsage = Def$A;
declare const createUsage: (context: {}, depends: {
    tajData: {
        getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
        getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
    };
}) => (params: {
    model: UsageE["data"]["model"];
    task: UsageE["data"]["task"];
    type: UsageE["data"]["type"];
    cost: UsageE["data"]["cost"];
    tokens?: UsageE["data"]["tokens"];
    charactersCount?: UsageE["data"]["charactersCount"];
    audioMin?: UsageE["data"]["audioMin"];
    info?: UsageE["data"]["info"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$A, any>>;

type GetKnowledge = Def$s;
declare const getKnowledge: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$s, any>>;

type CreateKnowledge = Def$t;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$t, any>>;

type DeleteKnowledge = Def$u;
declare const deleteKnowledge: (context: {}, depends: {
    tajData: {
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$u, any>>;

type CreateKnowledgeItem = Def$v;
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
    pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$v, any>>;

type CreateKnowledgeTopic = Def$w;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$w, any>>;

type UpdateKnowledgeItem = Def$x;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$x, any>>;

type UpdateKnowledgeTopic = Def$y;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$y, any>>;

type ListUserKnowledgeItems = Def$z;
declare const listUserKnowledgeItems: (context: {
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$z, any>>;

type CreateAssessment = Def$m;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$m, any>>;

type GetKnowledgeAssessment = Def$n;
declare const getKnowledgeAssessment: (context: {}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$n, any>>;

type ListUserKnowledgeAssessments = Def$o;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$o, any>>;

type GetResourceAssessmentSummary = Def$p;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$p, any>>;

type GetLearningHistory = Def$q;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$q, any>>;

type GetLearningProgress = Def$r;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$r, any>>;

type OpenaiSendText = Def$7;
declare const openaiSendText: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getTaskAbortContoller: Context.getTaskAbortContoller;
}, depends: {
    onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
    callTool: _dija_gormic_service_kit_domain.Service<CallTool$1>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$7, any>>;

type OpenaiTTSPrepare = Def$8;
declare const openaiTTSPrepare: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$8, any>>;

type OpenaiValidateBoard = Def$9;
declare const openaiValidateBoard: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$9, any>>;

type OpenaiGenerateStepsWithLines = Def$a;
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
    callTool: _dija_gormic_service_kit_domain.Service<CallTool$1>;
    openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
}) => (params: {
    taskUid: string;
    stepIndexFrom?: number;
    lang?: "ar" | "en";
    continuationPlan?: {
        textToSay: string;
        visualType?: "general" | "math.longDivision";
    };
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$a, any>>;

type OpenaiValidatePageAnalysis = Def$b;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$b, any>>;

type OpenaiAnalyzeKnowledge = Def$c;
declare const openaiAnalyzeKnowledge: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
    pageContent: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$c, any>>;

type OpenaiMatchKnowledge = Def$d;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$d, any>>;

type OpenaiSimpleAnswer = Def$e;
declare const openaiSimpleAnswer: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getTaskAbortContoller: Context.getTaskAbortContoller;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
    onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
    openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$e, any>>;

type OpenaiAnalyzeQuestion = Def$f;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$f, any>>;

type OpenaiUploadFile = Def$g;
declare const openaiUploadFile: (context: {
    getOpenaiSession: Context.getOpenaiSession;
}, depends: {
    tajData: {
        getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
    };
}) => (params: {
    cacheKey: string;
    base64: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$g, any>>;

type GrokTTS = Def$6;
declare const grokTTS: (context: {
    getUserId: Context.GetUserId;
    getTaskAbortContoller: Context.getTaskAbortContoller;
}, depends: {
    onTTSChunk: _dija_gormic_service_kit_domain.Service<OnTTSChunk>;
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$6, any>>;

type GeminiSendText = Def$2;
declare const geminiSendText: (context: {
    getUserId: Context.GetUserId;
    getTaskAbortContoller: Context.getTaskAbortContoller;
}, depends: {
    onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
    callTool: _dija_gormic_service_kit_domain.Service<CallTool$1>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$2, any>>;

type GeminiAnalyzePage = Def$3;
declare const geminiAnalyzePage: (context: {
    getUserId: Context.GetUserId;
    getOpenaiSession: Context.getOpenaiSession;
    getPageImageBase64: Context.getPageImageBase64;
}, depends: {
    createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
    getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
}) => (params: {
    taskUid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$3, any>>;

type GeminiValidatePageAnalysis = Def$4;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$4, any>>;

type GeminiValidatePagePart = Def$5;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$5, any>>;

type CreateTarget = Def$h;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$h, any>>;

type UpdateTarget = Def$i;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$i, any>>;

type ListTargets = Def$j;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$j, any>>;

type GetTarget = Def$k;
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
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$k, any>>;

type DeleteTarget = Def$l;
declare const deleteTarget: (context: {}, depends: {
    tajData: {
        deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
    };
}) => (params: {
    uid: string;
}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$l, any>>;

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
declare const HOST: string | undefined;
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
        usages: string;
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
    usages: {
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
    geminiSendText: (context: {
        getUserId: Context.GetUserId;
        getTaskAbortContoller: Context.getTaskAbortContoller;
    }, depends: {
        onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
        callTool: _dija_gormic_service_kit_domain.Service<CallTool$1>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$2, any>>;
    geminiAnalyzePage: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getPageImageBase64: Context.getPageImageBase64;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$3, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$4, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$5, any>>;
    grokTTS: (context: {
        getUserId: Context.GetUserId;
        getTaskAbortContoller: Context.getTaskAbortContoller;
    }, depends: {
        onTTSChunk: _dija_gormic_service_kit_domain.Service<OnTTSChunk>;
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$6, any>>;
    openaiSendText: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getTaskAbortContoller: Context.getTaskAbortContoller;
    }, depends: {
        onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
        callTool: _dija_gormic_service_kit_domain.Service<CallTool$1>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$7, any>>;
    openaiTTSPrepare: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$8, any>>;
    openaiValidateBoard: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$9, any>>;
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
        callTool: _dija_gormic_service_kit_domain.Service<CallTool$1>;
        openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
    }) => (params: {
        taskUid: string;
        stepIndexFrom?: number;
        lang?: "ar" | "en";
        continuationPlan?: {
            textToSay: string;
            visualType?: "general" | "math.longDivision";
        };
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$a, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$b, any>>;
    openaiAnalyzeKnowledge: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        taskUid: string;
        pageContent: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$c, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$d, any>>;
    openaiSimpleAnswer: (context: {
        getUserId: Context.GetUserId;
        getOpenaiSession: Context.getOpenaiSession;
        getTaskAbortContoller: Context.getTaskAbortContoller;
    }, depends: {
        createUsage: _dija_gormic_service_kit_domain.Service<CreateUsage>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
        compactForTextSteps: _dija_gormic_service_kit_domain.Service<CompactForTextSteps>;
        onTextStepChunk: _dija_gormic_service_kit_domain.Service<OnTextStepChunk>;
        openaiUploadFile: _dija_gormic_service_kit_domain.Service<OpenaiUploadFile>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$e, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$f, any>>;
    openaiUploadFile: (context: {
        getOpenaiSession: Context.getOpenaiSession;
    }, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
        };
    }) => (params: {
        cacheKey: string;
        base64: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$g, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$h, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$i, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$j, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$k, any>>;
    deleteTarget: (context: {}, depends: {
        tajData: {
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$l, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$m, any>>;
    getKnowledgeAssessment: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$n, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$o, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$p, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$q, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$r, any>>;
    getKnowledge: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$s, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$t, any>>;
    deleteKnowledge: (context: {}, depends: {
        tajData: {
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$u, any>>;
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
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$v, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$w, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$x, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$y, any>>;
    listUserKnowledgeItems: (context: {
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$z, any>>;
    createUsage: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        model: UsageE["data"]["model"];
        task: UsageE["data"]["task"];
        type: UsageE["data"]["type"];
        cost: UsageE["data"]["cost"];
        tokens?: UsageE["data"]["tokens"];
        charactersCount?: UsageE["data"]["charactersCount"];
        audioMin?: UsageE["data"]["audioMin"];
        info?: UsageE["data"]["info"];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$A, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$B, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$C, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$D, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$E, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$F, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$G, any>>;
    getTask: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getTaskGroup: _dija_gormic_service_kit_domain.Service<GetTaskGroup>;
    }) => (params: {
        uid: string;
        include?: ("taskGroup" | "predecessors")[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$H, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$I, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$J, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$K, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$L, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$M, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$N, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$O, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$P, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Q, any>>;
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
        openaiValidatePageAnalysis: _dija_gormic_service_kit_domain.Service<OpenaiValidatePageAnalysis>;
        preTTS: _dija_gormic_service_kit_domain.Service<PreTTS>;
        updateTask: _dija_gormic_service_kit_domain.Service<UpdateTask>;
        getPageAnalysis: _dija_gormic_service_kit_domain.Service<GetPageAnalysis>;
    }) => (params: {
        taskUid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$R, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$S, any>>;
    callTool: (context: {}, depends: {}) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$T, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$U, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$V, any>>;
    getTaskGroup: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$W, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$X, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Y, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$Z, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$_, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$$, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$10, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$11, any>>;
    handleMsg: (context: {
        getUserId: Context.GetUserId;
        generateBookStructure: Context.generateBookStructure;
        sendToClient: Context.sendToClient;
        cacheRepo: Context.CacheRepo;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$12, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$13, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$14, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$15, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$16, any>>;
    getConversation: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$17, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$18, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$19, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1a, any>>;
    getBookText: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1b, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1c, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1d, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1e, any>>;
    getUser: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1h, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1f, any>>;
    getCurrentUser: (context: {
        getUserId: Context.GetUserId;
        getProfileUid: Context.getProfileUid;
    }, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getUser: _dija_gormic_service_kit_domain.Service<GetUser>;
    }) => (params: {}, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1g, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1i, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1j, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1k, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1l, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1m, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1n, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1p, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1o, any>>;
    listUsers: (context: {}, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
        };
    }) => (params: {
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1q, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1r, any>>;
    createPdfUpload: (context: {}, depends: {
        tajData: {
            getLinks: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinks>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
            createItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.CreateItem>;
            link: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.Link>;
        };
    }) => (params: {
        fileName: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1s, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1t, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1u, any>>;
    getUpload: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1v, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1w, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1x, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1y, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1z, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1A, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1B, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1C, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1D, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1E, any>>;
    getPageAnalysis: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        getTask: _dija_gormic_service_kit_domain.Service<GetTask>;
    }) => (params: {
        uid: string;
        include?: ("versions" | "rendered" | "crop")[];
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1F, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1G, any>>;
    getPageKnowledge: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
        getBook: _dija_gormic_service_kit_domain.Service<GetBook>;
        getKnowledge: _dija_gormic_service_kit_domain.Service<GetKnowledge>;
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1H, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1I, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1J, any>>;
    getBook: (context: {}, depends: {
        tajData: {
            getItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1K, any>>;
    listBooks: (context: {
        getUserId: Context.GetUserId;
    }, depends: {
        tajData: {
            getItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetItems>;
            getLinkedItems: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.GetLinkedItems>;
        };
    }) => (params: {
        userUid: string;
        query?: _dija_gormic_service_kit_domain.ListQueryParams<never, never>;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1N, any>>;
    deleteBook: (context: {}, depends: {
        tajData: {
            deleteItem: _dija_gormic_service_kit_domain.Service<_dija_taj_data_services.DeleteItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1L, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1M, any>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1O, any>>;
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
    }, scope: any) => Promise<ServiceResult<Def$1P>>;
    restoreBook: (context: {}, depends: {
        tajData: {
            getItem: Service<_dija_taj_data_services.GetItem>;
            updateItem: Service<_dija_taj_data_services.UpdateItem>;
        };
    }) => (params: {
        uid: string;
    }, scope: any) => Promise<ServiceResult<Def$1Q>>;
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
    }, scope: any) => Promise<_gormic_utils_public.ServiceResult<Def$1R, any>>;
};

export { APP_ID, BookChildsKeys, BookLinkKeys, Context, DATA_SCHEMA, DEFAULT_COUNTRY_CODE, DEPLOYMENT_ID, HOST, HTTPError, MAX_INPUT_TOKENS, PK, PageChildsKeys, PageId, PageLinkKeys, STATUS_PORTION, STT_MODE, SUBJECTS, ServiceErrorImpl, TaskChildsKeys, TaskLinkKeys, UID_SCHEMA, UserChildsKeys, UserLinkKeys, analyzeBook, analyzePage, archiveBook, callTool, cancelCoversationTaskGroups, cancelTask, cancelTaskGroup, changePassword, checkCompletion, checkMissingParams, compactForTextSteps, createAssessment, createAssistantAudioFile, createBaseService, createBook, createCacheRepo, createConversation, createConversationImageUpload, createKnowledge, createKnowledgeItem, createKnowledgeTopic, createPage, createPageAnalysis, createPageText, createPdfUpload, createProfile, createSection, createTarget, createTask, createTaskGroup, createUsage, deleteBook, deleteKnowledge, deleteMyBook, deleteTarget, embeddedUuidV7, executeAnalyzePage, executeAnalyzePageKnowledge, executePreTTS, executeProcessTextStep, executeSendText, executeTTS, executeTTSPrepare, executeValidateBoard, executeValidatePartAnalysis, geminiAnalyzePage, geminiSendText, geminiValidatePageAnalysis, geminiValidatePagePart, getBook, getBookText, getConversation, getConversationLite, getCurrentUser, getKnowledge, getKnowledgeAssessment, getLearningHistory, getLearningProgress, getPageAnalysis, getPageKnowledge, getResourceAssessmentSummary, getTarget, getTask, getTaskGroup, getUpload, getUser, getUserByEmail, grokTTS, handleMsg, initServices, isServiceError, isServiceResult, listBooks, listConversations, listCoversationTaskGroups, listMyBooks, listTargets, listUserKnowledgeAssessments, listUserKnowledgeItems, listUsers, mapBook, mapPage, mapPageAnalysis1, mapTask, mapUser, onPdfPageParsed, onPdfParseEnd, onPdfParsed, onTTSChunk, onTextStepChunk, openaiAnalyzeKnowledge, openaiAnalyzeQuestion, openaiGenerateStepsWithLines, openaiMatchKnowledge, openaiSendText, openaiSimpleAnswer, openaiTTSPrepare, openaiUploadFile, openaiValidateBoard, openaiValidatePageAnalysis, pauseCoversationTaskGroups, pauseTaskGroup, preTTS, processPdf, refreshAccessToken, resetPassword, restoreBook, resumeCoversationTaskGroups, resumeTaskGroup, sendEmailOtp, sendResetPassword, servicesLib, signIn, signUp, startTask, updateBook, updateConversation, updateKnowledgeItem, updateKnowledgeTopic, updateMyInfo, updatePage, updateTarget, updateTask, updateTaskGroup, updateUser, uploadImageToConversation, uploadPdf, validatePagePartAnalysis, verifyEmailOtp };
export type { AddLog, AnalyzeBook, AnalyzePage, AnalyzePageInput, AnalyzePageKnowledgeInput, AnalyzePageKnowledgeOutput, AnalyzePageOutput, ArchiveBook, BookE, BookM, CacheRule, CallTool, CancelCoversationTaskGroups, CancelTask, CancelTaskGroup, ChangePassword, CheckCompletion, CompactForTextSteps, CreateAssessment, CreateAssistantAudioFile, CreateBook, CreateConversation, CreateConversationImageUpload, CreateKnowledge, CreateKnowledgeItem, CreateKnowledgeTopic, CreatePage, CreatePageAnalysis, CreatePageText, CreatePdfUpload, CreateProfile, CreateSection, CreateTarget, CreateTask, CreateTaskGroup, CreateUsage, DateTime, DeleteBook, DeleteKnowledge, DeleteMyBook, DeleteTarget, Errors, ExcelBook, ExcelBorderStyle, ExcelCell, ExcelColumn, ExcelRow, ExcelWorksheet, ExecuteAnalyzePage, ExecuteAnalyzePageKnowledge, ExecutePreTTS, ExecuteProcessTextStep, ExecuteSendText, ExecuteTTS, ExecuteTTSPrepare, ExecuteValidateBoard, ExecuteValidatePartAnalysis, Fetch, GeminiAnalyzePage, GeminiSendText, GeminiValidatePageAnalysis, GeminiValidatePagePart, GetBook, GetBookText, GetConversation, GetConversationLite, GetCurrentUser, GetKnowledge, GetKnowledgeAssessment, GetLearningHistory, GetLearningProgress, GetPageAnalysis, GetPageKnowledge, GetResourceAssessmentSummary, GetTarget, GetTask, GetTaskGroup, GetUpload, GetUser, GetUserByEmail, GrokTTS, HandleMsg, ListBooks, ListConversations, ListCoversationTaskGroups, ListMyBooks, ListQueryParams, ListQueryResult, ListTargets, ListUserKnowledgeAssessments, ListUserKnowledgeItems, ListUsers, LocalDate, LongDivisionContent, LongMultiplicationContent, MatchKnowledgeInput, MatchKnowledgeOutput, OnPdfPageParsed, OnPdfParseEnd, OnTTSChunk, OnTextStepChunk, OpenaiAnalyzeKnowledge, OpenaiAnalyzeQuestion, OpenaiGenerateStepsWithLines, OpenaiMatchKnowledge, OpenaiSendText, OpenaiSimpleAnswer, OpenaiTTSPrepare, OpenaiUploadFile, OpenaiValidateBoard, OpenaiValidatePageAnalysis, PageAnalysisE1, PageAnalysisM, PageE, PageM, PauseCoversationTaskGroups, PauseTaskGroup, PreTTS, PreTTSInput, PreTTSOutput, ProcessPdf, ProcessTextStep, RefreshAccessToken, ResetPassword, RestoreBook, ResumeCoversationTaskGroups, ResumeTaskGroup, Scope, SendEmailOtp, SendResetPassword, Service, ServiceDef, ServiceError, ServiceOptions, ServiceResult, ServiceResultOld, ServiceWarning, ServicesT, SignIn, SignUp, SocketAudioChunkMessage, SocketNewAudioStreamMessage, SocketNewStepMessage, SocketShowOptionsMessage, StartTask, TTSInput, TTSOutput, TTSPrepareInput, TTSPrepareOutput, TaskE, TaskM, TextStepInput, TextStepOutput, TextStepOutputChunk, TextStepsInput, TextStepsOutput, TimeZone, UpdateBook, UpdateConversation, UpdateKnowledgeItem, UpdateKnowledgeTopic, UpdateMyInfo, UpdatePage, UpdateTarget, UpdateTask, UpdateTaskGroup, UpdateUser, UploadImageToConversation, UploadPdf, UploadedImageInput, UserE, UserM, ValidateBoardInput, ValidatePageAnalysisInput, ValidatePageAnalysisOutput, ValidatePagePartAnalysis, ValidatePagePartAnalysisInput, ValidatePagePartAnalysisOutput, VerifyEmailOtp };
