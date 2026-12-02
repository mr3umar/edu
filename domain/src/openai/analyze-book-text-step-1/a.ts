
import { z } from "zod";


export const DrawingSkillSchema = z.enum([
        // // Simple / structured drawings
        "geometry2D", // require more precise geometric and mathematical constraints,
        // "numberLine",
        "coordinatePlane", // require more precise geometric and mathematical constraints,
        // "flowchart",
        // "timeline",
        // "comparisonDiagram",
        // "cycleDiagram",
        "vennDiagram", // intersection handling needs additional validation.
        // "hierarchy",
      
        // Medium-complexity drawings
        "geometry3D",
        "forceDiagram",
        "circuitDiagram",
        "scientificDiagram",
        "anatomy",
        "architectureDiagram",
        "molecularStructure",
      
        // Complex / generated illustrations
        "detailedAnatomicalIllustration",
        "realisticScientificIllustration",
        "complexMolecularVisualization",
        "detailedGeographicalIllustration",
        "artisticIllustration",
        "complexTechnicalDrawing",
      ]);

      
export const PresentationSchema = z.discriminatedUnion("type", [

  // General explanation or summary
  z.object({
    type: z.literal("text"),
    content: z.string(),
  }),

  // Vocabulary and terminology
  z.object({
    type: z.literal("vocabulary"),
    term: z.string(),
    definition: z.string(),
    pronunciation: z.string().nullable(),
    examples: z.array(z.string()),
  }),

  // Precise concept definition
  z.object({
    type: z.literal("definition"),
    term: z.string(),
    definition: z.string(),
    characteristics: z.array(z.string()),
    examples: z.array(z.string()),
  }),

  // Mathematical and scientific formula
  z.object({
    type: z.literal("formula"),
    name: z.string().describe(
      "The formula name in the same language as the book."
    ),
    expression: z.string().describe(`The complete mathematical expression in MathML.
Use {{key}} placeholders for variables instead of embedding their explanatory labels.
Each placeholder must match a key defined in the variables array.
Placeholders must appear inside appropriate MathML elements, such as <mi>{{key}}</mi>.
Use standard MathML elements for mathematical operators, fractions, powers, and other notation.
Keep mathematical notation consistent with the book.
Do not include explanatory text or variable labels.`),
    resultDescription: z.string(),
    variables: z.array(z.object({
      key: z.string().describe(
        "A stable, unique identifier used as a placeholder in the expression."
      ),
      symbol: z.string().describe(
        "The original mathematical variable symbol used in the textbook."
      ),
      meaning: z.string().describe(
        "The variable's meaning in the book's language. Used as its localized UI label."
      ),
      unit: z.string().nullable(),
    })),
    conditions: z.array(z.string()),
  }),

  // Principles, laws, and general rules
  z.object({
    type: z.literal("rule"),
    name: z.string().nullable(),
    statement: z.string(),
    explanation: z.string(),
    applications: z.array(z.string()),
    exceptions: z.array(z.string()),
  }),

  // Conditional rules
  z.object({
    type: z.literal("conditional"),
    conditions: z.array(z.object({
      condition: z.string(),
      outcome: z.string(),
    })),
    exceptions: z.array(z.string()),
  }),

  // Classification and categories
  z.object({
    type: z.literal("classification"),
    subject: z.string(),
    categories: z.array(z.object({
      name: z.string(),
      description: z.string(),
      examples: z.array(z.string()),
    })),
  }),

  // Related items and properties
  z.object({
    type: z.literal("list"),
    title: z.string().nullable(),
    description: z.string().nullable(),
    items: z.array(z.object({
      name: z.string(),
      description: z.string().nullable(),
      examples: z.array(z.string()),
    })),
  }),

  // Similarities and differences
  z.object({
    type: z.literal("comparison"),
    subject: z.string(),
    items: z.array(z.object({
      name: z.string(),
      description: z.string().nullable(),
      properties: z.array(z.object({
        criterion: z.string(),
        value: z.string(),
      })),
    })),
    similarities: z.array(z.string()),
    differences: z.array(z.string()),
  }),

  // Causes and consequences
  z.object({
    type: z.literal("causeEffect"),
    subject: z.string(),
    relationships: z.array(z.object({
      cause: z.string(),
      effect: z.string(),
      explanation: z.string().nullable(),
    })),
  }),

  // Stages, cycles, sequences, and transformations
  z.object({
    type: z.literal("process"),
    name: z.string().nullable(),
    description: z.string(),
    stages: z.array(z.object({
      order: z.number().int().min(1),
      name: z.string(),
      description: z.string(),
    })),
  }),

  // Ordered instructions and methods
  z.object({
    type: z.literal("procedure"),
    name: z.string().nullable(),
    description: z.string().nullable(),
    steps: z.array(z.object({
      order: z.number().int().min(1),
      instruction: z.string(),
      explanation: z.string().nullable(),
    })),
    expectedOutcome: z.string(),
  }),

  // Chronological events
  z.object({
    type: z.literal("timeline"),
    title: z.string(),
    events: z.array(z.object({
      date: z.string(),
      event: z.string(),
      description: z.string().nullable(),
    })),
  }),

  // Explaining concepts through familiar examples
  z.object({
    type: z.literal("analogy"),
    concept: z.string(),
    familiarExample: z.string(),
    explanation: z.string(),
    mappings: z.array(z.object({
      conceptElement: z.string(),
      analogyElement: z.string(),
      explanation: z.string().nullable(),
    })),
    limitations: z.array(z.string()),
  }),

  // Mathematical and logical reasoning
  z.object({
    type: z.literal("proof"),
    statement: z.string(),
    assumptions: z.array(z.string()),
    steps: z.array(z.object({
      order: z.number().int().min(1),
      reasoning: z.string(),
      justification: z.string(),
    })),
    conclusion: z.string(),
  }),

  // Measurements, observations, and statistics
  z.object({
    type: z.literal("data"),
    title: z.string(),
    description: z.string().nullable(),
    observations: z.array(z.object({
      label: z.string(),
      value: z.number(),
      unit: z.string().nullable(),
      description: z.string().nullable(),
    })),
    source: z.string().nullable(),
  }),

  // Visualized data
  z.object({
    type: z.literal("chart"),
    title: z.string(),
    description: z.string().nullable(),
    chartType: z.enum([
      "bar",
      "line",
      "pie",
      "scatter",
      "area",
    ]),
    xAxis: z.string().nullable(),
    yAxis: z.string().nullable(),
    categories: z.array(z.string()),
    series: z.array(z.object({
      name: z.string(),
      values: z.array(z.number()),
    })),
  }),

  // Structured information in rows and columns
  z.object({
    type: z.literal("table"),
    title: z.string().nullable(),
    description: z.string().nullable(),
    columns: z.array(z.object({
      key: z.string(),
      label: z.string(),
    })),
    rows: z.array(z.object({
      cells: z.array(z.string()),
    })),
  }),

  // Geographic and spatial information
  z.object({
    type: z.literal("map"),
    title: z.string(),
    description: z.string().nullable(),
    locations: z.array(z.object({
      name: z.string(),
      description: z.string().nullable(),
      latitude: z.number().nullable(),
      longitude: z.number().nullable(),
    })),
    connections: z.array(z.object({
      from: z.string(),
      to: z.string(),
      label: z.string().nullable(),
    })),
  }),

  // Code, algorithms, and pseudocode
  z.object({
    type: z.literal("code"),
    language: z.string(),
    code: z.string(),
    explanation: z.string().nullable(),
    steps: z.array(z.string()),
  }),

  // Custom illustrations and diagrams
  z.object({
    type: z.literal("drawing"),
    purpose: z.string(),
    instructions: z.array(z.string()),
    skill: DrawingSkillSchema
  }),


  // Number line
  z.object({
        type: z.literal("numberLine"),
        title: z.string().nullable(),
        min: z.number(),
        max: z.number(),
        marks: z.array(z.object({
          value: z.number(),
          label: z.string().nullable(),
        })),
        intervals: z.array(z.object({
          start: z.number(),
          end: z.number(),
          label: z.string().nullable(),
        })),
      }),
    
      // Flowchart
      z.object({
        type: z.literal("flowchart"),
        title: z.string().nullable(),
        nodes: z.array(z.object({
          id: z.string(),
          text: z.string(),
          shape: z.enum([
            "start",
            "end",
            "process",
            "decision",
            "input",
            "output",
          ]),
        })),
        connections: z.array(z.object({
          from: z.string(),
          to: z.string(),
          label: z.string().nullable(),
        })),
      }),
    
      // Timeline
      z.object({
        type: z.literal("timeline"),
        title: z.string().nullable(),
        events: z.array(z.object({
          date: z.string(),
          title: z.string(),
          description: z.string().nullable(),
        })),
      }),
    
      // Comparison diagram
      z.object({
        type: z.literal("comparisonDiagram"),
        title: z.string().nullable(),
        items: z.array(z.object({
          name: z.string(),
          properties: z.array(z.object({
            label: z.string(),
            value: z.string(),
          })),
        })),
      }),
    
      // Cycle diagram
      z.object({
        type: z.literal("cycleDiagram"),
        title: z.string().nullable(),
        stages: z.array(z.object({
          name: z.string(),
          description: z.string().nullable(),
        })),
      }),
    
      // Hierarchy diagram
      z.object({
        type: z.literal("hierarchy"),
        title: z.string().nullable(),
        nodes: z.array(z.object({
          id: z.string(),
          name: z.string(),
          parentId: z.string().nullable(),
        })),
      }),
]);
