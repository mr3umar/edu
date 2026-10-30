import z from "zod";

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



    export const DocumentTeachingWithLinesSchema = (generateTitle: boolean, includeAssessment: boolean, dir: 'rtl' | 'ltr' | undefined, visualType: 'general' | 'math.longDivision') => z.object({
        steps: z.array(
            z.object({
                stepId: z.string().describe(`random unique id for this step.`),
                lines: z.array(
                    z.object({
                        lang: z.string().describe(`language of the content of textToSay in ISO 639-1 code (e.g. 'ar', 'en', 'fr').`),
                        lineId: z.string().describe("A unique identifier for this line. Use this exact value in the board HTML class attribute to associate visual elements with this line."),
                        textToSay: z.string().describe(`text only ready for text-to-speach. ${dir == "rtl" ? `Apply tashkeel only to Arabic.` : ''}`),
                        partId: z.string().nullable().describe(`part id of page when discussion a specific page content.`)
                    })
                ).describe('split the step to lines. each line should not exceed 30 words. also you can seperate sentence with different language in differnt line. also you can seperate formula to seperate line.'),
    
                ...(
                    visualType == "general" ? {
                        boardContent: z.object({    
                            richHtmlWithSVGAndMathML: z.string().describe(
                                `Rich HTML content inside a root div sized for a 350px × 250px board. For every lineId in the current step's lines array, use its exact value as a CSS class on the HTML elements visually associated with that line, using the format class="line-{lineId}". Do not invent, modify, or substitute line IDs. A line may have multiple associated elements, and an element may be associated with multiple lines. Do not include line classes for unrelated lines. Use inline SVG for shapes or diagrams, and MathML (<math>...</math>) for all mathematical expressions and notation, ${dir == 'rtl' ? 'and use dir=rtl example <math dir="rtl" .. ,' : ''} and use the digits of book language in inside math tag. `
                            )
                        }).nullable().describe(
                            "Visual content for the board, or null when no visual is needed."
                        ),
                    } : {}
                ),

                ...(
                    visualType == "math.longDivision" ? {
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


