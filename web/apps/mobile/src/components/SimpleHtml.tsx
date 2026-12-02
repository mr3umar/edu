import type { ReactNode } from 'react';
import { type StyleProp, type TextStyle } from 'react-native';
import { Text } from './ui/text';
import type { SimpleRun } from '@edu-ai/core/lib/simpleHtml';

// HTML that's only text markup (core's simpleHtmlRuns), drawn as text, not
// in a web view: one Text in the given look, each run with its kept style
// (core's keptStyle: bold as semibold, italic, a colour, a highlight,
// underline, strike; nothing that changes the layout). No flicker: nothing
// swaps in once loaded.
export function SimpleHtml({ runs, className, style }: { runs: SimpleRun[]; className?: string; style?: StyleProp<TextStyle> }) {
  const parts: ReactNode[] = runs.map((run, i) => {
    const { text, bold, italic, underline, strike, color, background } = run;
    if (!bold && !italic && !underline && !strike && !color && !background) return text;
    const lines = [underline && 'underline', strike && 'line-through'].filter(Boolean).join(' ') as TextStyle['textDecorationLine'];
    return (
      <Text
        key={i}
        className={bold ? 'font-body-semibold' : undefined}
        style={{
          fontStyle: italic ? 'italic' : undefined,
          textDecorationLine: lines || undefined,
          color,
          backgroundColor: background,
        }}
      >
        {text}
      </Text>
    );
  });
  return (
    <Text className={className} style={style}>
      {parts}
    </Text>
  );
}

// The runs' plain text (for its direction).
export const runsText = (runs: SimpleRun[]) => runs.map(run => run.text).join('');
