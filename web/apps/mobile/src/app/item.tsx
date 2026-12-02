import { useEffect, useState } from 'react';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { requireConnection } from '../lib/connection';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Text } from '../components/ui/text';
import { BookOpenIcon, CalendarIcon, SparkleIcon } from '../components/companion/icons';
import { useSailorColors, useSailorTheme, useThemeColors } from '../lib/theme';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSheetBottom, sheetMaxHeight } from '../lib/sheet';
import { SheetFrame } from '../components/ui/sheet-frame';
import { explainFor, itemSubjectKey } from '@edu-ai/core/api/knowledgeItem';
import { useItemPages, useLibraryTitles } from '@edu-ai/core/api/learning';
import { ITEM_PAGE_WORDS, itemDetails, itemText, topicLabel } from '@edu-ai/core/lib/learningNames';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import type { AppLang } from '@edu-ai/core/lang';
import { DifficultyChip, GemIcon } from '../components/learning/GemIcon';
import { itemGemFill } from '@edu-ai/core/api/bookDetails';
import { TypeBadge } from '../components/learning/TypeBadge';
import { Button } from '../components/ui/button';
import { getAppLang } from '../lib/appLanguage';
import { useScreenLayout } from '../lib/layout';
import { getOpenedItem } from '../lib/openedItem';
import { useSubjectInfo } from '../lib/subjects';
import { PresentationView } from '../components/learning/PresentationView';
import { ItemDetailsView } from '../components/learning/ItemDetailsView';
import { presentationView } from '@edu-ai/core/lib/presentation';
import { useLearnerUid } from '@edu-ai/core/api/knowledge';
import { useViewContext } from '@edu-ai/core/lib/viewContext';
import { practiceErrorText, startTestMe } from '@edu-ai/core/hooks/usePracticeStart';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { showMessage } from '../components/ui/message-dialog';
import { openPracticeSession } from '../lib/openedPractice';
import { textDirStyle } from '../lib/textDir';

const COPY = {
  ar: { book: 'الكتاب', learned: 'تعلّمته في', explain: 'اشرح' },
  en: { book: 'Book', learned: 'Learned', explain: 'Explain' },
} as const;

// An item opened, in a native sheet (the root layout's `item` screen, a form
// sheet): where it belongs (subject › topic), its type and level, its name,
// all it holds, its book and when it was learned; Explain (asks the
// companion, opening the conversation on its answer) and Open page (its
// book at its first page).
export default function ItemSheet() {
  const lang = getAppLang();
  const subjects = useSubjectInfo(lang);
  const t = COPY[lang];
  const colors = useThemeColors();
  const sailorItem = useSailorTheme(), itemPairs = useSailorColors().pairs;
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const sheetEnd = useSheetBottom(tablet);   // (above the collapsed deck)
  const { height: windowHeight } = useWindowDimensions();
  const opened = getOpenedItem();
  const item = opened?.item;
  const titles = useLibraryTitles(!!item?.resourceUid);
  const pages = useItemPages(item);
  const learner = useLearnerUid();
  const [testing, setTesting] = useState(false);
  // What the learner's looking at, sent with what they ask the companion (core's viewContext).
  useViewContext({ knowledgeItemUid: item?.uid });

  // Opened with nothing to show (e.g. restored after a reload): close.
  useEffect(() => {
    if (!item && router.canGoBack()) router.back();
  }, [item]);
  if (!item) return null;

  const { name } = itemText(item, lang);
  const view = presentationView(item);
  const openPage = (pageIndex: number) => {
    if (!item.resourceUid) return;
    router.dismiss();
    router.push({ pathname: '/book/[uid]', params: { uid: item.resourceUid, at: String(pageIndex) } });
  };
  const title = item.resourceUid ? titles.get(item.resourceUid) : undefined;
  const testMe = async () => {
    if (!learner || testing) return;
    setTesting(true);
    const started = await startTestMe(learner, item.uid, lang).catch((err: unknown) => {
      void showMessage({ tone: 'warning', title: PRACTICE_WORDS[lang].testMe, description: practiceErrorText(err, lang) });
      return undefined;
    });
    setTesting(false);
    if (started) openPracticeSession(started, name, 'quiz', 'sheet');
  };

  return (
    <SheetFrame>
    <ScrollView className="bg-surface" style={{ maxHeight: sheetMaxHeight(tablet, windowHeight) }} contentContainerClassName="gap-4 px-5 pt-7" contentContainerStyle={{ paddingBottom: sheetEnd }}>
      <View className="gap-2.5">
        <Text className="font-body-medium text-xs text-text-muted">
          {[itemSubjectKey(item, opened.topic) ? subjects.name(itemSubjectKey(item, opened.topic)!) : '', opened.topic || item.topicId ? topicLabel(opened.topic, lang, item.topicId) : '']
            .filter(Boolean)
            .join(' › ')}
        </Text>
        <View className="flex-row flex-wrap items-center gap-2.5">
          <TypeBadge type={item.type} lang={lang} />
        </View>
        {/* Its name, and at its end its difficulty and its gem (its level as
            the gem shows it, in the difficulty's colour: the web's). */}
        <View className="flex-row items-start gap-3">
          <Text accessibilityRole="header" className="flex-1 font-title text-[24px] leading-8 text-text" style={textDirStyle(textDirection(name))}>
            {name}
          </Text>
          <View className="mt-0.5 flex-row items-center gap-1.5">
            <DifficultyChip difficulty={item.difficulty} lang={lang} />
            <GemIcon size={30} fill={itemGemFill(item.level)} level={item.difficulty} />
          </View>
        </View>
      </View>

      {/* Its own view for the kinds that have one (core's
          presentationView, the web's PresentationView); else the generic
          shapes (itemDetails). */}
      <View className="gap-3.5 rounded-lg bg-surface-2 p-4">
        {view ? (
          <PresentationView view={view} lang={lang} />
        ) : (
          <ItemDetailsView details={itemDetails(item, lang)} lang={lang} />
        )}
      </View>

      {/* The book (its title, a book icon before it) and when it was
          learned (a calendar icon, the word, the date at the end): the web's. */}
      {(!!title || !!item.learnedAt) && (
        <View>
          {!!title && (
            <View accessible accessibilityLabel={`${t.book}: ${title}`} className="min-h-11 flex-row items-center gap-3">
              <BookOpenIcon color={colors['text-faint']} size={18} />
              <Text numberOfLines={1} className="flex-1 font-body text-[13px] text-text" style={textDirStyle(textDirection(title))}>
                {title}
              </Text>
            </View>
          )}
          {!!item.learnedAt && (
            <View className={`min-h-11 flex-row items-center gap-3 ${title ? 'border-t border-surface-3' : ''}`}>
              <CalendarIcon color={colors['text-faint']} size={18} />
              <Text className="flex-1 font-body text-[13px] text-text">{t.learned}</Text>
              <Text className="font-body text-[13px] text-text-muted">
                {new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en', { day: 'numeric', month: 'short' }).format(new Date(item.learnedAt))}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Test me: a short quiz on this item alone, its screen in the
          sheet's place (no start sheet: there's nothing to choose). */}
      <Button variant="secondary" loading={testing} onPress={() => void testMe()}>
        {PRACTICE_WORDS[lang].testMe}
      </Button>

      {/* Explain: on the accent's tint with the sparkle (the web's). */}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          // Asked, the panel opening on the live answer (core's, the web's).
          if (!explainToCompanion(explainFor(item), requireConnection)) return;
          router.dismiss();
        }}
        // (the kids' theme: on violet, round-ended, a step taller: the web's)
        className={`flex-row items-center justify-center gap-2 active:scale-97 ${sailorItem ? 'h-12 rounded-full' : 'h-13 rounded-button bg-accent-tint'}`}
        style={sailorItem ? { backgroundColor: itemPairs['violet-tint'] } : undefined}
      >
        <SparkleIcon color={sailorItem ? itemPairs['violet-ink'] : colors.accent} size={18} />
        <Text className={`font-body-semibold ${sailorItem ? 'text-[16px]' : 'text-[15px] text-accent'}`} style={sailorItem ? { color: itemPairs['violet-ink'] } : undefined}>{t.explain}</Text>
      </Pressable>

      {/* Read in the book: a button per page it's on, in book order (core's useItemPages). */}
      {pages.length > 0 && (
        <View className="gap-2">
          <Text className="font-body-medium text-[13px] text-text-muted">{ITEM_PAGE_WORDS[lang].readInBook}</Text>
          <View className="flex-row flex-wrap gap-2">
            {pages.map(page => (
              <Button
                key={page.pageIndex}
                variant="secondary"
                accessibilityLabel={ITEM_PAGE_WORDS[lang].openPage(page.label)}
                onPress={() => openPage(page.pageIndex)}
              >
                {ITEM_PAGE_WORDS[lang].page(page.label)}
              </Button>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
    </SheetFrame>
  );
}
