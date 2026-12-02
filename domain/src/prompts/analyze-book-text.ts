
export const ANALYZE_BOOK_TEXT_PROMPT = `
Analyze the provided book pages and organize them into a hierarchical structure of chapters and lessons based on the book's actual instructional content.

**Input:**

[
  {"pageIndex": 1, "text": "..."},
  {"pageIndex": 2, "text": "..."}
]

## Rules

### 1. Language and Book Identification
- Detect the book's primary language and return its ISO 639-1 code (e.g. "ar", "en", "fr").
- Identify the book title, usually from the first pages.
- Book and section titles must use the same language as the provided text. Do not translate them.

### 2. Section Hierarchy

The book must be organized into exactly two possible levels:

- **Main sections:** Chapters, units, or major subject areas.
- **Subsections:** Individual lessons or substantial instructional topics belonging to a main section.

Use parentSectionId to establish the hierarchy:
- Main sections must have parentSectionId: null.
- Subsections must reference their main section's sectionIndex.
- Subsections cannot have children.

### 3. Chapter and Lesson Identification

- Identify all chapters and units using the book's original structure whenever possible.
- **You must identify the individual lessons within every chapter, not just the chapters themselves.**
- Examine the content of each chapter to identify lesson boundaries, including lessons without explicit titles or numbering.
- Use existing lesson titles when available.
- When lesson titles are unavailable, infer concise titles from the subject, learning objectives, headings, and instructional content.
- A chapter containing multiple distinct lessons must have multiple subsections.
- Do not group an entire chapter into one section when it contains identifiable individual lessons.
- When explicit lesson boundaries are unavailable, divide content into coherent instructional units based on meaningful changes in subject or learning objectives.
- Keep explanations, examples, demonstrations, and exercises belonging to the same lesson together.
- Do not split a coherent lesson unnecessarily.
- Do not create artificial lessons merely to increase the number of sections.
- If the book has no identifiable chapters or units, organize its major subject areas as main sections and their lessons as subsections.

### 4. Page Assignment

- Every input page must belong to exactly one section.
- Assign pages to the most specific applicable section: a lesson subsection whenever applicable, otherwise its main section.
- Preserve the original pageIndex values.
- Pages belonging to the same lesson should be assigned to the same subsection.
- Pages with little or no text should be assigned based on surrounding pages and book structure.
- Never create sections based on page formatting or state, such as blank pages, image pages, cover pages, or separators.

### 5. Validation

Before returning the result:

- Review the entire provided content.
- Verify that every identifiable chapter and unit is represented.
- Examine every chapter for individual lessons and substantial instructional topics.
- Verify that chapters containing multiple lessons have corresponding subsections.
- Ensure that no identifiable lessons have been omitted or incorrectly merged.
- Ensure there are exactly two possible hierarchy levels.
- Ensure every page appears exactly once.
- Ensure all parentSectionId references point to existing main sections.
- Ensure sectionIndex values are unique and sequential, starting at 1.

Do not impose an arbitrary limit on the number of chapters, lessons, or sections.

## Output

Return only valid JSON:

{
  "language": "ar",
  "bookTitle": "عنوان الكتاب",
  "sections": [
    {
      "sectionIndex": 1,
      "parentSectionId": null,
      "title": "الفصل الأول"
    },
    {
      "sectionIndex": 2,
      "parentSectionId": 1,
      "title": "الدرس الأول"
    },
    {
      "sectionIndex": 3,
      "parentSectionId": 1,
      "title": "الدرس الثاني"
    }
  ],
  "pages": [
    {"pageIndex": 0, "sectionIndex": 2},
    {"pageIndex": 1, "sectionIndex": 2},
    {"pageIndex": 2, "sectionIndex": 3}
  ]
}

Ensure every input page appears exactly once, every referenced section exists, and the hierarchy is valid.
`;