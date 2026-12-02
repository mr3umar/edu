print("Starting...", flush=True)

from text2tashkeel import Diacritizer
print("Import successful", flush=True)

text = "بناء على ذلك، توقع إشارة المقارنة في السؤال ٢٠"

print("Loading Rawi...", flush=True)
model = Diacritizer("rawi-ensemble")

print("Running inference...", flush=True)
result = model.diacritize(text)

print("Result:", result, flush=True)