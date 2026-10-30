import type { AudioBuffer } from 'react-native-audio-api';
import { envelopeOf as envelopeOfSamples } from '@edu-ai/core/lib/voiceLevel';

// How loud a buffer is through time, for the AI icon's mouth while it's
// heard (core's envelope, from the buffer's samples).
export { ENVELOPE_S, levelAt } from '@edu-ai/core/lib/voiceLevel';

export function envelopeOf(buffer: AudioBuffer): Float32Array {
  return envelopeOfSamples(buffer.getChannelData(0), buffer.sampleRate);
}
