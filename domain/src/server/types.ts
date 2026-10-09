
export type BoardContentType = "general" | "simpleDivision" | "longDivision" | "longMultiplication" | "columnArithmetic" | "polynomialDivision" | "syntheticDivision" | "numberLine" | "coordinateGraph" | "geometryDiagram" | "factorTree" | "probabilityTree"
export type AgentLine = {
  stepId: string;
  lang: 'ar' | 'en';
  textToSay: string;
  boardContent?: {
      type: BoardContentType,
      richHtmlWithSVGAndMathML: string;
  };
};  export type AgentLines = {
  stepId: string;
  lines: {
    lineId: string;
    lang: 'ar' | 'en';
    textToSay: string;
  }[];
  boardContent?: {
      type: BoardContentType,
      richHtmlWithSVGAndMathML: string;
  };
};