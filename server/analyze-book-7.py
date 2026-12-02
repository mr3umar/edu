import easyocr

reader = easyocr.Reader(['ar', 'en'])

result = reader.readtext("./tmp/16.png")

for bbox, text, confidence in result:
    print(text, confidence)