import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sheetBottom, sheetMaxHeight } from '../lib/sheet';
import { SheetFrame } from '../components/ui/sheet-frame';
import { deleteTarget, useMyBooks, useTargets, type LearningTarget } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { PLAN_WORDS, planOutlook, planWhenLong } from '@edu-ai/core/lib/planWords';
import { formatRate, formatTargetDate, pageLabel } from '@edu-ai/core/lib/targetLabels';
import { CalendarIcon, GaugeIcon, HourglassIcon, PencilIcon, QuestionIcon, TrashIcon } from '../components/companion/icons';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { PLAN_TONE } from '../components/home/PlanCard';
import { Button } from '../components/ui/button';
import { ProgressBar } from '../components/ui/progress-bar';
import { getAppLang } from '../lib/appLanguage';
import { useScreenLayout } from '../lib/layout';
import { useThemeColors } from '../lib/theme';
import { openPlanForm } from '../lib/openedPlan';
import { openPracticeStart } from '../lib/openedPractice';

// A plan opened from home (the web's TargetSheet, docs/learning.md, Set
// plans; what it says and works out is core's planWords): a native sheet,
// as the item's. The book, status and pages; how much is learned, large,
// with a bar; short lines for the days left and due date, its span and the
// pace it needs against the learner's; while it runs, time passed against
// what's learned with a line as the status says; and its actions: Continue
// reading (the book at its first page), Edit (the sheet turns into the plan
// form), Delete (after a confirmation). The plan as the list loaded it (with
// its progress), so no request of its own; it follows the list as it loads
// again.
export default function PlanSheet() {
  const lang = getAppLang();
  const t = PLAN_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const { height: windowHeight } = useWindowDimensions();
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const targets = useTargets();
  const library = useMyBooks();
  const [removing, setRemoving] = useState(false);
  // Its book: the plan's (with its printed page numbers), else the library's copy.
  const target = useMemo((): LearningTarget | undefined => {
    const found = targets.data?.find(item => item.uid === uid);
    if (!found || found.book || !found.bookUid) return found;
    return { ...found, book: library.data?.find(book => book.uid === found.bookUid) };
  }, [targets.data, library.data, uid]);

  // Gone (deleted elsewhere, or opened with nothing to show): close.
  useEffect(() => {
    if (targets.data && !target && router.canGoBack()) router.back();
  }, [targets.data, target]);
  if (!target) return null;

  const book = target.book;
  const title = book?.title ?? '';
  const { status, learned, total, percent, timePercent, canContinue, showsPace } = planOutlook(target);
  const tone = status ? PLAN_TONE[status] : undefined;
  const from = pageLabel(book, target.fromPageIndex);
  const to = pageLabel(book, target.toPageIndex);
  const progress = target.progress;

  const remove = () =>
    Alert.alert(t.removeTitle, t.removeText(title), [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.remove,
        style: 'destructive',
        onPress: async () => {
          setRemoving(true);
          try {
            await deleteTarget(target.uid);
            router.back();
          } catch (err) {
            setRemoving(false);
            Alert.alert(t.removeError, errorMessage(err, lang));
          }
        },
      },
    ]);

  return (
    <SheetFrame>
    <ScrollView className="bg-surface" style={{ maxHeight: sheetMaxHeight(tablet, windowHeight) }} contentContainerClassName="gap-5 px-5 pt-7" contentContainerStyle={{ paddingBottom: sheetBottom(insets.bottom, tablet) }}>
      <View className="gap-2.5">
        <Text accessibilityRole="header" className="font-title text-[22px] leading-8 text-text">
          {title}
        </Text>
        <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1.5">
          {status && tone && (
            <View className={`rounded-full px-2.5 py-1 ${tone.chip}`}>
              <Text className={`font-body-medium text-xs ${tone.ink}`}>{t.status[status]}</Text>
            </View>
          )}
          {!!from && <Text className="font-body text-[13px] text-text-muted">{t.pages(from, to || from)}</Text>}
        </View>
      </View>

      {progress &&
        (total > 0 ? (
          <View className="gap-2">
            <View className="flex-row items-baseline justify-between gap-3">
              <Text className="font-title-medium text-[36px] leading-[40px] tracking-tight text-text" style={{ fontVariant: ['tabular-nums'] }}>
                {percent}%
              </Text>
              <Text className="font-body text-[13px] text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>
                {t.itemsLearned(learned, total)}
              </Text>
            </View>
            <ProgressBar percent={percent} fill={tone?.bar} label={t.itemsLearned(learned, total)} />
          </View>
        ) : (
          <Text className="font-body text-[13px] text-text-muted">{t.noItems}</Text>
        ))}

      <View className="gap-3">
        <InfoLine icon={<HourglassIcon color={colors['text-faint']} />}>{planWhenLong(target, lang)}</InfoLine>
        <InfoLine icon={<CalendarIcon color={colors['text-faint']} />}>
          {t.span(formatTargetDate(target.startAt, lang), formatTargetDate(target.dueAt, lang), t.duration(target.duration.value, target.duration.unit))}
        </InfoLine>
        {showsPace && progress && (
          <InfoLine icon={<GaugeIcon color={colors['text-faint']} />}>
            {t.pace(formatRate(progress.neededPerDay, lang), formatRate(progress.pacePerDay, lang))}
          </InfoLine>
        )}
      </View>

      {/* Time passed against what's learned, while it runs; the line as the
          status (the server's, by pace) says, not by the two bars. */}
      {showsPace && (
        <View className="gap-3 border-t border-border pt-4">
          <Meter label={t.timePassed} percent={timePercent} fill="bg-text-faint" />
          <Meter label={t.learned} percent={percent} fill={tone?.bar ?? 'bg-live'} />
          {status && <Text className="font-body text-[13px] leading-5 text-text-muted">{status === 'behind' ? t.behindNote : t.aheadNote}</Text>}
        </View>
      )}

      <View className="gap-2.5">
        {canContinue && (
          <Button
            onPress={() => {
              router.dismiss();
              router.push({ pathname: '/book/[uid]', params: { uid: target.bookUid!, at: String(target.fromPageIndex) } });
            }}
          >
            {t.continue}
          </Button>
        )}
        {/* Practise the plan's items (the sheet becomes the start sheet). */}
        <Button
          variant="secondary"
          onPress={() => {
            router.back();
            openPracticeStart({ targetUid: target.uid }, title || PRACTICE_WORDS[lang].practice);
          }}
        >
          <View className="flex-row items-center gap-2">
            <QuestionIcon color={colors.text} size={16} />
            <Text className="font-body-medium text-[15px] text-text">{PRACTICE_WORDS[lang].practice}</Text>
          </View>
        </Button>
        <View className="flex-row gap-2.5">
          <Button
            variant="secondary"
            className="flex-1"
            disabled={!book?.pages?.length}
            onPress={() => {
              // The sheet becomes the form (not one over the other).
              router.back();
              openPlanForm(target.uid);
            }}
          >
            <View className="flex-row items-center gap-2">
              <PencilIcon color={colors.text} size={16} />
              <Text className="font-body-medium text-[15px] text-text">{t.edit}</Text>
            </View>
          </Button>
          <Button variant="tonal" className="flex-1" loading={removing} onPress={remove}>
            <View className="flex-row items-center gap-2">
              <TrashIcon color={colors['danger-ink']} size={16} />
              <Text className="font-body-medium text-[15px] text-danger-ink">{t.remove}</Text>
            </View>
          </Button>
        </View>
      </View>
    </ScrollView>
    </SheetFrame>
  );
}

function InfoLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <View className="flex-row items-center gap-2.5">
      {icon}
      <Text className="flex-1 font-body text-[13.5px] text-text" style={{ fontVariant: ['tabular-nums'] }}>
        {children}
      </Text>
    </View>
  );
}

function Meter({ label, percent, fill }: { label: string; percent: number; fill: string }) {
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between">
        <Text className="font-body-semibold text-xs text-text-muted">{label}</Text>
        <Text className="font-body-semibold text-xs text-text" style={{ fontVariant: ['tabular-nums'] }}>
          {percent}%
        </Text>
      </View>
      <ProgressBar percent={percent} fill={fill} />
    </View>
  );
}
