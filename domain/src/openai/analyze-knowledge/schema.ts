
import { z } from "zod";
import { SUBJECTS } from "../../config.js";

const KnowledgeItemSchema = z.object({
  id: z.string().min(1).describe(
    "Unique identifier for this knowledge item within the response. "
  ),

  name: z.string().describe(
        "A short, descriptive title that identifies the main knowledge item."
      ),
  description: z.string().min(1).describe(
    "A concise explanation of the knowledge item as presented on the current page, " +
    "Do not introduce unsupported information."
  ),

  subjectKey: z.enum(SUBJECTS.map(s => s.key)).describe("The main subject of this knowledge item."),
  topicId: z.string().describe("The id of topic where this item belong to."),
  
  //   category: z.enum([
    //         "grammar",
    //         "communication_skill",
    //         "reading_comprehension",
    //         "subject_knowledge",
    //       ]).describe("The type of learning objective represented by this concept."),
    
    type: z.enum([
      "term",
      "concept",
      "formula",
      "rule",
      "skill",
    ]).describe("The type of knowledge item."),
    
    importance: z.enum(["core", 'important', 'supporting', 'incidental']).describe("evaluate its importance in the context of the entire lesson, not merely its type, mention count, or general importance in the real world."),
    //   dependsOn: z.array(z.string()).describe(
//     "Keys of other concepts in this response that are genuine prerequisites " +
//     "for understanding this concept. Include only essential prerequisites " +
//     "represented in the concepts array. Do not include merely related concepts " +
//     "or invent prerequisites that are not represented. Use an empty array " +
//     "when no prerequisites are identified."
//   ),

//   relatedTerms: z.array(z.string()).describe(
//     "Keys of terms in the terms array that are explicitly used or directly " +
//     "relevant to this concept. Reference term keys only, not term names. " +
//     "Use an empty array when no relevant terms are identified."
//   ),
});

const TopicSchema = z.object({
  id: z.string().min(1).describe(
    "Unique identifier for this topic within the response. "
  ),

  name: z.string().describe(
        "A short, descriptive title that identifies the main topic."
      ),
  description: z.string().min(1).describe(
    "A concise explanation of the topic item as presented on the current page" +
    "Do not introduce unsupported information."
  ),


  subjectKey: z.enum(SUBJECTS.map(s => s.key)).describe("The main subject of this term."),

});

export const AnalyzeKnowledgeSchema = z
  .object({
        topics: z.array(TopicSchema).describe(
          "Important subject-specific topics that " +
          "students need to understand the page." 
        ),
        knowledgeItems: z.array(KnowledgeItemSchema).describe(
      "The main knowledge items taught or explained on the current page. " 
    ),

  })
  .superRefine((data, ctx) => {
    const itemKeys = new Set<string>();
    const topicKeys = new Set<string>();


    data.topics.forEach((topic, index) => {
        if (topicKeys.has(topic.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["item", index, "id"],
            message: `Duplicate topic id: ${topic.id}`,
          });
        }
  
        topicKeys.add(topic.id);
      });

    data.knowledgeItems.forEach((item, index) => {
        if (itemKeys.has(item.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["item", index, "id"],
            message: `Duplicate item id: ${item.id}`,
          });
        }
        if (!topicKeys.has(item.topicId)) {
                ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        path: [
                        "concepts",
                        index,
                        "topicId",
                        ],
                        message: `Unknown topic id: ${item.topicId}`,
                });
        }
  
        itemKeys.add(item.id);
      });
    

  });
