
import { SUBJECTS } from "../../config.js";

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
  | DrawingPresentation;

// 1. Text
export type TextPresentation = {
  type: "text";
  content: string;
};

// 2. Vocabulary
export type VocabularyPresentation = {
  type: "vocabulary";
  terms: {
    term: string;
    definition: string;
    pronunciation: string | null;
    examples: string[];
  }[];
};

// 3. Definition
export type DefinitionPresentation = {
  type: "definition";
  term: string;
  definition: string;
  characteristics: string[];
  examples: string[];
};

// 4. Formula
export type FormulaPresentation = {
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

// 5. Rule
export type RulePresentation = {
  type: "rule";
  name: string | null;
  statement: string;
  explanation: string;
  applications: string[];
  exceptions: string[];
};

// 6. Conditional
export type ConditionalPresentation = {
  type: "conditional";
  conditions: {
    condition: string;
    outcome: string;
  }[];
  exceptions: string[];
};

// 7. Classification
export type ClassificationPresentation = {
  type: "classification";
  subject: string;
  categories: {
    name: string;
    description: string;
    examples: string[];
  }[];
};

// 8. List
export type ListPresentation = {
  type: "list";
  title: string | null;
  description: string | null;
  items: {
    name: string;
    description: string | null;
    examples: string[];
  }[];
};

// 9. Comparison
export type ComparisonPresentation = {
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

// 10. Cause and Effect
export type CauseEffectPresentation = {
  type: "causeEffect";
  subject: string;
  relationships: {
    cause: string;
    effect: string;
    explanation: string | null;
  }[];
};

// 11. Process
export type ProcessPresentation = {
  type: "process";
  name: string | null;
  description: string;
  stages: {
    order: number;
    name: string;
    description: string;
  }[];
};

// 12. Procedure
export type ProcedurePresentation = {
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

// 13. Timeline
export type TimelinePresentation = {
  type: "timeline";
  title: string | null;
  events: {
    date: string;
    title: string;
    description: string | null;
  }[];
};

// 14. Analogy
export type AnalogyPresentation = {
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

// 15. Proof
export type ProofPresentation = {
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

// 16. Data
export type DataPresentation = {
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

// 17. Chart, UI lib: ECharts
export type ChartPresentation = {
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

// 18. Table
export type TablePresentation = {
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

// 19. Map, UI lib: MapLibre GL JS
export type MapPresentation = {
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

// 20. Code. UI lib: CodeMirror and syntax highlighting
export type CodePresentation = {
  type: "code";
  language: string;
  code: string;
  explanation: string | null;
  steps: string[];
};

// 21. Number Line
export type NumberLinePresentation = {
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

// 22. Flowchart
export type FlowchartPresentation = {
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

// 23. Comparison Diagram
export type ComparisonDiagramPresentation = {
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

// 24. Cycle Diagram
export type CycleDiagramPresentation = {
  type: "cycleDiagram";
  title: string | null;
  stages: {
    name: string;
    description: string | null;
  }[];
};

// 25. Hierarchy
export type HierarchyPresentation = {
  type: "hierarchy";
  title: string | null;
  nodes: {
    id: string;
    name: string;
    parentId: string | null;
  }[];
};

// 26. Drawing
export type DrawingPresentation = {
  type: "drawing";
  purpose: string;
  instructions: string[];
  skill:
    | "geometry2D"
    | "coordinatePlane"
    | "vennDiagram"
    | "geometry3D"
    | "forceDiagram"
    | "circuitDiagram"
    | "scientificDiagram"
    | "anatomy"
    | "architectureDiagram"
    | "molecularStructure"
    | "detailedAnatomicalIllustration"
    | "realisticScientificIllustration"
    | "complexMolecularVisualization"
    | "detailedGeographicalIllustration"
    | "artisticIllustration"
    | "complexTechnicalDrawing";
};


export type PageReference = {
  pageIndex: number;

  role?:
    | "introduced"
    | "explained"
    | "demonstrated"
    | "practiced"
    | "reinforced";

  evidence?: string;
};

export type Section = {
  sectionIndex: number;
  title: string;
  summary: string;
  parentSectionIndex?: number | null;
  keyTakeaways: string[];
};

export type KnowledgeItem = {
  id: string;
  name: string;
  // description: string;

  type:
    | "term"
    | "concept"
    | "formula"
    | "rule"
    | "skill"
    | "process";

  importance:
    | "core"
    | "important"
    | "supporting"
    | "incidental";

  pageReferences: PageReference[];

  learningObjectives: string[];

  difficulty:
    | "basic"
    | "intermediate"
    | "advanced";

  cognitiveLevel:
    | "remember"
    | "understand"
    | "apply"
    | "analyze"
    | "evaluate"
    | "create";

  misconceptions: {
    description: string;
    correction: string;
  }[];

  presentation: Presentation;
};

export type Topic = {
  id: string;
  name: string;
  summary: string;
  keyTakeaways: string[];

  subjectKey: (typeof SUBJECTS)[number]["key"];

  knowledgeItems: KnowledgeItem[];
};

export type Page = {
  pageIndex: number;
  pageNumber: string | null;
  sectionIndex: number;

  pageType:
    | "introduction"
    | "explanation"
    | "example"
    | "exercise"
    | "assessment"
    | "summary"
    | "reference"
    | "mixed";
};
