import { I18nManager, Pressable, ScrollView, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Text } from '../ui/text';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_KIND_BOX, PLAN_KIND_READY, PLAN_KIND_TILE_BOX, PLAN_KINDS, SAILOR_PLAN_INK, planKindArt, type PlanKind, type PlanKindInk } from '@edu-ai/core/lib/planKinds';
import { usePlanWords } from '@edu-ai/core/lib/planWords';
import { BackIcon } from '../companion/icons';
import { useSailor } from '../../lib/appStyle';
import { useSailorRing } from '../../lib/sailor';
import { useAppScheme, useSailorColors, useThemeColors } from '../../lib/theme';
import { nightColors } from '@edu-ai/core/lib/sailorNight';
import { useRowPress } from '../ui/row-press';
import { useScreenLayout } from '../../lib/layout';

// The kinds of plan to start, on home's «خططي» (core lib/planKinds; the user, 2026-11-30; the web's PlanCreate): with
// no plans the three as cards (practice's start cards' size and rules), with plans one grouped list under them. Exam
// and custom open the plan wizard; daily isn't built yet (routines): shown with «قريباً», not tappable.

// H's drawing colours: the theme's; violet only for the flag, the ticks and today.
function useHInk(): PlanKindInk {
  const c = useThemeColors();
  return {
    sheet: c.surface, sheetEdge: c['surface-3'],
    route: c['text-faint'], start: c['border-strong'], startRing: c.surface, pole: c.text, flag: c.accent,
    header: c['border-strong'], binding: c['text-faint'], done: c['accent-tint'], doneMark: c.accent,
    today: c.accent, todayFill: c.surface, empty: c['surface-2'],
    boxOn: c['accent-tint'], boxOnMark: c.accent, boxOff: c['border-strong'], lines: c['border-strong'],
    pencil: c['border-strong'], pencilEnd: c['text-faint'], pencilTip: c['surface-3'], lead: c.text,
  };
}

// Sailor: each kind on a tint of its world (sea, sand, the goal's green), as practice's start cards.
function useSailorTint() {
  const sc = useSailorColors();
  return (kind: PlanKind) => kind === 'exam' ? { bg: sc.pairs['sea-tint'], ink: sc.pairs['sea-ink'] }
    : kind === 'daily' ? { bg: sc.pairs['sand-tint'], ink: sc.pairs['sand-ink'] }
    : { bg: sc.week['goal-tint'], ink: sc.week['goal-ink'] };
}

function KindArt({ kind, box = PLAN_KIND_BOX }: { kind: PlanKind; box?: string }) {
  const sailor = useSailor(), h = useHInk(), dark = useAppScheme() === 'dark';
  const art = planKindArt(kind, sailor ? SAILOR_PLAN_INK : h);
  return <SvgXml xml={`<svg viewBox="${box}">${sailor && dark ? nightColors(art, 0.3) : art}</svg>`} width="100%" height="100%" />;
}

// No plans yet: the three as cards in one row (the user, 2026-11-30), edge to edge, scrolling sideways where they don't
// fit (a phone: the third peeking); practice's start cards' size (136, 20% smaller than before).
export function PlanCreateCards({ lang, onCreate }: { lang: AppLang; onCreate: (kind: PlanKind) => void }) {
  const t = usePlanWords(lang);
  const sailor = useSailor(), ring = useSailorRing(), tintOf = useSailorTint();
  const { inset } = useScreenLayout();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -inset }} contentContainerStyle={{ paddingHorizontal: inset, gap: 12 }}>
      {PLAN_KINDS.map(kind => {
        const ready = PLAN_KIND_READY[kind], tint = tintOf(kind);
        return (
          <Pressable key={kind} accessibilityRole="button" disabled={!ready} accessibilityState={{ disabled: !ready }} onPress={() => onCreate(kind)}
            className={`w-[136px] gap-2 rounded-3xl px-3 pb-3.5 pt-3 ${ready ? 'active:scale-[0.98]' : ''} ${sailor ? '' : 'bg-surface'}`} style={sailor ? { backgroundColor: tint.bg } : undefined}>
            <View className={sailor ? 'h-[80px]' : 'h-[76px] rounded-[14px] bg-surface-2 px-1 py-1.5'}><KindArt kind={kind} /></View>
            <Text className={`px-1 font-body-semibold text-[15px] ${sailor ? '' : 'text-text'}`} style={sailor ? { color: tint.ink } : undefined}>{t.kinds[kind].title}</Text>
            <Text className={`px-1 font-body text-[13px] ${sailor ? '' : 'text-text-muted'}`} style={sailor ? { color: tint.ink } : undefined}>{t.kinds[kind].line}</Text>
            {!ready && (
              <View className="mx-1 self-start rounded-full bg-surface px-2.5 py-0.5" style={ring ? { boxShadow: ring } : undefined}>
                <Text className="font-body text-[13px] text-text-muted">{t.soon}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// With plans: the three as one grouped list under them (a white box, rows between dividers; kept to 400 on a tablet),
// set apart from the plans by the 10 between blocks and 20 more (the user, 2026-11-30: 10 more read as too close).
export function PlanCreateList({ lang, onCreate, tablet = false }: { lang: AppLang; onCreate: (kind: PlanKind) => void; tablet?: boolean }) {
  const t = usePlanWords(lang);
  const colors = useThemeColors();
  const sailor = useSailor(), ring = useSailorRing(), tintOf = useSailorTint();
  const press = useRowPress();
  return (
    // (each row's press edge to edge, the card's corners clipping the first and last, the line between from where the
    // text starts (iOS's grouped lists, Android's; the user, 2026-11-30, every look, over a little room each side))
    <View className="mt-5 overflow-hidden rounded-3xl bg-surface" style={[tablet ? { width: 400 } : undefined, sailor && ring ? { boxShadow: ring } : undefined]}>
      {PLAN_KINDS.map((kind, i) => {
        const ready = PLAN_KIND_READY[kind];
        return (
          <View key={kind}>
            {i > 0 && <View className={`${sailor ? 'ms-[82px]' : 'ms-[78px] bg-surface-3'} h-px`} style={sailor ? { backgroundColor: colors['card-ring'] } : undefined} />}
            <Pressable accessibilityRole="button" disabled={!ready} accessibilityState={{ disabled: !ready }} onPress={() => onCreate(kind)}
              android_ripple={ready ? press.android_ripple : undefined}
              className={`min-h-17 flex-row items-center gap-3 px-4.5 py-2.5 ${ready ? press.className : ''}`} style={ready ? press.style : undefined}>
              <View className={sailor ? 'size-13 rounded-[16px] p-1' : 'size-12 rounded-[15px] bg-surface-2 p-1'} style={sailor ? { backgroundColor: tintOf(kind).bg } : undefined}>
                <KindArt kind={kind} box={PLAN_KIND_TILE_BOX} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text numberOfLines={1} className="font-body-semibold text-[15px] text-text">{t.kinds[kind].title}</Text>
                <Text numberOfLines={1} className="font-body text-[13px] text-text-muted">{t.kinds[kind].line}{!ready ? ` · ${t.soon}` : ''}</Text>
              </View>
              {ready && <BackIcon color={colors['text-muted']} size={18} rtl={!I18nManager.isRTL} />}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
