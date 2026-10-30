import SignalsmithStretch from "signalsmith-stretch";
import type { MicDelegate } from "./types/book";
import { createAudioStreamPlayer as createPlayer, type AudioPlatform } from "@edu-ai/core/lib/audioStreamPlayer";
export type { PlaybackState, StreamInfo } from "@edu-ai/core/lib/audioStreamPlayer";

// The player is core's (shared with the mobile app); the browser gives it
// its audio context and the Signalsmith pitch shifter for speed changes.
const browserAudio: AudioPlatform = {
        createContext: () => new (window.AudioContext || (window as any).webkitAudioContext)(),
        createPitchShifter: context => SignalsmithStretch(context, {
                numberOfInputs: 1,
                numberOfOutputs: 1,
                outputChannelCount: [1],
        }),
};

export function createAudioStreamPlayer(getDelegate: () => MicDelegate | undefined) {
        return createPlayer(getDelegate, browserAudio);
}
