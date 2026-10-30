import { memo } from 'react';
import { I18nManager, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { PracticeSession } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { homePractices, practiceDone, practiceResult, practiceWhen } from '@edu-ai/core/lib/practiceList';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { BackIcon, CardsIcon, QuestionIcon } from '../companion/icons';
import { Button } from '../ui/button';
import { openPracticeSession, openPracticeStart } from '../../lib/openedPractice';
import { useScreenLayout } from '../../lib/layout';
import { useThemeColors } from '../../lib/theme';
import { TileGrid } from '../ui/tile-grid';

// Home's practice (docs/practice.md, Practise from home): a session to carry
// on as a card (what it's on, how far, Carry on), then the latest ended as
// rows (what, when, the score or cards reviewed; a tap shows its summary).
// None yet: a card inviting to start, over everything learned. Which and
// their words are core's (lib/practiceList). `whatOf` names a session.
export const PracticeSection = memo(function PracticeSection({ sessions, whatOf, lang }: {
  sessions: PracticeSession[];
  whatOf: (session: PracticeSession) => string;
  lang: AppLang;
}) {
  const t = PRACTICE_WORDS[lang];
  const { tablet, gap } = useScreenLayout();
  const { unfinished, recent } = homePractices(sessions);
  if (!unfinished.length && !recent.length) {
    return (
      <View className="gap-3 rounded-2xl bg-surface p-4.5">
        <Text className="font-body-semibold text-base text-text">{t.emptyTitle}</Text>
        <Text className="font-body text-[13px] leading-5 text-text-muted">{t.emptyText}</Text>
        <Button className="mt-1 self-start" onPress={() => openPracticeStart({}, t.everything)}>
          {t.practice}
        </Button>
      </View>
    );
  }
  return (
    <View style={{ gap }}>
      {/* A tablet: side by side. */}
      <TileGrid columns={tablet ? 2 : 1} gap={gap}>
        {unfinished.map(session => (
          <CarryOnCard key={session.uid} session={session} what={whatOf(session)} lang={lang} />
        ))}
      </TileGrid>
      {recent.length > 0 && (
        <View className="rounded-2xl bg-surface px-4.5 pb-1.5 pt-4">
          <Text className="pb-1.5 font-body-semibold text-[15px] text-text">{t.recent}</Text>
          {recent.map(session => (
            <RecentRow key={session.uid} session={session} what={whatOf(session)} lang={lang} />
          ))}
          <SeeAll lang={lang} />
        </View>
      )}
      {!recent.length && <SeeAll lang={lang} alone />}
    </View>
  );
});

// To every session (app/practices.tsx): the recent card's last row, or a
// link of its own without one.
function SeeAll({ lang, alone = false }: { lang: AppLang; alone?: boolean }) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push('/practices')}
      className={`min-h-12 flex-row items-center justify-between gap-2 active:opacity-70 ${alone ? 'rounded-2xl bg-surface px-4.5' : 'border-t border-surface-3'}`}
    >
      <Text className="font-body-semibold text-[14px] text-text">{t.seeAll}</Text>
      <BackIcon color={colors['text-muted']} size={18} rtl={!I18nManager.isRTL} />
    </Pressable>
  );
}

// Its kind's mark: a quiz's question, cards' cards, on the accent tint.
function KindMark({ session, size }: { session: PracticeSession; size: 'large' | 'small' }) {
  const colors = useThemeColors();
  const Icon = session.kind === 'quiz' ? QuestionIcon : CardsIcon;
  return (
    <View className={`items-center justify-center bg-accent-tint ${size === 'large' ? 'size-12 rounded-[15px]' : 'size-9 rounded-[11px]'}`}>
      <Icon color={colors.accent} size={size === 'large' ? 22 : 18} />
    </View>
  );
}

export function CarryOnCard({ session, what, lang }: { session: PracticeSession; what: string; lang: AppLang }) {
  const t = PRACTICE_WORDS[lang];
  const { done, total } = practiceDone(session);
  const preparing = session.status === 'preparing';
  const open = () => openPracticeSession(session.uid, what, session.kind, 'home');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.carryOnLabel(what)}
      onPress={open}
      className="flex-row items-center gap-3.5 rounded-2xl bg-surface p-4.5 active:scale-[0.99]"
    >
      <KindMark session={session} size="large" />
      <View className="flex-1 gap-1.5">
        <View className="gap-0.5">
          <Text className="font-body text-xs text-text-muted">{t.kinds[session.kind].name}</Text>
          <Text numberOfLines={1} className="font-body-semibold text-[16px] text-text" style={{ writingDirection: textDirection(what) }}>{what}</Text>
        </View>
        {preparing ? (
          <Text className="font-body text-xs text-text-muted">{t.being}</Text>
        ) : (
          <View className="flex-row items-center gap-2">
            <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
              <View className="h-full rounded-full bg-live" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
            </View>
            <Text className="font-body text-xs text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{t.doneOf(done, total)}</Text>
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
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openPracticeSession(session.uid, what, session.kind, 'home')}
      className={`min-h-15 flex-row items-center gap-3 py-2 active:opacity-70 ${first ? '' : 'border-t border-surface-3'}`}
    >
      <KindMark session={session} size="small" />
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="font-body-medium text-[14px] text-text" style={{ writingDirection: textDirection(what) }}>{what}</Text>
        <Text className="font-body text-xs text-text-muted">{[t.kinds[session.kind].name, when].filter(Boolean).join(' · ')}</Text>
      </View>
      <Text className="font-title-medium text-[15px] text-text" style={{ fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>
        {practiceResult(session, lang)}
      </Text>
    </Pressable>
  );
}
