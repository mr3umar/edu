import { createUidSchema } from '@dija/gormic-service-kit-domain';

export const APP_ID = 'edu-ai';
export const DEPLOYMENT_ID = 'edu-ai-v1-1';

// export const HOST = process.env.BOOKS_URL2


export const MAX_INPUT_TOKENS = 250000;


export const STT_MODE: 'separate' | 'gemini' = 'separate'

export const DEFAULT_COUNTRY_CODE = 'SA'

export const SYS_USER = 'edu-ai'

export const BOARD_WIDTH = 350
export const BOARD_HEIGHT = 200

export const EMBEDDING_MODEL = "text-embedding-3-small";
export const EMBEDDING_DIMENSIONS = 1536;

export const DATA_SCHEMA = {
    collections: {
        books: 'books',
        pages: 'pages',
        sections: 'sections',
        pageAnalysis: 'page-analysis',
        bookText: 'book-text',
        pageText: 'page-text',
        uploads: 'uploads',
        users: 'users',
        credentials: 'credentials',
        conversations: 'conversations',
        messages: 'messages',
        taskGroups: 'task-groups',
        tasks: 'tasks',
        steps: 'steps',
        usageEntries: 'usage-entries',
        usageDailySummaries: 'usage-daily-summaries',
        knowledges: 'knowledges',
        topics: 'topics',
        knowledgeTopics: 'knowledge-topics',
        knowledgeItems: 'knowledge-items',
        concepts: 'concepts',
        terms: 'terms',
        knowledgeAssessments: 'knowledge-assessments',
        assessmentItems: 'assessments-items',
        conceptAssessments: 'concept-assessments',
        termAssessments: 'term-Assessments',
        openaiUploads: 'openai-uploads',
        targets: 'targets',
        practices: 'practices',
        flashcards: 'flashcards',
        quizzes: 'quizzes',
        subscriptions: 'subscriptions',
        subscriptionPeriods: 'subscription-periods',
        subscriptionTransactions: 'subscription-transactions',
        plans: 'plans',
    },
    links: {
        user_book: 'u_b',
        book_pdf: 'b_p',
        credentials_user: 'c_u',
        taskGroup_conversation: 'tg_c',
        user_conversation: 'u_c',
        upload_conversation: 'up_c',
        profile_user: 'p_u',
        analysisTask_page: 'at_p',
        // knowledgeAssessment_user: 'ka_u',
        target_book: 't_b',
        user_subscription: 'u_s',
        subscriptionPeriod_plan: 'sp_p',
    },
    sequences: {
        // subinventories: "subinventories"
    }
};

export const UID_SCHEMA = {
    books: createUidSchema([DATA_SCHEMA.collections.books], {
        mode: 'uuid-v7'
    }),
    pageAnalysis: createUidSchema([DATA_SCHEMA.collections.pageAnalysis], {
        mode: 'uuid-v7'
    }),
    bookText: createUidSchema([DATA_SCHEMA.collections.bookText], {
        mode: 'uuid-v7'
    }),
    pageText: createUidSchema([DATA_SCHEMA.collections.pageText], {
        mode: 'uuid-v7'
    }),
    sections: createUidSchema([DATA_SCHEMA.collections.sections, DATA_SCHEMA.collections.books], {
    }),
    uploads: createUidSchema([DATA_SCHEMA.collections.uploads], {
        mode: 'uuid-v7'
    }),
    users: createUidSchema([DATA_SCHEMA.collections.users], {
        mode: 'uuid-v7'
    }),
    conversations: createUidSchema([DATA_SCHEMA.collections.conversations], {
        mode: 'uuid-v7'
    }),
    messages: createUidSchema([DATA_SCHEMA.collections.messages], {
        mode: 'uuid-v7',
        partitioning: {
            
        }
    }),
    taskGroups: createUidSchema([DATA_SCHEMA.collections.taskGroups], {
        mode: 'uuid-v7'
    }),
    tasks: createUidSchema([DATA_SCHEMA.collections.tasks, DATA_SCHEMA.collections.taskGroups], {
        mode: 'uuid-v7',
        childKey: "tasks",
    }),
    usageDailySummaries: createUidSchema([DATA_SCHEMA.collections.usageDailySummaries], {
        mode: 'uuid-v7'
    }),
    usageEntries: createUidSchema([DATA_SCHEMA.collections.usageEntries], {
        mode: 'uuid-v7',
    }),
    steps: createUidSchema([DATA_SCHEMA.collections.steps, DATA_SCHEMA.collections.tasks], {
        mode: 'uuid-v7',
        childKey: 'steps',
    }),
    knowledges: createUidSchema([DATA_SCHEMA.collections.knowledges], {
        mode: 'uuid-v7',
    }),
    topics: createUidSchema([DATA_SCHEMA.collections.topics, DATA_SCHEMA.collections.knowledges], {
        mode: 'uuid-v7',
    }),
    knowledgeTopics: createUidSchema([DATA_SCHEMA.collections.knowledgeTopics, DATA_SCHEMA.collections.knowledges], {
        mode: 'uuid-v7',
        childKey: 'topics',
    }),
    knowledgeItems: createUidSchema([DATA_SCHEMA.collections.knowledgeItems, DATA_SCHEMA.collections.knowledges], {
        mode: 'uuid-v7',
        childKey: 'items',
    }),
    // concepts: createUidSchema([DATA_SCHEMA.collections.concepts, DATA_SCHEMA.collections.knowledges], {
    //     mode: 'uuid-v7',
    //     childKey: 'concepts',
    // }),
    // terms: createUidSchema([DATA_SCHEMA.collections.terms, DATA_SCHEMA.collections.knowledges], {
    //     mode: 'uuid-v7',
    //     childKey: 'terms',
    // }),
    knowledgeAssessments: createUidSchema([DATA_SCHEMA.collections.knowledgeAssessments], {
        mode: 'uuid-v7',
    }),
    assessmentItems: createUidSchema([DATA_SCHEMA.collections.assessmentItems, DATA_SCHEMA.collections.knowledgeAssessments], {
        mode: 'uuid-v7',
        childKey: 'items',
    }),
    targets: createUidSchema([DATA_SCHEMA.collections.targets], {
        mode: 'uuid-v7',
    }),
    practices: createUidSchema([DATA_SCHEMA.collections.practices], {
        mode: 'uuid-v7',
    }),
    flashcards: createUidSchema([DATA_SCHEMA.collections.flashcards, DATA_SCHEMA.collections.practices], {
        mode: 'uuid-v7',
        childKey: 'flashcards',
    }),
    quizQuestions: createUidSchema([DATA_SCHEMA.collections.quizzes, DATA_SCHEMA.collections.practices], {
        mode: 'uuid-v7',
        childKey: 'quizQuestions',
    }),
    subscriptions: createUidSchema([DATA_SCHEMA.collections.subscriptions], {
        mode: 'uuid-v7',
    }),
    subscriptionPeriods: createUidSchema([DATA_SCHEMA.collections.subscriptionPeriods, DATA_SCHEMA.collections.subscriptions], {
        mode: 'uuid-v7',
        childKey: 'periods',
    }),
    subscriptionTransactions: createUidSchema([DATA_SCHEMA.collections.subscriptionTransactions, DATA_SCHEMA.collections.subscriptions], {
        mode: 'uuid-v7',
        childKey: 'transactions',
    }),
    // conceptAssessments: createUidSchema([DATA_SCHEMA.collections.conceptAssessments, DATA_SCHEMA.collections.knowledgeAssessments], {
    //     mode: 'uuid-v7',
    //     childKey: 'concepts',
    // }),
    // termAssessments: createUidSchema([DATA_SCHEMA.collections.termAssessments, DATA_SCHEMA.collections.knowledgeAssessments], {
    //     mode: 'uuid-v7',
    //     childKey: 'terms',
    // }),
    // uploads: createUidSchema([DATA_SCHEMA.collections.uploads], {
    //     mode: 'uuid-v7'
    // }),
    // waitEntries: createUidSchema([DATA_SCHEMA.collections.waitEntries], {
    //     mode: 'uuid-v7'
    // }),
    // labels: createUidSchema([DATA_SCHEMA.collections.labels]),
    // reservationLabelAssignments: createUidSchema([DATA_SCHEMA.collections.labelAssignments, DATA_SCHEMA.collections.reservations]),
    // waitEntryLabelAssignments: createUidSchema([DATA_SCHEMA.collections.labelAssignments, DATA_SCHEMA.collections.waitEntries, DATA_SCHEMA.collections.waitPeriods]),
    // experiences: createUidSchema([DATA_SCHEMA.collections.experiences]),
};


export const SUBJECTS = [
    {
      "key": "general-education",
      "description": "General education programs covering foundational knowledge and multiple subjects, especially at the primary level."
    },
    {
      "key": "languages",
      "description": "Language learning, reading, writing, grammar, linguistics, literature, vocabulary, and communication."
    },
    {
      "key": "mathematics",
      "description": "Arithmetic, algebra, geometry, measurement, calculus, probability, statistics, and mathematical reasoning."
    },
    {
      "key": "natural-sciences",
      "description": "Scientific study of the natural world, including biology, chemistry, physics, Earth science, astronomy, and environmental science."
    },
    {
      "key": "computing-and-technology",
      "description": "Digital literacy, computer science, programming, information technology, artificial intelligence, robotics, and cybersecurity."
    },
    {
      "key": "engineering-and-design",
      "description": "Engineering principles, technical design, electronics, manufacturing, construction, materials, and applied problem-solving."
    },
    {
      "key": "social-sciences",
      "description": "Study of human society and behavior, including sociology, psychology, political science, civics, and human geography."
    },
    {
      "key": "history-and-geography",
      "description": "Study of historical events, civilizations, people, places, physical geography, cultures, and human-environment relationships."
    },
    {
      "key": "religious-studies",
      "description": "Study of religious beliefs, sacred texts, theology, religious traditions, ethics, and religious practices."
    },
    {
      "key": "arts-and-humanities",
      "description": "Visual arts, music, performing arts, philosophy, cultural studies, creative expression, and humanistic inquiry."
    },
    {
      "key": "business-and-economics",
      "description": "Business management, accounting, economics, finance, entrepreneurship, marketing, and organizational studies."
    },
    {
      "key": "law-and-governance",
      "description": "Legal systems, laws, rights, justice, public administration, governance, citizenship, and civic institutions."
    },
    {
      "key": "health-and-medicine",
      "description": "Human health, anatomy, physiology, nutrition, medicine, healthcare, disease prevention, and public health."
    },
    {
      "key": "physical-education-and-sports",
      "description": "Physical education, sports, exercise, fitness, motor skills, athletic performance, and physical wellbeing."
    },
    {
      "key": "life-and-family-skills",
      "description": "Practical life skills, family education, home economics, personal development, communication, and everyday problem-solving."
    },
    {
      "key": "agriculture-and-environment",
      "description": "Agriculture, crop and livestock production, forestry, fisheries, conservation, sustainability, and natural resource management."
    },
    {
      "key": "vocational-and-technical-education",
      "description": "Practical occupational training, trade skills, technical qualifications, workplace competencies, and career preparation."
    },
    {
      "key": "hospitality-and-services",
      "description": "Hospitality, tourism, food services, personal services, transportation, safety, and other service-oriented fields."
    },
    {
      "key": "interdisciplinary-studies",
      "description": "Learning programs that integrate knowledge and methods from multiple academic subjects or fields."
    }
  ]


export const TASK_ACTORS: {
  'analyze-page': 'gemini' | 'reducto'
} = {
  'analyze-page': 'reducto'
}