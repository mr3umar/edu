import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '../../components/ui/text';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePracticeSession } from '@edu-ai/core/hooks/usePracticeSession';
import { practiceErrorText, redoPractice } from '@edu-ai/core/hooks/usePracticeStart';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { useCompanionPick } from '../../companion/CompanionProvider';
import { RotateBackIcon, SparkleIcon } from '../../components/companion/icons';
import { Actions, useActionsRoom } from '../../components/practice/Actions';
import { FlashcardActions, FlashcardPane, flashcardActionRows } from '../../components/practice/FlashcardPane';
import { PracticePreparing } from '../../components/practice/PracticePreparing';
import { PracticeCard } from '../../components/practice/PracticeCard';
import { PracticeSummary } from '../../components/practice/PracticeSummary';
import { PracticeTop } from '../../components/practice/PracticeTop';
import { QuestionPane } from '../../components/practice/QuestionPane';
import { Button } from '../../components/ui/button';
import { showMessage } from '../../components/ui/message-dialog';
import { Notice } from '../../components/ui/notice';
import { getAppLang } from '../../lib/appLanguage';
import { requireConnection } from '../../lib/connection';
import { useScreenLayout } from '../../lib/layout';
import { useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { useSailorRing } from '../../lib/sailor';
import { CompanionFace } from '../../components/sailor/SeaMarks';

// A practice session (docs/practice.md; the canvas's Practice* artboards), a
// screen of its own over the stack (a tablet's: a centred card over the
// page, PracticeCard), the companion within reach in its corner (resting,
// eyes closed, while the learner works alone: core's). What happens
// is core's (usePracticeSession); this draws it.
// A flashcard's shape on a tablet: a card's, upright (5 by 7, as a playing
// card), as tall as the room lets it be, centred in the wider practice card.
const FLASHCARD_RATIO = 5 / 7;

export default function PracticeScreen() {
  const { uid = '', what = '', kind: askedKind } = useLocalSearchParams<{ uid: string; what?: string; kind?: 'quiz' | 'flashcards' }>();
  const lang = getAppLang();
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  // The kids' theme (the web's PracticeView `big`): bigger buttons, Explain on violet with the companion's face.
  const sailorBig = useSailorTheme(), sailorPairs = useSailorColors().pairs, sailorRingB = useSailorRing();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  // The session shown: the route's, then a restarted copy's in its place
  // (loaded here: replacing the route with itself didn't load it again).
  const [sessionUid, setSessionUid] = useState(uid);
  const p = usePracticeSession(sessionUid, lang);

  // The companion's idle bar folds to its corner icon, out of the answers'
  // way (it opens again with a tap, or with Explain).
  // Only as the screen opens (not each time the learner opens the bar).
  const panel = useCompanionPick(c => c.panel);
  const collapsePanel = useCompanionPick(c => c.collapsePanel);
  const [idleBar] = useState(() => !panel.collapsed && !panel.open && !panel.side);
  useEffect(() => {
    if (idleBar) collapsePanel();
  }, [idleBar, collapsePanel]);

  const placeholder = useLoadingPlaceholder(p.phase === 'loading', { delayMs: 150 });

  // Leaving with something done: end it now (its summary) or carry on later.
  const close = async () => {
    if (p.phase === 'done' || p.phase === 'failed' || !p.started) {
      router.back();
      return;
    }
    const choice = await showMessage({
      title: t.leaveTitle,
      description: t.leaveText,
      actions: [
        { id: 'finish', label: t.finishNow },
        { id: 'later', label: t.later, variant: 'secondary' },
        { id: 'stay', label: t.stay, variant: 'secondary' },
      ],
    });
    if (choice === 'finish') void p.finish();
    else if (choice === 'later') router.back();
  };

  // Explain the question's (or card's) first item: the companion answers in
  // its panel, over the practice (which stays).
  const explainItem = (itemUid: string | undefined) => {
    if (!itemUid) return;
    explainToCompanion({ knowledgeItemUid: itemUid }, requireConnection);
  };

  // Do it again: the same session, cleared (the server's copy), in this one's place.
  const redo = () => {
    const session = p.session;
    if (!session) return;
    redoPractice(session.uid, session.kind).then(
      next => {
        setSessionUid(next);
        router.setParams({ uid: next });
      },
      (err: unknown) => void showMessage({ tone: 'warning', title: t.practice, description: practiceErrorText(err, lang) }),
    );
  };

  const question = p.question;
  // An order question's step being dragged: the page holds still.
  const [dragging, setDragging] = useState(false);
  // A card keeps the ratings' room from the start, so it's the same height
  // turned or not (the footer's height never changes).
  const actionsRows = p.phase === 'card' ? flashcardActionRows(tablet) : p.phase === 'done' ? 2 : 1;
  const room = useActionsRoom(actionsRows);
  const last = p.index >= p.total - 1;

  return (
    <PracticeCard onOutside={() => void close()} label={t.close}>
    <View className="flex-1 bg-bg" style={{ paddingTop: tablet ? 16 : insets.top + 12 }}>
      <View className={`flex-1 ${tablet ? 'px-5' : 'px-3.5'}`}>
        <PracticeTop
          lang={lang}
          onClose={() => void close()}
          index={p.phase === 'card' || p.phase === 'question' ? p.index : undefined}
          total={p.total}
          questions={p.kind === 'quiz' && p.phase === 'question' ? p.questions : undefined}
        />

        {p.phase === 'loading' && placeholder !== 'hidden' && (
          <View className="flex-1" style={{ opacity: placeholder === 'leaving' ? 0 : 1 }}>
            <PracticePreparing title={t.preparing[p.kind ?? askedKind ?? 'quiz']} line={t.preparingLine} />
          </View>
        )}

        {p.phase === 'failed' && (
          <View className="pt-4">
            <Notice text={p.loadError ?? ''} action={{ label: t.tryAgain, onPress: p.retry }} />
          </View>
        )}

        {p.phase === 'card' && p.card && (
          // A tablet's: a card's shape (FLASHCARD_RATIO), centred.
          <Animated.View key={p.card.uid} entering={FadeIn.duration(180)} className="flex-1 pt-4" style={{ paddingBottom: room }}>
            <View style={tablet ? { height: '100%', maxWidth: '100%', aspectRatio: FLASHCARD_RATIO, alignSelf: 'center' } : { flex: 1 }}>
              <FlashcardPane card={p.card} flipped={p.flipped} onFlip={p.flip} lang={lang} />
            </View>
          </Animated.View>
        )}

        {p.phase === 'question' && question && (
          <>
            <ScrollView key={question.uid} scrollEnabled={!dragging} className="flex-1" contentContainerClassName="pt-4" contentContainerStyle={{ paddingBottom: room }} keyboardShouldPersistTaps="handled">
              <Animated.View entering={FadeIn.duration(180)}>
                <QuestionPane
                  question={question}
                  draft={p.draft}
                  setDraft={p.setDraft}
                  answered={p.answered}
                  hintOpen={p.hintOpen}
                  onHint={p.openHint}
                  onSkip={() => void p.skip()}
                  busy={!!p.busy}
                  scope={what}
                  lang={lang}
                  onDragging={setDragging}
                />
              </Animated.View>
            </ScrollView>
          </>
        )}

        {/* What went wrong, just over the buttons (where the learner looks). */}
        {(p.phase === 'card' || p.phase === 'question') && !!p.actionError && (
          <Text accessibilityLiveRegion="polite" className="absolute inset-x-3.5 rounded-lg bg-warning-tint p-3.5 font-body text-[14px] leading-6 text-warning-ink" style={{ bottom: room }}>
            {p.actionError}
          </Text>
        )}

        {p.phase === 'done' && p.session && (
          <Animated.View entering={FadeIn.duration(240)} className="flex-1">
            <PracticeSummary session={p.session} what={what} itemsByUid={p.itemsByUid} lang={lang} bottom={room} />
          </Animated.View>
        )}
      </View>

      {/* The buttons, at the screen's bottom beside the companion's corner
          icon (placed from the screen's edges, as it is); a tablet's, in its card. */}
      {p.phase === 'card' && p.card && (
        <FlashcardActions turned={p.turned} onFlip={p.flip} onRate={rating => void p.rate(rating)} busy={p.busy === 'rate'} lang={lang} />
      )}
      {p.phase === 'question' && question && (
        <Actions>
          {p.answered ? (
            <View className="flex-row gap-2">
              {!!question.knowledgeItemUids[0] && (
                // (the kids' theme: on violet with the companion's face)
                <Button variant="tonal" big={sailorBig} className={sailorBig ? '' : 'bg-accent-tint'} style={sailorBig ? { backgroundColor: sailorPairs['violet-tint'] } : undefined} onPress={() => explainItem(question.knowledgeItemUids[0])}>
                  {sailorBig ? <CompanionFace size={26} /> : <SparkleIcon color={colors.accent} size={16} />}
                  <Text className={`font-body-semibold ${sailorBig ? 'text-[17px]' : 'text-[15px] text-accent'}`} style={sailorBig ? { color: sailorPairs['violet-ink'] } : undefined}>{t.explain}</Text>
                </Button>
              )}
              <Button big={sailorBig} className="flex-1" onPress={p.next}>{last ? t.seeResult : t.next}</Button>
            </View>
          ) : (
            <Button big={sailorBig} loading={p.busy === 'check'} disabled={!p.canCheck} onPress={() => void p.check()}>
              {p.busy === 'check' ? t.checking : t.check}
            </Button>
          )}
        </Actions>
      )}
      {p.phase === 'done' && p.session && (
        <Actions>
          <Button big={sailorBig} onPress={() => router.back()}>{t.done}</Button>
          {/* The same session again, cleared: «أعد التمرين» opened from a list, «تدرّب مرة أخرى» just finished
              (the kids' theme: the hairline instead of the edge). */}
          <Button variant="secondary" big={sailorBig} className={sailorBig ? 'border-0' : ''} style={sailorBig && sailorRingB ? { boxShadow: sailorRingB } : undefined} onPress={redo}>
            <RotateBackIcon color={colors.text} size={18} />
            <Text className={sailorBig ? 'font-body-semibold text-[17px] text-text' : 'font-body-medium text-[15px] text-text'}>{p.endedBefore ? t.redo : t.again}</Text>
          </Button>
        </Actions>
      )}
    </View>
    </PracticeCard>
  );
}
