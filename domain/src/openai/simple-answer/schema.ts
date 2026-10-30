
import { z } from "zod";


export const SimpleAnswerSchema = (generateTitle: boolean, includeAssessment: boolean) => z
  .object({
    lang: z.string().describe(`language of the content of textToSay in ISO 639-1 code (e.g. 'ar', 'en', 'fr').`),
    textToSay: z.string().nullable().describe(`text only ready for text-to-speach. should not exceed 30 words, use continuationPlan for detailed answer.`),
    partId: z.string().nullable().describe(`part id of page when discussion a specific page content.`),
    
    continuationPlan: z.object({
        strategy: z.enum([
            "quick-discovery",
            "teach-and-test",
            "step-by-step",
        ]).describe(
            "Determine what best strategy for user inquery. quick-discovery best for Facts, vocabulary, simple concepts. teach-and-test best for Most school topics. step-by-step for Complex calculations or multistep reasoning"
        ),
        partId: z.string().nullable().describe(`text only ready for text-to-speach.`),
        visiual: z.enum([
            "whiteboard",
            "math.simpleDivision",
            "math.longDivision",
            "math.longMultiplication",
            "math.columnArithmetic",
            "math.polynomialDivision",
            "math.syntheticDivision",
            "math.numberLine",
            "math.coordinateGraph",
            "math.geometryDiagram",
            "math.factorTree",
            "math.probabilityTree"
        ]).nullable().describe(
            "Identifies what the visiualization content represents. Use the most specific applicable type; use general only when no specialized type applies. Specialized types include 'longDivision', 'longMultiplication', 'columnArithmetic', 'polynomialDivision', 'syntheticDivision', 'numberLine', 'coordinateGraph', 'geometryDiagram', 'factorTree', and 'probabilityTree'."
        ),
    }).nullable().describe(
        "postpone text that required a spcific visiualization and partId for the next turn, and define the details to be prepared."
    ),

      options: z.array(
          z.string()
      ).nullable().describe("optional array for user to choose. array of simple html elemnt with span root element. Use MathML if need to represent mathematical expressions."),
      // ...(generateTitle ? {
      //   title: z.string().describe(
      //       `A short, clear title that captures the topic of the user's discussion.`
      //   ),
      // } : {}),
           ...(includeAssessment ? {
              conceptsAssessments: z.array(
                  z.object({
                      conceptId: z.string().describe(`the id of concept.`),
                      understandingLevel: z.enum([
                          "not-begin",
                          "low",
                          "midium",
                          "high",
                      ]).describe("choose the proper level against user understanding of this concept, or not-begin if not discussed yet."),
                      justification: z.string().describe(`Write short justification why you choose this specific understanding level.`),
                  })
              ).describe(`
      Write an assessment for a concept only when the user's response provides evidence of understanding it. Evidence may be explicit or implicit, including a correct answer, relevant explanation, appropriate example, or correct application of the concept. Match the response to all relevant concepts, even if the user does not mention them by name. Explaining or illustrating a concept by the agent does not count as evidence of the user's understanding. If understanding has not been demonstrated, do not add an assessment.
                  `),
              termsAssessments: z.array(
                  z.object({
                      termId: z.string().describe(`the id of term.`),
                      understandingLevel: z.enum([
                          "not-begin",
                          "low",
                          "midium",
                          "high",
                      ]).describe("choose the proper level against user understanding of this term, or not-begin if not discussed yet."),
                      justification: z.string().describe(`Write short justification why you choose this specific understanding level.`),
                  })
              ).describe(`
      Write an assessment for a term only when the user's response provides evidence of understanding its meaning or usage. Evidence may be explicit or implicit, including a correct answer, relevant explanation, appropriate example, or correct application in context. Match the response to all relevant terms, even if the user does not mention them by name. Explaining, defining, translating, or giving examples of a term by the agent does not count as evidence of the user's understanding. If understanding has not been demonstrated, do not add an assessment.
      `),
           } : {})
  });
