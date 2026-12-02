// What a row in a list does while pressed (every list row in both apps' phone build: the conversations, menus and
// sheets' rows, the finished practices, the account's, the wizards' lists; components/ui/row-press). Set here, in
// code, to try each on a phone (the user, 2026-11-26: the conversations' shrink, eased back as the finger lifted,
// showed under the conversation sliding in, its text seeming to change; then each platform's standard for rows,
// everywhere). Buttons, chips, cards and tiles keep the design system's 0.97 shrink.
// - 'ripple': Android's ripple from the touch, behind the row's content (the platform's own); iOS has none, so there
//   the row's grey highlight while pressed (as the system's own lists)
// - 'none': nothing moves or changes
// - 'scale': the row shrinks a little (0.97), as before
export type ListPress = 'ripple' | 'none' | 'scale';
export const LIST_PRESS = 'ripple' as ListPress;
