import { AudioContext, decodeAudioData, type AudioBuffer, type AudioBufferSourceNode } from 'react-native-audio-api';
import type { ReplayAudio } from '@edu-ai/core/hooks/useStepReplay';
import { fetchStepAudioData } from '@edu-ai/core/lib/stepAudioData';
import { envelopeOf, levelAt } from './levels';

// A saved step's lines played on mobile, for core's useStepReplay (which
// decides what plays when, as on the web): each line's audio fetched and told
// apart by core (stepAudioData), the companion's raw speech made into a
// buffer directly, a real audio file decoded; one line at a time, paused
// part-way and resumed from there; muted with the companion.

const buffers = new Map<string, Promise<AudioBuffer>>();

export type PhoneReplayAudio = ReplayAudio & {
  // How loud the line heard is now (0–1), for the AI icon.
  getLevel: () => number;
  setMuted: (muted: boolean) => void;
};

export function createPhoneReplayAudio(): PhoneReplayAudio {
  let ctx: AudioContext | undefined;
  // At the device's rate, as the live player: the engine plays a buffer at
  // the context's rate without converting it, so each line is brought to that
  // rate here (24kHz speech in a 48kHz buffer came out twice as fast; a
  // 24kHz context hissed, the device's output converting it).
  const context = () => (ctx ??= new AudioContext());
  let gain: ReturnType<AudioContext['createGain']> | undefined;
  let muted = false;
  const output = () => {
    if (!gain) {
      gain = context().createGain();
      gain.gain.value = muted ? 0 : 1;
      gain.connect(context().destination);
    }
    return gain;
  };

  let loaded: Promise<AudioBuffer>[] = [];
  let source: AudioBufferSourceNode | undefined;
  // The line heard (or paused), from when (context time) and how far into it
  // it started, at what speed; and how loud through it.
  let heard: { index: number; buffer: AudioBuffer; at: number; offset: number; rate: number; envelope: Float32Array } | undefined;
  let pausedAt: { index: number; offset: number } | undefined;

  const load = (url: string) => {
    let buffer = buffers.get(url);
    if (!buffer) {
      buffer = fetchStepAudioData(url).then(async ({ bytes, format }) => {
        const ac = context();
        // Decoded to the context's rate.
        if (format.kind === 'file') return decodeAudioData(bytes.buffer, ac.sampleRate);
        const { rate, channels } = format.pcm;
        const frames = Math.floor(bytes.length / (2 * channels));
        const view = new DataView(bytes.buffer, bytes.byteOffset, frames * 2 * channels);
        // Brought to the context's rate (linearly).
        const ratio = ac.sampleRate / rate;
        const outFrames = Math.round(frames * ratio);
        const out = ac.createBuffer(channels, outFrames, ac.sampleRate);
        for (let c = 0; c < channels; c++) {
          const read = (i: number) => view.getInt16((Math.min(i, frames - 1) * channels + c) * 2, true) / 0x8000;
          const samples = new Float32Array(outFrames);
          for (let i = 0; i < outFrames; i++) {
            const at = i / ratio;
            const j = Math.floor(at);
            samples[i] = read(j) + (read(j + 1) - read(j)) * (at - j);
          }
          out.copyToChannel(samples, c);
        }
        return out;
      });
      buffers.set(url, buffer);
      // A failure may be passing (offline, an expired link): tried again next time.
      buffer.catch(() => buffers.delete(url));
    }
    return buffer;
  };

  const elapsed = () => (heard && ctx ? heard.offset + Math.max(0, ctx.currentTime - heard.at) * heard.rate : 0);
  const silence = () => {
    if (!source) return;
    source.onEnded = null;
    try {
      source.stop();
    } catch {
      // Already ended.
    }
    source = undefined;
  };

  return {
    load: async urls => {
      silence();
      heard = undefined;
      pausedAt = undefined;
      loaded = urls.map(load);
      await Promise.all(loaded);
    },
    play: async (index, rate, { onEnded, onError }) => {
      let buffer: AudioBuffer;
      try {
        buffer = await loaded[index];
      } catch (err) {
        onError(err);
        throw err;
      }
      silence();
      const ac = context();
      if (ac.state === 'suspended') await ac.resume();
      const offset = pausedAt?.index === index ? pausedAt.offset : 0;
      pausedAt = undefined;
      const node = ac.createBufferSource({ pitchCorrection: rate !== 1 });
      node.buffer = buffer;
      node.playbackRate.value = rate;
      node.connect(output());
      node.onEnded = () => {
        if (source !== node) return;
        source = undefined;
        heard = undefined;
        onEnded();
      };
      source = node;
      node.start(0, offset);
      heard = { index, buffer, at: ac.currentTime, offset, rate, envelope: envelopeOf(buffer) };
    },
    pause: () => {
      if (!heard) return;
      pausedAt = { index: heard.index, offset: Math.min(elapsed(), heard.buffer.duration) };
      silence();
    },
    stop: () => {
      silence();
      heard = undefined;
      pausedAt = undefined;
      loaded = [];
    },
    // From the next line on (as the web's element changes speed mid-line,
    // but a pitch-corrected source can't be changed once started).
    setRate: () => {},
    position: () => (heard ? { elapsed: elapsed(), total: heard.buffer.duration } : undefined),
    getLevel: () => (source && heard ? levelAt(heard.envelope, elapsed()) : 0),
    setMuted: value => {
      muted = value;
      if (gain) gain.gain.value = value ? 0 : 1;
    },
  };
}
