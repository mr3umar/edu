// The companion panel's shadow on the phone, in the standard look H (Sailor keeps its own). Set here, in code, to
// try each on a phone (the user, 2026-11-26: to look native and standard).
// - 'native': a short, light shadow, as platform sheets have (iOS's, Material 3's bottom sheet): the surface and its
//   edge part it from the page; in dark, the lit top edge and the dark panel against the white page do it
// - 'middle': between the two (the user, 2026-11-26)
// - 'deep': the long, strong shadow from before — made stronger for dark mode in the reader, where the book's pages
//   stay white and a faint shadow didn't show (theme.md, Panel position)
export type PanelShadow = 'native' | 'middle' | 'deep';
export const PANEL_SHADOW = 'middle' as PanelShadow;
