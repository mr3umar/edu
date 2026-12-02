import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react';
import { Button } from '../h/Button';
import { cn } from '../../lib/utils';
import { useDocumentLang } from '../../lib/useDocumentLang';
import { createMessageQueue, type MessageAction, type MessageTone } from '@edu-ai/core/lib/messageQueue';

// The app's standard message dialog: a title, a short explanation and one or
// more buttons, over the page. Shown from anywhere, React or not:
//
//   const choice = await showMessage({
//     tone: 'warning',
//     title: 'Microphone blocked',
//     description: 'Allow it in the browser, then try again.',
//     actions: [{ id: 'retry', label: 'Try again' }, { id: 'close', label: 'Close', variant: 'secondary' }],
//   });
//   if (choice === 'retry') ...
//
// It resolves with the chosen action's id, or undefined when dismissed
// (Escape, a tap outside). Messages asked for while one is showing wait their
// turn. <MessageDialogHost /> must be mounted once, at the app's root.

export type { MessageTone, MessageAction } from '@edu-ai/core/lib/messageQueue';
export type MessageOptions = {
  title: string;
  description?: ReactNode;
  tone?: MessageTone;
  // Replaces the tone's icon.
  icon?: LucideIcon;
  // Just an OK button when not given.
  actions?: MessageAction[];
  // Whether Escape or a tap outside closes it (default true).
  dismissible?: boolean;
};

// One at a time, in turn: core's queue (the phone's dialog uses it too).
const messages = createMessageQueue<MessageOptions>();
export const showMessage = messages.show;
const closeCurrent = messages.close;

// Look H's tones (the phone's dialog): the round behind the icon and its ink.
const TONES: Record<MessageTone, { icon: LucideIcon; className: string }> = {
  info: { icon: Info, className: 'bg-accent-tint text-accent' },
  success: { icon: CheckCircle2, className: 'bg-accent-tint text-accent' },
  warning: { icon: AlertTriangle, className: 'bg-warning-tint text-warning-ink' },
  danger: { icon: AlertCircle, className: 'bg-danger-tint text-danger-ink' },
};

// A label longer than this puts the buttons one under the other (as the
// phone's: three, or a long one, never spill).
const STACK_LABEL = 14;

export function MessageDialogHost() {
  const current = useSyncExternalStore(messages.subscribe, messages.current);
  const isEnglish = useDocumentLang() === 'en';

  // Keep showing the last message while the dialog animates closed.
  const [shown, setShown] = useState(current);
  useEffect(() => { if (current) setShown(current); }, [current]);
  const message = current ?? shown;
  if (!message) return null;

  const tone = TONES[message.tone ?? 'info'];
  const Icon = message.icon ?? tone.icon;
  const actions = message.actions ?? [{ id: 'ok', label: isEnglish ? 'OK' : 'حسنًا' }];
  const dismissible = message.dismissible ?? true;
  const stacked = actions.length > 2 || actions.some(action => action.label.length > STACK_LABEL);

  return (
    <Dialog.Root open={!!current} onOpenChange={open => { if (!open) closeCurrent(undefined); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="message-dialog-overlay h-sheet-scrim fixed inset-0 z-[400] bg-scrim" />
        <Dialog.Content
          onEscapeKeyDown={e => { if (!dismissible) e.preventDefault(); }}
          onPointerDownOutside={e => { if (!dismissible) e.preventDefault(); }}
          className="message-dialog h-dialog fixed left-1/2 top-1/2 z-[400] w-[calc(100%-32px)] max-w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface p-6 shadow-[0_12px_24px_-4px_rgba(18,20,28,0.28)] focus:outline-none"
        >
          <div className="flex flex-col items-center gap-4 text-center">
            <div className={cn('flex h-12 w-12 items-center justify-center rounded-full', tone.className)}>
              <Icon className="h-6 w-6" strokeWidth={2} />
            </div>

            <div className="min-w-0">
              <Dialog.Title className="text-base font-semibold text-text">{message.title}</Dialog.Title>
              {message.description ? (
                <Dialog.Description className="mt-1 text-[13.5px] leading-[21px] text-text-muted">
                  {message.description}
                </Dialog.Description>
              ) : (
                <Dialog.Description className="sr-only">{message.title}</Dialog.Description>
              )}
            </div>

            <div className={cn('mt-1 flex w-full gap-2', stacked && 'flex-col')}>
              {actions.map(action => (
                <Button key={action.id} variant={action.variant ?? 'primary'} className={stacked ? 'w-full' : 'flex-1'} onClick={() => closeCurrent(action.id)}>
                  {action.label}
                </Button>
              ))}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
