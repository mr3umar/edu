
import { z } from "zod";


export const MatchKnowledgeSchema = (topics: {id: string}[], knowledgeItems: {id: string}[]) => z
  .object({
    // terms: z.object(
    //   Object.fromEntries(
    //     terms.map(({ id }) => [id, z.object({
    //       matchsToTermId: z.string().nullable(),
    //     })])
    //   )
    // ).describe(
    //   "Match new terms with existing terms and assign the matched term uid if there is a match."
    // ),
    topics: z.object(
      Object.fromEntries(
        topics.map(({ id }) => [id, z.object({
          matchsToTopicId: z.string().nullable(),
        })])
      )
    ).describe(
      "Match new topics with existing topics and assign the matched item id if there is a match."
    ),
    knowledgeItems: z.object(
      Object.fromEntries(
        knowledgeItems.map(({ id }) => [id, z.object({
          matchsToKnowledgeItemId: z.string().nullable(),
        })])
      )
    ).describe(
      "Match new items with existing items and assign the matched item id if there is a match."
    ),
  })
  ;
