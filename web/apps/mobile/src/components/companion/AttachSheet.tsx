import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import { getAppLang } from '../../lib/appLanguage';
import { useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { SailorIcon } from '../sailor/SailorIcon';
import type { SailorIconName } from '@edu-ai/core/lib/sailorIcons';
import { Button } from '../ui/button';
import { BottomSheet } from '../ui/bottom-sheet';
import { COMPANION_COPY } from './copy';
import { CameraIcon, CardsIcon, ImageIcon, QuestionIcon } from './icons';
import type { PracticeKind } from '@edu-ai/core/api/practice';
import { useRowPress } from '../ui/row-press';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';

// Sending an image (the field's «+»), as look H's sheets (design-system.md,
// Overlays): over a scrim, a sheet rising from the bottom (320ms, the enter
// ease) with its grabber, the two ways as rows (the web's attach menu:
// Take photo, Image), each its icon on a tile and a line saying what it
// does, then Cancel. In the reader (`onPractice`), after them Flashcards and
// Quiz on what's open (the web's + menu: the practice wizard, its type
// picked). Leaving (a choice, Cancel, the scrim, back), it goes down first,
// shorter.
export function AttachSheet({ onPick, onPractice, onClose }: { onPick: (source: 'camera' | 'library') => void; onPractice?: (kind: PracticeKind) => void; onClose: () => void }) {
  const lang = getAppLang();
  const t = COMPANION_COPY[lang];
  const pw = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  // The shared small sheet (its rise, the scrim, Back, a swipe down to close).
  return (
    <BottomSheet title={onPractice ? t.add : t.attach} onClose={onClose}>
      {leave => (
        <>
          <Row icon={<CameraIcon color={colors.text} />} sailorIcon="camera" tint="sea" title={t.takePhoto} line={t.takePhotoLine} onPress={() => leave(() => onPick('camera'))} />
          <Row icon={<ImageIcon color={colors.text} />} sailorIcon="photo" tint="sand" title={t.choosePhoto} line={t.choosePhotoLine} onPress={() => leave(() => onPick('library'))} />
          {onPractice && (
            <>
              <View className="mx-1 my-1 h-px bg-border" />
              {(['flashcards', 'quiz'] as const).map(kind => (
                <Row
                  key={kind}
                  icon={kind === 'flashcards' ? <CardsIcon color={colors.text} /> : <QuestionIcon color={colors.text} />}
                  sailorIcon={kind === 'flashcards' ? 'cards' : 'quiz'}
                  tint={kind === 'flashcards' ? 'sand' : 'sea'}
                  title={pw.kinds[kind].name}
                  line={pw.kinds[kind].line}
                  onPress={() => leave(() => onPractice(kind))}
                />
              ))}
            </>
          )}
          <Button variant="tonal" onPress={() => leave()} className="mt-3">
            {t.cancel}
          </Button>
        </>
      )}
    </BottomSheet>
  );
}

// (the kids' theme: its own icon, core's sailorIcons, on the sea's tint or sand, as its practice start cards: the web's)
function Row({ icon, sailorIcon, tint, title, line, onPress }: { icon: React.ReactNode; sailorIcon: SailorIconName; tint: 'sea' | 'sand'; title: string; line: string; onPress: () => void }) {
  const sailor = useSailorTheme(), pairs = useSailorColors().pairs;
  // (a row's press, the platform's standard: components/ui/row-press)
  const press = useRowPress();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} android_ripple={press.android_ripple} style={press.style} className={`-mx-4 min-h-16 flex-row items-center gap-3.5 px-5 py-2 ${press.className}`}>
      {sailor ? (
        <View className="size-12 items-center justify-center rounded-[16px]" style={{ backgroundColor: pairs[tint === 'sea' ? 'sea-tint' : 'sand-tint'] }}><SailorIcon name={sailorIcon} size={34} /></View>
      ) : (
        <View className="size-12 items-center justify-center rounded-md bg-surface-2">{icon}</View>
      )}
      <View className="flex-1">
        <Text className="font-body-medium text-[15px] text-text">{title}</Text>
        <Text className="font-body text-[13px] text-text-muted">{line}</Text>
      </View>
    </Pressable>
  );
}
