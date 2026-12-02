import { View } from 'react-native';
import { Text } from '../ui/text';
import type { KnowledgeLevel } from '@edu-ai/core/api/knowledgeItem';
import { LEVEL_NAMES } from '@edu-ai/core/lib/learningNames';
import type { AppLang } from '@edu-ai/core/lang';

// The names are core's (the same on every platform).
const LABELS = LEVEL_NAMES;
const STEPS: Record<KnowledgeLevel, number> = { low: 1, medium: 2, high: 3 };

// The learner's level on an item, as on the web (docs/learning.md, Level
// meter): three short bars, as many lit as the level; its name for screen
// readers, or beside the bars (`withName`).
export function LevelMeter({ level, lang, withName = false }: { level: KnowledgeLevel | undefined; lang: AppLang; withName?: boolean }) {
  const key = level && level in STEPS ? level : 'none';
  const steps = key === 'none' ? 0 : STEPS[key];
  const label = LABELS[key][lang];

  return (
    <View accessible accessibilityLabel={label} className="flex-row items-center gap-2">
      <View className="flex-row gap-0.5">
        {[1, 2, 3].map(step => (
          <View key={step} className={`h-1 w-2.5 rounded-full ${step <= steps ? 'bg-accent-fill' : 'bg-surface-3'}`} />
        ))}
      </View>
      {withName && <Text className="font-body-medium text-xs text-text-muted">{label}</Text>}
    </View>
  );
}
