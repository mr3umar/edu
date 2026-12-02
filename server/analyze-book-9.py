import qalam

PDF_PATH = "files/pdf/01a0db0a-b9a6-73b00-a436-13215b9ac48d"
OUTPUT_PATH = "./tmp/book-9.1.txt"
MAX_PAGES = 10

doc = qalam.Document(PDF_PATH)

with open(OUTPUT_PATH, "w", encoding="utf-8") as output:
    for i, page in enumerate(doc.pages[:MAX_PAGES], start=1):
        text = page.text

        output.write(f"\n\n========== PAGE {i} ==========\n\n")
        output.write(text)

        print(f"Page {i}: {len(text)} characters")

print(f"Saved to {OUTPUT_PATH}")