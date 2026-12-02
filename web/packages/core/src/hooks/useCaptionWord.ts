import { useEffect, useMemo, useState } from 'react';
import { activeWordIndex, layoutCaption, learnPace, type SpeechProgress } from '../lib/captionTiming';
import { stripTashkeel } from '../lib/tashkeel';

// Audio going back by more than this (a replay, not jitter) resets the highlight.
const JUMP_BACK_S = 0.3;

// A line's words and the one being said, for every platform (moved from the
// web's CaptionWords, where it was tested): estimated each frame from how far
// the audio has got (captionTiming), so it follows pauses, jumps and speed
// changes; only while that audio is this line. Only forward: the length is an
// estimate while the line arrives, and correcting it would otherwise pull the
// highlight back a few words; a real jump back (the audio itself went back)
// starts over. A line heard whole teaches the voice's pace. Re-renders only
// when the word changes.
export function useCaptionWord(text: string, getProgress: (() => SpeechProgress | undefined) | undefined) {
  const layout = useMemo(() => layoutCaption(text), [text]);
  const bare = useMemo(() => stripTashkeel(text), [text]);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    let frame = 0;
    let current = -1;
    let lastElapsed = 0;
    let learned = false;
    setActive(-1);
    const tick = () => {
      const progress = getProgress?.();
      // Only the stream this caption belongs to (between streams, the next
      // one's audio may already be scheduled while this caption still shows).
      // (Its marks aside: a line shown without Arabic's marks, lib/tashkeel, is still this caption.)
      if (progress && (progress.caption === text || (progress.caption !== undefined && stripTashkeel(progress.caption) === bare))) {
        if (progress.complete && !learned) {
          learnPace(layout, progress.total);
          learned = true;
        }
        const jumpedBack = progress.elapsed < lastElapsed - JUMP_BACK_S;
        lastElapsed = progress.elapsed;
        const estimate = activeWordIndex(layout, progress);
        const index = jumpedBack ? estimate : Math.max(current, estimate);
        if (index !== current) {
          current = index;
          setActive(index);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [getProgress, text, bare, layout]);

  return { tokens: layout.tokens, active };
}
