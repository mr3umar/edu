import { useAppScheme, useSailorTheme } from '../../lib/theme';
import { type TextProps } from 'react-native';
import { Text } from '../ui/text';
import type { SpeechProgress } from '@edu-ai/core/lib/captionTiming';
import { useCaptionWord } from '@edu-ai/core/hooks/useCaptionWord';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { textDirStyle } from '../../lib/textDir';

// A line with the word being said marked as it's said (the web's
// CaptionWords): the word from how far the line's audio has got
// (`getProgress`, the player's; captionTiming estimates it from the words'
// weights, learning the voice's pace from lines heard whole). Words said
// already in full, the rest faint, the current one on the accent's tint.

export function CaptionWords({ text, getProgress, className = '', ...props }: TextProps & { text: string; getProgress: () => SpeechProgress | undefined; className?: string }) {
  // The word being said (core's, the web's: only forward, unless the audio went back).
  const { tokens, active } = useCaptionWord(text, getProgress);
  // The kids' theme (docs/kids-theme.md, The panel): the word said in the sun's gold, the moon's silver by night.
  const sailor = useSailorTheme(), dark = useAppScheme() === 'dark';
  const said = sailor ? (dark ? 'rgba(201, 211, 234, 0.28)' : 'rgba(255, 201, 61, 0.38)') : undefined;

  return (
    <Text {...props} className={className} style={textDirStyle(textDirection(text))}>
      {tokens.map((token, i) => (
        <Text key={i} className={i === active ? (said ? 'rounded-sm text-text' : 'rounded-sm bg-accent-tint text-text') : active >= 0 && i > active ? 'text-text-muted' : 'text-text'} style={i === active && said ? { backgroundColor: said } : undefined}>
          {token.text}
        </Text>
      ))}
    </Text>
  );
}
