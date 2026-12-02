import { diacritize, Diacritizer } from "ichkil";
import { removeTashkeel } from "./others.js";

// await diacritize("محمد قرأ الكتاب");      // -> 'مُحَمَّدٌ قَرَأَ الْكِتَابَ'

// const d = await Diacritizer.create();     // downloads + verifies + caches
// await d.diacritize("العلم نور");
// await d.predictLabels("كتاب"); 

export const tashkeelWithIchkil = async (text: string) => {
        const start = Date.now()
        const result = await diacritize(removeTashkeel(text));
        const end = Date.now()

        console.log(`[tashkeelWithIchkil] ${Math.round((end - start) / 1000)}s, ${text} => ${result}`)
        return result
}

// to make the model ready:
// await tashkeelWithIchkil("مرحبا")