import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import type { LearningTarget, TargetStatus } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_WORDS, planOutlook, planWhen } from '@edu-ai/core/lib/planWords';
import { pageLabel } from '@edu-ai/core/lib/targetLabels';
import { useThemeColors, type ThemeColors } from '../../lib/theme';
import { openPlan } from '../../lib/openedPlan';
import { CheckIcon } from '../companion/icons';
import { Button } from '../ui/button';

// Look H's status colours: on track and ahead teal, behind orange, done
// violet, overdue red. A chip is tint and ink; the ring the stroke, a bar
// the fill (whole class names: they're compiled ahead).
export const PLAN_TONE: Record<TargetStatus, { chip: string; ink: string; bar: string; stroke: keyof ThemeColors }> = {
  ahead: { chip: 'bg-live-tint', ink: 'text-live-ink', bar: 'bg-live', stroke: 'live' },
  onTrack: { chip: 'bg-live-tint', ink: 'text-live-ink', bar: 'bg-live', stroke: 'live' },
  behind: { chip: 'bg-warning-tint', ink: 'text-warning-ink', bar: 'bg-warning', stroke: 'warning' },
  overdue: { chip: 'bg-danger-tint', ink: 'text-danger-ink', bar: 'bg-danger', stroke: 'danger' },
  done: { chip: 'bg-done-tint', ink: 'text-done-ink', bar: 'bg-done', stroke: 'done' },
};

// A plan's ring (HomeV2: 84 with an 8 stroke on the lead card, 44 with 4 on
// a tile), its track the faint surface, filling clockwise from the top.
export function PlanRing({ percent, size, width, stroke }: { percent: number; size: number; width: number; stroke: string }) {
  const colors = useThemeColors();
  const r = (size - width) / 2;
  const length = 2 * Math.PI * r;
  const value = Math.min(Math.max(percent, 0), 100);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors['surface-3']} strokeWidth={width} />
      {value > 0 && (
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth={width}
          strokeLinecap="round"
          strokeDasharray={`${length}`}
          strokeDashoffset={length * (1 - value / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </Svg>
  );
}

// The line under its title: what's learned, when it's due, its pages
// (HomeV2: «14 من 46 · بقي 5 أيام · الصفحات 10–40»).
function planLine(target: LearningTarget, lang: AppLang) {
  const t = PLAN_WORDS[lang];
  const { learned, total } = planOutlook(target);
  const from = pageLabel(target.book, target.fromPageIndex);
  const to = pageLabel(target.book, target.toPageIndex);
  return [total > 0 ? t.itemsOf(learned, total) : undefined, planWhen(target, lang), from ? t.pages(from, to || from) : undefined]
    .filter(Boolean)
    .join(' · ');
}

// The first plan on home (HomeV2's): its ring with the percentage in it,
// the book's title and status, the line, and Continue reading (the book at
// the plan's first page). A tap opens its sheet.
// Memoised (home re-rendered every section with any change, a book list
// refresh every 4s while one processes included).
export const PlanCard = memo(function PlanCard({ target, lang }: { target: LearningTarget; lang: AppLang }) {
  const t = PLAN_WORDS[lang];
  const colors = useThemeColors();
  const { status, percent, canContinue } = planOutlook(target);
  const tone = status ? PLAN_TONE[status] : undefined;
  const title = target.book?.title ?? '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.open(title)}
      onPress={() => openPlan(target.uid)}
      className="flex-row items-center gap-4 rounded-2xl bg-surface p-4.5 active:scale-[0.99]"
    >
      <View className="size-21 items-center justify-center">
        <PlanRing percent={percent} size={84} width={8} stroke={colors[tone?.stroke ?? 'live']} />
        <Text className="absolute font-title text-xl text-text" style={{ fontVariant: ['tabular-nums'] }}>
          {percent}%
        </Text>
      </View>
      <View className="flex-1 gap-1.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text numberOfLines={2} className="shrink font-body-semibold text-[17px] text-text">
            {title}
          </Text>
          {status && tone && (
            <View className={`rounded-full px-2.5 py-0.5 ${tone.chip}`}>
              <Text className={`font-body-medium text-xs ${tone.ink}`}>{t.status[status]}</Text>
            </View>
          )}
        </View>
        <Text className="font-body text-xs leading-5 text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>
          {planLine(target, lang)}
        </Text>
        {canContinue && (
          <Button
            className="mt-1 h-10 self-start rounded-[13px] px-4"
            onPress={() => router.push({ pathname: '/book/[uid]', params: { uid: target.bookUid!, at: String(target.fromPageIndex) } })}
          >
            {t.continue}
          </Button>
        )}
      </View>
    </Pressable>
  );
});

// Another plan (HomeV2's tiles, two across): its title and ring (done: a
// check on the done tint), the percentage large (done: what was learned),
// and its status with its count. A tap opens its sheet.
export const PlanTile = memo(function PlanTile({ target, lang }: { target: LearningTarget; lang: AppLang }) {
  const t = PLAN_WORDS[lang];
  const colors = useThemeColors();
  const { status, percent, learned, total } = planOutlook(target);
  const tone = status ? PLAN_TONE[status] : undefined;
  const title = target.book?.title ?? '';
  const done = status === 'done';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.open(title)}
      onPress={() => openPlan(target.uid)}
      className="flex-1 gap-3 rounded-xl bg-surface p-4 active:scale-[0.99]"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text numberOfLines={2} className="shrink font-body-semibold text-[15px] text-text">
          {title}
        </Text>
        {done ? (
          <View className="size-11 items-center justify-center rounded-full bg-done-tint">
            <CheckIcon color={colors['done-ink']} size={20} />
          </View>
        ) : (
          <PlanRing percent={percent} size={44} width={4} stroke={colors[tone?.stroke ?? 'live']} />
        )}
      </View>
      <View className="flex-row items-baseline gap-1">
        <Text className="font-title-medium text-[36px] leading-[38px] tracking-tight text-text" style={{ fontVariant: ['tabular-nums'] }}>
          {done ? learned : percent}
        </Text>
        {!done && <Text className="font-body-medium text-[15px] text-text">%</Text>}
      </View>
      <Text className={`font-body-medium text-xs ${tone?.ink ?? 'text-text-muted'}`} style={{ fontVariant: ['tabular-nums'] }}>
        {[status ? t.status[status] : undefined, total > 0 ? t.itemsOf(learned, total) : undefined].filter(Boolean).join(' · ')}
      </Text>
    </Pressable>
  );
});
