import { useEffect, useState, useSyncExternalStore, type ComponentType } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Text } from './text';
import { useOutOfReach } from '../../lib/deck';
import { createMessageQueue, type MessageAction, type MessageTone } from '@edu-ai/core/lib/messageQueue';
import { getAppLang } from '../../lib/appLanguage';
import { useThemeColors, type ThemeColors } from '../../lib/theme';
import { AlertIcon } from '../companion/icons';
import { Button } from './button';

// The app's message dialog, the web's (components/ui/message-dialog; its
// queue is core's): a title, a short explanation and its buttons, over
// everything (the companion's panel and the sheets too: design-system.md,
// Overlays, blocking dialogs on top), the page dimmed behind. Shown from
// anywhere, it resolves with the button chosen, or undefined when dismissed
// (a tap outside, Back):
//
//   const choice = await showMessage({ tone: 'danger', title, description,
//     actions: [{ id: 'cancel', label, variant: 'secondary' }, { id: 'remove', label, variant: 'danger' }] });
//
// <MessageDialogHost /> is mounted once, at the root.

type IconProps = { color: string; size?: number };

export type MessageOptions = {
  title: string;
  description?: string;
  tone?: MessageTone;
  // Replaces the tone's icon.
  icon?: ComponentType<IconProps>;
  // Just an OK button when not given.
  actions?: MessageAction[];
  // Whether a tap outside or Back closes it (default true).
  dismissible?: boolean;
};

// A label longer than this puts the buttons one under the other.
const STACK_LABEL = 14;

const messages = createMessageQueue<MessageOptions>();
export const showMessage = messages.show;

// The tone's round behind the icon, and the icon's colour (the web's tones;
// the tokens have no success colour yet: the accent's).
const TONES: Record<MessageTone, { round: string; ink: keyof ThemeColors }> = {
  info: { round: 'bg-accent-tint', ink: 'accent' },
  success: { round: 'bg-accent-tint', ink: 'accent' },
  warning: { round: 'bg-warning-tint', ink: 'warning-ink' },
  danger: { round: 'bg-danger-tint', ink: 'danger-ink' },
};

export function MessageDialogHost() {
  const current = useSyncExternalStore(messages.subscribe, messages.current);
  // OUT_OF_REACH while one shows (lib/deck): the deck goes.
  useOutOfReach(!!current);
  const colors = useThemeColors();
  // The last one kept while the dialog fades out.
  const [shown, setShown] = useState(current);
  useEffect(() => {
    if (current) setShown(current);
  }, [current]);
  const message = current ?? shown;
  if (!message) return null;

  const tone = TONES[message.tone ?? 'info'];
  const Icon = message.icon ?? AlertIcon;
  const actions = message.actions ?? [{ id: 'ok', label: getAppLang() === 'en' ? 'OK' : 'حسنًا' }];
  const dismissible = message.dismissible ?? true;
  const stacked = actions.length > 2 || actions.some(action => action.label.length > STACK_LABEL);
  const dismiss = () => {
    if (dismissible) messages.close(undefined);
  };

  return (
    <Modal visible={!!current} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={dismiss}>
      <View className="flex-1 items-center justify-center px-4">
        {/* The page dimmed behind; a tap on it dismisses. */}
        <Pressable accessibilityElementsHidden importantForAccessibility="no" onPress={dismiss} className="absolute inset-0" style={{ backgroundColor: colors.scrim }} />
        <View
          accessibilityViewIsModal
          className="w-full max-w-[380px] items-center gap-4 rounded-xl bg-surface p-6"
          style={{ shadowColor: '#12141C', shadowOpacity: 0.28, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 24 }}
        >
          <View className={`size-12 items-center justify-center rounded-full ${tone.round}`}>
            <Icon color={colors[tone.ink]} size={24} />
          </View>
          <View className="items-center gap-1">
            <Text accessibilityRole="header" className="text-center font-title text-[16px] text-text">
              {message.title}
            </Text>
            {!!message.description && <Text className="text-center font-body text-[13.5px] leading-[21px] text-text-muted">{message.description}</Text>}
          </View>
          {/* Side by side while they fit (two short ones); else one under the
              other, each the dialog's width, so a long label never spills. */}
          <View className={`mt-1 w-full gap-2 ${stacked ? '' : 'flex-row'}`}>
            {actions.map(action => (
              <Button key={action.id} variant={action.variant ?? 'primary'} className={stacked ? 'w-full' : 'flex-1'} onPress={() => messages.close(action.id)}>
                {action.label}
              </Button>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
