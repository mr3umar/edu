import { Pressable, Text } from 'react-native';
import type { PracticeScope } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { QuestionIcon } from '../companion/icons';
import { openPracticeStart } from '../../lib/openedPractice';
import { useThemeColors } from '../../lib/theme';

// Practise what's in a scope (a subject, a topic): opens the start sheet
// (app/practice-start.tsx). `what` names the scope, for the sheet's title and
// screen readers. `onTint`: on a coloured tile (the subject's), surface-filled.
export function PracticeButton({ scope, what, lang, onTint = false }: { scope: PracticeScope; what: string; lang: AppLang; onTint?: boolean }) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.practiceLabel(what)}
      onPress={() => openPracticeStart(scope, what)}
      hitSlop={4}
      className={`h-10 flex-row items-center gap-1.5 self-start rounded-full px-3.5 active:scale-97 ${onTint ? 'bg-surface' : 'bg-surface-2'}`}
    >
      <QuestionIcon color={colors.text} size={17} />
      <Text className="font-body-semibold text-[14px] text-text">{t.practice}</Text>
    </Pressable>
  );
}
