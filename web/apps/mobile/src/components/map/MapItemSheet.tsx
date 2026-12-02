import { View } from 'react-native';
import { Text } from '../ui/text';
import type { AppLang } from '@edu-ai/core/lang';
import type { ItemDifficulty } from '@edu-ai/core/api/knowledgeItem';
import { SAILOR_MAP_WORDS } from '@edu-ai/core/lib/sailorMap3d/demoRoute';
import type { GemFill } from '@edu-ai/core/lib/sailorMap3d/model';
import { BottomSheet } from '../ui/bottom-sheet';
import { Button } from '../ui/button';
import { DifficultyChip, GemIcon } from '../learning/GemIcon';

// (`where`: its topic and its island or section, the line under its name)
export type MapItem = { name: string; topic: string; where: string; fill: GemFill; difficulty: ItemDifficulty };

// An item tapped on a subject's map, in both looks (Sailor's 3D islands, the standard look's mind map; the web's
// components/map/MapItemSheet): its gem, name, where it is, its state and difficulty, a short note, Practise and Open
// in the book (dummy details for now: the map's data is a demo).
export function MapItemSheet({ item, onClose, lang }: { item: MapItem | null; onClose: () => void; lang: AppLang }) {
  const w = SAILOR_MAP_WORDS[lang];
  if (!item) return null;
  return (
    <BottomSheet title={item.name} onClose={onClose}>
      {() => (
        <View className="gap-4 px-6 pb-6 pt-2">
          <View className="flex-row items-center gap-3">
            <GemIcon size={40} fill={item.fill === 'none' ? 'empty' : item.fill} level={item.difficulty} />
            <View className="shrink">
              <Text className="font-body-semibold text-[20px] text-text">{item.name}</Text>
              <Text className="font-body text-[13px] text-text-muted">{item.where}</Text>
            </View>
          </View>
          <View className="flex-row flex-wrap items-center gap-2">
            <View className="rounded-full bg-surface-2 px-3 py-1"><Text className="font-body-medium text-[13px] text-text">{w.state[item.fill]}</Text></View>
            {/* its difficulty, in its gem's colour (the web's) */}
            <DifficultyChip difficulty={item.difficulty} lang={lang} />
          </View>
          <Text className="font-body text-[15px] leading-6 text-text">{w.about(item.name, item.topic)}</Text>
          <View className="flex-row flex-wrap gap-2">
            <Button disabled>{`${w.practise} · ${w.soon}`}</Button>
            <Button variant="tonal" disabled>{`${w.read} · ${w.soon}`}</Button>
          </View>
        </View>
      )}
    </BottomSheet>
  );
}
