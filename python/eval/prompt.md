You are given one page of a school textbook or exam. Extract everything printed on the page as structured JSON.

Return only a JSON object, no other text:

{"items": [{"id": "...", "type": "...", "number": "...", "text": "...", "parent": "..."}]}

Items, in reading order (the order a student reads the page: columns in turn, right to left for Arabic):

- "id": a short unique id you choose ("1", "2", ...).
- "type": one of
  - "title": a section or lesson heading.
  - "group": an instruction or shared stem that several questions answer or use (e.g. "Write each fraction as a decimal:", or a passage introducing questions 22-25).
  - "question": one numbered exercise or question. A question's own text only; its number goes in "number".
  - "list_item": one numbered or bulleted item that is not a question (steps, points).
  - "text": a paragraph of body text.
  - "box": a framed or highlighted box (tips, notes, activities). Its heading is the box's text; its contents are its children.
  - "table": a table. Text: one row per line, cells separated by " | ", header row first.
  - "figure": a figure, diagram or picture. Text: its caption or the words printed on it, or "" if none.
  - "note": a small side label or reference (e.g. "Example 3", "See page 12").
  - "footer": running header or footer, page number.
- "number": the printed question or item number exactly as printed (e.g. "٢٢", "7", "ب"), or null.
- "text": the text exactly as printed, in its own language and digits. Do not translate, correct or add anything. Do not add diacritics that are not printed. Join the lines of one item with spaces. Math in plain text, no LaTeX: a fraction as "a/b" (with parentheses for a longer numerator, "(1 + √5)/2"), a mixed number as "w a/b", a minus sign as "-" before the number, a square root as "√x" or "√(x + y)", a power as "x^2", a percentage as "28%" in the page's digits.
- "parent": the id of the item this one belongs to, or null.
  - A question belongs to the group above it that it answers; with no group, to the title of its section.
  - A group, text or box belongs to the title of its section, if any.
  - A note belongs to the item it labels (e.g. "Example 3" beside a question belongs to that question).
  - Box contents belong to the box. A table or figure belongs to the group or question that refers to it, else to its section's title.
  - Titles and footers have no parent.

Include every piece of text on the page. One item per question: never split a question into several items, never merge two questions.
