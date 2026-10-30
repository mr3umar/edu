import { useEffect, useState } from 'react';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { requireConnection } from '../lib/connection';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sheetBottom, sheetMaxHeight } from '../lib/sheet';
import { SheetFrame } from '../components/ui/sheet-frame';
import { explainFor } from '@edu-ai/core/api/knowledgeItem';
import { useLibraryTitles } from '@edu-ai/core/api/learning';
import { itemDetails, itemText, topicLabel, type ItemDetail } from '@edu-ai/core/lib/learningNames';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import type { AppLang } from '@edu-ai/core/lang';
import { LevelMeter } from '../components/learning/LevelMeter';
import { TypeBadge } from '../components/learning/TypeBadge';
import { Button } from '../components/ui/button';
import { getAppLang } from '../lib/appLanguage';
import { useScreenLayout } from '../lib/layout';
import { plainText } from '../lib/itemLine';
import { looksLikeHtml } from '@edu-ai/core/lib/richText';
import { useThemeColors } from '../lib/theme';
import { getOpenedItem } from '../lib/openedItem';
import { useSubjectInfo } from '../lib/subjects';
import { HtmlView } from '../components/HtmlView';
import { useLearnerUid } from '@edu-ai/core/api/knowledge';
import { practiceErrorText, startPractice } from '@edu-ai/core/hooks/usePracticeStart';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { showMessage } from '../components/ui/message-dialog';
import { openPracticeSession } from '../lib/openedPractice';

// Test me's questions on one item.
const TEST_ME_COUNT = 3;

const COPY = {
  ar: { book: 'الكتاب', learned: 'تعلّمته في', mathInBook: 'تظهر المعادلة في صفحة الكتاب.', openPage: 'افتح الصفحة', explain: 'اشرح' },
  en: { book: 'Book', learned: 'Learned', mathInBook: 'The formula shows on the book’s page.', openPage: 'Open page', explain: 'Explain' },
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
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const { height: windowHeight } = useWindowDimensions();
  const opened = getOpenedItem();
  const item = opened?.item;
  const titles = useLibraryTitles(!!item?.resourceUid);
  const learner = useLearnerUid();
  const [testing, setTesting] = useState(false);

  // Opened with nothing to show (e.g. restored after a reload): close.
  useEffect(() => {
    if (!item && router.canGoBack()) router.back();
  }, [item]);
  if (!item) return null;

  const { name } = itemText(item, lang);
  const firstPage = item.pageIndexes?.[0];
  const openPage = () => {
    if (!item.resourceUid || firstPage === undefined) return;
    router.dismiss();
    router.push({ pathname: '/book/[uid]', params: { uid: item.resourceUid, at: String(firstPage) } });
  };
  const title = item.resourceUid ? titles.get(item.resourceUid) : undefined;
  const testMe = async () => {
    if (!learner || testing) return;
    setTesting(true);
    const started = await startPractice('quiz', { userUid: learner, scope: { knowledgeItemUids: [item.uid] }, count: TEST_ME_COUNT, lang }).catch((err: unknown) => {
      void showMessage({ tone: 'warning', title: PRACTICE_WORDS[lang].testMe, description: practiceErrorText(err, lang) });
      return undefined;
    });
    setTesting(false);
    if (started) openPracticeSession(started, name, 'quiz', 'sheet');
  };

  return (
    <SheetFrame>
    <ScrollView className="bg-surface" style={{ maxHeight: sheetMaxHeight(tablet, windowHeight) }} contentContainerClassName="gap-4 px-5 pt-7" contentContainerStyle={{ paddingBottom: sheetBottom(insets.bottom, tablet) }}>
      <View className="gap-2.5">
        <Text className="font-body-medium text-xs text-text-muted">
          {subjects.name(item.subjectKey)}
          {(opened.topic || item.topicId) && ` › ${topicLabel(opened.topic, lang, item.topicId)}`}
        </Text>
        <View className="flex-row flex-wrap items-center gap-2.5">
          <TypeBadge type={item.type} lang={lang} />
          {item.level && <LevelMeter level={item.level} lang={lang} withName />}
        </View>
        <Text accessibilityRole="header" className="font-title text-[24px] leading-8 text-text" style={{ writingDirection: textDirection(name) }}>
          {name}
        </Text>
      </View>

      <View className="gap-3.5 rounded-lg bg-surface-2 p-4">
        {itemDetails(item, lang).map((detail, i) => (
          <Detail key={i} detail={detail} lang={lang} mathInBook={t.mathInBook} />
        ))}
      </View>

      {(!!title || !!item.learnedAt) && (
        <View>
          {!!title && (
            <View className="min-h-11 flex-row items-center justify-between gap-3 border-b border-surface-3">
              <Text className="font-body text-[13px] text-text-muted">{t.book}</Text>
              <Text numberOfLines={1} className="shrink font-body-medium text-[13px] text-text">
                {title}
              </Text>
            </View>
          )}
          {!!item.learnedAt && (
            <View className="min-h-11 flex-row items-center justify-between gap-3">
              <Text className="font-body text-[13px] text-text-muted">{t.learned}</Text>
              <Text className="font-body-medium text-[13px] text-text">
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

      <View className="flex-row gap-2.5">
        <Button
          variant="secondary"
          className="flex-1"
          onPress={() => {
            // Asked, the panel opening on the live answer (core's, the web's).
            if (!explainToCompanion(explainFor(item), requireConnection)) return;
            router.dismiss();
          }}
        >
          {t.explain}
        </Button>
        {!!item.resourceUid && firstPage !== undefined && (
          <Button className="flex-1" onPress={openPage}>
            {t.openPage}
          </Button>
        )}
      </View>
    </ScrollView>
    </SheetFrame>
  );
}

// One thing the item holds, under its label: a text in its own direction, a
// formula (MathML drawn by HtmlView, the web's way; in an app built without
// the web view, it says it's on the book's page), or numbered steps.
function Detail({ detail, lang, mathInBook }: { detail: ItemDetail; lang: AppLang; mathInBook: string }) {
  const colors = useThemeColors();
  return (
    <View className="gap-1">
      <Text className="font-body-semibold text-[11px] text-text-faint">{detail.label[lang]}</Text>
      {detail.kind === 'text' && (
        <Text className="font-body text-[14.5px] leading-6 text-text" style={{ writingDirection: textDirection(detail.text) }}>
          {looksLikeHtml(detail.text) ? plainText(detail.text) : detail.text}
        </Text>
      )}
      {detail.kind === 'math' &&
        (looksLikeHtml(detail.html) ? (
          <HtmlView
            content={{ html: detail.html }}
            color={colors.text}
            fontSize={17}
            lineHeight={28}
            align="center"
            fallback={<Text className="font-body text-[13px] text-text-muted">{mathInBook}</Text>}
          />
        ) : (
          <Text className="py-1 text-center font-body-medium text-[17px] text-text" style={{ writingDirection: 'ltr' }}>
            {detail.html}
          </Text>
        ))}
      {detail.kind === 'steps' &&
        detail.steps.map((step, j) => (
          <View key={j} className="flex-row gap-2">
            <Text className="font-body-medium text-[14.5px] leading-6 text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>
              {j + 1}.
            </Text>
            <Text className="shrink font-body text-[14.5px] leading-6 text-text" style={{ writingDirection: textDirection(step) }}>
              {step}
            </Text>
          </View>
        ))}
    </View>
  );
}
