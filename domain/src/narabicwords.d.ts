declare module 'narabicwords' {
        interface ArabicWordsOptions {
          AG?: 'on' | 'off';
          Comma?: 'on' | 'off';
          SplitHund?: 'on' | 'off';
          Miah?: 'on' | 'off';
        }
      
        export const nArabicWords: (
          number: number,
          options?: ArabicWordsOptions
        ) => string;
      }