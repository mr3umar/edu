import { z } from "zod";
import { SUBJECTS } from "../../config.js";
import { PresentationSchema } from "./a.js";

const PageReferenceSchema = z.object({
  pageIndex: z.number().int().min(0),

  role: z.enum([
    "introduced",
    "explained",
    "demonstrated",
    "practiced",
    "reinforced"
  ]).describe(
    "How this page contributes to teaching or developing the knowledge item."
  ),

  
  // This is something I strongly recommend for AI-generated analysis.
  // Every relationship should ideally have evidence from the source page.
  evidence: z.string().describe(
    "A short excerpt or description of the content supporting this relationship."
  ),
});
const SectionSchema = z.object({
  sectionIndex: z.number().int().min(0).describe(
    "Generate a sequential number starting from 0."
  ),

  title: z.string(),
  
  parentSectionIndex: z.number().nullable().describe("The index of parent section."),

  summary: z.string().describe(
    "Write a coherent, self-contained educational summary that explains " +
    "the actual knowledge taught in this section. Connect the main ideas, " +
    "explain important relationships, and preserve essential rules and " +
    "conclusions. Do not merely list the topics covered or describe what " +
    "the section contains. Do not introduce unsupported information."
  ),

  keyTakeaways: z.array(z.string()).describe(
    "The most important things students should understand or remember after completing this section."
  ),
});

const KnowledgeItemSchema = z.object({
  id: z.string().min(1).describe(
    "Unique identifier for this knowledge item within the response. "
  ),

  name: z.string().describe(
        "A short, descriptive title that identifies the main knowledge item."
      ),
  // description: z.string().min(1).describe(
  //   "A concise explanation of the knowledge item as presented on the current page, " +
  //   "Do not introduce unsupported information."
  // ),
  
    type: z.enum([
      "term",
      "concept",
      "formula",
      "rule",
      "skill",
      "process",
    ]).describe("The type of knowledge item."),
    
    importance: z.enum(["core", 'important', 'supporting', 'incidental']).describe("evaluate its importance in the context of the entire lesson, not merely its type, mention count, or general importance in the real world."),
    
    
  // pageIndexes: z.array(z.number().int().min(0)).describe(
  //   "The indexes of all pages where this knowledge item is explicitly taught, " +
  //   "explained, demonstrated, or meaningfully developed. " +
  //   "Do not include pages where it is only briefly mentioned."
  // ),
  pageReferences: z.array(PageReferenceSchema),

  learningObjectives: z.array(z.string()).describe(
    "Observable abilities or understanding students should develop."
  ),

  difficulty: z.enum([
    "basic",
    "intermediate",
    "advanced"
  ]),
  cognitiveLevel: z.enum([
    "remember",
    "understand",
    "apply",
    "analyze",
    "evaluate",
    "create"
  ]),
  misconceptions: z.array(z.object({
    description: z.string(),
    correction: z.string(),
  })).describe(
    "Common misunderstandings or incorrect interpretations explicitly addressed or clearly implied by the educational content."
  ),

  presentation: PresentationSchema,
});

const TopicSchema = z.object({
  id: z.string().min(1).describe(
    "Unique identifier for this topic within the response. "
  ),

  name: z.string().describe(
        "A short, descriptive title that identifies the main topic."
      ),
  description: z.string().min(1).describe(
    "A concise explanation of the topic item as presented on the current page" +
    "Do not introduce unsupported information."
  ),
  summary: z.string().describe(
    "Write a coherent, self-contained educational summary that explains " +
    "the actual knowledge taught in this topic. Connect the main ideas, " +
    "explain important relationships, and preserve essential rules and " +
    "conclusions. Do not merely list the topics covered or describe what " +
    "the topic contains. Do not introduce unsupported information."
  ),

  keyTakeaways: z.array(z.string()).describe(
    "The essential ideas, rules, or conclusions students should retain from this topic."
  ),

  subjectKey: z.enum(SUBJECTS.map(s => s.key)).describe("The main subject of this term."),

    knowledgeItems: z.array(KnowledgeItemSchema).describe(
      "All distinct knowledge items taught, explained, defined, demonstrated, or intentionally practiced within this topic. " +
      "Include individual concepts, terms, formulas, rules, and skills. " +
      "Do not combine independently teachable knowledge into broad items."
    ),
});

export const AnalysisSchema1 = z.object({
  language: z.string().describe("Language code, for example: en, ar."),

  bookTitle: z.string().describe(
    "The title of the book, usually found on the first pages."
  ),

  bookSubtitle: z.string().describe(
    "The subttitle of the book, usually found on the first pages."
  ),

  sections: z.array(SectionSchema),
  pages: z.array(
    z.object({
      pageIndex: z.number().describe(
        "Must be the same pageIndex provided in the input."
      ),
      pageNumber: z.string().nullable().describe(
        "The actual printed page number/label shown in the book. " +
        "Use null if the page has no visible printed page number."
      ),
      sectionIndex: z.number().describe(
        "The index of the section this page belongs to."
      ),
      pageType: z.enum([
        "introduction",
        "explanation",
        "example",
        "exercise",
        "assessment",
        "summary",
        "reference",
        "mixed"
      ]),
    })
  ),
});


export const AnalysisSchema2 = z.object({

  topics: z.array(TopicSchema).describe(
    "All distinct subject-specific topics taught in the provided textbook content. " +
    "Identify individual topics rather than summarizing the entire content into a few broad topics."
  ),
});



// const PresentationSchema = z.discriminatedUnion("type", [
//   // Ordinary text explanation
//   z.object({
//     type: z.literal("text"),
//   }),

//   // Vocabulary / terminology
//   z.object({
//     type: z.literal("vocabulary"),
//     term: z.string(),
//     definition: z.string(),
//     pronunciation: z.string().nullable(),
//     examples: z.array(z.string()),
//   }),

//   // Visual concept
//   z.object({
//     type: z.literal("visual"),
//     visualDescription: z.string().describe(
//       "Describe the diagram, illustration, or visual representation needed."
//     ),
//     elements: z.array(z.object({
//       id: z.string(),
//       label: z.string(),
//       description: z.string(),
//     })),
//     relationships: z.array(z.object({
//       from: z.string(),
//       to: z.string(),
//       label: z.string().nullable(),
//     })),
//   }),

//   // Mathematical formula
//   z.object({
//     name: z.string().describe(
//       "The formula name in the same language as the book."
//     ),
//     expression: z.string().describe(
//       "The complete mathematical expression in MathML. " +
//       "Use {{key}} placeholders for variables instead of embedding their explanatory labels. " +
//       "Each placeholder must match a key defined in the variables array. " +
//       "Keep mathematical operators, constants, and notation consistent with the book."
//     ),
//     resultDescription: z.string().describe(
//       "Explain what the formula calculates in the book's language."
//     ),
//     variables: z.array(z.object({
//       key: z.string().describe(
//         "A stable, unique identifier used as a placeholder in the expression, " +
//         "such as 'whole' or 'part'. Use this key inside {{key}}."
//       ),
//       symbol: z.string().describe(
//         "The original mathematical variable symbol used in the textbook, " +
//         "such as 'س', 'ص', or 'x'."
//       ),
//       meaning: z.string().describe(
//         "Explain the variable's meaning in the book's language. " +
//         "This is the localized label displayed by the UI when resolving its placeholder."
//       ),
//       unit: z.string().nullable().describe(
//         "The measurement unit in the book's language, or null if not applicable."
//       ),
//     })),
//     conditions: z.array(z.string()).describe(
//       "Conditions and restrictions expressed in the book's language."
//     ),
//   }),

//   // Conditional rule
//   z.object({
//     type: z.literal("conditional"),
//     conditions: z.array(z.object({
//       condition: z.string(),
//       outcome: z.string(),
//     })),
//     exceptions: z.array(z.string()),
//   }),

//   // Procedure / skill
//   z.object({
//     type: z.literal("procedure"),
//     steps: z.array(z.object({
//       order: z.number().int().min(1),
//       instruction: z.string(),
//       explanation: z.string().nullable(),
//     })),
//     expectedOutcome: z.string(),
//   }),

//   // Process
//   z.object({
//     type: z.literal("process"),
//     stages: z.array(z.object({
//       order: z.number().int().min(1),
//       name: z.string(),
//       description: z.string(),
//     })),
//   }),
// ]);
