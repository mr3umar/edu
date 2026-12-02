import { memo } from 'react';
import { I18nManager, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/text';
import Svg, { Circle, SvgXml } from 'react-native-svg';
import { router } from 'expo-router';
import type { PracticeSession } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { ringPractices, practiceDone, practiceLearned, practiceResult, practiceScore, practiceWhen } from '@edu-ai/core/lib/practiceList';
import { GemIcon } from '../learning/GemIcon';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { BackIcon, CheckIcon } from '../companion/icons';
import { Button } from '../ui/button';
import { openPracticeSession } from '../../lib/openedPractice';
import { useScreenLayout } from '../../lib/layout';
import { useAppScheme, useThemeColors } from '../../lib/theme';
import { FLASHCARDS_COUNT, QUIZ_COUNT } from '@edu-ai/core/api/practice';
import { PRACTICE_ART_BOX, practiceArt, practiceIcon, type PracticeArtInk } from '@edu-ai/core/lib/practiceArt';
import { useSailor } from '../../lib/appStyle';
import { useSailorRing } from '../../lib/sailor';
import { useSailorColors, useSailorTheme } from '../../lib/theme';
import { openPracticeStart } from '../../lib/openedPractice';
import { SailorIcon } from '../sailor/SailorIcon';
import { PracticeArt } from '../sailor/PracticeArt';
import { useRowPress } from '../ui/row-press';
import { textDirStyle } from '../../lib/textDir';

// Home's practice (docs/practice.md, Practise from home), in the five-block home (the user's call, 2026-10-30, the
// web's too): the sessions as a row of rings (to carry on, then the latest ended, ending with a tile to every
// session), then a card to start each type; no last practice (the user, 2026-11-20). Both looks the same shape and
// order (H since 2026-11-25, the web's: Sailor's idea in H's own look). Which: core's (lib/practiceList). `whatOf`
// names a session.
export const PracticeSection = memo(function PracticeSection({ sessions, whatOf, lang }: {
  sessions: PracticeSession[];
  whatOf: (session: PracticeSession) => string;
  lang: AppLang;
}) {
  return <PracticeCards rings={ringPractices(sessions)} whatOf={whatOf} lang={lang} entry={{ from: 'home' }} />;
});

// To every session (app/practices.tsx): the recent card's last row, or a
// link of its own without one.
export function SeeAll({ lang, alone = false, label }: { lang: AppLang; alone?: boolean; label?: string }) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  // (the kids' theme: alone, a white box with the hairline, 18 corners; 15 semibold)
  const seeSailor = useSailorTheme(), seeRing = useSailorRing();
  // (a row's press, the platform's: alone, the white box tints a step; in a card, the row with a little room each side)
  const press = useRowPress();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push('/practices')}
      android_ripple={press.android_ripple}
      className={`min-h-12 flex-row items-center justify-between gap-2 ${press.className} ${alone ? (seeSailor ? 'rounded-[18px] bg-surface px-3' : 'rounded-3xl bg-surface px-4.5') : '-mx-2.5 rounded-xl px-2.5'}`}
      style={[press.style, alone && seeSailor && seeRing ? { boxShadow: seeRing } : undefined]}
    >
      {!alone && <View className="absolute inset-x-2.5 top-0 h-px bg-surface-3" />}
      <Text className={`font-body-semibold text-text ${seeSailor ? 'text-[15px]' : 'text-[14px]'}`}>{label ?? t.seeAll}</Text>
      <BackIcon color={colors['text-muted']} size={18} rtl={!I18nManager.isRTL} />
    </Pressable>
  );
}

// Its kind's mark: a quiz's question, cards' cards, on the accent tint. The kids' theme: its own icons for the types,
// on the sea's tint for a quiz, on sand for cards.
function KindMark({ kind, size }: { kind: PracticeSession['kind']; size: 'large' | 'small' }) {
  const pairs = useSailorColors().pairs;
  const ink = usePracticeInk();
  if (useSailor()) {
    return (
      <View className={`items-center justify-center ${size === 'large' ? 'size-13 rounded-[16px]' : 'size-9 rounded-[12px]'}`} style={{ backgroundColor: kind === 'quiz' ? pairs['sea-tint'] : pairs['sand-tint'] }}>
        <SailorIcon name={kind === 'quiz' ? 'quiz' : 'cards'} size={size === 'large' ? 36 : 28} />
      </View>
    );
  }
  // H: the rings' drawing (core's practiceIcon) on the start cards' neutral panel (the user, 2026-11-26, the web's)
  const px = size === 'large' ? 34 : 26;
  return (
    <View className={`items-center justify-center bg-surface-2 ${size === 'large' ? 'size-12 rounded-[15px]' : 'size-9 rounded-[11px]'}`}>
      <SvgXml xml={`<svg viewBox="0 0 32 32">${practiceIcon(kind === 'quiz' ? 'quiz' : 'flashcards', ink)}</svg>`} width={px} height={px} />
    </View>
  );
}

export function CarryOnCard({ session, what, lang }: { session: PracticeSession; what: string; lang: AppLang }) {
  const t = PRACTICE_WORDS[lang];
  const { done, total } = practiceDone(session);
  const preparing = session.status === 'preparing';
  const open = () => openPracticeSession(session.uid, what, session.kind, 'home');
  const sailor = useSailor(), ring = useSailorRing(), progress = useSailorColors().progress;
  if (sailor) {
    // The kids' theme (the boards' card): the mark, «أسئلة · الجبر» with how far at its end, a wider bar, Carry on round.
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={t.carryOnLabel(what)} onPress={open}
        className="flex-row items-center gap-3 rounded-3xl bg-surface p-3 active:scale-[0.99]" style={ring ? { boxShadow: ring } : undefined}>
        <KindMark kind={session.kind} size="large" />
        <View className="flex-1 gap-1.5">
          <View className="flex-row items-baseline justify-between gap-2">
            <Text numberOfLines={1} className="shrink font-body-semibold text-[15px] text-text" style={textDirStyle(textDirection(what))}>{t.kinds[session.kind].name} · {what}</Text>
            {!preparing && <Text className="font-body text-[13px] text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{t.doneOf(done, total)}</Text>}
          </View>
          {preparing ? (
            <Text className="font-body text-[13px] text-text-muted">{t.being}</Text>
          ) : (
            <View className="h-2 overflow-hidden rounded-full bg-surface-3">
              <View className="h-full rounded-full" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%`, backgroundColor: progress }} />
            </View>
          )}
        </View>
        <Button className="h-10 rounded-[16px] px-3.5" onPress={open}>{t.carryOn}</Button>
      </Pressable>
    );
  }
  // H: Sailor's layout in H's look (the user, 2026-11-26, the web's): «أسئلة · الجبر» with how far at its end, the
  // wider bar under it, Carry on; no hairline, the bar in the learned teal.
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.carryOnLabel(what)}
      onPress={open}
      className="flex-row items-center gap-3 rounded-3xl bg-surface p-3.5 active:scale-[0.99]"
    >
      <KindMark kind={session.kind} size="large" />
      <View className="flex-1 gap-1.5">
        <View className="flex-row items-baseline justify-between gap-2">
          <Text numberOfLines={1} className="shrink font-body-semibold text-[15px] text-text" style={textDirStyle(textDirection(what))}>{t.kinds[session.kind].name} · {what}</Text>
          {!preparing && <Text className="font-body text-[13px] text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{t.doneOf(done, total)}</Text>}
        </View>
        {preparing ? (
          <Text className="font-body text-[13px] text-text-muted">{t.being}</Text>
        ) : (
          <View className="h-2 overflow-hidden rounded-full bg-surface-3">
            <View className="h-full rounded-full bg-live" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
          </View>
        )}
      </View>
      <Button className="h-10 rounded-[13px] px-4" onPress={open}>
        {t.carryOn}
      </Button>
    </Pressable>
  );
}

export function RecentRow({ session, what, lang, first = false }: { session: PracticeSession; what: string; lang: AppLang; first?: boolean }) {
  const t = PRACTICE_WORDS[lang];
  const when = practiceWhen(session.finishedAt ?? session.createdAt, lang);
  const score = practiceScore(session);
  // (the platform's press for a row: edge to edge in its card (the card clips its corners), the line between from where
  // the text starts — the user, 2026-11-30, every look, over a little room each side)
  const press = useRowPress();
  // (Sailor's hairline between rows: none by night, kids-theme.md)
  const sailor = useSailor(), colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openPracticeSession(session.uid, what, session.kind, 'home')}
      android_ripple={press.android_ripple}
      className={`min-h-15 flex-row items-center gap-3 px-4.5 py-2.5 ${press.className}`}
      style={press.style}
    >
      {!first && <View className={`absolute end-0 start-[66px] top-0 h-px ${sailor ? '' : 'bg-surface-3'}`} style={sailor ? { backgroundColor: colors['card-ring'] } : undefined} />}
      <KindMark kind={session.kind} size="small" />
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="font-body-medium text-[14px] text-text" style={textDirStyle(textDirection(what))}>{what}</Text>
        <Text className="font-body text-xs text-text-muted">{[t.kinds[session.kind].name, when].filter(Boolean).join(' · ')}</Text>
      </View>
      {/* At the end: a quiz's score («7/10 صحيحة»), cards their words; under
          it what it made learned, with the gem (faint when nothing): the web's. */}
      <View className="items-end gap-0.5">
        {score ? (
          <View accessible accessibilityLabel={t.correctOf(score.score, score.total)} className="flex-row items-baseline gap-1">
            <Text className="font-title-medium text-[15px] text-text" style={{ fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>
              {score.score}<Text className="text-text-faint">/{score.total}</Text>
            </Text>
            <Text className="font-body text-12 text-text-muted">{t.correct}</Text>
          </View>
        ) : (
          <Text className="font-title-medium text-[15px] text-text" style={{ fontVariant: ['tabular-nums'] }}>{practiceResult(session, lang)}</Text>
        )}
        <LearnedBadge session={session} lang={lang} />
      </View>
    </Pressable>
  );
}

// What a finished session made learned: the gem (faint for none), "+n" and the word.
function LearnedBadge({ session, lang }: { session: PracticeSession; lang: AppLang }) {
  const n = practiceLearned(session);
  const t = PRACTICE_WORDS[lang];
  return (
    <View accessible accessibilityLabel={`${t.newlyLearned} ${t.items(n)}`} className="flex-row items-center gap-1">
      <View style={{ opacity: n ? 1 : 0.4 }}><GemIcon size={14} /></View>
      <Text className={`font-body-semibold text-12 ${n ? 'text-text' : 'text-text-faint'}`} style={{ fontVariant: ['tabular-nums'] }}>+{n}</Text>
      <Text className="font-body text-12 text-text-muted">{t.learnedIt}</Text>
    </View>
  );
}

// The rings of sessions: hidden for now (the user, 2026-11-30, the web's), the row to every session in their place.
const SHOW_RINGS = false;

// Practice's section (on the book page since 2026-11-30, home's before; the web's PracticeSection): a card to start
// each type, «ابدأ لعبة البطاقات» / «ابدأ ورقة عمل», how many from what's learned, opening the start sheet on that
// type here (`entry`: home's, or the book's); each 168 wide and upright, side by side from the leading side (not
// stretched to the row: the user, 2026-11-30). Sailor: the boards' pictures (fanned flashcards on sand, a question over
// answer chips on the sea's tint); H: its type mark on a white card. Under them the row to every session.
export function PracticeCards({ rings, whatOf, lang, entry }: {
  rings: { session: PracticeSession; ended: boolean }[];
  whatOf: (session: PracticeSession) => string;
  lang: AppLang;
  entry: { from: 'home' } | { from: 'book'; bookUid: string };
}) {
  const t = PRACTICE_WORDS[lang];
  const { gap } = useScreenLayout();
  const pairs = useSailorColors().pairs;
  const sailor = useSailor();
  return (
    <View style={{ gap }}>
      <View className="flex-row gap-3">
        {(['flashcards', 'quiz'] as const).map(kind => {
          const tint = kind === 'quiz' ? { bg: pairs['sea-tint'], ink: pairs['sea-ink'] } : { bg: pairs['sand-tint'], ink: pairs['sand-ink'] };
          return (
            <Pressable key={kind} accessibilityRole="button" onPress={() => openPracticeStart({ ...entry, kind })}
              className={`w-[136px] gap-2 rounded-3xl px-3 pb-3.5 pt-3 active:scale-[0.98] ${sailor ? '' : 'bg-surface'}`} style={sailor ? { backgroundColor: tint.bg } : undefined}>
              {sailor ? <PracticeArt kind={kind} height={80} /> : <StartArt kind={kind} />}
              <Text className={`px-1 font-body-semibold text-[15px] ${sailor ? '' : 'text-text'}`} style={sailor ? { color: tint.ink } : undefined}>{t.startNew[kind]}</Text>
              <Text className={`px-1 font-body text-[13px] ${sailor ? '' : 'text-text-muted'}`} style={sailor ? { color: tint.ink } : undefined}>{t.fromLearned(kind === 'quiz' ? t.questions(QUIZ_COUNT) : t.cards(FLASHCARDS_COUNT))}</Text>
            </Pressable>
          );
        })}
      </View>
      {SHOW_RINGS && rings.length > 0 && <PracticeRings rings={rings} whatOf={whatOf} lang={lang} />}
      {(!SHOW_RINGS || rings.length === 0) && <SeeAll lang={lang} alone label={t.pastPractices} />}
    </View>
  );
}

// H's drawing of what the practice gives (core's practiceArt; the user's pick, 2026-11-25, the web's): on one
// neutral panel for both types, the accent on the «؟» and the ✓ alone. The paper sits on the panel, so by night it
// is a step lighter than it, not the card's own dark (the web's --practice-* variables).
// (the rings' icons too)
function usePracticeInk(): PracticeArtInk {
  const colors = useThemeColors();
  const dark = useAppScheme() === 'dark';
  return {
    paper: dark ? colors['border-strong'] : colors.surface,
    edge: dark ? colors['surface-3'] : colors.border,
    rule: dark ? colors['text-faint'] : colors['border-strong'],
    accent: colors.accent,
    onAccent: colors.surface,
    chosen: colors['accent-tint'],
  };
}
function StartArt({ kind }: { kind: 'flashcards' | 'quiz' }) {
  const art = practiceArt(kind, usePracticeInk());
  return (
    <View className="h-[76px] rounded-[14px] bg-surface-2 px-1 py-1.5">
      <SvgXml xml={`<svg viewBox="${PRACTICE_ART_BOX[kind]}">${art}</svg>`} width="100%" height="100%" />
    </View>
  );
}

// The row of rings (home's practice, the book page's; both looks, the web's): the sessions (core's ringPractices: to
// carry on, then the latest ended, at most two), then a last tile to every session; scrolling sideways when there are more.
export function PracticeRings({ rings, whatOf, lang }: { rings: { session: PracticeSession; ended: boolean }[]; whatOf: (session: PracticeSession) => string; lang: AppLang }) {
  const colors = useThemeColors(), sailor = useSailor(), sailorRing = useSailorRing();
  // (H: no hairline on the tiles, the H boards; Sailor's keep theirs)
  const ring = sailor ? sailorRing : undefined;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 px-1 pb-1" style={{ marginHorizontal: -4 }}>
      {rings.map(({ session, ended }) => <RingCarryOn key={session.uid} session={session} what={whatOf(session)} lang={lang} ended={ended} />)}
      <Pressable accessibilityRole="link" onPress={() => router.push('/practices')} className="w-[84px] items-center gap-1.5 active:scale-95">
        <View className={`size-[72px] items-center justify-center rounded-full ${sailor ? 'bg-surface-2' : 'bg-surface'}`} style={ring ? { boxShadow: ring } : undefined}>
          <BackIcon color={colors.text} size={26} rtl={!I18nManager.isRTL} />
        </View>
        <Text numberOfLines={2} className="text-center font-body-semibold text-12h leading-4 text-text">{PRACTICE_WORDS[lang].seeAll}</Text>
      </Pressable>
    </ScrollView>
  );
}

// A session as a ring: its type's icon inside a ring of how far it got, the topic under it; opens it where it was left.
// `ended`: the ring full in the learned teal with a check on it, opening its summary. Sailor: its own icons, the ring in
// its progress colour; H: Sailor's icons drawn as the start cards' pictures (core's practiceIcon: paper, grey writing,
// the accent on the «؟» and the ✓; the user, 2026-11-26, the web's), the ring in the accent, no hairline (the track
// marks the edge).
function RingCarryOn({ session, what, lang, ended = false }: { session: PracticeSession; what: string; lang: AppLang; ended?: boolean }) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors(), sailor = useSailor(), sailorRing = useSailorRing();
  const sailorProgress = useSailorColors().progress;
  const progress = sailor ? sailorProgress : colors['accent-fill'];
  const ring = sailor ? sailorRing : undefined;
  const ink = usePracticeInk();
  const { done, total } = practiceDone(session), at = ended ? 1 : total ? done / total : 0, r = 30, c = 2 * Math.PI * r;
  const label = ended ? `${what}${lang === 'ar' ? '، ' : ', '}${practiceResult(session, lang)}` : t.carryOnLabel(what);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => openPracticeSession(session.uid, what, session.kind, 'home')}
      className="w-[84px] items-center gap-1.5 active:scale-95">
      <View className="size-[72px] items-center justify-center rounded-full bg-surface" style={ring ? { boxShadow: ring } : undefined}>
        {/* (from the top, round the reading way) */}
        <Svg width={72} height={72} viewBox="0 0 72 72" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }, ...(I18nManager.isRTL ? [{ scaleY: -1 }] : [])] }}>
          <Circle cx={36} cy={36} r={r} fill="none" stroke={colors['surface-3']} strokeWidth={5} />
          {/* Nothing done yet draws no arc: a round cap with no arc behind it reads as a dot over the ring. */}
          {at > 0 && <Circle cx={36} cy={36} r={r} fill="none" stroke={ended ? colors.live : progress} strokeWidth={5} strokeLinecap="round" strokeDasharray={`${c * at} ${c}`} />}
        </Svg>
        {sailor
          ? <SailorIcon name={session.kind === 'quiz' ? 'quiz' : 'cards'} size={34} />
          : <SvgXml xml={`<svg viewBox="0 0 32 32">${practiceIcon(session.kind === 'quiz' ? 'quiz' : 'flashcards', ink)}</svg>`} width={34} height={34} />}
        {ended && (
          <View className="absolute -bottom-0.5 -end-0.5 size-6 items-center justify-center rounded-full bg-live" style={{ boxShadow: `0 0 0 2.5px ${colors.surface}` }}>
            <CheckIcon color="#FFFFFF" size={14} />
          </View>
        )}
      </View>
      <Text numberOfLines={2} className="text-center font-body-medium text-12h leading-4 text-text" style={textDirStyle(textDirection(what))}>{what}</Text>
    </Pressable>
  );
}
