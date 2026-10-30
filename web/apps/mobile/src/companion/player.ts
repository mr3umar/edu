import { AudioContext } from 'react-native-audio-api';
import { createAudioStreamPlayer, type AudioPlatform, type AudioStreamPlayer } from '@edu-ai/core/lib/audioStreamPlayer';
import type { MicDelegate } from '@edu-ai/core/types/book';
import type { PlaybackState } from '@edu-ai/core/types/playback';

// The companion's voice on mobile: core's player (the web's, tested there:
// ordering of steps and lines, waiting for audio to build up, late lines given
// up on, the gaps between lines, rewind and next, speed, mute), on
// react-native-audio-api's Web Audio nodes. What differs from the browser:
// the engine plays a buffer at the context's rate without converting it, so
// the player makes the speech's buffers at the context's rate, the device's
// (`buffersAtContextRate`; 24kHz speech in a 48kHz buffer came out twice as
// fast, and a 24kHz context hissed, the device's output converting it);
// speed keeps the pitch with the engine's own correction (a source option;
// the web's Signalsmith is a browser worklet); scheduled nodes say they've
// ended through `onEnded`; and the graph holds only the speech (`lightGraph`).

const phoneAudio: AudioPlatform = {
  // Its nodes are the browser's in shape, not in type.
  createContext: () => new AudioContext() as unknown as globalThis.AudioContext,
  buffersAtContextRate: true,
  createSource: (context, pitchCorrected) =>
    (context as unknown as AudioContext).createBufferSource({ pitchCorrection: pitchCorrected }) as unknown as AudioBufferSourceNode,
  // The graph kept to the speech alone: chunk markers by a timer, the
  // voice's level from the chunks' samples (with silent marker nodes and an
  // analyser read while it played, the live answer ticked).
  lightGraph: true,
  setOnEnded: (node, callback) => {
    (node as unknown as { onEnded: (() => void) | null }).onEnded = callback;
  },
};

const IDLE: PlaybackState = { active: false, paused: false, rate: 1, hasPrevious: false, hasNext: false, pending: false, waiting: false };

export type CompanionPlayer = AudioStreamPlayer & {
  // For useSyncExternalStore: the player's state, and whether audio is
  // being heard (`playing`, the web's playingStatus).
  snapshot: () => { playback: PlaybackState; playing: boolean };
  subscribe: (listener: () => void) => () => void;
};

export function createCompanionPlayer(): CompanionPlayer {
  const listeners = new Set<() => void>();
  let current = { playback: IDLE, playing: false };
  const update = (change: Partial<typeof current>) => {
    current = { ...current, ...change };
    listeners.forEach(listener => listener());
  };
  const delegate: MicDelegate = {
    onMicStatusChanged: () => {},
    onPlayingStatusChanged: playing => update({ playing }),
    onPlaybackStateChanged: playback => update({ playback }),
  };
  const player = createAudioStreamPlayer(() => delegate, phoneAudio);
  return {
    ...player,
    snapshot: () => current,
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
