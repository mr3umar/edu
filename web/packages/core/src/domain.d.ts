import { ItemPK, MetaData } from '@dija/taj-data-services';
import { ListQueryParams as ListQueryParams$1 } from '@dija/gormic-service-kit-domain';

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

type Presentation$1 = TextPresentation | VocabularyPresentation | DefinitionPresentation | FormulaPresentation | RulePresentation | ConditionalPresentation | ClassificationPresentation | ListPresentation | ComparisonPresentation | CauseEffectPresentation | ProcessPresentation | ProcedurePresentation | TimelinePresentation | AnalogyPresentation | ProofPresentation | DataPresentation | ChartPresentation | TablePresentation | MapPresentation | CodePresentation | NumberLinePresentation | FlowchartPresentation | ComparisonDiagramPresentation | CycleDiagramPresentation | HierarchyPresentation | DrawingPresentation;
type TextPresentation = {
    type: "text";
    content: string;
};
type VocabularyPresentation = {
    type: "vocabulary";
    terms: {
        term: string;
        definition: string;
        pronunciation: string | null;
        examples: string[];
    }[];
};
type DefinitionPresentation = {
    type: "definition";
    term: string;
    definition: string;
    characteristics: string[];
    examples: string[];
};
type FormulaPresentation = {
    type: "formula";
    name: string;
    expression: string;
    resultDescription: string;
    variables: {
        key: string;
        symbol: string;
        meaning: string;
        unit: string | null;
    }[];
    conditions: string[];
};
type RulePresentation = {
    type: "rule";
    name: string | null;
    statement: string;
    explanation: string;
    applications: string[];
    exceptions: string[];
};
type ConditionalPresentation = {
    type: "conditional";
    conditions: {
        condition: string;
        outcome: string;
    }[];
    exceptions: string[];
};
type ClassificationPresentation = {
    type: "classification";
    subject: string;
    categories: {
        name: string;
        description: string;
        examples: string[];
    }[];
};
type ListPresentation = {
    type: "list";
    title: string | null;
    description: string | null;
    items: {
        name: string;
        description: string | null;
        examples: string[];
    }[];
};
type ComparisonPresentation = {
    type: "comparison";
    subject: string;
    items: {
        name: string;
        description: string | null;
        properties: {
            criterion: string;
            value: string;
        }[];
    }[];
    similarities: string[];
    differences: string[];
};
type CauseEffectPresentation = {
    type: "causeEffect";
    subject: string;
    relationships: {
        cause: string;
        effect: string;
        explanation: string | null;
    }[];
};
type ProcessPresentation = {
    type: "process";
    name: string | null;
    description: string;
    stages: {
        order: number;
        name: string;
        description: string;
    }[];
};
type ProcedurePresentation = {
    type: "procedure";
    name: string | null;
    description: string | null;
    steps: {
        order: number;
        instruction: string;
        explanation: string | null;
    }[];
    expectedOutcome: string;
};
type TimelinePresentation = {
    type: "timeline";
    title: string | null;
    events: {
        date: string;
        title: string;
        description: string | null;
    }[];
};
type AnalogyPresentation = {
    type: "analogy";
    concept: string;
    familiarExample: string;
    explanation: string;
    mappings: {
        conceptElement: string;
        analogyElement: string;
        explanation: string | null;
    }[];
    limitations: string[];
};
type ProofPresentation = {
    type: "proof";
    statement: string;
    assumptions: string[];
    steps: {
        order: number;
        reasoning: string;
        justification: string;
    }[];
    conclusion: string;
};
type DataPresentation = {
    type: "data";
    title: string;
    description: string | null;
    observations: {
        label: string;
        value: number;
        unit: string | null;
        description: string | null;
    }[];
    source: string | null;
};
type ChartPresentation = {
    type: "chart";
    title: string;
    description: string | null;
    chartType: "bar" | "line" | "pie" | "scatter" | "area";
    xAxis: string | null;
    yAxis: string | null;
    categories: string[];
    series: {
        name: string;
        values: number[];
    }[];
};
type TablePresentation = {
    type: "table";
    title: string | null;
    description: string | null;
    columns: {
        key: string;
        label: string;
    }[];
    rows: {
        cells: string[];
    }[];
};
type MapPresentation = {
    type: "map";
    title: string;
    description: string | null;
    locations: {
        name: string;
        description: string | null;
        latitude: number | null;
        longitude: number | null;
    }[];
    connections: {
        from: string;
        to: string;
        label: string | null;
    }[];
};
type CodePresentation = {
    type: "code";
    language: string;
    code: string;
    explanation: string | null;
    steps: string[];
};
type NumberLinePresentation = {
    type: "numberLine";
    title: string | null;
    min: number;
    max: number;
    marks: {
        value: number;
        label: string | null;
    }[];
    intervals: {
        start: number;
        end: number;
        label: string | null;
    }[];
};
type FlowchartPresentation = {
    type: "flowchart";
    title: string | null;
    nodes: {
        id: string;
        text: string;
        shape: "start" | "end" | "process" | "decision" | "input" | "output";
    }[];
    connections: {
        from: string;
        to: string;
        label: string | null;
    }[];
};
type ComparisonDiagramPresentation = {
    type: "comparisonDiagram";
    title: string | null;
    items: {
        name: string;
        properties: {
            label: string;
            value: string;
        }[];
    }[];
};
type CycleDiagramPresentation = {
    type: "cycleDiagram";
    title: string | null;
    stages: {
        name: string;
        description: string | null;
    }[];
};
type HierarchyPresentation = {
    type: "hierarchy";
    title: string | null;
    nodes: {
        id: string;
        name: string;
        parentId: string | null;
    }[];
};
type DrawingPresentation = {
    type: "drawing";
    purpose: string;
    instructions: string[];
    skill: "geometry2D" | "coordinatePlane" | "vennDiagram" | "geometry3D" | "forceDiagram" | "circuitDiagram" | "scientificDiagram" | "anatomy" | "architectureDiagram" | "molecularStructure" | "detailedAnatomicalIllustration" | "realisticScientificIllustration" | "complexMolecularVisualization" | "detailedGeographicalIllustration" | "artisticIllustration" | "complexTechnicalDrawing";
};
type PageReference = {
    pageIndex: number;
    role?: "introduced" | "explained" | "demonstrated" | "practiced" | "reinforced";
    evidence?: string;
};
type KnowledgeItem = {
    id: string;
    name: string;
    type: "term" | "concept" | "formula" | "rule" | "skill" | "process";
    importance: "core" | "important" | "supporting" | "incidental";
    pageReferences: PageReference[];
    learningObjectives: string[];
    difficulty: "basic" | "intermediate" | "advanced";
    cognitiveLevel: "remember" | "understand" | "apply" | "analyze" | "evaluate" | "create";
    misconceptions: {
        description: string;
        correction: string;
    }[];
    presentation: Presentation$1;
};
type Page = {
    pageIndex: number;
    pageNumber: string | null;
    sectionIndex: number;
    pageType: "introduction" | "explanation" | "example" | "exercise" | "assessment" | "summary" | "reference" | "mixed";
};

type KnowledgeItemE = {
    pk: ItemPK;
    data: {
        topicId?: string;
        type: KnowledgeItem["type"];
        name: string;
        importance?: KnowledgeItem["importance"];
        translated?: {
            [key: string]: {
                name: string;
            };
        };
        pageReferences?: PageReference[];
        learningObjectives?: string[];
        difficulty?: KnowledgeItem["difficulty"];
        cognitiveLevel?: KnowledgeItem["cognitiveLevel"];
        misconceptions?: KnowledgeItem["misconceptions"];
        presentation?: Presentation;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type KnowledgeItemM = KnowledgeItemE['data'] & KnowledgeItemE['meta'] & {
    uid: string;
    id: string;
    topicUid: string;
    resourceUid: string;
};
/**
 * Type-specific content of an item. Only `data` differs by type; everything the
 * lists and filters use is on the item itself.
 */
type Presentation = TextPresentation | VocabularyPresentation | DefinitionPresentation | FormulaPresentation | RulePresentation | ConditionalPresentation | ClassificationPresentation | ListPresentation | ComparisonPresentation | CauseEffectPresentation | ProcessPresentation | ProcedurePresentation | TimelinePresentation | AnalogyPresentation | ProofPresentation | DataPresentation | ChartPresentation | TablePresentation | MapPresentation | CodePresentation | NumberLinePresentation | FlowchartPresentation | ComparisonDiagramPresentation | CycleDiagramPresentation | HierarchyPresentation | Pick<DrawingPresentation, 'type'>;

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
type FlashcardM = FlashcardE['data'] & FlashcardE['meta'] & {
    uid: string;
    id: string;
};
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
        solution: QuizSolution;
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
type QuizQuestionM = DistributiveOmit<QuizQuestionE['data'], 'solution'> & QuizQuestionE['meta'] & {
    uid: string;
    id: string;
    solution?: QuizSolution;
};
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
    /** Why, in the session's language: what was right, what wasn't, from the item. */
    explanation?: RichText;
    /**
     * Per part, where the type has parts: option, blank or left ids → right or
     * not, so the client marks each one.
     */
    parts?: Record<string, boolean>;
};

type BlockType = "title" | "heading" | "text" | "list-item" | "table" | "figure" | "caption" | "formula" | "note" | "reference" | "header" | "footer" | "page-number" | "other";

type TaskE<InputT = Record<string, any>, OutputT = Record<string, any>> = {
    pk: ItemPK;
    data: {
        type: 'text-steps' | 'step-processing' | 'tts-prepare' | 'validate-board' | 'pre-tts' | 'tts' | 'uploaded-image' | 'analyze-page' | 'validate-page-part-analysis' | 'analyze-page-knowledge' | 'generate-flashcards' | 'generate-quiz' | 'analyze-book-text';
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
type TaskM<InputT = any, OutputT = any> = TaskE<InputT, OutputT>['data'] & TaskE['meta'] & {
    uid: string;
    taskGroupUid: string;
    steps?: StepM[];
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
        /**
         * to switch to an existing visual of another step.
         */
        showVisualOfStepId?: string;
        effects?: {
            elementId: string;
            animation: ({
                type: "replace";
                newElement: string;
            } | {
                type: "highlight";
            } | {
                type: "move";
                x: number;
                y: number;
            });
        }[];
    }[];
    boardContent?: {
        type: BoardContentType;
        richHtmlWithSVGAndMathML?: string;
        content?: any;
    };
};
type AnalyzePageInput = {
    pageUid: string;
    imageWidth: number;
    imageHeight: number;
};
type AnalyzePageOutput = {
    parts: {
        id: string;
        type: "question" | "question_group" | "unknown";
        blockType: BlockType;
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
type ListQueryParams<TFilter extends Record<string, string | number | string[]>, TSort extends string> = {
    offset?: string;
    limit?: number;
    filter?: TFilter;
    sortBy?: TSort;
    sort?: 'ASC' | 'DESC';
};
type LangDir = 'rtl' | 'ltr';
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
    showVisualOfStepId?: TextStepOutputChunk["lines"]["0"]["showVisualOfStepId"];
    effects?: TextStepOutputChunk["lines"]["0"]["effects"];
    textOnly?: boolean;
};
type SocketUpdateAudioStreamMessage = {
    event: "update-audio-stream";
    requestId: string;
    stepId: string;
    lineId: string;
    partId?: string;
    showVisualOfStepId?: TextStepOutputChunk["lines"]["0"]["showVisualOfStepId"];
    effects?: TextStepOutputChunk["lines"]["0"]["effects"];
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
type PdfContentType = "text" | "scanned" | "empty" | "mixed";
type PdfPageContentType = "text" | "scanned" | "empty";

type Def$P = {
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
 * Archives a specific user.
 */
type Def$O = {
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
 * TypeScript types for the Arabic Tashkeel API.
 *
 * These mirror the FastAPI/Pydantic schemas in app/schemas.py and the
 * response shapes built in app/api.py. There is no code generation here —
 * if the Python side changes, these need to be updated by hand.
 */
/**
 * Internal language code (ISO 639-1-ish), used consistently across every
 * endpoint that reports a detected language. NOT the same as a Tesseract
 * pack name (e.g. this is "zh", Tesseract's own name is "chi_sim") — the
 * mapping lives server-side in app/languages.py's LANGUAGE_REGISTRY.
 *
 * "unknown" means no alphabetic content was found to classify (e.g. a
 * blank or purely numeric/symbolic page) — not a failed classification.
 */
type LanguageCode = "ar" | "en" | "zh" | "hi" | "es" | "fr" | "bn" | "pt" | "ru" | "ur" | "unknown";
/**
 * One language's estimated share of a page's (or document's) text. Used
 * by /ocr-pages, /analyze-pdf, /check-pdf-type and /extract-pdf alike.
 * On /ocr-pages it's computed from the actual final OCR output for that
 * page (after any retry and cleaning), not from the document-level sample
 * used to pick Tesseract pack(s). A single-language page still comes back
 * as a one-element array: [{ language: "ar", percent: 100.0 }].
 */
interface LanguageBreakdown {
    language: LanguageCode;
    /** 0.0-100.0, rounded to 1 decimal place. */
    percent: number;
}

type PageE = {
    pk: ItemPK;
    data: {
        pageNumber?: string;
        width: number;
        height: number;
        fileSize: number;
        sectionIndex?: number;
        textExtracted?: boolean;
        pdfContentType?: PdfPageContentType;
        languages?: LanguageBreakdown[];
        pageType?: Page["pageType"];
    };
    meta: MetaData;
    links: {
        analysisTask?: ItemPK;
    };
};
type PageM = PageE['data'] & PageE['meta'] & {
    uid: string;
    id: string;
    index: number;
    imageUrl: string;
    analysisTaskUid?: string;
};

type SectionE = {
    pk: ItemPK;
    data: {
        title?: string;
        summary?: string;
        keyTakeaways?: string[];
        parentSectionIndex?: number;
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
        subtitle?: string;
        language?: 'en' | 'ar';
        pageDir?: LangDir;
        pageDirSource?: "inferred" | "declared";
        textDir?: LangDir;
        pdfContentType?: PdfContentType;
        pagesCount?: number;
        fingerprint?: string;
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

/**
 * Lists all journeys for a specific customer
 */
type Def$N = {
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

type ListBooks = Def$N;

/**
 * Lists all journeys for a specific customer
 */
type Def$M = {
    Params: {
        query?: ListQueryParams$1<never, never>;
    };
    Data: ListBooks["Data"];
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
        booksState?: {
            [bookUid: string]: {
                lastReadPosition?: {
                    pageIndex: number;
                    at: DateTime;
                };
            };
        };
    };
    meta: MetaData;
    links: {
        email?: ItemPK;
        additionalProfiles?: ItemPK[];
        mainUser?: ItemPK;
    };
    childs: {};
};
type UserM = UserE['data'] & UserE['meta'] & {
    uid: string;
    email?: string;
    mainUser?: string;
    additionalProfileUids?: string[];
    usageAnchorAt: string;
};

type LearningLevel = 'low' | 'medium' | 'high' | 'not-begin';
type KnowledgeItemAssessmentE = {
    pk: ItemPK;
    data: {
        knowledgeItemUid: string;
        level: LearningLevel;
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

type TargetDurationUnit = 'day' | 'week' | 'month';
type TargetStatus = 'ahead' | 'onTrack' | 'behind' | 'overdue' | 'done';
type TargetE = {
    pk: ItemPK;
    data: {
        title?: string;
        scope: TargetScope;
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
        knowledgeItemUids: string[];
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type TargetM = TargetE['data'] & TargetE['meta'] & {
    uid: string;
    userUid: string;
    daysElapsed: number;
    daysLeft: number;
};
type TargetProgress = {
    targetUid: string;
    total: number;
    /** Of those, learned (medium or high). */
    learned: number;
    /** Items learned per day in this target, averaged over the last 7 days. */
    pacePerDay: number;
    /** (total − learned) ÷ days left; 0 when done. */
    neededPerDay: number;
    status: TargetStatus;
};
type TargetBookScope = {
    bookUid: string;
    /** Top-level sections (their `index`). Not with a page range. */
    sectionIndexes?: number[];
    /** 0-based page positions, inclusive (today's target fromPageIndex/toPageIndex). */
    fromPageIndex?: number;
    toPageIndex?: number;
};
type TargetScope = {
    /** The subject the plan is for: only its items count (a book can hold several). */
    subjectKey: string;
    /** One or more books. With several, each is whole (no sections or pages). */
    books: TargetBookScope[];
    /**
     * Only these topics' items; omitted: every item in the books' parts,
     * items without a topic included.
     */
    topicUids?: string[];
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
        knowledgeItemsStates?: {
            uid: string;
            before: KnowledgeItemAssessmentE["data"]["level"];
            after?: KnowledgeItemAssessmentE["data"]["level"];
        }[];
        questionTypes?: QuizQuestionType[];
    };
    meta: MetaData;
    links: {};
    childs: {
        flashcards?: FlashcardE[];
        quizQuestions?: QuizQuestionE[];
    };
};
type PracticeM<ExtraT> = PracticeE['data'] & PracticeE['meta'] & {
    uid: string;
    userUid: string;
    /** Seconds from start to the last answer. */
    durationSeconds: number;
    extra?: ExtraT;
    learnedItemUids?: string[];
};
type PracticeKind = 'flashcards' | 'quiz';
/**
 * Which items to practise. The fields narrow each other (a topic within a
 * plan…); none at all means across everything the learner has.
 */
type PracticeScope = {
    subjectKey?: string;
    topicUids?: string[];
    targetUid?: string;
    /** Exactly these items (the item sheet's "Test me": one). */
    knowledgeItemUids?: string[];
    /** One or more books; with several, each is whole. Omitted: every book (in the subject, when given). */
    books?: TargetBookScope[];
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
};
/** A finished session in numbers, for its last screen. */
type QuizPractice = {
    quizQuestions?: QuizQuestionM[];
    total: number;
    done: number;
    /** A quiz's. */
    score?: number;
};

/**
 * Returns a specific book
 */
type Def$L = {
    Params: {
        uid: string;
    };
    Data: {
        item: BookM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type Def$K = {
    Params: {
        uid: string;
        title?: BookE["data"]["title"];
        subtitle?: BookE["data"]["subtitle"];
        language?: BookE["data"]["language"];
        pagesCount?: BookE["data"]["pagesCount"];
        pdfContentType?: BookE["data"]["pdfContentType"];
        pageDir?: BookE["data"]["pageDir"];
        pageDirSource?: BookE["data"]["pageDirSource"];
        textDir?: BookE["data"]["textDir"];
        fingerprint?: BookE["data"]["fingerprint"];
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

/**
 * Returns a specific book
 */
type Def$J = {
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

type Def$I = {
    Params: {
        uid: string;
    };
    Data: {
        taskUid: string;
    };
    ErrorCodes: 'LOCKED';
};

type Def$H = {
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

type Def$G = {
    Params: {
        fileName: string;
        conversationUid: string;
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$F = {
    Params: {
        fileName: string;
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};

type Def$E = {
    Params: {
        userUid: string;
        bookUid: string;
        pageIndex: number;
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};

type Def$D = {
    Params: {
        userUid: string;
    };
    Data: {
        weeklyUsagePercent: number;
    };
    ErrorCodes: never;
};

type Def$C = {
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

type Def$B = {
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

type UpdateUser = Def$B;

type Def$A = {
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

type Def$z = {
    Params: {
        oldPassword: string;
        newPassword: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$y = {
    Params: {
        token: string;
        newPassword: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$x = {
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

type Def$w = {
    Params: {
        email: string;
    };
    Data: {
        token: string;
    };
    ErrorCodes: never;
};

type Def$v = {
    Params: {
        email: string;
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};

type Def$u = {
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

type Def$t = {
    Params: {
        uid: string;
    };
    Data: {
        user: UserM;
        emailVerified: boolean;
    };
    ErrorCodes: never;
};

type GetUser = Def$t;

type Def$s = {
    Params: {};
    Data: GetUser["Data"];
    ErrorCodes: 'MISSING_TOKEN';
};

type Def$r = {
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

type Def$q = {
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

type Def$p = {
    Params: {
        text: string;
        resourceUid?: string;
        userUid?: string;
    };
    Data: {
        result: {
            id: string;
            resourceType: 'book';
            resourceUid: string;
            sectionIndex: number;
            pageIndex: number;
            chunkType: "explaination" | "question" | "title";
            content: string;
            score: number;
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
 * Lists all journeys for a specific customer
 */
type Def$o = {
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
type Def$n = {
    Params: {
        conversationUid: string;
    };
    Data: {
        messages: {
            uid: string;
            type: "user-text" | "assistant" | 'user-audio' | 'user-uploaded-image';
            userText?: string;
            taskUid: string;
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

type Def$m = {
    Params: {
        language: ConversationE["data"]["language"];
    };
    Data: {
        uid: string;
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
 * Returns a specific book
 */
type Def$l = {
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

type KnowledgeTopicE = {
    pk: ItemPK;
    data: {
        subjectKey: string;
        name: string;
        summary?: string;
        keyTakeaways?: string[];
        translated?: {
            [key: string]: {
                name: string;
                description: string;
            };
        };
        order?: number;
        sectionIndexes: number[];
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type KnowledgeTopicM = KnowledgeTopicE['data'] & KnowledgeTopicE['meta'] & {
    uid: string;
    id: string;
};

type Def$k = {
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

type Def$j = {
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

type Def$i = {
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
type Def$h = {
    Params: {
        userUid: string;
        resourceUid: string;
        include?: ('topics' | 'topicSummaries')[];
    };
    Data: {
        knowledgeItems: (KnowledgeItemM & {
            level?: KnowledgeItemAssessmentE['data']["level"];
        })[];
        topics?: KnowledgeTopicM[];
        topicSummaries?: TopicSummary[];
    };
    ErrorCodes: never;
    WarningCodes: never;
};
type TopicSummary = {
    topicUid: string;
    /** Every item of the topic in this resource. */
    itemsCount: number;
    /** Items at medium or high. */
    learnedCount: number;
    /**
     * The items' levels averaged, not-started items counting as nothing
     * (low = 1, medium = 2, high = 3, none = 0), rounded to a level;
     * null when nothing has been started.
     */
    averageLevel: LearningLevel | null;
};

type Def$g = {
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
 * Returns a specific target
 */
type Def$f = {
    Params: {
        uid: string;
        timeZone: string;
        include?: ('progress' | 'milestones')[];
    };
    Data: {
        item: TargetM;
        books?: BookM[];
        targetProgress?: TargetProgress;
        milestones?: TargetMilestone[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
type TargetMilestone = {
    /** Stable within its plan (the app keys islands by it, and opens one by it). */
    id: string;
    /**
     * What it stands for. The backend decides:
     * - 'section': a top-level section of one of the plan's books (the usual case);
     * - 'topic': a topic, when the plan covers two sections or fewer, or less
     *   than one section (a page range inside a section), so the trail still
     *   has a few islands.
     */
    kind: 'section' | 'topic';
    /** Its name as the learner reads it: the section's title, or the topic's (in the app's language when translated). */
    title: string;
    bookUid: string;
    /** kind 'section': the section's `index`. kind 'topic': the section it sits in, when known (the app names sections in pills on the sea). */
    sectionIndex?: number;
    /** kind 'topic': the topic. */
    topicUid?: string;
    /** Its pages in the plan, 0-based positions, inclusive (Read the section opens here). */
    fromPageIndex?: number;
    toPageIndex?: number;
    /** The plan's items in it (only the plan's topics when the plan has topicUids). */
    itemsCount: number;
    /** Of those, learned (medium or high). */
    learnedCount: number;
    /** The average level over its items; null when none is started. */
    averageLevel: LearningLevel | null;
    /** Finished: its average level reached medium (the island's check). */
    done: boolean;
    /** When it became done, for a later celebration (not drawn yet). */
    doneAt?: string | null;
};

type Def$e = {
    Params: {
        userUid: string;
        timeZone?: TimeZone;
        query?: ListQueryParams$1<ListTargetsFilter, never>;
        include?: ('progress')[];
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
    archived?: boolean;
    bookUid?: string;
    subjectKey?: string;
};

type Def$d = {
    Params: {
        uid: string;
        title?: TargetE["data"]["title"];
        scope: TargetScope;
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

type Def$c = {
    Params: {
        profileUid: string;
        title?: TargetE["data"]["title"];
        scope: TargetScope;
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

type Def$b = {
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

/**
 * A session with its cards or questions, to show it, resume it, or look back
 * at it. Questions not yet answered have no answer, result or solution.
 */
type Def$a = {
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
type Def$9 = {
    Params: {
        userUid: string;
        query?: ListQueryParams<ListPracticesFilter, 'createdAt'>;
    };
    Data: {
        items: PracticeM<any>[];
        next?: string;
    };
    ErrorCodes: never;
};
type ListPracticesFilter = {
    kind?: PracticeKind;
    status?: PracticeStatus[];
    subjectKey?: string;
    bookUid?: string;
    targetUid?: string;
    topicUids?: string[];
};

/**
 * Ends a session (its last card or question also ends it) and sums it up.
 * What's left is left unanswered.
 */
type Def$8 = {
    Params: {
        uid: string;
    };
    Data: {
        item: PracticeM<any>;
    };
    ErrorCodes: never;
};

type Def$7 = {
    Params: {
        practiceUid: string;
    };
    Data: {
        newPractice: PracticeM<FlashcardsPractice>;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/**
 * Rates a card once turned. Updates the item's schedule. 'again' puts the
 * card once more at the end of this session.
 */
type Def$6 = {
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
type Def$5 = {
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

/**
 * Ends a session (its last card or question also ends it) and sums it up.
 * What's left is left unanswered.
 */
type Def$4 = {
    Params: {
        uid: string;
    };
    Data: {
        item: PracticeM<any>;
    };
    ErrorCodes: never;
};

type Def$3 = {
    Params: {
        practiceUid: string;
    };
    Data: {
        newPractice: PracticeM<QuizPractice>;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/** Skips a question (or one the client can't show): it counts as not answered, score 0, no assessment. */
type Def$2 = {
    Params: {
        uid: string;
    };
    Data: {
        practice: PracticeM<QuizPractice>;
    };
    ErrorCodes: 'NotFound' | 'SessionFinished' | 'AlreadyAnswered';
    WarningCodes: never;
};

type Def$1 = {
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
type Def = {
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

type UpdateBook = Def$K;

type GetBook = Def$L;

type ListMyBooks = Def$M;

type ArchiveBook = Def$O;

type DeleteMyBook = Def$P;

type CreatePdfUpload = Def$F;

type CreateConversationImageUpload = Def$G;

type UploadImageToConversation = Def$H;

type AnalyzePage = Def$I;

type GetPageAnalysis = Def$J;

type SignUp = Def$q;

type SignIn = Def$r;

type GetCurrentUser = Def$s;

type RefreshAccessToken = Def$u;

type SendResetPassword = Def$v;

type SendEmailOtp = Def$w;

type VerifyEmailOtp = Def$x;

type ResetPassword = Def$y;

type ChangePassword = Def$z;

type UpdateMyInfo = Def$A;

type CreateProfile = Def$C;

type GetUserBalance = Def$D;

type SaveBookReadingPosition = Def$E;

type SearchContent = Def$p;

type CreateConversation = Def$m;

type GetConversationLite = Def$n;

type ListConversations = Def$o;

type GetTask = Def$l;

type ListUserKnowledgeItems = Def$k;

type GetResourceAssessmentSummary = Def$h;

type GetLearningHistory = Def$i;

type GetLearningProgress = Def$j;

type ListPractices = Def$9;

type GetPractice = Def$a;

type CreateFlashcardsPractice = Def$5;

type RateFlashcard = Def$6;

type RestartFlashcardsPractice = Def$7;

type FinishFlashcardsPractice = Def$8;

type CreateQuizPractice = Def;

type AnswerQuizQuestion = Def$1;

type SkipQuizQuestion = Def$2;

type RestartQuizPractice = Def$3;

type FinishQuizPractice = Def$4;

type CreateTarget = Def$c;

type UpdateTarget = Def$d;

type ListTargets = Def$e;

type GetTarget = Def$f;

type DeleteTarget = Def$g;

type ListSubjects = Def$b;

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

export type { AnalyzePage, AnalyzePageOutput, AnswerQuizQuestion, ArchiveBook, BookM, ChangePassword, CreateConversation, CreateConversationImageUpload, CreateFlashcardsPractice, CreatePdfUpload, CreateProfile, CreateQuizPractice, CreateTarget, DeleteMyBook, DeleteTarget, DistributiveOmit, FinishFlashcardsPractice, FinishQuizPractice, FlashcardE, FlashcardRating, GetBook, GetConversationLite, GetCurrentUser, GetLearningHistory, GetLearningProgress, GetPageAnalysis, GetPractice, GetResourceAssessmentSummary, GetTarget, GetTask, GetUser, GetUserBalance, ListConversations, ListMyBooks, ListPractices, ListSubjects, ListTargets, ListUserKnowledgeItems, LongDivisionContent, LongMultiplicationContent, PageM, PracticeFocus, PracticeKind, PracticeScope, PracticeStatus, QuizAnswer, QuizOption, QuizQuestionContent, QuizQuestionE, QuizQuestionType, QuizSolution, RateFlashcard, RefreshAccessToken, ResetPassword, RestartFlashcardsPractice, RestartQuizPractice, RichText, SaveBookReadingPosition, SearchContent, SendEmailOtp, SendResetPassword, Service, ServiceDef, ServiceResult, SignIn, SignUp, SkipQuizQuestion, SocketAudioChunkMessage, SocketNewAudioStreamMessage, SocketNewStepMessage, SocketShowOptionsMessage, SocketUpdateAudioStreamMessage, TargetMilestone, UpdateBook, UpdateMyInfo, UpdateTarget, UpdateUser, UploadImageToConversation, UserM, VerifyEmailOtp };
