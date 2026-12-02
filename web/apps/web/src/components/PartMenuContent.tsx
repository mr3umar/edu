import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import type { partMenu } from '@edu-ai/core/lib/partActions';
import { clarifyPart } from '../api/books';
import { requireConnection } from '../lib/connection';
import type { Placement } from '../lib/partMenuPlace';

// A part's menu: what to ask about it (core's partMenu), sent on a pick.
// Not modal (see PagePartMarker); above the companion's panel.
export default function PartMenuContent({ partId, placement, actions, isEnglish, onPointerDownOutside, onPicked }: {
  partId: string;
  placement: Placement;
  actions: ReturnType<typeof partMenu>['actions'];
  isEnglish: boolean;
  onPointerDownOutside?: (event: Event) => void;
  // After the request is sent.
  onPicked?: () => void;
}) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        side={placement.side}
        align='start'
        sideOffset={placement.offset}
        collisionPadding={12}
        // Don't put focus back on the marker after a choice: it isn't
        // needed for a tap, and it would show the focus state.
        onCloseAutoFocus={e => e.preventDefault()}
        onPointerDownOutside={onPointerDownOutside}
        // Above the tutor's panel (z-index 100), should it still be near.
        className='z-[110] min-w-40 rounded-2xl border border-border bg-surface p-1.5 shadow-e2'
      >
        {actions.map(action => (
          <DropdownMenu.Item
            key={action.action}
            // Offline, the user is asked to check their connection instead.
            onSelect={() => {
              if (!requireConnection()) return;
              void clarifyPart(partId, action.action);
              onPicked?.();
            }}
            // Highlighted at once (no colour transition: it lagged behind the
            // pointer).
            className='flex min-h-10 cursor-pointer items-center rounded-xl px-3 text-[14px] text-text outline-none data-[highlighted]:bg-surface-2'
          >
            {isEnglish ? action.en : action.ar}
          </DropdownMenu.Item>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  );
}

