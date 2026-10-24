import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../App';
import { activeWordIndex, layoutCaption, learnPace, type SpeechProgress } from '../lib/captionTiming';
import { lineDirection, textDirection } from '../lib/textDirection';
import MathText from './MathText';

// Audio going back by more than this (a replay, not jitter) resets the highlight.
const JUMP_BACK_S = 0.3;

// A line's words, the one being spoken highlighted. Its timing is estimated
// from how far the audio has got (see captionTiming.ts), so it follows pauses,
// jumps and speed changes along with the audio: the live answer's, or with
// `getProgress`, other audio's (a replayed step). Only while that audio is
// this line (else no word is highlighted). Used by the caption bubble and by
// the chat's step that's playing.
export function CaptionWords({ text, getProgress }: { text: string; getProgress?: () => SpeechProgress | undefined }) {
  const { mic } = useApp();
  const layout = useMemo(() => layoutCaption(text), [text]);
  const rtl = textDirection(text) === 'rtl';
  const [active, setActive] = useState(-1);

  // Follow the audio each frame; re-render only when the word changes.
  useEffect(() => {
    let frame = 0;
    let current = -1;
    let lastElapsed = 0;
    let learned = false;
    setActive(-1);

    const tick = () => {
      const progress = getProgress ? getProgress() : mic?.getSpeechProgress();
      // Only the stream this caption belongs to (between streams, the next
      // one's audio may already be scheduled while this caption still shows).
      if (progress && progress.caption === text) {
        if (progress.complete && !learned) {
          learnPace(layout, progress.total);
          learned = true;
        }
        // Only forward: the length is an estimate while the stream arrives,
        // and correcting it would otherwise pull the highlight back a few
        // words. A real jump back (the audio itself went back) starts over.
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
  }, [mic, getProgress, text, layout]);

  return (
    <>
      {layout.tokens.map((token, i) =>
        token.isWord ? (
          <span
            key={i}
            className={`caption-word ${i === active ? 'active' : ''}`}
          >
            <MathText text={token.text} rtl={rtl} />
          </span>
        ) : (
          <MathText key={i} text={token.text} rtl={rtl} />
        ),
      )}
    </>
  );
}

// The closed-caption bubble, with the word being spoken highlighted (see
// CaptionWords). `lang`, the line's language, sets its direction (else its
// text does).
export default function CaptionText({ text, lang, getProgress }: { text: string; lang?: 'ar' | 'en'; getProgress?: () => SpeechProgress | undefined }) {
  return (
    // Only the text follows the caption's language; the bubble keeps the
    // panel's direction, so its tail points to the AI icon's side.
    <div className='panel-caption' aria-live='polite'>
      <div className='panel-caption-text' dir={lineDirection(lang)}>
        <CaptionWords text={text} getProgress={getProgress} />
      </div>
    </div>
  );
}
