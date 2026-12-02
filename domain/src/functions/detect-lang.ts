import { franc } from 'franc';
import { iso6393 } from 'iso-639-3';
import { Lang } from '../types.js';


const languageMap = new Map(
        iso6393
          .filter(lang => lang.iso6391)
          .map(lang => [lang.iso6393, lang.iso6391!])
      );

      
export function detectLanguage(text: string): Lang | undefined {
        
  const clean = text
  .replace(/<[^>]*>/g, ' ')
  .replace(/&(?:lt|gt|amp|quot|apos|nbsp);/g, ' ')
  .replace(/[0-9٠-٩۰-۹²³⁰¹⁴⁵⁶⁷⁸⁹\s.,!?<>=+\-*/()[\]{}]/g, '');

        if (clean.length < 10) return undefined;

        // - If you only need to support a specific set of languages, you can restrict detection to those languages using franc(text, { only: [...] }).
  const code = franc(clean);

  const iso6393Code = code === 'und' ? undefined : languageMap.get(code) as Lang;

//   returns ISO 639-3 language codes and may return 'und' when it cannot confidently identify the language. It also generally needs enough text to work reliably.
//   if (code === 'und') return undefined;

  return iso6393Code;
}