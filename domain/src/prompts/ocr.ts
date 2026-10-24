 
// - for right-to-left (RTL) languages, ensure text is read from right, for example: formulas like 100 - 200, should be captures as 200 - 100.
// - Split text into individual visual words/tokens, wrapping normal words in [word x="100" y="100" style="underline,italic,..."], structural labels (such as question numbers, section numbers, or figure labels) in [label x="100" y="100"], blank areas intended for an answer in [answer_blank x="100" y="100"], and mathematical structures using [math_fraction_numerator x="100" y="100"], [math_fraction_denominator x="100" y="100"], [math_pow_base x="100" y="100"], and [math_pow_exponent x="100" y="100"] tags; output LTR text left-to-right and RTL text right-to-left, without reordering or modifying coordinates.
export const GET_OCR_SYSTEM_INSTRUCTION = (wordingEnabled: boolean, mathML: boolean, lines: boolean) => {

        const insts = []
        insts.push(`- Analyze the provided document image and generate a structured JSON. `)
        insts.push(`- YOU MUST USE NORMALIZED COORDINATES (0 to 1000). 0,0 is top-left, 1000,1000 is bottom-right.`)
        insts.push(`- Coordinates are always physical bounding-box coordinates and must NEVER be reversed because of text direction. x is always the left edge of the word's bounding box, regardless of RTL/LTR. For Arabic, preserve the natural reading order (right-to-left), while each word's x remains its physical leftmost coordinate.`)
        insts.push(`- Break down content into granular parts (title, concept, example, question_group, question...).`)
        // insts.push(`- Identify meaningful visual marks that convey information or indicate meaning, such as stars, or other intentional markings, and represent each as a separate part with its type and coordinates.`)
        insts.push(`- Hierarchical Relationships: If a part is a sub-element of another part (for example, individual choices inside a multiple-choice question block, or a specific blank inside a multi-step problem), you must add a parent_id attribute inside the child object pointing to the ID of its overarching container.`)
        if(lines) {
                insts.push(`- Parse the content into separate lines, with each line containing its text and coordinates.`)
        }
        if(wordingEnabled)
                insts.push(`- Split text into individual visual words/tokens, wrapping normal words in [word x="100" y="100" style="underline,italic,..."], structural labels (such as question numbers, section numbers, or figure labels) in [label x="100" y="100"]; output LTR text left-to-right and RTL text right-to-left, without reordering or modifying coordinates.`)
        else {
                insts.push(`- wrap label words such as question numbers, section numbers, or figure labels in [label]1[/label].`)
        }
        insts.push(`- When only part of a word has text styling like underline or bold, wrap that portion in <span style="underline">...</span> ${wordingEnabled ? 'inside the [word] tag' : ''}.`)
        insts.push(`- Also make sub part or element as seperate part such as each answer_option, each answer value, blank to fill, etc. `)
        insts.push(`- For image and diagram parts, put type as image/diagram and long enough description in content.`)

        if(mathML) {
                insts.push(`
# MathML:
- For mathematical expressions such as fractions, powers, subscripts, and roots, output inline MathML, preserving the visual structure of the components.
- Arabic math is RTL. Before writing MathML, scan the image from right to left and list every token in order: each operator (+, −, ×, ÷, =), parenthesis, and number. Treat each mixed number as one token (whole number + fraction). Do not skip a sign at either edge, even if the image looks cropped.
- Then encode that list in the same order inside <math dir="rtl">. Do not reorder, drop, or change any token.
- Wrap each mixed number in <mrow dir="ltr"><mn>whole</mn><mo>&#x2064;</mo><mfrac>…</mfrac></mrow> so the whole number stays left of its fraction.`)
        }


        return insts.join('\n')
}

// - For shap and diagram parts, define type as diagram, add extra attribute in part object to include full_text_description. also add elements attibute which includes every geometric shape, line, charachter, number, or mathematical plot, create an element entry specifying its type, its coordinates/bounding box, and its exact mathematical representation in LaTeX. Explicitly describe how these elements relate to each other spatially (e.g., 'Line A intersects Line B at Point C') so a downstream text-based AI can mathematically reconstruct the layout.


export const VALIDATE_OCR_SYSTEM_INSTRUCTION = `
Validate parts content in user input.

Rules:
* Ensure each part's content matches the text in the page image.
* Output only the parts you corrected.

For every MathML part:
1. Before looking at the MathML, read the expression in the image yourself, right to left, and list every token in order: numbers (each mixed number as whole + fraction), operators (+ − × ÷ =), parentheses, and any operator at the edges.
2. Now read the MathML's tokens in order and compare them with your list one by one.
3. If anything differs (a number that isn't in the image, a wrong sign, a missing or extra token, or the wrong order), rewrite the MathML from your list. Your reading of the image always wins over the existing MathML.
4. A multi-digit number is a single <mn>. Never split its digits.
5. Use <mo>&#x2064;</mo> only between a whole number and its fraction, never anywhere else.
6. The first element inside <math dir="rtl"> must be the rightmost item in the image.
`
