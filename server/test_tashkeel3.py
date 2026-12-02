
import torch
import time
from transformers import AutoModel, AutoTokenizer

MODEL_ID = "ahmedsamirtarjama/Tashkeel-v3"

TEST_CASES = [
    # 1. Imperative verbs
    "اقرأ السؤال جيدًا ثم اختر الإجابة الصحيحة",
    "اكتب الناتج في الفراغ المخصص",
    "قارن بين العددين ثم حدد العدد الأكبر",
    "لاحظ الشكل التالي واستنتج العلاقة",
    "توقع النتيجة قبل إجراء التجربة",
    "احسب مساحة المستطيل ثم اكتب الوحدة المناسبة",
    "رتب الأعداد تصاعديًا",
    "فسر سبب حدوث الظاهرة",
    "استخرج الفكرة الرئيسية من النص",
    "تحقق من صحة الإجابة باستخدام العملية العكسية",

    # 2. Past tense vs imperative
    "كتب الطالب الإجابة في الدفتر",
    "اكتب الإجابة في الدفتر",
    "درس المعلم القاعدة الجديدة",
    "ادرس القاعدة الجديدة جيدًا",
    "فهم الطالب المسألة",
    "افهم المسألة قبل الحل",
    "حسب المعلم الناتج",
    "احسب الناتج باستخدام الطريقة المناسبة",
    "علم المعلم الطلاب طريقة الحل",
    "علم الطلاب طريقة الحل",

    # 3. Grammatical case endings
    "قرأ الطالب الدرس الجديد",
    "شرح المعلم الدرس للطلاب",
    "شاهد الطالب التجربة العلمية",
    "أعطى المعلم الطالب كتابًا جديدًا",
    "إن العدد الأكبر هو العدد الصحيح",
    "كان الناتج مساويًا للصفر",
    "أصبحت المسألة سهلة الحل",
    "لن يكون الناتج سالبًا",
    "يجب أن يكون الجواب صحيحًا",
    "وجد الطالب حل المسألة",

    # 4. Idafa (construct phrases)
    "مساحة المربع تساوي طول الضلع مضروبًا في نفسه",
    "مجموع زوايا المثلث يساوي مئة وثمانين درجة",
    "ناتج عملية الضرب هو حاصل ضرب العددين",
    "قيمة المتغير تعتمد على قيمة المعطيات",
    "محيط الدائرة يساوي حاصل ضرب القطر في باي",
    "إشارة العدد تحدد نوع القيمة",
    "زاوية المثلث قائمة في هذه الحالة",
    "طول ضلع المربع يساوي الجذر التربيعي للمساحة",

    # 5. Questions and educational explanations
    "ما الفرق بين العدد الأول والعدد الثاني؟",
    "لماذا تكون إشارة الناتج سالبة؟",
    "كيف يمكن حساب مساحة الشكل التالي؟",
    "أي الأعداد التالية أكبر من العدد خمسة؟",
    "ماذا يحدث إذا زادت قيمة المتغير؟",
    "هل العبارة التالية صحيحة أم خاطئة؟",
    "ما العلاقة بين السرعة والزمن والمسافة؟",
    "كم يبلغ مجموع الزوايا الداخلية للمثلث؟",

    # 6. Numbers, punctuation, and mixed content
    "احسب ٥ + ٣ ثم اكتب الناتج",
    "إذا كان س = ٥، فأوجد قيمة ٢س + ٣",
    "قارن بين ١٢ و ٢١ باستخدام إشارة المقارنة",
    "المسافة = السرعة × الزمن",
    "اختر الإجابة الصحيحة: أ، ب، ج، أم د؟",
    "إذا كان طول المستطيل ٨ سم وعرضه ٤ سم، فما مساحته؟",
    "أوجد قيمة س في المعادلة ٢س + ٤ = ١٠",

    # 7. Original test
    "بناء على ذلك، توقع إشارة المقارنة في السؤال ٢٠",
]


def main():
    device = torch.device("cpu")

    print("Loading Tashkeel-v3...")
    load_start = time.perf_counter()

    tokenizer = AutoTokenizer.from_pretrained(
        MODEL_ID,
        trust_remote_code=True,
        clean_up_tokenization_spaces=False,
    )

    model = AutoModel.from_pretrained(
        MODEL_ID,
        trust_remote_code=True,
    )

    model.to(device).eval()

    load_time = time.perf_counter() - load_start
    print(f"Model loaded in {load_time:.2f} seconds")
    print(f"Device: {device}")
    print(f"Test cases: {len(TEST_CASES)}")
    print("-" * 100)

    # Warm-up
    model.diacritize(
        "هذا اختبار لتجهيز النموذج",
        tokenizer=tokenizer,
        device=device,
    )

    total_time = 0.0

    for index, text in enumerate(TEST_CASES, start=1):
        start = time.perf_counter()

        with torch.inference_mode():
            result = model.diacritize(
                text,
                tokenizer=tokenizer,
                device=device,
            )

        elapsed = time.perf_counter() - start
        total_time += elapsed

        print(f"\n[{index}/{len(TEST_CASES)}]")
        print(f"Input : {text}")
        print(f"Output: {result}")
        print(f"Time  : {elapsed * 1000:.2f} ms")

    print("\n" + "=" * 100)
    print(f"Total inference time: {total_time:.2f} seconds")
    print(f"Average per sentence: {total_time / len(TEST_CASES) * 1000:.2f} ms")
    print(f"Model loading time  : {load_time:.2f} seconds")
    print("=" * 100)


if __name__ == "__main__":
    main()
