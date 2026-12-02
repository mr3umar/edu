import { SvgXml } from 'react-native-svg';
import { PRACTICE_ART_CARDS, PRACTICE_ART_QUIZ, PRACTICE_ART_VIEWBOX } from '@edu-ai/core/lib/sailorPracticeArt';
import { nightColors } from '@edu-ai/core/lib/sailorNight';
import { useAppScheme } from '../../lib/theme';

// The kids' theme «البحّار»'s pictures on home's cards to start practice (core's lib/sailorPracticeArt; the web's
// components/sailor/PracticeArt): fanned flashcards, or a question over answer chips. By night, the night's colours.
export function PracticeArt({ kind, height }: { kind: 'flashcards' | 'quiz'; height: number }) {
  const dark = useAppScheme() === 'dark';
  const art = kind === 'quiz' ? PRACTICE_ART_QUIZ : PRACTICE_ART_CARDS;
  return <SvgXml xml={`<svg viewBox="${PRACTICE_ART_VIEWBOX[kind]}">${dark ? nightColors(art, 0.3) : art}</svg>`} width="100%" height={height} />;
}
