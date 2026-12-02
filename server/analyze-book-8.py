import fitz  # PyMuPDF

PDF_PATH = "files/pdf/01a0daff-af75-71e10-a7be-9c20b4d667ae"
OUTPUT_PATH = "./tmp/book.txt"

doc = fitz.open(PDF_PATH)

with open(OUTPUT_PATH, "w", encoding="utf-8") as output:

    for i, page in enumerate(doc[:10], start=1):
        text = page.get_text("text", sort=True)

        output.write(f"\n\n========== PAGE {i} ==========\n\n")
        output.write(text)

        print(f"Page {i}: {len(text)} characters")

doc.close()

print(f"Saved to {OUTPUT_PATH}")