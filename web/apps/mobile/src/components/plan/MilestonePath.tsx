import { useState } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_DEMO, demoDate, planDemoTotals, stopKind, tasksDone } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import { CalendarIcon, CheckIcon, ChevronDownIcon, FlagIcon } from '../companion/icons';
import { GemIcon } from '../learning/GemIcon';
import { BottomSheet } from '../ui/bottom-sheet';
import { Text } from '../ui/text';
import { useThemeColors, useSailorColors } from '../../lib/theme';
import { StopDetails } from './StopDetails';

// The standard look's plan page on the phone (docs/plan-trail.md; the web's MilestonePath; the canvas's "Plan page ·
// A · Milestone path, sheet version"): the header (PathHeader), «المحطات» in any order with the tasks done and what's
// learned, then the stops down a path (done, current, ahead, the finish line), each a card opening its details in a
// small-sheet (StopDetails). Core's sample plan (lib/planDemo) until the backend sends stops' tasks.
export function MilestonePath({ lang }: { lang: AppLang }) {
  const t = PLAN_PATH_WORDS[lang];
  const colors = useThemeColors();
  const stops = PLAN_DEMO.stops;
  const totals = planDemoTotals(stops);
  const [opened, setOpened] = useState<number>();
  return (
    <View className="gap-3 px-3.5">
      <PathHeader lang={lang} />
      <View className="flex-row items-start justify-between gap-3 px-0.5 pt-5">
        <View className="gap-1">
          <Text accessibilityRole="header" className="font-title text-[19px] text-text">{t.stops}</Text>
          <Text className="font-body text-[13px] text-text-faint">{t.anyOrder}</Text>
        </View>
        <View className="items-start gap-1">
          <View className="flex-row items-center gap-1.5"><CheckIcon color={colors.done} size={16} /><Text className="font-body text-[13px] text-text-muted">{t.tasksOf(totals.tasksDone, totals.tasks)}</Text></View>
          <View className="flex-row items-center gap-1.5"><GemIcon size={16} /><Text className="font-body text-[13px] text-text-muted">{t.itemsOf(totals.learned, totals.items)}</Text></View>
        </View>
      </View>
      <View className="gap-3 pt-1">
        {stops.map((stop, i) => {
          const kind = stopKind(stops, i);
          const sub = kind === 'done' ? `${t.doneOn(demoDate(-(stop.doneDaysAgo ?? 0), lang))} · ${t.tasksOf(tasksDone(stop), stop.tasks.length)}`
            : kind === 'current' ? `${t.next} · ${t.tasksOf(tasksDone(stop), stop.tasks.length)}`
            : `${t.tasksOf(tasksDone(stop), stop.tasks.length)} · ${t.itemsOf(stop.learned, stop.items)}`;
          return (
            <View key={i} className="flex-row items-start gap-3">
              <View className="absolute w-0.5 rounded-full" style={{ start: 15, top: 34, bottom: -12, backgroundColor: kind === 'done' ? colors.done : colors['surface-3'] }} />
              <Node kind={kind} />
              <Pressable accessibilityRole="button" onPress={() => setOpened(i)} className="flex-1 flex-row items-center gap-2 rounded-[24px] bg-surface px-4 py-3.5 active:scale-[0.99]">
                <View className="flex-1 gap-0.5">
                  <Text className={`font-title text-text ${kind === 'current' ? 'text-[19px]' : 'text-[15.5px]'}`}>{stop.name[lang]}</Text>
                  <Text className="font-body text-[12.5px]" style={{ color: kind === 'done' ? colors['done-ink'] : kind === 'current' ? colors['live-ink'] : colors['text-muted'], fontVariant: ['tabular-nums'] }}>{sub}</Text>
                </View>
                <View style={{ transform: [{ rotate: I18nManager.isRTL ? '90deg' : '-90deg' }] }}><ChevronDownIcon color={colors['text-faint']} size={18} /></View>
              </Pressable>
            </View>
          );
        })}
        <View className="flex-row items-start gap-3">
          <View className="size-8 items-center justify-center rounded-full bg-text"><FlagIcon color={colors.surface} size={16} /></View>
          <View className="gap-0.5 pt-1">
            <Text className="font-body-semibold text-[15px] text-text">{t.finish}</Text>
            <Text className="font-body text-[12.5px] text-text-muted">{t.finishWhen(demoDate(PLAN_DEMO.dueInDays, lang), PLAN_DEMO.dueInDays)}</Text>
          </View>
        </View>
      </View>
      {opened !== undefined && (
        <BottomSheet title={stops[opened].name[lang]} onClose={() => setOpened(undefined)}>
          {() => <StopDetails stops={stops} index={opened} lang={lang} sailor={false} />}
        </BottomSheet>
      )}
    </View>
  );
}

function Node({ kind }: { kind: 'done' | 'current' | 'ahead' }) {
  const colors = useThemeColors();
  if (kind === 'done') return <View className="size-8 items-center justify-center rounded-full bg-done"><CheckIcon color="#FFFFFF" size={18} /></View>;
  if (kind === 'current') return <View className="size-8 items-center justify-center rounded-full bg-surface" style={{ borderWidth: 3, borderColor: colors.live }}><View className="size-3 rounded-full bg-live" /></View>;
  return <View className="size-8 rounded-full bg-surface" style={{ borderWidth: 2, borderColor: colors['border-strong'] }} />;
}

// The plan's name, its subject and status, the date line and its pace (no Continue / Read buttons and no sample-data
// line: the user, 2026-11-29, every look; the web's). Shared with «البحّار ٢»'s page (`sailor`: its sea colours, and
// compact: Sailor's 20 title, the date and the pace on one line, tighter gaps).
export function PathHeader({ lang, sailor = false }: { lang: AppLang; sailor?: boolean }) {
  const t = PLAN_PATH_WORDS[lang];
  const colors = useThemeColors();
  const pairs = useSailorColors().pairs;
  const totals = planDemoTotals();
  const paceInk = sailor ? pairs['sea-ink'] : colors['live-ink'];
  const date = (
    <View className="flex-row items-center gap-1.5">
      <CalendarIcon color={colors['text-muted']} size={15} />
      <Text className="shrink font-body text-[13.5px] text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{t.endsLine(demoDate(PLAN_DEMO.dueInDays, lang), PLAN_DEMO.dueInDays, totals.stopsDone, totals.stops)}</Text>
    </View>
  );
  const pace = (
    <View className="flex-row items-center gap-1.5">
      <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={paceInk} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M3 17l6-6 4 4 8-8" /><Path d="M15 7h6v6" /></Svg>
      <Text className="font-body-medium text-[13.5px]" style={{ color: paceInk }}>{t.ahead(PLAN_DEMO.aheadDays)}</Text>
    </View>
  );
  return (
    <View className={`px-0.5 ${sailor ? 'gap-1' : 'gap-2'}`}>
      <View className="flex-row gap-1.5">
        <View className="rounded-full px-2.5 py-0.5" style={{ backgroundColor: sailor ? pairs['sea-tint'] : colors['accent-tint'] }}>
          <Text className="font-body-medium text-[13px]" style={{ color: sailor ? pairs['sea-ink'] : colors.accent }}>{PLAN_DEMO.subject[lang]}</Text>
        </View>
        <View className="rounded-full bg-live-tint px-2.5 py-0.5"><Text className="font-body-medium text-[13px] text-live-ink">{lang === 'ar' ? 'في الموعد' : 'On track'}</Text></View>
      </View>
      <Text accessibilityRole="header" className={`font-title text-text ${sailor ? 'text-[20px] leading-tight' : 'text-[26px] leading-snug'}`}>{PLAN_DEMO.title[lang]}</Text>
      {sailor ? <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">{date}{pace}</View> : <>{date}{pace}</>}
    </View>
  );
}
