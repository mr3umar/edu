
import { z } from "zod";

const ItemSchema = z.object({

  front: z.object({
        text: z.string().describe(``),
        note: z.string().describe(`A short line under the text, e.g. "Physics · Motion" on the front, the example on the back.`),
  }),

  back: z.object({
        text: z.string().describe(``),
        note: z.string().describe(`A short line under the text, e.g. "Physics · Motion" on the front, the example on the back.`),
  }),

  relatedKnowledgeItemIds: z.array(z.string()).describe(`The IDs of knowledge items that this flashcard related to.`),

  reversed: z.boolean().describe("the description on the front, the name on the back"),

});


export const Schema = z
  .object({
    flashcards: z.array(ItemSchema)

  })
  // .superRefine((data, ctx) => {
  //   const itemKeys = new Set<string>();
  //   const topicKeys = new Set<string>();


  //   data.topics.forEach((topic, index) => {
  //       if (topicKeys.has(topic.id)) {
  //         ctx.addIssue({
  //           code: z.ZodIssueCode.custom,
  //           path: ["item", index, "id"],
  //           message: `Duplicate topic id: ${topic.id}`,
  //         });
  //       }
  
  //       topicKeys.add(topic.id);
  //     });

  //   data.knowledgeItems.forEach((item, index) => {
  //       if (itemKeys.has(item.id)) {
  //         ctx.addIssue({
  //           code: z.ZodIssueCode.custom,
  //           path: ["item", index, "id"],
  //           message: `Duplicate item id: ${item.id}`,
  //         });
  //       }
  //       if (!topicKeys.has(item.topicId)) {
  //               ctx.addIssue({
  //                       code: z.ZodIssueCode.custom,
  //                       path: [
  //                       "concepts",
  //                       index,
  //                       "topicId",
  //                       ],
  //                       message: `Unknown topic id: ${item.topicId}`,
  //               });
  //       }
  
  //       itemKeys.add(item.id);
  //     });
    

  // });
