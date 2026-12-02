// Android's font padding on text (2026-11-28, the user's call; docs/mobile.md, "Android text padding"): Android pads
// every text above and below by its font's own extra room — large in the Arabic faces — so lines stood taller than the
// web's. false: off app-wide (components/ui/text's Text and TextInput), each line only its line height. true: Android's
// padding, as before, to compare. Where a text without a line height clips an Arabic mark, give it a line height.
export const TEXT_FONT_PADDING = false as boolean;
