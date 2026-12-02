// Temporary switches to find what makes scrolling a long chat with boards stutter, frame by frame (the user,
// 2026-11-26: it's felt scrolling over answers already built, so likely the UI thread or GPU, not loading). Each is
// today's behaviour as set; flip one, reload, scroll the same conversation, and compare. To be removed once known.
// - BOARD_CLIP: board cards clip their web view to rounded corners (on Android, a web view clipped round is drawn
//   off screen and masked each frame). false: square, unclipped.
// - BOARD_WEBVIEWS: board cards hold their board's web view. false: plain white cards, no web views at all.
// - STICKY_BOARDS: boards stick and follow the reading (a calculation per board each frame). false: none stick.
export const BOARD_CLIP = true as boolean;
export const BOARD_WEBVIEWS = true as boolean;
export const STICKY_BOARDS = true as boolean;
