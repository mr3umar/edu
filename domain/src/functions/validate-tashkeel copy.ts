export interface DiacritizationCandidate {
        dest: string;
        models: string[];
      }
      
      export interface DiacritizationPatch {
        fromOffset: number;
        toOffset: number;
        source: string;
        candidates: DiacritizationCandidate[];
      }

type ModelResult = {
  text?: string;
  error?: string;
};

type TashkeelApiResponse = {
  results: {
    catt?: {
      encoder_decoder?: ModelResult;
      encoder_only?: ModelResult;
    };
    tashkeel3?: ModelResult;
    mishkal?: ModelResult;
  };
};

type TashkeelPatch = {
  fromOffset: number;
  toOffset: number;
  source: string;
  dest: string;
};

type AddTashkeel = (text: string) => Promise<TashkeelApiResponse>;

const WORD = /[\p{Script=Arabic}\p{N}][\p{Script=Arabic}\p{M}\p{N}]*/gu;

// Final short vowels and tanween. Preserve shadda and sukoon.
const FINAL_VOWELS = /[\u064B-\u0650]+$/u;

function removeFinalVowel(word: string): string {
  return word.normalize("NFC").replace(FINAL_VOWELS, "");
}

function removeAllTashkeel(word: string): string {
  return word.normalize("NFC")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/gu, "")
    .replace(/\u0640/gu, "");
}

function isNumber(word: string): boolean {
  return /^[\d\u0660-\u0669\u06F0-\u06F9]+$/u.test(word);
}

// function tokenize(text: string) {
//   return Array.from(text.matchAll(WORD), match => ({
//     word: match[0],
//     fromOffset: match.index!,
//     toOffset: match.index! + match[0].length,
//   }));
// }

/**
 * Align model words to source words using their undiacritized spelling.
 * LCS allows unmatched words to be skipped without shifting all later words.
 */
function alignWords(
  sourceWords: ReturnType<typeof tokenize>,
  modelWords: ReturnType<typeof tokenize>,
): Map<number, number> {
  const n = sourceWords.length;
  const m = modelWords.length;

  const sourceKeys = sourceWords.map(w => removeAllTashkeel(w.word));
  const modelKeys = modelWords.map(w => removeAllTashkeel(w.word));

  const dp = Array.from({ length: n + 1 }, () =>
    new Uint32Array(m + 1),
  );

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = sourceKeys[i] === modelKeys[j]
        ? dp[i + 1][j + 1] + 1
        : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const aligned = new Map<number, number>();
  let i = 0;
  let j = 0;

  while (i < n && j < m) {
    if (sourceKeys[i] === modelKeys[j]) {
      aligned.set(i, j);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }

  return aligned;
}

function getModelOutputs(response: TashkeelApiResponse): string[] {
  const results = response.results;

  const outputs = [
    results.catt?.encoder_decoder,
    results.catt?.encoder_only,
    results.tashkeel3,
    results.mishkal,
  ];

  return outputs
    .filter((result): result is ModelResult =>
      !!result?.text && !result.error,
    )
    .map(result => result.text!);
}

export async function findTashkeelPatches(
  text: string,
  addTashkeel: AddTashkeel,
): Promise<TashkeelPatch[]> {
  // Always send the complete original text to the models.
  const response = await addTashkeel(removeAllTashkeel(text));
  const modelOutputs = getModelOutputs(response);

  // Do not rely on a single model's prediction.
  if (modelOutputs.length < 2) return [];

  const sourceWords = tokenize(text);
  const modelWords = modelOutputs.map(tokenize);
  const alignments = modelWords.map(words =>
    alignWords(sourceWords, words),
  );

  const patches: TashkeelPatch[] = [];

  for (let i = 0; i < sourceWords.length; i++) {
    const source = sourceWords[i];

    // Exclude digit-only tokens from validation, but retain them for alignment.
    if (isNumber(source.word)) continue;

    const sourceWithoutFinalVowel = removeFinalVowel(source.word);
    const sourceSpelling = removeAllTashkeel(source.word);

    const candidates: string[] = [];
    let alignedInEveryModel = true;

    for (let modelIndex = 0; modelIndex < modelWords.length; modelIndex++) {
      const modelWordIndex = alignments[modelIndex].get(i);

      // If any model cannot confidently align this word, skip it.
      if (modelWordIndex === undefined) {
        alignedInEveryModel = false;
        break;
      }

      const candidate = modelWords[modelIndex][modelWordIndex].word;

      // Never change the underlying spelling.
      if (removeAllTashkeel(candidate) !== sourceSpelling) {
        alignedInEveryModel = false;
        break;
      }

      candidates.push(removeFinalVowel(candidate));
    }

    if (!alignedInEveryModel || candidates.length !== modelOutputs.length) {
      continue;
    }

    // Require unanimous agreement after removing final grammatical vowels.
    if (!candidates.every(candidate => candidate === candidates[0])) {
      continue;
    }

    const dest = candidates[0];

    if (dest !== sourceWithoutFinalVowel) {
      patches.push({
        fromOffset: source.fromOffset,
        toOffset: source.toOffset,
        source: source.word,
        dest,
      });
    }
  }

  return patches;
}

      export function applyTashkeelPatches(
        text: string,
        patches: TashkeelPatch[],
      ): string {
        return [...patches]
          .sort((a, b) => b.fromOffset - a.fromOffset)
          .reduce(
            (result, patch) =>
              result.slice(0, patch.fromOffset) +
              patch.dest +
              result.slice(patch.toOffset),
            text,
          );
      }

      type Token = {
        word: string;
        fromOffset: number;
        toOffset: number;
      };
      
      export interface DiacritizationCandidate {
        dest: string;
        models: string[];
      }
      
      export interface DiacritizationPatch {
        fromOffset: number;
        toOffset: number;
        source: string;
        candidates: DiacritizationCandidate[];
      }
      
      
      function tokenize(text: string): Token[] {
        const tokens: Token[] = [];
        const regex = /\S+/gu;
      
        for (const match of text.matchAll(regex)) {
          const word = match[0];
          const fromOffset = match.index!;
      
          tokens.push({
            word,
            fromOffset,
            toOffset: fromOffset + word.length,
          });
        }
      
        return tokens;
      }
      
      // Align tokens using their undiacritized forms.
      function alignTokens(
        source: Token[],
        target: Token[],
      ): [number, number][] {
        const a = source.map(t => removeAllTashkeel(t.word));
        const b = target.map(t => removeAllTashkeel(t.word));
      
        const dp = Array.from(
          { length: a.length + 1 },
          () => new Uint32Array(b.length + 1),
        );
      
        for (let i = a.length - 1; i >= 0; i--) {
          for (let j = b.length - 1; j >= 0; j--) {
            dp[i][j] = a[i] === b[j]
              ? dp[i + 1][j + 1] + 1
              : Math.max(dp[i + 1][j], dp[i][j + 1]);
          }
        }
      
        const alignment: [number, number][] = [];
      
        let i = 0;
        let j = 0;
      
        while (i < a.length && j < b.length) {
          if (a[i] === b[j]) {
            alignment.push([i, j]);
            i++;
            j++;
          } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            i++;
          } else {
            j++;
          }
        }
      
        return alignment;
      }
