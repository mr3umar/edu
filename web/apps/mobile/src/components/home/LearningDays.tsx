import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import Animated, { FadeInDown, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useAppStylePicked, useSailor } from '../../lib/appStyle';
import { SAILOR_V2_ARCHIVE } from '../../lib/sailorV2Archive';
import tokens from '@edu-ai/tokens/tokens.json';
import { useAppScheme, useSailorColors } from '../../lib/theme';
import { useSailorShadows } from '../../lib/sailor';
import type { LearningProgress } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { useHomeWords } from '@edu-ai/core/lib/homeWords';
import { WEEK_GOAL, learningDays, useWeekCelebration } from '@edu-ai/core/lib/learningDays';
import { formatDay, weekdayInitial } from '@edu-ai/core/lib/learningNames';
import { motion } from '../../lib/motion';
import { useThemeColors } from '../../lib/theme';
import { CheckIcon } from '../companion/icons';
import { GemIcon } from '../learning/GemIcon';
import { LEARNING_TOTALS_WORDS, useLearningTotals } from '@edu-ai/core/lib/learningTotals';

// Home's learning days (the user's call, 2026-10-31; the web's
// components/h/home/LearningDays): this week's days learned against a light
// goal of 3, no streak. Laid out as the kids' theme's boards in both looks
// (H since 2026-11-25, the web's): the title with one line under it (the
// count, then encouragement until the goal, praise once there), the goal's
// tag beside; a mark a day (today's letter bold (Sailor: not underlined, the user 2026-11-29), the days to come
// faint); this week's learned count at the foot (core's useLearningTotals:
// dummy until the backend's). Reaching the goal celebrates once a week
// (core's useWeekCelebration): the learned days pop one after another, the
// tag and the line rise in (remounted, so it plays when reached while shown).
// H: a white card, flat (no hairline: the H boards), a round mark a day
// (learned the live teal with a check, missed on surface-2, the days to come
// dashed). `onPress`: opens the learning page on this week; `fill`: as tall
// as its row (a tablet's).
export const LearningDays = memo(function LearningDays({ progress, lang, onPress, fill = false }: { progress: LearningProgress; lang: AppLang; onPress?: () => void; fill?: boolean }) {
  const t = useHomeWords(lang);   // (in the learner's gender in Arabic: core's lib/gender)
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const week = learningDays(progress);
  const celebrating = useWeekCelebration(week.weekStart, week.reached) && !reduced;
  const rise = celebrating ? FadeInDown.delay(700).duration(420).easing(motion.enter) : undefined;
  const totals = useLearningTotals(), tw = LEARNING_TOTALS_WORDS[lang];
  let learned = 0;
  const sailor = useSailor();
  if (sailor) return <SailorWeek progress={progress} lang={lang} onPress={onPress} fill={fill} celebrating={celebrating} rise={rise} />;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className={`gap-3.5 rounded-3xl bg-surface p-4 active:scale-[0.99] ${fill ? 'flex-1 justify-center' : ''}`}
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="shrink gap-0.5">
          <Text className="font-title text-[17px] text-text">{t.daysTitle}</Text>
          <Animated.View key={celebrating ? 'line-celebrating' : 'line'} entering={rise}>
            <Text className="font-body text-[13px] text-text-muted">
              {week.count === 0 ? t.noneYet : `${week.count} ${t.dayUnit(week.count)} · `}
              {week.count > 0 && week.reached ? (week.beyond ? t.beyondGoal : t.goalReached) : week.learnedToday ? t.todayKeepGoing(week.left) : t.keepGoing(week.left, WEEK_GOAL)}
            </Text>
          </Animated.View>
        </View>
        {week.reached && (
          <Animated.View key={celebrating ? 'celebrating' : 'shown'} entering={rise} className="flex-row items-center gap-1 rounded-full bg-live-tint px-3 py-1.5">
            <CheckIcon color={colors['live-ink']} size={14} />
            <Text className="font-body-semibold text-[13px] text-live-ink">{t.goalTag}</Text>
          </Animated.View>
        )}
      </View>
      <View className="flex-row justify-between">
        {week.days.map(day => {
          const on = day.state === 'learned';
          const later = day.state === 'later';
          const delay = on ? learned++ * 120 : 0;
          return (
            <View key={day.date} accessible accessibilityLabel={`${formatDay(day.date, lang)}: ${on ? t.activeDay : t.idleDay}`} className="items-center gap-1.5">
              <Animated.View key={celebrating && on ? 'pop' : 'still'} entering={celebrating && on ? ZoomIn.delay(delay).duration(360).easing(motion.enter) : undefined}>
                <Svg width={34} height={34} viewBox="0 0 34 34">
                  {on ? (
                    <>
                      <Circle cx={17} cy={17} r={16} fill={colors.live} />
                      <Path d="M10.5 17.5l4.2 4.2 8-8.4" fill="none" stroke={colors['primary-foreground']} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
                    </>
                  ) : later ? (
                    <Circle cx={17} cy={17} r={15.25} fill="none" stroke={colors['text-faint']} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="3 4" />
                  ) : (
                    <Circle cx={17} cy={17} r={15.25} fill={colors['surface-2']} stroke={colors.border} strokeWidth={1.5} />
                  )}
                </Svg>
              </Animated.View>
              <Text className={`text-[13px] ${day.today ? 'font-body-semibold text-text' : 'font-body text-text-faint'} ${later ? 'opacity-55' : ''}`}
                style={day.today ? { textDecorationLine: 'underline' } : undefined}>
                {weekdayInitial(day.date, lang)}
              </Text>
            </View>
          );
        })}
      </View>
      {!!totals?.learnedThisWeek && (
        <View accessible accessibilityLabel={tw.thisWeekLabel(totals.learnedThisWeek)} className="flex-row items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2.5">
          <Text className="font-title text-[17px] text-text" style={{ fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>+{totals.learnedThisWeek}</Text>
          <GemIcon size={18} />
          <Text className="font-body text-[14px] text-text-muted">{tw.thisWeek(totals.learnedThisWeek)}</Text>
        </View>
      )}
    </Pressable>
  );
});

// The kids' theme «البحّار» (docs/kids-theme.md, The week as stars; the web's Sailor layout): the same card, only its
// look: the sunrise (the night sky in dark mode) behind, the title with one line under it (the count and the
// encouragement or praise), the goal's green tag beside; a large star a day (learned gold, missed faint, today's
// letter underlined, the days to come fainter). Celebrating, the stars pop one after another with a few gold sparks
// round today's.
const STAR = 'M20 3.5l4.9 10 11 1.6-8 7.8 1.9 10.9L20 28.6l-9.8 5.2 1.9-10.9-8-7.8 11-1.6z';
const TILTS = [-8, 6, -4, 8, -6, 4, -2];
const SPARKS = [[-18, -16, 1], [18, -14, 0.8], [-20, 12, 0.7], [20, 14, 0.9]] as const;

function SailorWeek({ progress, lang, onPress, fill, celebrating, rise }: { progress: LearningProgress; lang: AppLang; onPress?: () => void; fill: boolean; celebrating: boolean; rise: ReturnType<typeof FadeInDown.delay> | undefined }) {
  const t = useHomeWords(lang);
  const week = learningDays(progress);
  const c = useSailorColors(), sun = c.world.sun, shadows = useSailorShadows();
  // Sailor 2 by day with the N hero (the web's .sailor-week-n; the user, 2026-11-29): the sky's fade (cream to aqua), the
  // plan cards' sticker shadow without the peach outline, the words in the painted inks, the strip white.
  const picked = useAppStylePicked(), dark = useAppScheme() === 'dark';
  const nWeek = picked === 'sailorV2' && !dark && SAILOR_V2_ARCHIVE.hero === 'n';
  const painted = tokens.sailor.painted;
  const w = nWeek ? { ...c.week, from: painted.week, to: painted['week-to'], ring: 'transparent', ink: painted.ink, muted: painted.muted, faint: tokens.color.light['text-faint'] } : c.week;
  // this week's learned items under the stars (core's useLearningTotals: dummy until the backend's; the web's)
  const totals = useLearningTotals(), tw = LEARNING_TOTALS_WORDS[lang], surface = useThemeColors().surface;
  let learned = 0;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      // (spacing refined, the user 2026-11-29: tighter rows, smaller stars, the marks close to their letters)
      className={`gap-3 overflow-hidden rounded-3xl px-4 py-3.5 active:scale-[0.99] ${fill ? 'flex-1 justify-center' : ''}`}
      // (The fade drawn by the card itself, not an SVG layer under it: on Android the SVG blanked for a frame as the page
      // stretched or re-rendered, the sea showing through the card; the user, 2026-11-30.)
      style={{ experimental_backgroundImage: `linear-gradient(to bottom, ${w.from}, ${w.to})`, boxShadow: nWeek ? shadows.sticker : `0 0 0 1px ${w.ring}, ${shadows.float}` }}
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="shrink gap-1">
          <Text className="font-body-semibold text-[17px]" style={{ color: w.ink }}>{t.daysTitle}</Text>
          <Text className="font-body text-[13px]" style={{ color: w.muted }}>
            {week.count === 0 ? t.noneYet : `${week.count} ${t.dayUnit(week.count)} · `}
            {week.count > 0 && week.reached ? (week.beyond ? t.beyondGoal : t.goalReached) : week.learnedToday ? t.todayKeepGoing(week.left) : t.keepGoing(week.left, WEEK_GOAL)}
          </Text>
        </View>
        {week.reached && (
          <Animated.View key={celebrating ? 'celebrating' : 'shown'} entering={rise} className="flex-row items-center gap-1 rounded-full px-3 py-1.5" style={{ backgroundColor: w['goal-tint'] }}>
            <CheckIcon color={w['goal-ink']} size={14} />
            <Text className="font-body-semibold text-[13px]" style={{ color: w['goal-ink'] }}>{t.goalTag}</Text>
          </Animated.View>
        )}
      </View>
      <View className="flex-row justify-between">
        {week.days.map((day, i) => {
          const on = day.state === 'learned';
          const delay = on ? learned++ * 120 : 0;
          return (
            <View key={day.date} accessible accessibilityLabel={`${formatDay(day.date, lang)}: ${on ? t.activeDay : t.idleDay}`} className="items-center gap-1">
              <Animated.View key={celebrating && on ? 'pop' : 'still'} entering={celebrating && on ? ZoomIn.delay(delay).duration(420).easing(motion.enter) : undefined}
                style={{ transform: [{ rotate: `${TILTS[i % 7]}deg` }], opacity: day.state === 'later' ? 0.45 : 1 }}>
                <Svg width={34} height={34} viewBox="0 0 40 40">
                  <Path d={STAR} fill={on ? sun : w['star-off']} stroke={on ? w['star-edge'] : w['star-off-edge']} strokeWidth={3} strokeLinejoin="round" />
                </Svg>
              </Animated.View>
              {celebrating && on && day.today && (
                <Animated.View entering={ZoomIn.delay(delay + 260).duration(700)} pointerEvents="none" style={{ position: 'absolute', top: -13, width: 60, height: 60 }}>
                  <Svg width={60} height={60} viewBox="-36 -36 72 72">
                    {SPARKS.map(([x, y, k]) => <Path key={`${x}${y}`} d="M0 -7c.6 3.4 2.6 5.4 6 6-3.4.6-5.4 2.6-6 6-.6-3.4-2.6-5.4-6-6 3.4-.6 5.4-2.6 6-6z" fill={sun} transform={`translate(${x} ${y}) scale(${k})`} />)}
                  </Svg>
                </Animated.View>
              )}
              <Text className={`text-[13px] ${day.today ? 'font-body-semibold' : 'font-body'}`}
                style={{ color: day.today ? w.ink : w.faint, opacity: day.state === 'later' ? 0.55 : 1 }}>
                {weekdayInitial(day.date, lang)}
              </Text>
            </View>
          );
        })}
      </View>
      {!!totals?.learnedThisWeek && (
        <View accessible accessibilityLabel={tw.thisWeekLabel(totals.learnedThisWeek)} className="flex-row items-center gap-2 rounded-2xl px-3 py-2" style={{ backgroundColor: nWeek ? surface : `${surface.slice(0, 7)}CC` }}>
          <Text className="font-body-semibold text-[17px]" style={{ color: w.ink, fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>+{totals.learnedThisWeek}</Text>
          <GemIcon size={18} />
          <Text className="font-body text-[14px]" style={{ color: w.ink }}>{tw.thisWeek(totals.learnedThisWeek)}</Text>
        </View>
      )}
    </Pressable>
  );
}
