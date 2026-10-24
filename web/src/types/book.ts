import type { LongDivisionContent, LongMultiplicationContent } from '../domain';
import type { PlaybackState } from "../audioStreamPlayer";
import type { SpeechProgress } from "../lib/captionTiming";
// export type PageBasic = {
//   pageNumber: string;
//   width: number;
//   height: number;
//   imageUrl: string;
// };

// export type Book = {
//   id: string;
//   language: string;
//   title: string;
//   pages: Page[];
// };

// export type Page = PageBasic & {
//   parts: any[],
//   words: {
//     "id": string,
//     "text": string,
//     "x": number,
//     "y": number,
//     "width": number,
//     "height": number,
//     "pixel_coordinates": {
//       "x": number,
//       "y": number
//     }
//   }[]
// }


export type Message<T> = {
  type: 'transcript' | 'options' | 'user',
  data: T
}

export type MessageOptionsData = {
  options: {
    text: string;
    isCorrect: boolean
  }[]
}


export type QuestionOption = {
  content: string
}

// Identifies a lesson step ('new-step'), which its lines and board belong to.
// Sent back with every message while its board shows.
export type StepId = string | number

// What the whiteboard shows. Sent with a lesson step ('new-step'); `type`
// says how to read `content` ('general': HTML).
export type BoardData =
  | { type: 'general', content: { html: string } }
  | { type: 'math.longDivision', content: LongDivisionContent }
  | { type: 'longMultiplication', content: LongMultiplicationContent }

// Which line of its step a 'general' board is at, so the board can reveal
// its parts as they're explained: an element with a line's class name is
// faint until that line, shown in full during it, and half-faded after it.
export type BoardLines = {
  // The class name of each of the step's lines, in order; undefined for a
  // line whose class name isn't known (yet: live, it comes with the line).
  classNames: (string | undefined)[]
  // The line being heard.
  activeIndex: number
}

// What the AI is doing. "ready" and "listening" are both idle: listening
// when the mic is on, ready when it's off. The mic has its own button.
// "paused": the answer is paused part-way and can be resumed.
export type AiAgentStatus = "ready" | "listening" | "thinking" | "speaking" | "paused"

export type Mic = {
  // Rejects when the mic can't be turned on (the browser's error).
  start: () => Promise<void>,
  stop: (muteOnly: boolean) => void,
  endPlayback: () => void,
  // The user cancelled the answer: stops it and drops the rest of it as it
  // arrives, until the user asks something new.
  cancelPlayback: () => void,
  // Pauses the tutor's speech in place; laser and board hold with it.
  stopPlaying: () => Promise<void>,
  resumePlaying: () => Promise<void>,
  // Skips to the next step: keeps playing if it was, else waits paused there.
  playNextStream: () => Promise<void> | void,
  // Goes to the start of the previous step: keeps playing if it was, else waits paused there.
  rewindStream: () => Promise<void> | void,
  // 0.5–2, keeping the voice's pitch.
  setPlaybackRate: (rate: number) => void,
  getPlaybackRate: () => number,
  // Silences the tutor's speech, which keeps playing in time (captions,
  // laser and board follow as usual). Not every mic has it.
  setMuted?: (muted: boolean) => void,
  isPlaybackPaused: () => boolean,
  getPlaybackState: () => PlaybackState,
  // The backend won't send more streams for the current answer.
  answerComplete: () => void,
  // How far into the stream being heard the audio is (for the caption).
  getSpeechProgress: () => SpeechProgress | undefined,
  setDelegate: (delegate: MicDelegate) => void
}

export type MicDelegate = {
  onMicStatusChanged: (status: boolean) => void;
  onPlayingStatusChanged: (status: boolean) => void;
  onPlaybackStateChanged?: (state: PlaybackState) => void;
}