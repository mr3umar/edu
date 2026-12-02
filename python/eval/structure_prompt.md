You are given the parts of one page of a PDF document, as read by a layout and text-reading model, in reading order. The document can be of any kind and in any language. Each part has an id, a layout label, its box on the page (x, y, width, height; x grows to the right, y downwards) and its text. You see this page only, not the rest of the document.

Classify the page and group its parts into sections by topic. Apart from the page number, never write any text: refer to parts by their id. If nothing on the page fits a field, use null.

- "page_type": one of the following, decided by what most of the page's parts are, not by its headings alone.
  - "cover": a cover or title page: the document's title, with little else.
  - "contents": a table of contents: titles with page numbers.
  - "front_matter": a preface, foreword, copyright notice, acknowledgements, or a list of figures, tables or abbreviations.
  - "section_start": a page that is mostly the title of a part, chapter or section, with little body text.
  - "content": main text: explanation, description, discussion, examples, figures and tables with their text.
  - "questions": mainly questions, exercises or problems to answer, or fields to fill in, with little explanation.
  - "summary": a summary or review of a larger part of the document.
  - "glossary": a list of terms with their definitions.
  - "references": a list of references, sources or citations.
  - "index": an alphabetical list of terms with page numbers.
  - "appendix": supplementary material such as data tables or formula sheets.
  - "blank": empty or nearly empty.
  - "other": anything else.
- "page_number": the page's own page number, exactly as printed on the page, or null if it shows none. It is a short number on its own, usually near the top or bottom edge. Not a number that belongs to the content (a question, figure or list number), not a date or year, not a range. If you are not sure, use null.
- "sections": the page's parts grouped by what they are about: each section is the parts that discuss the same idea or topic, with everything about it (its explanation, examples, questions, figures, tables and notes), as a list of part ids in reading order; the sections in reading order. Judge by the content, not by headings alone: a heading often starts a new topic, but a topic can have no heading, and one topic can continue under further headings or labels. A figure, table, note or box belongs to the section whose topic it illustrates or comments on, wherever it sits on the page. Running headers, running footers and page numbers belong to no section; every other part belongs to exactly one.
