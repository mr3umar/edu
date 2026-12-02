import z from "zod";
import { Lang } from "../types.js";
import { SlideEffectSchema, SlideTransitionSchema } from "./generate-steps-with-lines/schema.js";
import { BOARD_WIDTH, BOARD_HEIGHT } from "../config.js";

export const DocumentTeachingSchema = z.object({
        steps: z.array(
            z.object({
                stepId: z.string().describe(`random unique id for this step.`),
                lang: z.string().describe(`language of the content of textToSay in ISO 639-1 code (e.g. 'ar', 'en', 'fr').`),
                textToSay: z.string().describe('text only ready for text-to-speach.'),
                // richHtmlAndSvgForBoard: z.string().nullable().describe("to write to the board with rich html/svg/MathML content, or 'null' if no visual is needed. board dimensions: width: 400px, height: 250px." ),
    
    
                boardContent: z.object({
                    type: z.enum([
                        "general",
                        "simpleDivision",
                        "longDivision",
                        "longMultiplication",
                        "columnArithmetic",
                        "polynomialDivision",
                        "syntheticDivision",
                        "numberLine",
                        "coordinateGraph",
                        "geometryDiagram",
                        "factorTree",
                        "probabilityTree"
                    ]).describe(
                        "Identifies what the board content represents. Use the most specific applicable type; use general only when no specialized type applies. Specialized types include 'longDivision', 'longMultiplication', 'columnArithmetic', 'polynomialDivision', 'syntheticDivision', 'numberLine', 'coordinateGraph', 'geometryDiagram', 'factorTree', and 'probabilityTree'."
                    ),
    
                    richHtmlWithSVGAndMathML: z.string().describe(
                        "Rich html content inside root div, sized for a 350px × 250px board. Include inline SVG when shapes or diagrams are needed, and use MathML (<math>...</math>) for all mathematical expressions and notation. and use dir=rtl on math tag for rtl languages and use the digits of book language in inside math tag."
                    )
                }).nullable().describe(
                    "Visual content for the board, or null when no visual is needed."
                ),
            })
      ).describe('split the response to lines.'),
      options: z.array(
          z.string()
      ).nullable().describe("optional array for user to choose. array of simple html elemnt with span root element. Use MathML if need to represent mathematical expressions.")
    });
    
    export const DocumentOptionsSchema = z.object({
      options: z.array(
          z.string()
      ).nullable().describe("array of simple html elemnt with span root element. Use MathML if need to represent mathematical expressions.")
    });



    export const DocumentTeachingWithLinesSchema = (generateTitle: boolean, includeAssessment: boolean, dir: 'rtl' | 'ltr' | undefined, visualType: 'general' | 'math.longDivision', lang: Lang | undefined) => z.object({
        steps: z.array(
            z.object({
                stepId: z.string().describe(`random unique id for this step.`),
                lines: z.array(
                    z.object({
                        lang: z.string().describe(`language of the content of textToSay in ISO 639-1 code (e.g. 'ar', 'en', 'fr').`),
                        lineId: z.string().describe("A unique identifier for this line. Use this exact value in the board HTML class attribute to associate visual elements with this line."),
                        textToSay: z.string().describe(`text only ready for text-to-speach. only accept words, digits, and punctuation, no html code allowed. 
                            don't write number as words, write numbers as digits. ${lang == 'ar' ? `Apply arabic tashkeel.` : ''}
                            it should not exceed 30 words, use continuationPlan for detailed answer.
                            When generating speech text, use punctuation to indicate natural pauses. 
                            Pay attention to repeated words or expressions: when they are intended as separate sequential steps or deliberate emphasis, insert a comma between them to create a pause. 
                            Do not add pauses to naturally connected expressions.                            
                            `),
                        partId: z.string().nullable().describe(`part id of page when discussion a specific page content.`),

                        ...(
                            visualType == "general" ? {
                                effects: z.array(SlideEffectSchema)
                                    .nullable()
                                    .describe('In order; may be empty.') 
                            }: {}
                        ),
                        // effects: z.array(z.object({
                        //     elementId: z.string().describe(`the ID of element in board html to animate.`),
                        //     animation: z.discriminatedUnion("type", [
                        //         z.object({
                        //           type: z.literal("replace")
                        //             .describe("Progressively transform existing content to show new information, modifying only relevant parts (e.g., changing values, adding arrows, or highlighting). Preserve unchanged elements and avoid recreating the entire content."),
                        //             newElement: z.string().describe(`new html element with the same element ID`),
                        //         }).describe("an element changes only its content: the same tag, and the replacement keeps the element's own attributes. Don't send a replacement that changes nothing."),
                        //         // z.object({
                        //         //     type: z.literal("highlight")
                        //         //         .describe("to highlight element in the current visual.")
                        //         // }),
                        //         // z.object({
                        //         //     type: z.literal("move")
                        //         //         .describe("to move element to new position."),
                        //         //     x: z.number().describe(`value of x axis.`),
                        //         //     y: z.number().describe(`value of y axis.`),
                        //         // }),
                        //     ])
                        // })).min(1)
                    })
                ).describe('split the step to lines. each line should not exceed 30 words. also you can seperate sentence with different language in differnt line. also you can seperate formula to seperate line.'),
    
                ...(
                    visualType == "general" ? {
                        boardContent: z.object({    
                            richHtmlWithSVGAndMathML: z.string().describe(
                                `Rich HTML content inside a root div sized for a ${BOARD_WIDTH}px × ${BOARD_HEIGHT}px board. every html element must have random unique ID attribute. 
                                For every lineId in the current step's lines array, use its exact value as a CSS class on the HTML elements visually associated with that line, using the format class="line-{lineId}". 
                                Do not invent, modify, or substitute line IDs. A line may have multiple associated elements, and an element may be associated with multiple lines. 
                                Do not include line classes for unrelated lines. Use inline SVG for shapes or diagrams, and MathML (<math>...</math>) for all mathematical expressions and notation, ${dir == 'rtl' ? 'and use dir=rtl example <math dir="rtl" .. ,' : ''} and use the digits of book language in inside math tag. 
                                Add buttons to allow user to intract with the board.`
                            )
                        }).nullable().describe(
                            "Visual content for the board, or null when no visual is needed."
                        ),
                    } : {}
                ),

                ...(
                    visualType == "math.longDivision" ? {
                        transition: SlideTransitionSchema.nullable()
                            .describe('Default fade.'),
                        boardContent: z.object({    
                            parts: z.array(
                                z.object({
                                  type: z.enum([
                                    "divisor",
                                    "dividend",
                                    "quotient",
                                    "product",
                                    "difference",
                                    "bringDown",
                                  ]),
                                  value: z.string(),
                                })
                              ),
                        }).nullable().describe(
                            "Visual content for the board, or null when no visual is needed."
                        ),
                    } : {}
                ),
            })
      ).describe('split the response to steps.'),

      options: z.array(
          z.string()
      ).nullable().describe("optional array for user to choose. array of simple html elemnt with span root element. Use MathML if need to represent mathematical expressions."),

      ...(generateTitle ? {
        title: z.string().describe(
            `A short, clear title that captures the topic of the user's discussion.`
        ),
     } : {}),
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
        } : {})
    });


