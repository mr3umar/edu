// The collapsed deck while a sheet is open over it (decided 2026-11-28, the user's call: 'bar'; 'pill' kept here as the
// web keeps it in its Design lab; lib/deckOverSheet):
// - 'pill': the deck's pill floats over the room the sheet keeps under its content, as ever.
// - 'bar': the deck's box becomes the open panel, short — as wide as the sheet, from the screen's bottom up to the room
//   the sheet keeps (as tall as it), the panel's surface, top corners and lift over a docked sheet, no pill; the icons
//   where the pill has them. The sheet reads as docked on it. Both looks (Sailor's as its own panel, short: the sea's
//   tint at its top, its long soft shadow; 2026-11-26).
// Set here, reload; no control in the app.
export const DECK_OVER_SHEET = 'bar' as 'pill' | 'bar';
