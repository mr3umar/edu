import { useApp } from '../App';
import type { SpeechProgress } from '@edu-ai/core/lib/captionTiming';
import { useCaptionWord } from '@edu-ai/core/hooks/useCaptionWord';
import { lineDirection, textDirection } from '@edu-ai/core/lib/textDirection';
import MathText from './MathText';

// A line's words, the one being spoken highlighted. Its timing is estimated
// from how far the audio has got (see captionTiming.ts), so it follows pauses,
// jumps and speed changes along with the audio: the live answer's, or with
// `getProgress`, other audio's (a replayed step). Only while that audio is
// this line (else no word is highlighted). Used by the caption bubble and by
// the chat's step that's playing.
export function CaptionWords({ text, getProgress }: { text: string; getProgress?: () => SpeechProgress | undefined }) {
  const { mic } = useApp();
  const rtl = textDirection(text) === 'rtl';
  // The word being said (core's, shared with the mobile app).
  const { tokens, active } = useCaptionWord(text, getProgress ?? mic?.getSpeechProgress);
  // A line with MathML in it: whole, drawn as maths (split into words, its
  // markup was cut apart), without the word being said.
  if (/<math[\s>]/i.test(text)) return <MathText text={text} rtl={rtl} />;

  return (
    <>
      {tokens.map((token, i) =>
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
