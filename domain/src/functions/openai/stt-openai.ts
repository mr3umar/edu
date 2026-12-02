import WebSocket from 'ws';
import { calculateCost, calculateSTTCost } from '../pricing.js';
import { Deferred } from '../../common/functions/deferred.js';

const apiKey = process.env.OPENAI_API_KEY;

type TranscriptionModel =
  | 'gpt-transcribe'
  | 'gpt-4o-transcribe'
  ;

// const TRANSCRIPTION_MODEL: TranscriptionModel = 'gpt-4o-transcribe';
const TRANSCRIPTION_MODEL: TranscriptionModel = 'gpt-transcribe';

// Audio format:
// 24,000 Hz
// 16-bit
// mono
const SAMPLE_RATE = 24000;
const BYTES_PER_SAMPLE = 2;
const CHANNELS = 1;

const BYTES_PER_SECOND =
  SAMPLE_RATE * BYTES_PER_SAMPLE * CHANNELS;


type TranscriptionUsage = {
  model: TranscriptionModel;

  audioSeconds: number;
  audioMinutes: number;

  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;

  costUsd: number;
  info: string;
};


export type STTMessage = {
  data: {
    content?: string;
    ended: boolean;
    items: SortedTranscription[]
    hasUncommittedAudio: boolean
  };
}

/**
 * 
 * @param mode 
 *    first-chunk: it help detect user speak start, then commit using end function
 *    by-chunk: when buffer reach specific size 
 *    none: no commit, until end called
 * @param delegate 
 * @returns 
 */
export async function streamAudioToOpenAI(commitMode: 'first-chunk' | 'by-chunk' | 'none', delegate: {
  onMessage: (msg: STTMessage) => void;
  onDelta: (delta: string) => void;
  onDisconnected: () => void;

  // Optional: receive the usage/cost when the stream ends
  onUsage?: (usage: TranscriptionUsage) => void;
}) {



  let items: TranscriptionItem[] = [];
  let ws: WebSocket | undefined
  const connect = () => {

    const deffer = new Deferred<WebSocket>

    const url =
      'wss://api.openai.com/v1/realtime?intent=transcription';

    ws = new WebSocket(url, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });


    /*
     * ---------------------------------------------------------
     * WebSocket errors
     * ---------------------------------------------------------
     */

    ws.on('error', (err) => {
      console.error('OpenAI STT WS Error:', err);
      close()
      deffer.reject(err)
    });

    ws.on('close', () => {
      console.info('OpenAI STT WS Closed.');
      close()
    });

    /*
     * ---------------------------------------------------------
     * WebSocket connected
     * ---------------------------------------------------------
     */

    ws.on('open', () => {

      console.log(
        `OpenAI Realtime STT connection established using ${TRANSCRIPTION_MODEL}`
      );

      const sessionUpdate =
        buildSessionPayload();

      ws?.send(
        JSON.stringify(sessionUpdate)
      );

      deffer.resolve(ws!)
    });

    /*
     * ---------------------------------------------------------
     * WebSocket messages
     * ---------------------------------------------------------
     */

    ws.on('message', (data) => {

      const response =
        JSON.parse(data.toString());


      if (
        response.type ===
        'input_audio_buffer.committed'
      ) {
        console.log(`[STT] input_audio_buffer.committed ${response.item_id}`)
        items.push({
          status: "pending",
          itemId: response.item_id,
          previousItemId: response.previous_item_id ?? null,
        });
      }
      /*
       * Transcription delta
       */
      if (
        response.type ===
        'conversation.item.input_audio_transcription.delta'
      ) {

        console.log(
          `[Interim]: ${response.delta}\r`
        );

        delegate.onDelta(response.transcript);
      }

      /*
       * Final transcription
       */
      if (
        response.type ===
        'conversation.item.input_audio_transcription.completed'
      ) {


        const item = items.find(it => it.itemId == response.item_id);
        item!.status = "completed"
        item!.transcript = response.transcript

        // console.log("####4", JSON.stringify(response))
        // {"type":"conversation.item.input_audio_transcription.completed","event_id":"event_EOq1IVvFwdOjDnydAj4ID","item_id":"item_EOq1H0trOapbGYZiWnnVH","content_index":0,"transcript":"cough","usage":{"type":"tokens","total_tokens":12,"input_tokens":8,"input_token_details":{"text_tokens":1,"audio_tokens":7},"output_tokens":4}}

        console.log(
          `\n[FINAL TRANSCRIPT]: ${response.transcript}\n`
        );

        const sortedItems = sortTranscriptions(items);
        delegate.onMessage({
          data: {
            content: response.transcript,
            ended,
            items: sortedItems,
            hasUncommittedAudio,
          },
        });
      }
      // if (response.type === "conversation.item.input_audio_buffer.committed") {
      //   console.log("SERVER COMMITTED");
      // }

      if (
        response.type ===
        "conversation.item.input_audio_transcription.failed"
      ) {
        const item = items.find(it => it.itemId == response.item_id);

        item!.status = "failed"

        console.error("Transcription failed:", response.item_id);
      }

      if (response.type === "input_audio_buffer.speech_started") { // only with turn_detection enabled
        console.log("Speech detected", response.audio_start_ms, response.item_id);
      }

      if (response.type === "input_audio_buffer.speech_stopped") { // only with turn_detection enabled
        console.log("Server VAD detected speech stopped");
      }

      /*
       * Usage information
       *
       * Depending on the transcription model/API event,
       * usage may be included in the response.
       */
      if (response.usage) {

        const usage = response.usage;

        /*
         * Handle common usage field names.
         *
         * Keep these defensive because usage structures can
         * differ between API event types/model versions.
         */
        if (
          typeof usage.input_tokens === 'number'
        ) {
          inputTokens =
            usage.input_tokens;
        }
        if (
          typeof usage.cached_tokens === 'number'
        ) {
          inputTokens =
            usage.cached_tokens;
        }

        if (
          typeof usage.output_tokens === 'number'
        ) {
          outputTokens =
            usage.output_tokens;
        }

        /*
         * Some responses can expose token details.
         */
        if (
          usage.input_token_details
        ) {

          const details =
            usage.input_token_details;

          if (
            typeof details.audio_tokens === 'number'
          ) {
            inputTokens =
              details.audio_tokens;
          }
        }

        if (
          usage.output_token_details
        ) {

          const details =
            usage.output_token_details;

          if (
            typeof details.audio_tokens === 'number'
          ) {
            outputTokens =
              details.audio_tokens;
          }
        }
      }

      /*
       * Error event
       */
      if (response.type === 'error') {

        console.error(
          'Realtime API error event:',
          response.error
        );
        if (response.error.code == "input_audio_buffer_commit_empty") {

          const sortedItems = sortTranscriptions(items);
          delegate.onMessage({
            data: {
              ended,
              items: sortedItems,
              hasUncommittedAudio,
            },
          });
        }
        if (response.error.code == "session_expired") {
          close()
        }
      }
    });

    return deffer.promise
  }

  /*
   * ---------------------------------------------------------
   * Usage tracking
   * ---------------------------------------------------------
   */

  // Actual PCM bytes received from the application.
  let totalAudioBytes = 0;

  // Used by gpt-4o-transcribe if usage information is
  // returned by the API.
  let inputTokens = 0;
  let cachedInputTokens = 0;
  let outputTokens = 0;

  /*
   * ---------------------------------------------------------
   * Session payload
   * ---------------------------------------------------------
   */

  const buildSessionPayload = (contextPrompt?: string) => {

    // const basePrompt =
    //   'The audio contains short, brief conversational words or command triggers spoken in a Saudi accent.';

    // const fullPrompt = contextPrompt
    //   ? `${basePrompt} The user is answering directly to the context: "${contextPrompt}".`
    //   : basePrompt;

    return {
      type: 'session.update',

      session: {
        type: 'transcription',

        audio: {
          input: {

            format: {
              type: 'audio/pcm',
              rate: SAMPLE_RATE,
            },

            transcription: {
              model: TRANSCRIPTION_MODEL,
              language: 'en',
              // prompt: fullPrompt,
            },
            "turn_detection": null // keeping turn_detection undefined case too small buffer error from openai
            // {
            //   "type": "server_vad",
            //   "silence_duration_ms": 2000
            // }
          },
        },
      },
    };
  };

  /*
   * ---------------------------------------------------------
   * Cost calculation
   * ---------------------------------------------------------
   */

  function calculateUsage(): TranscriptionUsage {

    const audioSeconds =
      totalAudioBytes / BYTES_PER_SECOND;

    const audioMinutes =
      audioSeconds / 60;

    let costUsd = 0;

    /*
     * gpt-transcribe
     *
     * $0.0045 per minute
     */
    if (TRANSCRIPTION_MODEL === 'gpt-transcribe') {

      costUsd = calculateSTTCost(TRANSCRIPTION_MODEL, audioMinutes).total
      // costUsd =
      //   audioMinutes *
      //   PRICING['gpt-transcribe'].perMinute;
    }

    /*
     * gpt-4o-transcribe
     *
     * $2.50 / 1M input audio tokens
     * $10.00 / 1M output audio tokens
     */
    if (TRANSCRIPTION_MODEL === 'gpt-4o-transcribe') {

      costUsd = calculateCost(TRANSCRIPTION_MODEL, {
        input: inputTokens,
        cachedInput: 0,
        output: outputTokens,
      }).total
      // costUsd =
      //   (inputTokens / 1_000_000) *
      //     PRICING['gpt-4o-transcribe'].inputPerMillionTokens
      //   +
      //   (outputTokens / 1_000_000) *
      //     PRICING['gpt-4o-transcribe'].outputPerMillionTokens;
    }

    return {
      model: TRANSCRIPTION_MODEL,

      audioSeconds,
      audioMinutes,

      inputTokens,
      cachedInputTokens,
      outputTokens,

      costUsd,
      info: `STT costs: ${costUsd}, seconds: ${audioMinutes}, model: ${TRANSCRIPTION_MODEL}`
    };
  }


  /*
   * ---------------------------------------------------------
   * Audio streaming state
   * ---------------------------------------------------------
   */

  let ended = false;
  let closed = false;

  let bytesSinceCommit = 0;

  let hasUncommittedAudio = false;

  // let lastChunk = false;

  /*
   * Commit approximately every 5 seconds.
   *
   * 24,000 samples/sec
   * × 2 bytes/sample
   * = 48,000 bytes/sec
   */
  const COMMIT_THRESHOLD_BYTES =
    BYTES_PER_SECOND * 2;
  // const MIN_COMMIT_BYTES = SAMPLE_RATE * BYTES_PER_SAMPLE * 0.1; // 100 ms
  const MIN_COMMIT_BYTES = BYTES_PER_SECOND * 0.1; // 100 ms

  function commitIfReady(
    force = false
  ) {

    if (
      ws?.readyState !== WebSocket.OPEN ||
      !hasUncommittedAudio
    ) {
      return;
    }

    if (bytesSinceCommit < MIN_COMMIT_BYTES) {
      console.log(`Skipping small audio chunk ${bytesSinceCommit} < ${MIN_COMMIT_BYTES}`)
      // Too little audio to commit; don't send an empty/undersized commit.
      // Handle this as an empty or incomplete utterance.
      hasUncommittedAudio = false
      return false;
    }

    if (
      force ||
      bytesSinceCommit >=
      COMMIT_THRESHOLD_BYTES
    ) {

      commitsCount++;
      ws.send(
        JSON.stringify({
          type:
            'input_audio_buffer.commit',
        })
      );

      console.log(
        `[STT] Audio committed, force: ${force}`
      );

      console.log("COMMIT SENT", bytesSinceCommit);

      bytesSinceCommit = 0;

      hasUncommittedAudio = false;
    }
  }

  /*
   * ---------------------------------------------------------
   * Return streaming interface
   * ---------------------------------------------------------
   */

  let commitsCount = 0


  /*
   * Close the connection and return
   * final usage/cost.
   */
  const close = () => {

    ended = true;
    closed = true;
    commitsCount = 0;

    const usage =
      calculateUsage();

    if (
      ws?.readyState ===
      WebSocket.OPEN
    ) {

      ws.close();
    }

    delegate.onDisconnected()

    return usage;
  }

  return {

    /*
     * Update context used by transcription.
     */
    updateContext: (
      lastAiMessage: string
    ) => {

      if (
        ws?.readyState ===
        WebSocket.OPEN
      ) {

        console.log(
          `[Session Context Updated]: Expecting answer to "${lastAiMessage}"`
        );

        ws.send(
          JSON.stringify(
            buildSessionPayload(
              lastAiMessage
            )
          )
        );
      }
    },

    /*
     * Send audio chunk.
     */
    write: async (
      chunk: Buffer<ArrayBufferLike>
    ) => {

      ended = false;

      if (
        closed ||
        ws?.readyState !==
        WebSocket.OPEN
      ) {
        return;
      }

      /*
       * IMPORTANT:
       *
       * chunk is Base64.
       *
       * chunk.length is NOT the actual
       * number of PCM bytes.
       */
      // const pcmBuffer =
      //   Buffer.from(
      //     chunk,
      //     'base64'
      //   );

      /*
       * Track actual audio size.
       *
       * Used for gpt-transcribe,
       * which is billed by duration.
       */
      totalAudioBytes +=
        chunk.length;

      /*
       * Send audio to OpenAI.
       */
      const audioEvent = {
        type:
          'input_audio_buffer.append',

        audio: chunk.toString('base64'),
      };

      console.info(chunk.length, "Realtime outgoing");

      ws.send(
        JSON.stringify(audioEvent)
      );

      /*
       * Keep commit tracking.
       */
      bytesSinceCommit +=
        chunk.length;

      console.log(`[STT] write`)
      hasUncommittedAudio = true;

      /*
       * Enable this if you want automatic
       * commits every 5 seconds.
       */
      if ((commitMode == 'first-chunk' && commitsCount == 0) || commitMode == 'by-chunk') {
        // diable when configuring turn_detection make it auto commit
        commitIfReady();
      }

      // if(pauseTimeout) {
      //   clearTimeout(pauseTimeout)
      // }
      // pauseTimeout = setTimeout(() => {
      //   commitIfReady(true);
      // }, 1000)
    },

    /*
     * End the current utterance.
     */
    end: () => {

      console.log(
        '[stt ended]'
      );

      ended = true;
      commitsCount = 0

      /*
       * Don't close the socket here because
       * the same session may continue receiving
       * more audio.
       */
      commitIfReady(true);

      // repeated when commitIfReady ignore for samll bytesSinceCommit
      bytesSinceCommit = 0;
    },

    /*
     * Get current usage/cost.
     */
    getUsage: (reset: boolean): TranscriptionUsage => {

      const usage = calculateUsage();

      if (reset) {
        totalAudioBytes = 0
        inputTokens = 0
        outputTokens = 0
      }

      return usage;
    },
    close,
    clear: () => {

      items = []
    },
    connect,
    isConnected: () => {
      return ws?.readyState == WebSocket.OPEN
    }
  };
}


type TranscriptionItem = {
  itemId: string;
  previousItemId: string | null;
  status: "pending" | "completed" | "failed";
  transcript?: string;
};

type SortedTranscription = {
  id: string;
  text?: string;
  status: TranscriptionItem["status"];
};

function sortTranscriptions(
  items: TranscriptionItem[]
): SortedTranscription[] {
  const byId = new Map(items.map(item => [item.itemId, item]));
  const ordered: SortedTranscription[] = [];
  const visited = new Set<string>();

  let current = items.find(item =>
    item.previousItemId === null ||
    !byId.has(item.previousItemId)
  );

  while (current && !visited.has(current.itemId)) {
    visited.add(current.itemId);

    ordered.push({
      id: current.itemId,
      text: current.status === "failed"
        ? "[voice not clear]"
        : current.status === "completed"
          ? current.transcript
          : undefined,
      status: current.status,
    });

    current = items.find(
      item => item.previousItemId === ordered.at(-1)!.id
    );
  }

  return ordered;
}