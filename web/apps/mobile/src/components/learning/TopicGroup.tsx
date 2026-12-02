import { View } from 'react-native';
import { Text } from '../ui/text';
import type { KnowledgeItem } from '@edu-ai/core/api/learning';
import { useTopicGroup } from '@edu-ai/core/hooks/useSubjectTopics';
import type { KnowledgeTopic } from '@edu-ai/core/api/knowledgeItem';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import type { AppLang } from '@edu-ai/core/lang';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { Button } from '../ui/button';
import { ItemTile } from './ItemTile';
import { PracticeButton } from './PracticeButton';
import { topicsScope } from '@edu-ai/core/api/practice';
import { TileGrid } from '../ui/tile-grid';
import { useScreenLayout } from '../../lib/layout';
import { textDirStyle } from '../../lib/textDir';

const COPY = {
  ar: {
    itemsCount: (n: number) => (n === 1 ? 'عنصر واحد' : n === 2 ? 'عنصران' : n <= 10 ? `${n} عناصر` : `${n} عنصراً`),
    showAll: (n: number) => `عرض الكل (${n})`,
    showMore: 'عرض المزيد',
    showLess: 'عرض أقل',
    retry: 'حاول مرة أخرى',
  },
  en: {
    itemsCount: (n: number) => (n === 1 ? '1 item' : `${n} items`),
    showAll: (n: number) => `Show all ${n}`,
    showMore: 'Show more',
    showLess: 'Show less',
    retry: 'Try again',
  },
} as const;


// A topic on the subject page (as the web's TopicGroup, docs/learning.md,
// Browse a subject's topics): its name, description and count, and its items
// as tiles: the first few from the subject's request; Show all asks for the
// topic alone (30 at a time, the first few staying while it loads), Show
// less closes them.
export function TopicGroup({
  subjectKey,
  topicUid,
  count,
  previewItems,
  knownTopic,
  lang,
  onOpen,
}: {
  subjectKey: string;
  topicUid?: string;
  count: number;
  previewItems: KnowledgeItem[];
  knownTopic?: KnowledgeTopic;
  lang: AppLang;
  onOpen: (item: KnowledgeItem, topic?: KnowledgeTopic) => void;
}) {
  const t = COPY[lang];
  // Its tiles, and Show all / more / less (core's, the web's).
  const group = useTopicGroup({ subjectKey, topicUid, count, previewItems, knownTopic, lang });
  const { topic, name, description, failed } = group;
  const shown = group.items;
  // A tablet: two tiles across.
  const { tablet } = useScreenLayout();

  return (
    <View accessibilityLabel={name} className="gap-3.5 rounded-xl bg-surface p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="shrink gap-1">
          <Text accessibilityRole="header" className="font-body-semibold text-base text-text" style={textDirStyle(textDirection(name))}>
            {name}
          </Text>
          {!!description && (
            <Text numberOfLines={2} className="font-body text-[13px] leading-5 text-text-muted" style={textDirStyle(textDirection(description))}>
              {description}
            </Text>
          )}
        </View>
        <View className="items-end gap-2">
          <Text className="pt-0.5 font-body-medium text-xs text-text-faint">{t.itemsCount(count)}</Text>
          {/* Practise the topic (on the subject page; a topic of its own uid). */}
          {!!topicUid && <PracticeButton entry={{ from: 'scope', scope: topicsScope([topicUid], subjectKey), what: name }} what={name} lang={lang} />}
        </View>
      </View>

      {shown.length > 0 && (
        <TileGrid columns={tablet ? 2 : 1} gap={8}>
          {shown.map(item => (
            <ItemTile key={item.uid} item={item} lang={lang} onOpen={() => onOpen(item, topic)} />
          ))}
        </TileGrid>
      )}

      {failed && <Text className="font-body text-[13px] text-danger-ink">{errorMessage(group.error, lang)}</Text>}

      {group.canShowAll || group.canShowLess ? (
        <View className="flex-row flex-wrap justify-center gap-2">
          {group.canShowAll && (
            <Button variant="tonal" onPress={group.showAll} loading={group.showingAll}>
              {t.showAll(count)}
            </Button>
          )}
          {failed && (
            <Button variant="tonal" onPress={group.retry}>
              {t.retry}
            </Button>
          )}
          {group.canShowMore && !failed && (
            <Button variant="tonal" onPress={group.showMore} loading={group.loadingMore}>
              {t.showMore}
            </Button>
          )}
          {group.canShowLess && (
            <Button variant="link" onPress={group.showLess}>
              {t.showLess}
            </Button>
          )}
        </View>
      ) : null}
    </View>
  );
}
