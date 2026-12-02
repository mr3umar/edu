import { nightColors } from '@edu-ai/core/lib/sailorNight';
import { PRACTICE_ART_CARDS, PRACTICE_ART_QUIZ, PRACTICE_ART_VIEWBOX } from '@edu-ai/core/lib/sailorPracticeArt';
import { useScheme } from '../h/useScheme';

// The kids' theme «البحّار»'s pictures on home's cards to start practice
// (docs/kids-theme.md; the canvas's practice option 5): fanned flashcards
// (the question in front, a checked one behind) and a question bubble over
// three answer chips, one chosen and right. By night, the night's colours. The drawings are core's.
export function PracticeArt({ kind }: { kind: 'flashcards' | 'quiz' }) {
  const dark = useScheme() === 'dark';
  const art = kind === 'quiz' ? PRACTICE_ART_QUIZ : PRACTICE_ART_CARDS;
  return (
    <svg aria-hidden width="100%" height="100%" viewBox={PRACTICE_ART_VIEWBOX[kind]} style={{ display: 'block' }}
      dangerouslySetInnerHTML={{ __html: dark ? nightColors(art, 0.3) : art }} />
  );
}
