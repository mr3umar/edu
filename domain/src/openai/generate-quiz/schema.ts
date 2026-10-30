
import { z } from "zod";

const QuizOptionSchema = z.object({
  id: z.string().describe("Unique identifier for this option, used when submitting answers or referencing matches."),
  text: z.string().describe("The text displayed for this option."),
}).describe("An option that can be selected, ordered, or matched.");

const QuestionSchema = z.object({
  type: z.string(),
  prompt: z.string().describe("The question text."),
  hint: z.string().describe("A nudge the learner can open before answering; using it is recorded."),
  relatedKnowledgeItemIds: z.array(z.string()).describe(`The IDs of knowledge items that this flashcard related to.`),
  content: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("singleChoice")
        .describe("A question where exactly one option is correct."),
      options: z.array(QuizOptionSchema)
        .min(2)
        .describe("The available answer options. Include at least two options."),
      solution: z.object({
        optionId: z.string()
          .describe("The ID of the single correct option. Must match an option ID."),
      }).describe("The correct answer for this question."),
    }),

    z.object({
      type: z.literal("multipleChoice")
        .describe("A question where multiple options are correct."),
      options: z.array(QuizOptionSchema)
        .min(2)
        .describe("The available answer options. Include at least two options."),
      correctCount: z.number().int().positive()
        .describe("The exact number of correct options."),
      solution: z.object({
        optionIds: z.array(z.string())
          .describe("The IDs of all correct options. Must contain exactly correctCount IDs from the options."),
      }).describe("The correct answer for this question."),
    }),

    z.object({
      type: z.literal("trueFalse")
        .describe("A question that can be answered with true or false."),
      solution: z.object({
        value: z.boolean()
          .describe("True if the statement is correct; otherwise false."),
      }).describe("The correct answer for this question."),
    }),

    z.object({
      type: z.literal("fillBlank")
        .describe("A question where the learner completes one or more blanks."),
      template: z.string()
        .describe("The question text containing placeholders such as {{b1}} and {{b2}}, corresponding to blank IDs."),
      blanks: z.array(z.object({
        id: z.string()
          .describe("Unique identifier for this blank, referenced in the template using {{id}}."),
        choices: z.array(QuizOptionSchema)
          .describe("Optional answer choices for this blank. If omitted, the learner types an answer."),
      })).min(1).describe("The blanks the learner must complete. Each blank ID must appear in the template."),
      solution: z.object({
        blanks: z.array(
            z.object({
                id: z.string()
                    .describe("The ID of the blank being answered."),
                choiceId: z.string()
                    .describe("The correct choice ID for this blank."),
            }).strict()
            .describe("An answer for a single blank.")
        ).describe("The correct choice ID for each blank, identified by its blank ID."),
    }).strict()
    .describe("The correct solution for the fill-in-the-blank question.")
    }),

    z.object({
      type: z.literal("order")
        .describe("A question where the learner arranges items in the correct sequence."),
      options: z.array(QuizOptionSchema)
        .min(2)
        .describe("The items to arrange. Present them in shuffled order."),
      solution: z.object({
        optionIds: z.array(z.string())
          .describe("The option IDs in the correct sequence."),
      }).describe("The correct ordering of the items."),
    }),

    z.object({
      type: z.literal("match")
        .describe("A question where the learner matches items from the left side with items on the right side."),
      left: z.array(QuizOptionSchema)
        .min(1)
        .describe("The items on the left side of the matching question."),
      right: z.array(QuizOptionSchema)
        .min(1)
        .describe("The items on the right side. Present them in shuffled order."),
        solution: z.object({
          pairs: z.array(
            z.object({
                leftId: z.string()
                    .describe("The ID of the item on the left."),
                rightId: z.string()
                    .describe("The ID of the matching item on the right."),
            }).strict()
            .describe("A single matching pair.")
        ).describe("All correct matching pairs."),
        }),
    }),

    z.object({
      type: z.literal("shortAnswer")
        .describe("A question requiring a short text response."),
      maxLength: z.number().int().positive()
        .describe("Optional suggested maximum answer length in characters."),
      solution: z.object({
        text: z.string()
          .describe("A model answer that demonstrates the expected correct response."),
      }).describe("The model answer for this question."),
    }),
  ]).describe("A quiz question with its type-specific content and correct solution.")
});


export const QuizSchema = z.object({
  questions: z.array(QuestionSchema)
    .min(1)
    .describe("The questions generated for the quiz. Each question must include its own solution."),
}).describe("A quiz containing multiple questions of potentially different types.");
