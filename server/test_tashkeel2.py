from catt_tashkeel import CATTEncoderDecoder, CATTEncoderOnly

text = "بناء على ذلك، توقع إشارة المقارنة في السؤال ٢٠"

ed = CATTEncoderDecoder()
eo = CATTEncoderOnly()

print("ED:", ed.do_tashkeel(text, verbose=False))
print("EO:", eo.do_tashkeel(text, verbose=False))