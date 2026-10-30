import { memo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { usePanelListScroll } from './panelScroll';
import { pageTopicGroups } from '@edu-ai/core/api/knowledge';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { requireConnection } from '../../lib/connection';
import { explainKnowledge, getCurrentBookUid, getCurrentPage, getCurrentPageIndex } from '@edu-ai/core/api/books';
import { analyzePage, usePageAnalysis } from '@edu-ai/core/api/pageAnalysis';
import { messageForCode } from '@edu-ai/core/api/rest/apiError';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { Button } from '../ui/button';
import { explainFor } from '@edu-ai/core/api/knowledgeItem';
import type { PageKnowledge } from '@edu-ai/core/api/knowledge';
import { itemText, topicLabel } from '@edu-ai/core/lib/learningNames';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useCompanion } from '../../companion/CompanionProvider';
import { getAppLang } from '../../lib/appLanguage';
import { ItemLineText } from '../learning/ItemLineText';
import { useThemeColors } from '../../lib/theme';
import { LevelMeter } from '../learning/LevelMeter';
import { TypeBadge } from '../learning/TypeBadge';
import { COMPANION_COPY } from './copy';
import { SparkleIcon } from './icons';

// The panel's knowledge tab in the reader (docs/knowledge.md, See what the
// page teaches): the open page's items under their topics (in the topics'
// order, those without one last), each its type, name, line and level, and
// Explain (asks the companion, the conversation showing its answer).
// `knowledge` is the page's (usePageKnowledge, from the panel).
export const KnowledgeArea = memo(function KnowledgeArea({ knowledge }: { knowledge: PageKnowledge | undefined }) {
  const lang = getAppLang();
  // At its top, a drag down moves the panel (panelScroll).
  const listScroll = usePanelListScroll();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const companion = useCompanion();
  const page = getCurrentPage();
  const analysis = usePageAnalysis(page?.uid);

  if (!knowledge) {
    if (page && (!page.analysisTaskUid || analysis.status !== 'idle')) return <AnalyzePrompt />;
    return <Text className="py-6 text-center font-body text-sm text-text-muted">{t.knowledgeEmpty}</Text>;
  }

  // Under their topics, in the topics' order (core's, the web's).
  const groups = pageTopicGroups(knowledge.items, knowledge.topics);

  return (
    <ScrollView
      {...listScroll}
      className="flex-1" contentContainerClassName="gap-4 pb-2 pt-3">
      {groups.map(({ topic, items }) => (
        <View key={topic?.uid || 'other'} className="gap-2">
          <Text className="px-1 font-body-semibold text-[13px] text-text-muted">
            {topic ? topicLabel(topic, lang) : t.other} · {items.length}
          </Text>
          {items.map(item => {
            const { name } = itemText(item, lang);
            return (
              <View key={item.uid} className="flex-row items-center gap-3 rounded-md bg-surface-2 p-3">
                <View className="flex-1 gap-1.5">
                  <View className="flex-row items-center gap-2">
                    <TypeBadge type={item.type} lang={lang} />
                    <Text numberOfLines={1} className="shrink font-body-semibold text-[14px] text-text" style={{ writingDirection: textDirection(name) }}>
                      {name}
                    </Text>
                  </View>
                  <ItemLineText item={item} lang={lang} fontSize={12.5} lineHeight={20} />
                  <LevelMeter level={item.level} lang={lang} />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t.explain}: ${name}`}
                  onPress={() => {
                    // Asked, the panel on the live answer (core's, the web's).
                    explainToCompanion(explainFor(item), requireConnection);
                  }}
                  className="size-10 items-center justify-center rounded-full bg-surface active:scale-97"
                >
                  <SparkleIcon color={colors.accent} size={18} />
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
});

// A page not analysed yet (docs/knowledge.md, Analyse a page): what's on it
// is found by analysing it (core's pageAnalysis), offered here, its progress
// shown as it runs (a spinner, without flicker); a failure or LOCKED (being
// analysed already) with Try again.
function AnalyzePrompt() {
  const lang = getAppLang();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const page = getCurrentPage();
  const state = usePageAnalysis(page?.uid);
  const working = state.status === 'starting' || state.status === 'running';
  const spinner = useLoadingPlaceholder(working) !== 'hidden';
  const text = working || spinner
    ? t.analyzing
    : state.status === 'completed'
      ? t.finding
      : state.status === 'failed'
        ? t.analysisFailed
        : state.status === 'locked'
          ? messageForCode('LOCKED', lang)
          : state.status === 'error'
            ? messageForCode(state.code, lang, state.description)
            : t.notAnalysed;
  const again = state.status === 'failed' || state.status === 'locked' || state.status === 'error';
  const start = () => {
    const bookUid = getCurrentBookUid();
    const pageIndex = getCurrentPageIndex();
    if (page && bookUid && pageIndex !== undefined) void analyzePage({ pageUid: page.uid, pageIndex, bookUid });
  };

  return (
    <View className="flex-1 items-center justify-center gap-3 px-4" accessibilityLiveRegion="polite">
      {spinner && <ActivityIndicator color={colors['text-muted']} />}
      <Text className="text-center font-body text-sm leading-6 text-text-muted">{text}</Text>
      {!working && !spinner && state.status !== 'completed' && (
        <Button variant="tonal" onPress={start}>
          {again ? t.tryAgain : t.analyze}
        </Button>
      )}
    </View>
  );
}
