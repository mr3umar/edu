import { Schema, SchemaType } from "@google/generative-ai";

export const documentAnalysisSchema = (lines: boolean) => ({
        type: SchemaType.OBJECT,
        properties: {
                pageNumber: { type: SchemaType.STRING },
                dir: { type: SchemaType.STRING, enum: ["rtl", "ltr"], format: "enum" },
                parts: {
                        type: SchemaType.ARRAY,
                        items: {
                                type: SchemaType.OBJECT,
                                properties: {
                                        id: { type: SchemaType.INTEGER },
                                        type: { type: SchemaType.STRING, description: "title, concept, example, question_group, question, answer_option, diagram, image" },
                                        area: { type: SchemaType.STRING, description: "header, main, footer" },
                                        dir: { type: SchemaType.STRING, enum: ["rtl", "ltr"], format: "enum" },
                                        parent_id: { type: SchemaType.INTEGER, nullable: true },
                                        // coordinates: {
                                        //         type: SchemaType.OBJECT,
                                        //         properties: {
                                        //                 min_x: { type: SchemaType.INTEGER, description: "Normalized 0-1000" },
                                        //                 min_y: { type: SchemaType.INTEGER, description: "Normalized 0-1000" },
                                        //                 max_x: { type: SchemaType.INTEGER, description: "Normalized 0-1000" },
                                        //                 max_y: { type: SchemaType.INTEGER, description: "Normalized 0-1000" },
                                        //         },
                                        //         required: ["min_x", "min_y", "max_x", "max_y"],
                                        // },
                                        ...(lines ? {
                                                lines: {
                                                        type: SchemaType.ARRAY,
                                                        items: {
                                                                type: SchemaType.OBJECT,
                                                                properties: {
                                                                        content: { type: SchemaType.STRING },
                                                                        coordinates: {
                                                                                type: SchemaType.OBJECT,
                                                                                properties: {
                                                                                        min_x: { type: SchemaType.INTEGER, description: "Normalized 0-1000" },
                                                                                        min_y: { type: SchemaType.INTEGER, description: "Normalized 0-1000" },
                                                                                        max_x: { type: SchemaType.INTEGER, description: "Normalized 0-1000" },
                                                                                        max_y: { type: SchemaType.INTEGER, description: "Normalized 0-1000" },
                                                                                },
                                                                                required: ["min_x", "min_y", "max_x", "max_y"],
                                                                        },
                                                                },
                                                                required: ["content", "coordinates"],
                                                        },
                                                }} : {
                                                        content: { type: SchemaType.STRING },
                                                }
                                        )
                                },
                                required: ["id", "type", "dir", ...(lines ? ["lines"] : ["content"])],
                        },
                },
        },
        required: ["parts"],
});


export const ValidateAnalysisSchema: Schema = {
        type: SchemaType.OBJECT,
        properties: {
                correctedParts: {
                        type: SchemaType.ARRAY,
                        items: {
                                type: SchemaType.OBJECT,
                                properties: {
                                        id: { type: SchemaType.INTEGER },
                                        content: { type: SchemaType.STRING },
                                },
                                required: ["id"],
                        },
                },
        },
        required: ["correctedParts"],
};


export const ValidatePartSchema: Schema = {
        type: SchemaType.OBJECT,
        properties: {
                correctedContent: {
                        type: SchemaType.OBJECT,
                        properties: {
                                content: { type: SchemaType.STRING },
                                reasonToRewrite: { type: SchemaType.STRING },
                        },
                        required: ["content", "reasonToRewrite"],
                },
                isValid: { type: SchemaType.BOOLEAN },
        },
        required: ["isValid"],
};