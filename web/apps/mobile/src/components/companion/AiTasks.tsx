import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import { AI_TASK_ACTIONS, aiTaskText } from '@edu-ai/core/lib/aiTaskText';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import type { AiTaskItem } from '@edu-ai/core/hooks/useLiveAnswer';
import { useThemeColors } from '../../lib/theme';
import { AlertIcon, CheckIcon, CloseIcon, StopIcon } from './icons';
import { textDirStyle } from '../../lib/textDir';

// The companion's background tasks (the web's AiTasks; their words core's):
// a small row each, what it's doing and how it went; a running one can be
// stopped, one that's over dismissed (a finished one clears by itself, the
// live answer's).
export function AiTasks({ tasks, lang, onStop, onDismiss }: {
  tasks: AiTaskItem[];
  lang: 'ar' | 'en';
  onStop: (task: AiTaskItem) => void;
  onDismiss: (key: string) => void;
}) {
  const colors = useThemeColors();
  const t = AI_TASK_ACTIONS[lang];
  if (tasks.length === 0) return null;
  return (
    <View accessibilityLiveRegion="polite" className="gap-1.5">
      {tasks.map(task => {
        const text = aiTaskText(task, lang);
        const failed = task.status === 'failed';
        return (
          <View key={task.key} className="min-h-11 flex-row items-center gap-2.5 rounded-xl bg-surface-2 ps-3">
            {task.status === 'started' ? (
              <ActivityIndicator size="small" color={colors['text-muted']} />
            ) : task.status === 'completed' ? (
              <CheckIcon color={colors.text} size={16} />
            ) : failed ? (
              <AlertIcon color={colors['danger-ink']} size={16} />
            ) : (
              <StopIcon color={colors['text-muted']} size={14} />
            )}
            <Text className={`flex-1 font-body text-[13.5px] ${failed ? 'text-danger-ink' : 'text-text'}`} style={textDirStyle(textDirection(text))}>
              {text}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={task.status === 'started' ? t.stop : t.dismiss}
              onPress={() => (task.status === 'started' ? onStop(task) : onDismiss(task.key))}
              className="size-11 items-center justify-center rounded-full active:scale-97"
            >
              {task.status === 'started' ? <StopIcon color={colors['text-muted']} size={14} /> : <CloseIcon color={colors['text-muted']} size={16} />}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
