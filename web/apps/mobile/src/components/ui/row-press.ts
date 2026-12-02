import { Platform, type PressableProps, type ViewStyle } from 'react-native';
import { LIST_PRESS } from '../../config/listPress';
import { useThemeColors } from '../../lib/theme';

// A list row's press, each platform's standard (config/listPress; design-system.md, Press): Android's ripple, behind
// the content and within the row's corners; iOS's grey highlight while pressed. Spread its props onto the row's
// Pressable and add its className. `tint` is the row's highlight on iOS (a step over what it sits on); the ripple is
// a step over that.
const TINT = { 'surface-2': 'active:bg-surface-2', 'surface-3': 'active:bg-surface-3', 'danger-tint': 'active:bg-danger-tint' } as const;
type Tint = keyof typeof TINT;
const RIPPLE: Record<Tint, 'surface-3' | 'border' | 'danger-tint'> = { 'surface-2': 'surface-3', 'surface-3': 'border', 'danger-tint': 'danger-tint' };

export function useRowPress(tint: Tint = 'surface-2'): { className: string; android_ripple?: PressableProps['android_ripple']; style?: ViewStyle } {
  const colors = useThemeColors();
  if (LIST_PRESS === 'scale') return { className: 'active:scale-97' };
  if (LIST_PRESS === 'none') return { className: '' };
  if (Platform.OS === 'android') return { className: '', android_ripple: { color: colors[RIPPLE[tint]] }, style: { overflow: 'hidden' } };
  return { className: TINT[tint] };
}
