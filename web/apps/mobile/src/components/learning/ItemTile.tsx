import { Pressable, Text, View } from 'react-native';
import type { KnowledgeItem } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { itemText } from '@edu-ai/core/lib/learningNames';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { ItemLineText } from './ItemLineText';
import { LevelMeter } from './LevelMeter';
import { TypeBadge } from './TypeBadge';

// An item as a tile (any type alike): its type and name, its line cut to 2
// lines (MathML drawn), its level at the bottom when it has one. Opens the item's sheet.
export function ItemTile({ item, lang, onOpen }: { item: KnowledgeItem; lang: AppLang; onOpen: () => void }) {
  const { name } = itemText(item, lang);

  return (
    <Pressable accessibilityRole="button" onPress={onOpen} className="gap-2 rounded-md bg-surface-2 p-3.5 active:scale-97 active:opacity-90">
      <View className="flex-row items-center gap-2">
        <TypeBadge type={item.type} lang={lang} />
        <Text numberOfLines={1} className="shrink font-body-semibold text-[14.5px] text-text" style={{ writingDirection: textDirection(name) }}>
          {name}
        </Text>
      </View>
      <ItemLineText item={item} lang={lang} fontSize={13} lineHeight={20} />
      {item.level && (
        <View className="pt-0.5">
          <LevelMeter level={item.level} lang={lang} />
        </View>
      )}
    </Pressable>
  );
}
