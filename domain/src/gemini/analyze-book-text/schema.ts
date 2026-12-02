import { Schema, SchemaType } from "@google/generative-ai";

// 🛠️ SCHEMA USING NORMALIZED COORDINATES (0-1000)
export const AnalysisSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    language: { type: SchemaType.STRING, description: `example: en, ar..` },
    bookTitle: { type: SchemaType.STRING, description: `the title of the book, usually in the first pages.` },
    sections: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          sectionIndex: { type: SchemaType.NUMBER, description: 'generate sequential number start with 0' },
          // level: { type: SchemaType.STRING, description: "chapter, lesson" },
          title: { type: SchemaType.STRING },
          // parent_id: { type: SchemaType.INTEGER, nullable: true }
        },
        // required: ["id", "level", "title"],
        required: ["sectionIndex", "title"],
      },
    },
    pages: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          pageIndex: { type: SchemaType.NUMBER, description: 'same pageIndex provided.' },
          sectionIndex: { type: SchemaType.NUMBER, description: 'which section belongs to.' },
        },
        required: ["pageIndex", "sectionIndex"],
      },
    },
  },
  required: ["language", "bookTitle", "sections", "pages"],
};