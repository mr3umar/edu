import { AudioManager, AudioRecorder } from 'react-native-audio-api';
import { createRecordingSender, createStreamingResampler, type RecordingType } from '@edu-ai/core/lib/recordingSender';
import { createAutoGain } from '@edu-ai/core/lib/autoGain';
import type { Socket } from '@edu-ai/core/socket';
import type { StepId } from '@edu-ai/core/types/book';

// Asking the companion by voice on mobile, hands-free as on the web
// (apps/web/src/mic3.ts): with the mic on, each question is found by itself
// (speech starting, then a pause), and sent by core's recordingSender, the
// web's own (the preroll, ~300ms 'audio' messages, the last with
// `ended: true`, 'audio-misfire' for a blip, each with its loudness and how
// speech-like it was, and the utterance's request id).
//
// Finding the speech is this file's: the web uses a voice model (Silero, in
// the browser); this goes by loudness over the room's own noise (its
// quietest moment of the last 3s, kept up all the time), the question ending
// once it's quiet again (near the noise, or well under the question's own
// loudest) for 800ms, or at 20s; none opens while the companion talks (its
// voice from the speaker isn't the user's; see ECHO_TAIL_MS). The model can
// replace the loudness test in `frame` later (onnxruntime, a native package).
// What's sent is levelled first (core's autoGain): Android's recorder gives
// the mic raw, with no gain control, and questions came near silence (about
// -54 dBFS on average); the web's browser levels its own. The speech is found
// on the raw level (against the room's noise).

// How the phone records (core's RecordingType; the user, 2026-12-01): 'record', record then send — recording from the
// mic's tap until Send (the question goes) or Discard (dropped), in 5s chunks, nothing ended by a pause; the web is
// 'live'. The loudness detection below (finding each question by itself) is kept, off, for 'live' later.
export const RECORDING_TYPE: RecordingType = 'record';
// The record type's safety cap: sent as on Send after 2 minutes.
const MAX_RECORD_FRAMES = 1200;

const SAMPLE_RATE = 24000;
const FRAME_MS = 100;
const FRAME_SAMPLES = (SAMPLE_RATE * FRAME_MS) / 1000;
const PREROLL_FRAMES = 1; // 100ms, as the web's PRE_SPEECH_MS
const START_FRAMES = 2; // loud for 200ms: speech has started
const END_FRAMES = 8; // quiet for 800ms: the question is over (the web's redemption)
const MIN_SPEECH_FRAMES = 4; // under 400ms: a blip (the web's minSpeechMs)
const MAX_SPEECH_FRAMES = 200; // 20s: a question that never seems to end is sent
// The room's noise: the quietest frame of the last 3s, kept up all the time
// (the pauses between words count), so a noisy room or the phone's own
// sound can't keep a question going: measured only between questions, it
// went stale and one never ended.
const NOISE_FRAMES = 30;
// Over the noise (dB) to start; quiet again: within this of the noise, or
// this far under the question's own loudest.
const START_OVER_NOISE = 15;
const QUIET_OVER_NOISE = 7;
const QUIET_UNDER_PEAK = 22;
// While the companion talks, and this long after (its echo), no question
// opens: without the system cancelling the echo (Android), the mic hears its
// voice from the speaker as the user's; it then paused it, the echo stopped,
// and the echo went as a question: the answer broke off, over and over. To
// cut in, the icon (a tap pauses) or the mic.
const ECHO_TAIL_MS = 500;
const MIN_DBFS = -100;

// 'failed': allowed, but the recorder didn't start (busy, none, an error).
export type MicPermission = 'granted' | 'denied' | 'failed';

export type CompanionMic = {
  // Turns listening on (hands-free until stop).
  start: () => Promise<MicPermission>;
  // Turns it off; a question being spoken is sent (`discard`: dropped).
  stop: (discard?: boolean) => Promise<void>;
  isOn: () => boolean;
};

type Callbacks = {
  // The step being heard, which a question asked over it is about.
  playingStepId: () => StepId | undefined;
  companionSpeaking: () => boolean;
  onSpeechStart: () => void;
  // `sent`: a question went (else it was a blip, called off).
  onSpeechEnd: (sent: boolean) => void;
  // The mic turned itself off (the record type's cap reached, its question sent).
  onStopped: () => void;
  // The record type: the recorder's real sound has started (its first frames can be silence while it starts up, and
  // a question spoken before then was lost, 2026-12-01): the recording starts here, and the bar says to speak.
  onReady: () => void;
};

// DIAGNOSTIC (development only, the Metro log): what the recorder really
// gives (its rate as reported and as measured against the clock, its
// channels) a few seconds in, and each question's length by its samples at
// 24kHz against the time it took, its loudness and clipping: the backend
// found the phone's questions unlike the web's.
const RATE_CHECK_MS = 3000;
type Level = { samples: number; peak: number; sumSquares: number; clipped: number };
type Utterance = Level & { startedAt: number; sent: Level };
const measure = (u: Level, samples: Float32Array) => {
  u.samples += samples.length;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > u.peak) u.peak = a;
    if (a >= 0.999) u.clipped += 1;
    u.sumSquares += samples[i] * samples[i];
  }
};
const dbfs = (x: number) => (x > 0 ? Math.round(20 * Math.log10(x) * 10) / 10 : MIN_DBFS);

const dbfsOf = (samples: Float32Array) => {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  const rms = samples.length ? Math.sqrt(sum / samples.length) : 0;
  return rms > 0 ? Math.max(MIN_DBFS, 20 * Math.log10(rms)) : MIN_DBFS;
};

export function createCompanionMic(socket: Socket, callbacks: Callbacks): CompanionMic {
  let recorder: AudioRecorder | undefined;
  let on = false;
  // Off; a question being spoken is sent (`discard`: dropped).
  const stop = async (discard?: boolean) => {
    if (!on || !recorder) return;
    on = false;
    endSpeech(discard);
    sender.reset();
    await recorder.stop();
    recorder.clearOnAudioReady();
  };
  // The loudness test's start includes its first frames: the preroll is
  // them and the 100ms before.
  const record = RECORDING_TYPE === 'record';
  const sender = createRecordingSender(socket, {
    prerollFrames: PREROLL_FRAMES + START_FRAMES,
    recordingType: RECORDING_TYPE,
    playingStepId: callbacks.playingStepId,
  });
  const autoGain = createAutoGain();
  let resampleFrame: (frame: Float32Array) => Float32Array = frame => frame;
  let resampleFrom = SAMPLE_RATE;
  // Samples not yet making a whole frame.
  let pending: Float32Array = new Float32Array(0);
  // The last 3s of loudness (the room's noise is their quietest), and the
  // question's loudest so far.
  let history: number[] = [];
  // When the companion was last heard.
  let companionAt = 0;
  let peak = MIN_DBFS;
  let loudRun = 0;
  let quietRun = 0;
  let speaking = false;
  let spokenFrames = 0;
  // (Diagnostics: the recorder since it started, and the question being sent.)
  let rateCheck: { at: number; samples: number; reported: number; channels: number; logged: boolean } | undefined;
  let utterance: Utterance | undefined;

  const startSpeech = () => {
    speaking = true;
    spokenFrames = 0;
    quietRun = 0;
    peak = MIN_DBFS;
    sender.speechStarted();
    callbacks.onSpeechStart();
    if (__DEV__) {
      const level = () => ({ samples: 0, peak: 0, sumSquares: 0, clipped: 0 });
      utterance = { startedAt: Date.now() - (PREROLL_FRAMES + START_FRAMES) * FRAME_MS, ...level(), sent: level() };
    }
  };
  const endSpeech = (discard = false) => {
    if (!speaking) return;
    speaking = false;
    // (The record type: sent on Send whatever its length, dropped on Discard.)
    const real = (record || spokenFrames >= MIN_SPEECH_FRAMES) && !discard;
    if (real) sender.speechEnded();
    else if (record) sender.discard();
    else sender.misfire();
    if (__DEV__ && utterance) {
      const u = utterance;
      const bySamples = Math.round((u.samples / SAMPLE_RATE) * 1000);
      console.log(
        `[mic] ${real ? 'question sent' : 'blip dropped'}: ${bySamples}ms of audio at ${SAMPLE_RATE}Hz for ${Date.now() - u.startedAt}ms of time; ` +
          `mic: peak ${dbfs(u.peak)} dBFS, average ${dbfs(Math.sqrt(u.sumSquares / Math.max(1, u.samples)))} dBFS; ` +
          `sent (gain now ${autoGain.gain().toFixed(1)}×): peak ${dbfs(u.sent.peak)} dBFS, average ${dbfs(Math.sqrt(u.sent.sumSquares / Math.max(1, u.sent.samples)))} dBFS, ${u.sent.clipped} samples clipped`,
      );
      utterance = undefined;
    }
    callbacks.onSpeechEnd(real);
  };

  // One 100ms frame: is it speech, and what follows.
  const frame = (samples: Float32Array) => {
    const dbfs = dbfsOf(samples);
    // (The recorder's start-up silence isn't the room's noise.)
    if (dbfs > MIN_DBFS) history.push(dbfs);
    if (history.length > NOISE_FRAMES) history.shift();
    const noise = history.length ? Math.min(...history) : MIN_DBFS;
    if (callbacks.companionSpeaking()) companionAt = Date.now();
    const echo = Date.now() - companionAt < ECHO_TAIL_MS;

    if (__DEV__ && speaking && utterance) measure(utterance, samples);
    // The record type: all of it goes, from the recorder's first real sound to Send (loudness only for the gain and
    // the chunks' speech marks); the start-up's digital silence before it, not.
    if (record) {
      if (!speaking) {
        if (dbfs <= MIN_DBFS) return;
        startSpeech();
        callbacks.onReady();
      }
      spokenFrames += 1;
      const loud = dbfs > noise + START_OVER_NOISE;
      const levelled = autoGain.apply(samples, loud);
      if (__DEV__ && utterance) measure(utterance.sent, levelled);
      sender.frame(levelled, loud ? 1 : 0);
      if (spokenFrames >= MAX_RECORD_FRAMES) void stop(false).then(callbacks.onStopped);
      return;
    }
    if (!speaking) {
      const loud = !echo && history.length >= 3 && dbfs > noise + START_OVER_NOISE;
      sender.frame(autoGain.apply(samples, loud), loud ? 1 : 0);
      loudRun = loud ? loudRun + 1 : 0;
      if (loudRun >= START_FRAMES) startSpeech();
      return;
    }
    spokenFrames += 1;
    peak = Math.max(peak, dbfs);
    const quiet = dbfs < noise + QUIET_OVER_NOISE || dbfs < peak - QUIET_UNDER_PEAK;
    const levelled = autoGain.apply(samples, !quiet);
    if (__DEV__ && utterance) measure(utterance.sent, levelled);
    sender.frame(levelled, quiet ? 0 : 1);
    quietRun = quiet ? quietRun + 1 : 0;
    if (quietRun >= END_FRAMES || spokenFrames >= MAX_SPEECH_FRAMES) endSpeech();
  };

  return {
    start: async () => {
      if (on) return 'granted';
      const permission = await AudioManager.requestRecordingPermissions();
      if (permission !== 'Granted') return 'denied';
      // Recording and the companion's voice at once, out of the speaker;
      // voice chat turns on the system's echo cancelling where it can.
      AudioManager.setAudioSessionOptions({
        iosCategory: 'playAndRecord',
        iosMode: 'voiceChat',
        iosOptions: ['defaultToSpeaker', 'allowBluetoothHFP'],
      });
      recorder ??= new AudioRecorder();
      pending = new Float32Array(0);
      sender.reset();
      autoGain.reset();
      history = [];
      loudRun = 0;
      speaking = false;
      rateCheck = undefined;
      recorder.onAudioReady({ sampleRate: SAMPLE_RATE, bufferLength: FRAME_SAMPLES, channelCount: 1 }, event => {
        if (!on) return;
        if (__DEV__) {
          rateCheck ??= { at: Date.now(), samples: 0, reported: event.buffer.sampleRate, channels: event.buffer.numberOfChannels, logged: false };
          rateCheck.samples += event.buffer.length;
          const elapsed = Date.now() - rateCheck.at;
          if (!rateCheck.logged && elapsed >= RATE_CHECK_MS) {
            rateCheck.logged = true;
            console.log(
              `[mic] recorder: asked ${SAMPLE_RATE}Hz mono; reported ${rateCheck.reported}Hz, ${rateCheck.channels} channel(s); ` +
                `measured ${Math.round((rateCheck.samples / elapsed) * 1000)} samples a second (${event.buffer.length} a buffer)`,
            );
          }
        }
        // The device may not record at 24kHz exactly.
        if (event.buffer.sampleRate !== resampleFrom) {
          resampleFrom = event.buffer.sampleRate;
          resampleFrame = createStreamingResampler(resampleFrom);
        }
        const samples = resampleFrame(event.buffer.getChannelData(0));
        let all: Float32Array = concat([pending, samples]);
        while (all.length >= FRAME_SAMPLES) {
          frame(all.slice(0, FRAME_SAMPLES));
          all = all.slice(FRAME_SAMPLES);
        }
        pending = all;
      });
      try {
        await recorder.start();
      } catch {
        recorder.clearOnAudioReady();
        return 'failed';
      }
      on = true;
      // (The record type starts recording with the recorder's first real sound, see `frame`.)
      return 'granted';
    },
    stop: (discard?: boolean) => stop(discard),
    isOn: () => on,
  };
}

function concat(parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
