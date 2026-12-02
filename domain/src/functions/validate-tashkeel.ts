
export interface DiacritizationCandidate {
        dest: string;
        models: string[];
      }
      
      export interface DiacritizationPatch {
        fromOffset: number;
        toOffset: number;
        source: string;
        normalizedSource: string;
        candidates: DiacritizationCandidate[];
      }
      
      type ModelResult = {
        text?: string;
        error?: string;
      };
      
      type TashkeelApiResponse = {
        results: {
          catt?: ModelResult;
          tashkeel3?: ModelResult;
          mishkal?: ModelResult;
          ichkil?: ModelResult;
          rawi?: ModelResult;
        };
      };
      
      type AddTashkeel = (text: string) => Promise<TashkeelApiResponse>;
      
      type Token = {
        word: string;
        fromOffset: number;
        toOffset: number;
      };
      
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
      
      function tokenize(text: string): Token[] {
        return Array.from(text.matchAll(WORD), match => ({
          word: match[0],
          fromOffset: match.index!,
          toOffset: match.index! + match[0].length,
        }));
      }
      
      /**
       * Align model words to source words using their undiacritized spelling.
       * LCS allows unmatched words to be skipped without shifting later words.
       */
      function alignWords(
        sourceWords: Token[],
        modelWords: Token[],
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
      
      function getModelOutputs(
        response: TashkeelApiResponse,
      ): [string, string][] {
        const results = response.results;
      
        const outputs: [string, ModelResult | undefined][] = [
          ["catt", results.catt],
          ["tashkeel3", results.tashkeel3],
          ["mishkal", results.mishkal],
          ["ichkil", results.ichkil],
          ["rawi", results.rawi],
        ];
      
        return outputs
          .filter(
            (entry): entry is [string, ModelResult] =>
              !!entry[1]?.text && !entry[1].error,
          )
          .map(([name, result]) => [name, result.text!]);
      }
      
      export async function findTashkeelPatches(
        text: string,
        addTashkeel: AddTashkeel,
      ): Promise<DiacritizationPatch[]> {
        // Always send the complete original text without existing tashkeel.
        const response = await addTashkeel(text);
        const modelOutputs = getModelOutputs(response);
      
        // Require at least two successful models.
        if (modelOutputs.length < 2) return [];
      
        const sourceWords = tokenize(text);
      
        const modelWords = modelOutputs.map(([, output]) => tokenize(output));
      
        const alignments = modelWords.map(words =>
          alignWords(sourceWords, words),
        );
      
        const patches: DiacritizationPatch[] = [];
      
        for (let i = 0; i < sourceWords.length; i++) {
          const source = sourceWords[i];
      
          // Exclude numbers from validation, but retain them for alignment.
          if (isNumber(source.word)) continue;
      
          const sourceWithoutFinalVowel = removeFinalVowel(source.word);
          const sourceSpelling = removeAllTashkeel(source.word);
      
          // Group identical predictions and collect their voters.
          const candidateVotes = new Map<string, string[]>();
      
          let alignedInEveryModel = true;
      
          for (let modelIndex = 0; modelIndex < modelWords.length; modelIndex++) {
            const modelWordIndex = alignments[modelIndex].get(i);
      
            // Preserve your original strict alignment requirement.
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
      
            const dest = removeFinalVowel(candidate);
      
            const models = candidateVotes.get(dest) ?? [];
            const modelName = modelOutputs[modelIndex][0];
      
            if (!models.includes(modelName)) {
              models.push(modelName);
            }
      
            candidateVotes.set(dest, models);
          }
      
          if (!alignedInEveryModel) continue;
      
          const candidates: DiacritizationCandidate[] =
            Array.from(candidateVotes.entries()).map(([dest, models]) => ({
              dest,
              models,
            }));
      
          // No useful change if all candidates match the source.
          const hasChange = candidates.some(
            candidate => candidate.dest !== sourceWithoutFinalVowel,
          );
      
          if (!hasChange) continue;
      
          patches.push({
            fromOffset: source.fromOffset,
            toOffset: source.toOffset,
            source: source.word,
            normalizedSource: sourceWithoutFinalVowel,
            candidates,
          });
        }
      
        return patches;
      }
      
      export function applyTashkeelPatches(
        text: string,
        patches: DiacritizationPatch[],
        threshold = 3,
      ): string {
        return [...patches]
          .sort((a, b) => b.fromOffset - a.fromOffset)
          .reduce((result, patch) => {
                const sourceHasVoter = patch.candidates.find(c => c.dest == patch.normalizedSource)
            const candidate = [...patch.candidates]
              .filter(c => c.models.length >= threshold + (sourceHasVoter ? 1 : 0))
              .sort((a, b) => b.models.length - a.models.length)[0];
      
            if (!candidate) return result;
      
            return (
              result.slice(0, patch.fromOffset) +
              candidate.dest +
              result.slice(patch.toOffset)
            );
          }, text);
      }
      