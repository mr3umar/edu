
import { z } from "zod";


export const SimpleAnswerSchema = (generateTitle: boolean, includeAssessment: boolean) => z
    .object({
        lang: z.string().describe(`language of the content of textToSay in ISO 639-1 code (e.g. 'ar', 'en', 'fr').`),
        textToSay: z.string().nullable().describe(`text only ready for text-to-speach. only accept words, digits, and punctuation, no html code allowed. 
            don't write number as words, write numbers as digits. 
            it should not exceed 30 words, use continuationPlan for detailed answer.
            When generating speech text, use punctuation to indicate natural pauses. 
            Pay attention to repeated words or expressions: when they are intended as separate sequential steps or deliberate emphasis, insert a comma between them to create a pause. 
            Do not add pauses to naturally connected expressions.`),
        partId: z.string().nullable().describe(`part id of page when discussion a specific page content.`),
        ...(generateTitle ? {
        title: z.string().describe(
            `A short, clear title that captures the topic of overall conversation.`
        ),
        } : {}),
        action: z.discriminatedUnion("type", [
            z.object({
                type: z.literal("showExistingVisual").describe("to show and apply effects on visual elements."),
                stepId: z.string().describe(`the ID of step that contains the target visual.`),
                effects: z.array(z.object({
                    elementId: z.string().describe(`the ID of element in board html to animate.`),
                    animation: z.discriminatedUnion("type", [
                        // z.object({
                        //   type: z.literal("replace")
                        //     .describe("replace existing element with new one."),
                        //     newElement: z.string().describe(`new html element with the same element ID`),
                        // }),
                        z.object({
                            type: z.literal("highlight")
                                .describe("to highlight element in the current visual.")
                        }),
                        z.object({
                            type: z.literal("move")
                                .describe("to move element to new position."),
                            x: z.number().describe(`value of x axis.`),
                            y: z.number().describe(`value of y axis.`),
                        }),
                    ])
                })).min(1)
            }),
            z.object({
                type: z.literal("continuationPlan").describe("object describing what remains to be taught when the user's request requires further explanation, visualize, details, or skills to achieve the learning objective ."),
                strategy: z.enum([
                    "quick-discovery",
                    "teach-and-test",
                    "step-by-step",
                ]).describe(
                    "Determine what best strategy for user inquery. quick-discovery best for Facts, vocabulary, simple concepts. teach-and-test best for Most school topics. step-by-step for Complex calculations or multistep reasoning"
                ),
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
            }),
            z.object({
                type: z.literal("options").describe(
                  "Identifies a list of choices presented to the learner."
                ),
                options: z.array(
                  z.string()
                ).describe(
                  "List of choices for the learner to select from. Each option must be a simple HTML element with a <span> root. Options must match those presented in textToSay. Use MathML for mathematical expressions when needed."
                ),
            })
        ]).nullable().describe(`Optional action`),
        // showExistingVisual: z.object({
        //     stepId: z.string().describe(`the ID of step that contains the target visual.`),
        //     effects: z.array(z.object({
        //         elementId: z.string().describe(`the ID of element in board html to animate.`),
        //         animation: z.discriminatedUnion("type", [
        //             z.object({
        //               type: z.literal("replace").describe("replace existing element with new one."),
        //                 newElement: z.string().describe(`new html element with the same element ID`),
        //             }),
        //             z.object({
        //               type: z.literal("highlight").describe("to highlight element in the current visual.")
        //             }),
        //             z.object({
        //               type: z.literal("move").describe("to move element to new position."),
        //                 x: z.number().describe(`value of x axis.`),
        //                 y: z.number().describe(`value of y axis.`),
        //             }),
        //     ])})).min(1)
        // }).nullable().describe(`Show and update an existing visual.`),
        // continuationPlan: z.object({
        //     strategy: z.enum([
        //         "quick-discovery",
        //         "teach-and-test",
        //         "step-by-step",
        //     ]).describe(
        //         "Determine what best strategy for user inquery. quick-discovery best for Facts, vocabulary, simple concepts. teach-and-test best for Most school topics. step-by-step for Complex calculations or multistep reasoning"
        //     ),
        //     partId: z.string().nullable().describe(`text only ready for text-to-speach.`),
        //     visiual: z.enum([
        //         "whiteboard",
        //         "math.simpleDivision",
        //         "math.longDivision",
        //         "math.longMultiplication",
        //         "math.columnArithmetic",
        //         "math.polynomialDivision",
        //         "math.syntheticDivision",
        //         "math.numberLine",
        //         "math.coordinateGraph",
        //         "math.geometryDiagram",
        //         "math.factorTree",
        //         "math.probabilityTree"
        //     ]).nullable().describe(
        //         "Identifies what the visiualization content represents. Use the most specific applicable type; use general only when no specialized type applies. Specialized types include 'longDivision', 'longMultiplication', 'columnArithmetic', 'polynomialDivision', 'syntheticDivision', 'numberLine', 'coordinateGraph', 'geometryDiagram', 'factorTree', and 'probabilityTree'."
        //     ),
        // }).nullable().describe(
        //     "postpone text that required a spcific visiualization and partId for the next turn, and define the details to be prepared."
        // ),

        //   options: z.array(
        //       z.string()
        //   ).nullable().describe("optional array for user to choose. array of simple html elemnt with span root element. Use MathML if need to represent mathematical expressions."),
        // ...(generateTitle ? {
        //   title: z.string().describe(
        //       `A short, clear title that captures the topic of the user's discussion.`
        //   ),
        // } : {}),
        ...(includeAssessment ? {
            assessments: z.array(
                z.object({
                    knowledgeItemId: z.string().describe(`the id of knowledge item.`),
                    understandingLevel: z.enum([
                        "not-begin",
                        "low",
                        "medium",
                        "high",
                    ]).describe("choose the proper level against user understanding of this knowledge item, or not-begin if not discussed yet."),
                    justification: z.string().describe(`Write short justification why you choose this specific understanding level.`),
                })
            ).describe(`
      Write an assessment for a knowledge item only when the user's response provides evidence of understanding it. Evidence may be explicit or implicit, including a correct answer, relevant explanation, appropriate example, Match the response to all relevant concepts, even if the user does not mention them by name. Explaining or illustrating this knowledge item by you does not count as evidence of the user's understanding. If understanding has not been demonstrated, do not add an assessment.
                  `),
        } : {}),
    });
