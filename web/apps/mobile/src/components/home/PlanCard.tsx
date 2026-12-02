import { Children, memo, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import tokens from '@edu-ai/tokens/tokens.json';
import { SvgLayer } from '../ui/svg-layer';
import { N_CARD, nCardIsle, nCardTilt } from '@edu-ai/core/lib/sailorNVoyage';
import { planDemoTotals } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import { N_ISLE_ASSETS } from '../sailor/v2/nIsles';
import { Star } from '../plan/StopDetails';
import { useSailorShadows } from '../../lib/sailor';
import { SAILOR_V2_ARCHIVE } from '../../lib/sailorV2Archive';
import { Text } from '../ui/text';
import { useScreenLayout } from '../../lib/layout';
import type { LearningTarget } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_WORDS, planCardDate, planOutlook, planPlace, planTitle, planWhen } from '@edu-ai/core/lib/planWords';
import { STATUS_TONE } from '@edu-ai/core/lib/targetLabels';
import { useThemeColors } from '../../lib/theme';
import { openPlan } from '../../lib/openedPlan';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { PlanCardStrip } from '../plan/PlanCardStrip';
import { GemIcon } from '../learning/GemIcon';
import { Fraction } from '../book/LearnedPanel';
import type { Nature } from '@edu-ai/core/lib/sailorPlanLayers';
import { useAppStylePicked, useSailor } from '../../lib/appStyle';
import { useAppScheme, useSailorColors } from '../../lib/theme';
import { PlanPicture } from '../sailor/PlanPicture';
import { textDirStyle } from '../../lib/textDir';

// Look H's status colours: core's (the web's plans too).
export const PLAN_TONE = STATUS_TONE;

// A plan's card (home's «خططي», the book page's plans; the web's PlanCard,
// the canvas's PlanCardA2): a strip of the trail's sea on top, its route the
// plan's progress toward the plan's island at the trailing edge
// (PlanCardStrip); under it the plan's name with what it covers and its
// status, then what's learned (the gem, "27/53") and when it's due. A tap
// opens the plan's page. `title`: what heads it in place of the plan's name
// (the book page: what it covers in the book, so no second line for it).
// In a row to swipe (PlanRow; `tile`: fills its slot).
// Memoised (home re-rendered every section with any change).
// `index`: its place in the row (Sailor 2's N cards take the colours and islands in turn by it).
export const PlanCard = memo(function PlanCard({ target, lang, tile = false, title: heading, seaAt, nature, index = 0 }: { target: LearningTarget; lang: AppLang; tile?: boolean; title?: string; seaAt?: number; nature?: Nature; index?: number }) {
  const t = PLAN_WORDS[lang];
  const colors = useThemeColors();
  const { status, percent, learned, total } = planOutlook(target);
  const tone = status ? PLAN_TONE[status] : undefined;
  const title = heading ?? planTitle(target, lang);
  // (no page range on the cards: the user, 2026-11-25; the web's)
  const place = heading ? undefined : planPlace(target, lang, { pages: false });
  const when = planWhen(target, lang);
  const sailor = useSailor(), dark = useAppScheme() === 'dark';
  const picked = useAppStylePicked();
  if (sailor && picked === 'sailorV2' && SAILOR_V2_ARCHIVE.cards === 'n') return <NPlanCard target={target} lang={lang} title={title} index={index} />;
  if (sailor) {
    // The kids' theme (the user's choice, 2026-11-16, option 3 of the lighter cards): the pale nature picture fills
    // the card (the route near its foot), the name with its status, then what it covers, what's learned and when,
    // straight on the picture with a faint halo to keep them readable (by night a dark halo, light words).
    const details = [place, total > 0 ? t.itemsOf(learned, total) : undefined, when].filter(Boolean).join(' · ');
    const halo = { textShadowColor: dark ? 'rgba(13,26,51,0.85)' : 'rgba(255,255,255,0.9)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } };
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.open(title)}
        onPress={() => openPlan(target.uid)}
        className={`min-h-[132px] overflow-hidden rounded-3xl active:scale-[0.99] ${tile ? 'flex-1' : ''}`}
        style={{ boxShadow: dark ? `0 0 0 1px ${colors['card-ring']}` : '0 6px 14px -8px rgba(20, 60, 90, 0.45)' }}
      >
        <PlanPicture uid={target.uid} percent={total > 0 ? percent : 0} seaAt={seaAt} nature={nature} />
        <View className="gap-1 px-4 pb-13 pt-2.5">
          <View className="flex-row items-start gap-2">
            <Text numberOfLines={2} className="shrink font-body-semibold text-[17px] leading-6" style={[{ color: dark ? '#EEF1FA' : '#12141C', ...textDirStyle(textDirection(title)) }, halo]}>{title}</Text>
            {status && tone && (
              <View className={`mt-0.5 rounded-full px-2 py-0.5 ${tone.chip}`}>
                <Text className={`font-body-semibold text-[13px] ${tone.ink}`}>{t.status[status]}</Text>
              </View>
            )}
          </View>
          {!!details && (
            <View className="flex-row items-start gap-1.5">
              {total > 0 && <View className="mt-0.5"><GemIcon size={14} /></View>}
              <Text className="shrink font-body-medium text-[13px] leading-5" style={[{ color: dark ? '#C9D3EA' : '#3B4256', fontVariant: ['tabular-nums'] }, halo]}>{details}</Text>
            </View>
          )}
        </View>
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.open(title)}
      onPress={() => openPlan(target.uid)}
      className={`overflow-hidden rounded-3xl bg-surface active:scale-[0.99] ${tile ? 'flex-1' : ''}`}
    >
      <PlanCardStrip uid={target.uid} percent={total > 0 ? percent : 0} color={colors[tone?.stroke ?? 'live']} label={t.itemsLearned(learned, total)} />
      <View className="flex-1 gap-2 px-4 pb-3.5 pt-3">
        <View className="flex-row items-start justify-between gap-2">
          <View className="shrink gap-0.5">
            <Text numberOfLines={2} className="font-body-semibold text-base leading-6 text-text" style={textDirStyle(textDirection(title))}>{title}</Text>
            {!!place && <Text numberOfLines={1} className="font-body text-xs text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>{place}</Text>}
          </View>
          {status && tone && (
            <View className={`rounded-full px-2.5 py-0.5 ${tone.chip}`}>
              <Text className={`font-body-medium text-xs ${tone.ink}`}>{t.status[status]}</Text>
            </View>
          )}
        </View>
        <View className="mt-auto flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
          {total > 0 && (
            <View accessible accessibilityLabel={t.itemsLearned(learned, total)} className="flex-row items-center gap-1">
              <GemIcon size={16} />
              <Fraction value={learned} total={total} />
            </View>
          )}
          {!!when && <Text className="font-body text-xs text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{when}</Text>}
        </View>
      </View>
    </Pressable>
  );
});

// «البحّار ٢»'s plan card in N (the web's NPlanCard; the user, 2026-11-29): as Sailor's book card, a white-edged sticker
// (16 corners, the sticker shadow) tilted a touch by the plan (core nCardTilt), one solid colour each in turn along the
// row (tokens sailor.plan-cards), a small island from the N set in the bottom trailing corner (core nCardIsle), the
// light wash; the name and its date at the top, how far as a ring at the foot's leading side, the stars collected as
// the book card's gem sticker over the top trailing corner (outside the card, not cut). Day in both themes (painted inks).
const CARD_FILLS = tokens.sailor['plan-cards'].fill;
function NPlanCard({ target, lang, title, index }: { target: LearningTarget; lang: AppLang; title: string; index: number }) {
  const t = PLAN_WORDS[lang];
  const colors = useThemeColors(), sc = useSailorColors(), shadows = useSailorShadows();
  const { percent, learned, total } = planOutlook(target);
  const shown = total > 0 ? percent : 0;
  const stars = planDemoTotals();
  const isle = nCardIsle(index);
  const ink = tokens.sailor.painted.ink, muted = tokens.sailor.painted.muted;
  const R = 18, C = 2 * Math.PI * R;
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel={t.open(title)} onPress={() => openPlan(target.uid)}
        className="overflow-hidden active:scale-[0.99]"
        style={{ height: N_CARD.height, borderRadius: 16, borderWidth: 3, borderColor: colors.surface, backgroundColor: CARD_FILLS[index % CARD_FILLS.length], boxShadow: shadows.sticker, transform: [{ rotate: `${nCardTilt(target.uid)}deg` }] }}>
        <SvgLayer>
          <Defs><LinearGradient id="nwash" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.45} /><Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0.15} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></LinearGradient></Defs>
          <Rect width="100%" height="100%" fill="url(#nwash)" />
        </SvgLayer>
        {/* (end: the trailing side; React Native swaps left and right in Arabic) */}
        <Image source={N_ISLE_ASSETS[isle.name]} style={{ position: 'absolute', bottom: isle.bottom, width: isle.w, height: isle.h, end: isle.inset }} />
        <View className="flex-1 justify-between pb-[9px] pe-16 ps-3.5 pt-2.5">
          <View className="gap-px">
            <Text numberOfLines={1} className="font-body-semibold text-[15px] leading-5" style={{ color: ink, ...textDirStyle(textDirection(title)) }}>{title}</Text>
            <Text className="font-body text-[13px] leading-5" style={{ color: muted, fontVariant: ['tabular-nums'] }}>{planCardDate(target, lang)}</Text>
          </View>
          <View accessible accessibilityLabel={t.itemsLearned(learned, total)} className="size-11 items-center justify-center rounded-full" style={{ backgroundColor: tokens.sailor.painted.chip, boxShadow: tokens.sailor.painted['chip-shadow'] }}>
            <Svg width={44} height={44} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
              <Circle cx={22} cy={22} r={R} fill="none" stroke={colors['surface-2']} strokeWidth={3.5} />
              <Circle cx={22} cy={22} r={R} fill="none" stroke={sc.progress} strokeWidth={3.5} strokeLinecap="round" strokeDasharray={`${(C * shown) / 100} ${C}`} />
            </Svg>
            <Text className="font-body-semibold text-[13px]" style={{ color: ink, fontVariant: ['tabular-nums'] }}>{shown}%</Text>
          </View>
        </View>
      </Pressable>
      <View accessible accessibilityLabel={PLAN_PATH_WORDS[lang].tasksOf(stars.tasksDone, stars.tasks)} pointerEvents="none"
        className="absolute -end-2 -top-2.5 h-7.5 flex-row items-center gap-1 rounded-full px-2.5"
        style={{ borderWidth: 3, borderColor: colors.surface, backgroundColor: sc.pairs['sand-tint'], boxShadow: shadows.sticker }}>
        <Star on size={14} />
        <Text className="font-body-semibold text-[13px]" style={{ color: sc.pairs['sand-ink'], fontVariant: ['tabular-nums'] }}>{stars.tasksDone}</Text>
      </View>
    </View>
  );
}

// The plan cards in one row to swipe, both looks (home's, the book page's; the user, 2026-11-25, the web's PlanRow):
// edge to edge, each card snapping to the start; on a phone a card takes most of the width (78%) with the next one
// peeking, a tablet 43% (two and a peek). A single plan takes the whole width on a phone, a tablet the same 43%.
// `narrow`: Sailor 2's N cards, 20% narrower, with room above and below for their tilt and sticker (the web's).
export function PlanRow({ single, narrow = false, children }: { single: boolean; narrow?: boolean; children: ReactNode }) {
  const { tablet, gap, column, inset } = useScreenLayout();
  const width = Math.round(single && !tablet ? column * (narrow ? 0.8 : 1) : column * (tablet ? (narrow ? 0.34 : 0.43) : narrow ? 0.62 : 0.78));
  return (
    // (narrow: 12 more above for the star stickers, as the library's books; the web's, 2026-11-30)
    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={width + gap} snapToAlignment="start"
      style={{ marginHorizontal: -inset, ...(narrow ? { marginTop: -2, marginBottom: -12 } : null) }} contentContainerStyle={{ paddingHorizontal: inset, gap, ...(narrow ? { paddingVertical: 14 } : null) }}>
      {Children.map(children, child => <View style={{ width }}>{child}</View>)}
    </ScrollView>
  );
}
