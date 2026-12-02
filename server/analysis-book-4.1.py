from paddleocr import PaddleOCR
from pathlib import Path

# Initialize OCR
ocr = PaddleOCR(
    lang="ar",
    use_textline_orientation=True
)

def extract_text(file_path: str) -> str:
    result = ocr.predict(file_path)

    lines = []

    for page in result:
        data = page.json
        if callable(data):
            data = data()

        data = data.get("res", data)

        texts = data.get("rec_texts", [])

        lines.extend(texts)

    return "\n".join(lines)


if __name__ == "__main__":
    text = extract_text("./tmp/16.png")
    print(text)