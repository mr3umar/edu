import { MicVAD } from "@ricky0123/vad-web";
import { createAudioStreamPlayer } from "./audioStreamPlayer";
import type { Socket } from "./socket";
import type { MicDelegate } from "./types/book";
import { markVadEvent } from "./lib/vadDiagnostics";
import { playAnswersFrom } from "@edu-ai/core/lib/audioStreamPlayer";
import { createRecordingSender, createStreamingResampler } from "@edu-ai/core/lib/recordingSender";

let _mic: any;

// When the user starts talking, pause the answer that's playing (old behavior).
// Off: the answer keeps playing while the user speaks. Set to true to revert.
const PAUSE_PLAYBACK_ON_SPEECH = false;



export const startLiveConversationVad = async (socket: Socket) => {

        let delegate: MicDelegate | undefined = undefined
        let micStatus = false
        let stopMuteOnly = false

        if (_mic) {
                return _mic;
        }

        _mic = {};
        
        let vadInstance: MicVAD | undefined;

        const player = createAudioStreamPlayer(() => delegate);
        playAnswersFrom(socket, player);

        // Sends what the VAD finds (core's, shared with the mobile app).
        // VAD frame = 512 samples @16kHz = 32ms; the preroll is the 100ms
        // before speech (5s was a long time, which caused duplicate phrases
        // in the stt model).
        const PRE_SPEECH_MS = 100;
        const FRAME_DURATION_MS = 32;
        const sender = createRecordingSender(socket, {
                prerollFrames: Math.ceil(PRE_SPEECH_MS / FRAME_DURATION_MS),
                // A live conversation (core's RecordingType; the phone records then sends).
                recordingType: 'live',
                playingStepId: player.getPlayingStepId,
        });
        let resampleFrame: (frame: Float32Array) => Float32Array;

        async function start() {
        try {
                sender.reset();
                // One streaming resampler for the whole session — preserves interpolation
                // continuity across every onFrameProcessed call (see createStreamingResampler).
                resampleFrame = createStreamingResampler(16000);

                // Initialize the official Web VAD client using verified remote mirrors
                vadInstance = await MicVAD.new({
                        // IMPORTANT: legacy model (the default) uses 1536-sample frames = 96ms @16kHz,
                        // not 32ms. All PRE_SPEECH_FRAMES / FRAME_DURATION_MS math below assumes 32ms
                        // frames, which is only true for the v5 model. Without this, the pre-roll buffer
                        // silently holds ~3x the intended duration AND the millisecond log is wrong.
                        // model: "v5",
                        audio: {
                                channelCount: 1,
                                echoCancellation: true,
                                noiseSuppression: true,
                                // Off so loudnessDbfs reflects how far the speaker is from the mic:
                                // AGC boosts quiet input, making a distant TV look as loud as the user.
                                autoGainControl: false
                        },
                        onnxWASMBasePath: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/",
                        baseAssetPath: "https://cdn.jsdelivr.net/npm/@ricky0123/vad-web@0.0.27/dist/",

                        onSpeechStart: () => {
                                if (stopMuteOnly) return;
                                sender.speechStarted();
                                // The user started talking: pause the answer that's
                                // playing (resumable from the AI icon or playback controls).
                                // Only if it's actually playing, so nothing sits paused with
                                // nothing to resume. No 'pause' message: the backend pauses
                                // its own processing when it receives the preroll.
                                if (PAUSE_PLAYBACK_ON_SPEECH) {
                                        const playback = player.getState();
                                        if (playback.active && !playback.paused) void player.pause();
                                }
                        },
                        onSpeechEnd: () => {
                                if (sender.isSpeaking()) sender.speechEnded();
                        },
                        // CRITICAL: fires INSTEAD of onSpeechEnd when the segment was too short
                        // (under minSpeechMs, default 400ms) and is judged a false positive.
                        onVADMisfire: () => {
                                if (sender.isSpeaking()) sender.misfire();
                        },
                        onFrameProcessed: (probabilities: { isSpeech?: number } | undefined, frame: Float32Array) => {
                                // Resample using the session-scoped streaming resampler so interpolation
                                // carries continuously across frame boundaries (no per-frame seam/crackle).
                                sender.frame(resampleFrame(frame), probabilities?.isSpeech ?? 0);
                        }
                } as any); // Bypasses version-specific option mismatches in the TS checker

                await vadInstance.start();

                // DIAGNOSTIC: what the browser actually applied to the mic, and when it
                // goes silent on its own (muted by the OS or another app).
                const track: MediaStreamTrack | undefined = (vadInstance as any)._stream?.getAudioTracks?.()[0];
                if (track) {
                        console.log("🎙️ [VAD Diagnostic] mic settings:", track.getSettings());
                        track.onmute = () => markVadEvent('mic track muted');
                        track.onunmute = () => markVadEvent('mic track unmuted');
                        track.onended = () => markVadEvent('mic track ended');
                }
                micStatus = true
                delegate?.onMicStatusChanged(micStatus)

        } catch (err) {
                console.error("Failed to start VAD live session", err);
                // The caller tells the user (e.g. the microphone is blocked).
                throw err;
        }
        }

        async function stop(muteOnly: boolean) {
                stopMuteOnly = muteOnly
                if(stopMuteOnly) {
                        return
                }
                try {
                        if (vadInstance) {
                                // Stop processing audio and release underlying hardware stream
                                await vadInstance.destroy();
                                vadInstance = undefined;
                        }
                        
                        // Reset functional states cleanly
                        sender.reset();

                        micStatus = false
                        delegate?.onMicStatusChanged(micStatus)
                } catch (err) {
                        console.error("Failed to safely stop VAD session", err);
                }
        }

        _mic.stop = stop
        _mic.start = start
        _mic.endPlayback = player.stop
        _mic.cancelPlayback = player.cancel
        _mic.stopPlaying = () => { markVadEvent('playback paused'); return player.pause(); }
        _mic.resumePlaying = () => { markVadEvent('playback resumed'); return player.resume(); }
        _mic.playNextStream = player.playNextStream
        _mic.rewindStream = player.rewindStream
        _mic.setPlaybackRate = player.setPlaybackRate
        _mic.getPlaybackRate = player.getPlaybackRate
        _mic.setMuted = player.setMuted
        _mic.isPlaybackPaused = player.isPaused
        _mic.getPlaybackState = player.getState
        _mic.answerComplete = player.answerComplete
        _mic.getSpeechProgress = player.getSpeechProgress
        _mic.setDelegate = (del: MicDelegate) => {
                delegate = del
        }

        return _mic;
};
