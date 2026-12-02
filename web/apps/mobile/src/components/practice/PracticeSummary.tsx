import { useSailor } from '../../lib/appStyle';
import { ScrollView, View } from 'react-native';
import { Text } from '../ui/text';
import type { FlashcardRating, FlashcardsExtra, PracticeSession, QuizExtra } from '@edu-ai/core/api/practice';
import type { KnowledgeItem } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { itemText } from '@edu-ai/core/lib/learningNames';
import { practiceItemChanges, practiceLearned, practiceLearnedUids, practiceTime } from '@edu-ai/core/lib/practiceList';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { GemIcon } from '../learning/GemIcon';
import { itemGemFill } from '@edu-ai/core/api/bookDetails';
import { useThemeColors, type ThemeColors } from '../../lib/theme';
import { textDirStyle } from '../../lib/textDir';

const RATINGS: FlashcardRating[] = ['again', 'hard', 'good', 'easy'];
// (the kids' theme: Easy in the flag's violet)
const ratingColor = (rating: FlashcardRating, colors: ThemeColors, sailor = false) =>
  ({ again: colors.warning, hard: colors['border-strong'], good: colors.live, easy: sailor ? '#8E78FF' : colors['accent-fill'] })[rating];
const LEVEL_RANK = { low: 1, medium: 2, high: 3 } as const;

// A session's last screen (the canvas's PracticeFlashcardsDone /
// PracticeQuizDone): the big number (cards reviewed, or the score of the
// questions), how the cards were rated, items newly learned and the time,
// and each item's level before → after. `bottom`: room for the actions.
export function PracticeSummary({ session, what, itemsByUid, lang, bottom }: {
  session: PracticeSession;
  what: string;
  itemsByUid: ReadonlyMap<string, KnowledgeItem>;
  lang: AppLang;
  bottom: number;
}) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const quiz = session.kind === 'quiz';
  const extra = session.extra as (FlashcardsExtra & QuizExtra) | undefined;
  const total = extra?.total ?? session.count;
  const done = extra?.done ?? 0;
  const score = extra?.score ?? 0;
  // Western digits, a half kept (7.5).
  const shownScore = Number.isInteger(score) ? String(score) : score.toFixed(1);
  const ratings = extra?.ratings;
  const rated = ratings ? RATINGS.reduce((sum, r) => sum + (ratings[r] ?? 0), 0) : 0;
  // Its items' levels before → after, and how many it made learned (core's).
  const changes = practiceItemChanges(session);
  const newlyLearned = practiceLearned(session);
  const learnedUids = new Set(practiceLearnedUids(session));

  const sailor = useSailor();
  return (
    <ScrollView className="flex-1" contentContainerClassName="gap-3 pt-2" contentContainerStyle={{ paddingBottom: bottom }}>
      {/* No picture over the result (the user, 2026-11-25, the web's): the sea scene read as noise at this size,
          and the painted kit may not stay — the number carries the screen in both looks. */}
      <View className="items-center gap-1 pb-1 pt-2">
        <Text className="text-center font-body text-[15px] text-text-muted" style={textDirStyle(textDirection(what))}>
          {quiz ? t.quizDone(what) : t.cardsDone(what)}
        </Text>
        <Text className="font-title-medium text-[72px] leading-[76px] tracking-tighter text-text" style={{ fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>
          {quiz ? `${shownScore} / ${total}` : String(done)}
        </Text>
        <Text className="font-body-medium text-[16px] text-text">{quiz ? t.scoreLine(score, total) : t.cardsReviewed}</Text>
      </View>

      {!quiz && ratings && rated > 0 && (
        <View className="gap-3 rounded-xl bg-surface p-4.5">
          <Text className="font-body-semibold text-[15px] text-text">{t.howRecalled}</Text>
          <View accessible accessibilityLabel={RATINGS.map(r => `${t.ratings[r].name} ${ratings[r] ?? 0}`).join(lang === 'ar' ? '، ' : ', ')} className="h-3 flex-row gap-0.5 overflow-hidden rounded-full">
            {RATINGS.filter(r => (ratings[r] ?? 0) > 0).map(r => (
              <View key={r} style={{ flex: ratings[r], backgroundColor: ratingColor(r, colors, sailor) }} />
            ))}
          </View>
          <View className="flex-row flex-wrap gap-x-3.5 gap-y-2">
            {RATINGS.map(r => (
              <View key={r} className="flex-row items-center gap-1.5">
                <View className="size-2.5 rounded-full" style={{ backgroundColor: ratingColor(r, colors, sailor) }} />
                <Text className="font-body text-[13px] text-text">
                  {t.ratings[r].name} <Text style={{ fontVariant: ['tabular-nums'] }}>{ratings[r] ?? 0}</Text>
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View className="flex-row gap-2.5">
        <Stat
          label={t.newlyLearned}
          value={`+${newlyLearned}`}
          // The knowledge gem by what's newly learned (faint with none).
          icon={<View style={{ opacity: newlyLearned ? 1 : 0.4 }}><GemIcon size={24} /></View>}
          line={t.items(newlyLearned)}
          tinted={newlyLearned > 0}
        />
        <Stat label={t.time} value={practiceTime(session.durationSeconds, lang)} line={t.fromStart} />
      </View>

      {changes.length > 0 && (
        <View className="rounded-xl bg-surface px-4.5 pb-1.5 pt-4">
          <Text className="pb-1.5 font-body-semibold text-[15px] text-text">{t.itemsInIt}</Text>
          {changes.map(change => {
            const item = itemsByUid.get(change.knowledgeItemUid);
            const name = item ? itemText(item, lang).name : '';
            const learned = learnedUids.has(change.knowledgeItemUid) || (!!change.to && LEVEL_RANK[change.to] >= 2 && (!change.from || LEVEL_RANK[change.from] < 2));
            return (
              <View key={change.knowledgeItemUid} className="min-h-12 flex-row items-center gap-2.5 border-t border-surface-3">
                <Text numberOfLines={2} className="flex-1 font-body-medium text-[14px] text-text" style={textDirStyle(textDirection(name))}>{name}</Text>
                {/* Its knowledge before and after, as the gem shows it everywhere. */}
                <GemIcon size={20} fill={itemGemFill(change.from)} level={item?.difficulty} />
                <Text className="font-body text-12 text-text-faint">{lang === 'ar' ? '←' : '→'}</Text>
                <GemIcon size={20} fill={itemGemFill(change.to)} level={item?.difficulty} />
                {learned && (
                  <View className="h-6 justify-center rounded-full bg-live-tint px-2">
                    <Text className="font-body-semibold text-11 text-live-ink">{t.learnedIt}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

// `icon`: beside the value.
function Stat({ label, value, icon, line, tinted = false }: { label: string; value: string; icon?: React.ReactNode; line: string; tinted?: boolean }) {
  return (
    <View className={`flex-1 gap-0.5 rounded-xl p-4 ${tinted ? 'bg-live-tint' : 'bg-surface'}`}>
      <Text className={`font-body text-[13px] ${tinted ? 'text-live-ink' : 'text-text-muted'}`}>{label}</Text>
      <View className="flex-row items-center gap-2">
        <Text className={`font-title-medium text-[30px] leading-9 ${tinted ? 'text-live-ink' : 'text-text'}`} style={{ fontVariant: ['tabular-nums'] }}>{value}</Text>
        {icon}
      </View>
      <Text className={`font-body text-12 ${tinted ? 'text-live-ink' : 'text-text-muted'}`}>{line}</Text>
    </View>
  );
}
