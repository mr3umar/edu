import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePracticeStart } from '@edu-ai/core/hooks/usePracticeStart';
import type { PracticeFocus, PracticeKind } from '@edu-ai/core/api/practice';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { CardsIcon, MinusIcon, PlusIcon, QuestionIcon } from '../components/companion/icons';
import { Button } from '../components/ui/button';
import { SheetFrame } from '../components/ui/sheet-frame';
import { getAppLang } from '../lib/appLanguage';
import { useScreenLayout } from '../lib/layout';
import { getOpenedPractice, openPracticeSession } from '../lib/openedPractice';
import { sheetBottom, sheetMaxHeight } from '../lib/sheet';
import { useThemeColors } from '../lib/theme';

const KINDS: PracticeKind[] = ['quiz', 'flashcards'];
const FOCUSES: PracticeFocus[] = ['weak', 'learned', 'all'];

// The start sheet (docs/practice.md, Start practice; the canvas's
// PracticeStart): a quiz or cards, which items, how many; Start makes the
// session (core's usePracticeStart) and its screen takes over from the
// sheet. A failure (nothing to practise, out of energy) shows in the sheet.
export default function PracticeStart() {
  const opened = getOpenedPractice();
  // Opened with nothing to practise (restored after a reload): close.
  useEffect(() => {
    if (!opened && router.canGoBack()) router.back();
  }, [opened]);
  if (!opened) return null;
  return <Sheet scope={opened.scope} what={opened.what} kind={opened.kind} />;
}

function Sheet({ scope, what, kind: initialKind }: { scope: NonNullable<ReturnType<typeof getOpenedPractice>>['scope']; what: string; kind?: PracticeKind }) {
  const lang = getAppLang();
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const { height: windowHeight } = useWindowDimensions();
  const form = usePracticeStart({ scope, lang, initialKind, onStarted: (uid, started) => openPracticeSession(uid, what, started, 'sheet') });

  return (
    <SheetFrame>
      <ScrollView
        className="bg-surface"
        style={{ maxHeight: sheetMaxHeight(tablet, windowHeight) }}
        contentContainerClassName="gap-4.5 px-5 pt-7"
        contentContainerStyle={{ paddingBottom: sheetBottom(insets.bottom, tablet) }}
      >
        <Text accessibilityRole="header" className="font-title text-[22px] leading-8 text-text" style={{ writingDirection: textDirection(what) }}>
          {t.startTitle(what)}
        </Text>

        {/* The kind: two tiles, the chosen one on the accent's tint. */}
        <View accessibilityRole="radiogroup" className="flex-row gap-2.5">
          {KINDS.map(kind => {
            const selected = kind === form.kind;
            const Icon = kind === 'quiz' ? QuestionIcon : CardsIcon;
            return (
              <Pressable
                key={kind}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => form.setKind(kind)}
                className={`flex-1 gap-2.5 rounded-[22px] p-4 active:scale-97 ${selected ? 'bg-accent-tint' : 'bg-surface-2'}`}
              >
                <View className="size-10 items-center justify-center rounded-[14px] bg-surface">
                  <Icon color={selected ? colors.accent : colors.text} size={22} />
                </View>
                <Text className={`font-body-semibold text-[16px] ${selected ? 'text-subject-violet-ink' : 'text-text'}`}>{t.kinds[kind].name}</Text>
                <Text className={`font-body text-[13px] leading-5 ${selected ? 'text-subject-violet-ink' : 'text-text-muted'}`}>{t.kinds[kind].line}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Which items: a segmented control. */}
        <View className="gap-2">
          <Text className="px-1 font-body-semibold text-[13px] text-text-muted">{t.focusLabel}</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel={t.focusLabel} className="h-12 flex-row gap-1 rounded-lg bg-surface-2 p-1">
            {FOCUSES.map(focus => {
              const selected = focus === form.focus;
              return (
                <Pressable
                  key={focus}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => form.setFocus(focus)}
                  className={`flex-1 items-center justify-center rounded-md active:scale-97 ${selected ? 'bg-surface shadow-sm' : ''}`}
                >
                  <Text className={`text-[14px] ${selected ? 'font-title text-text' : 'font-title-medium text-text-muted'}`}>{t.focus[focus]}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* How many: − n +. */}
        <View className="flex-row items-center justify-between">
          <Text className="px-1 font-body-semibold text-[13px] text-text-muted">{t.countLabel[form.kind]}</Text>
          <View className="flex-row items-center gap-1.5">
            <StepButton label={t.fewer} disabled={!form.canFewer} onPress={form.fewer}>
              <MinusIcon color={colors.text} />
            </StepButton>
            <Text accessibilityLiveRegion="polite" className="min-w-10 text-center font-title-medium text-[22px] text-text" style={{ fontVariant: ['tabular-nums'] }}>
              {form.count}
            </Text>
            <StepButton label={t.more} disabled={!form.canMore} onPress={form.more}>
              <PlusIcon color={colors.text} />
            </StepButton>
          </View>
        </View>

        {!!form.error && (
          <Text accessibilityLiveRegion="polite" className="rounded-lg bg-warning-tint p-3.5 font-body text-[14px] leading-6 text-warning-ink">
            {form.error}
          </Text>
        )}

        <Button loading={form.starting} disabled={!form.canStart} onPress={form.start}>
          {form.starting ? t.starting : t.start}
        </Button>
      </ScrollView>
    </SheetFrame>
  );
}

function StepButton({ label, disabled, onPress, children }: { label: string; disabled: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`size-11 items-center justify-center rounded-full bg-surface-2 active:scale-97 ${disabled ? 'opacity-40' : ''}`}
    >
      {children}
    </Pressable>
  );
}
