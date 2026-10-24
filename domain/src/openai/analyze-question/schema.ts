
import { z } from "zod";


export const SimpleAnswerSchema = () => z
  .object({
    partId: z.string().nullable().describe(`text only ready for text-to-speach.`),
    skill: z.enum([
        "general",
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
        "Identifies what the board content represents. Use the most specific applicable type; use general only when no specialized type applies. Specialized types include 'longDivision', 'longMultiplication', 'columnArithmetic', 'polynomialDivision', 'syntheticDivision', 'numberLine', 'coordinateGraph', 'geometryDiagram', 'factorTree', and 'probabilityTree'."
    ),

  });
