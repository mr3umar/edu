import type { BoardData, QuestionOption, StepId } from './book';
import type { LineVisual } from '../lib/boardVisuals';

// What the companion's audio player reports and carries, the same shape on
// every platform (the web's audioStreamPlayer; mobile's own player).

// What a stream carries besides its audio: a line's (from 'new-step' and
// 'new-audio-stream'), or the answer's options.
export type StreamInfo = {
        board: BoardData | undefined;
        options: QuestionOption[] | undefined;
        stepId: StepId | undefined;
        caption: string | undefined;
        wordsIds?: string[];
        partId?: string;
        lineId?: string;
        stepLineIds?: string[];
        stepLineClassNames?: Map<string, string>;
        // What each of its step's lines does to the board, by line id.
        stepLineVisuals?: Map<string, LineVisual>;
        // The step's place in its answer ('new-step'), to keep steps in order.
        stepIndex?: number;
        requestId?: string;
        lang?: 'ar' | 'en';
        // A line with no audio to come ('new-audio-stream' with `textOnly`): its text only, shown in the companion's
        // bubble and kept in the conversation like the others (2026-12-01).
        textOnly?: boolean;
};

export type PlaybackState = {
        // Something is playing or paused mid-stream.
        active: boolean;
        paused: boolean;
        rate: number;
        // rewindStream() has somewhere to go: an earlier stream than the one
        // playing (or, once idle, the one that just finished).
        hasPrevious: boolean;
        // A stream after the current one has already arrived.
        hasNext: boolean;
        // Received audio is still to be played: something is queued, or a
        // stream it's waiting on hasn't finished arriving. Cancelled or
        // interrupted answers don't count.
        pending: boolean;
        // Playback is held up on a line or step that's late (see watchForStall),
        // until it comes or is given up on.
        waiting: boolean;
};
