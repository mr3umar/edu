import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import type { KnowledgeItem } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { itemText } from '@edu-ai/core/lib/learningNames';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { ItemLineText } from './ItemLineText';
import { GemIcon } from './GemIcon';
import { itemGemFill } from '@edu-ai/core/api/bookDetails';
import { TypeBadge } from './TypeBadge';
import { textDirStyle } from '../../lib/textDir';

// An item as a tile (any type alike): its type and name, its line cut to 2
// lines (MathML drawn), its gem at the line's end (its level as the gem
// shows it, in its difficulty's colour: the web's ItemTile). Opens the item's sheet.
// `tone`: its fill on a tinted sheet (the docked sheet's, as ItemSummaryCard's).
export function ItemTile({ item, lang, onOpen, tone }: { item: KnowledgeItem; lang: AppLang; onOpen: () => void; tone?: string }) {
  const { name } = itemText(item, lang);

  return (
    <Pressable accessibilityRole="button" onPress={onOpen} className="gap-2 rounded-md bg-surface-2 p-3.5 active:scale-97 active:opacity-90" style={tone ? { backgroundColor: tone } : undefined}>
      <View className="flex-row items-center gap-2">
        <TypeBadge type={item.type} lang={lang} />
        <Text numberOfLines={1} className="shrink font-body-semibold text-[14.5px] text-text" style={textDirStyle(textDirection(name))}>
          {name}
        </Text>
      </View>
      <View className="flex-row items-end gap-2">
        <View className="flex-1">
          <ItemLineText item={item} lang={lang} fontSize={13} lineHeight={20} />
        </View>
        <GemIcon size={20} fill={itemGemFill(item.level)} level={item.difficulty} />
      </View>
    </Pressable>
  );
}
