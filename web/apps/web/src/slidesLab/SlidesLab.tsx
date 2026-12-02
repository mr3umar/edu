import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { Bell, BellOff, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Upload, Volume2, VolumeX } from 'lucide-react';
import { BOARD_ANIMATIONS } from '@edu-ai/core/lib/boardVisuals';
import { parseSlideDeck, slideBoardLines, type SlideDeck } from '@edu-ai/core/lib/slideDeck';
import { SlidePlayer, type SlidePlayerState, type SlideVoice } from '@edu-ai/core/lib/slidePlayer';
import BoardView from '../components/board/BoardView';
import { playBoardSound } from '../lib/boardSounds';
import { useBoardFit } from '../lib/useBoardFit';
import SAMPLE_AR from '../../../../specs/slides-sample-ar.json?raw';
import SAMPLE_EN from '../../../../specs/slides-sample-en.json?raw';
import './slidesLab.css';

// The slides lab (docs/slides.md): the agent's output dropped or pasted in,
// its steps' boards played on the panel's own board (BoardView, fitted as
// the panel's), line by line (core's SlidePlayer), to try the format, the
// prompt (specs/slides-prompt.md) and the animations.

const SAVED_KEY = 'slides-lab-data';
const SAMPLES = [
  { name: 'Arabic lesson', text: SAMPLE_AR },
  { name: 'Every animation', text: SAMPLE_EN },
];
const SPEEDS = [0.75, 1, 1.25, 1.5];

// The device's voice for a language (the browser's speech): its place in the
// line as it speaks, so the animations land on their words.
function browserVoice(): SlideVoice | undefined {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  if (!synth) return undefined;
  return {
    speak(text, lang, rate, onChar, onEnd) {
      const voice = synth.getVoices().find(v => v.lang.toLowerCase().startsWith(lang));
      if (!voice) return false;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = rate;
      utterance.onboundary = event => onChar(event.charIndex);
      utterance.onend = () => onEnd();
      utterance.onerror = () => onEnd();
      synth.cancel();
      synth.speak(utterance);
      return true;
    },
    stop() {
      synth.cancel();
    },
  };
}

function useVoices() {
  const [langs, setLangs] = useState<string[]>([]);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const read = () => setLangs(synth.getVoices().map(voice => voice.lang.toLowerCase()));
    read();
    synth.addEventListener('voiceschanged', read);
    return () => synth.removeEventListener('voiceschanged', read);
  }, []);
  return langs;
}

function readDeck(text: string) {
  try {
    return { ...parseSlideDeck(text), error: undefined };
  } catch (error) {
    return { deck: undefined, warnings: [], error: `Not JSON: ${(error as Error).message}` };
  }
}

export default function SlidesLab() {
  const [text, setText] = useState(() => localStorage.getItem(SAVED_KEY) ?? SAMPLE_AR);
  const [draft, setDraft] = useState(text);
  // Each load a new frame and player (its key).
  const [version, setVersion] = useState(0);
  const loaded = useMemo(() => readDeck(text), [text]);
  const deck = loaded.deck;
  const dir = deck?.lang === 'en' ? 'ltr' : 'rtl';

  const load = (next: string) => {
    setText(next);
    setDraft(next);
    setVersion(v => v + 1);
    try {
      localStorage.setItem(SAVED_KEY, next);
    } catch {
      // (Too big to keep: it plays, not kept for next time.)
    }
  };

  // The player, made for each deck loaded.
  const playerRef = useRef<SlidePlayer>(undefined);
  const [state, setState] = useState<SlidePlayerState>({ slide: 0, line: 0, playing: false, chars: 0, fraction: 0, ended: false });
  const [speed, setSpeed] = useState(1);
  const [voiceOn, setVoiceOn] = useState(false);
  const [soundsOn, setSoundsOn] = useState(true);
  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const soundsOnRef = useRef(soundsOn);
  soundsOnRef.current = soundsOn;

  useEffect(() => {
    if (!deck) return;
    const player = new SlidePlayer(deck, voiceOnRef.current ? browserVoice() : undefined, setState, sound => {
      if (soundsOnRef.current) playBoardSound(sound);
    });
    player.setSpeed(speedRef.current);
    playerRef.current = player;
    return () => {
      player.destroy();
      playerRef.current = undefined;
    };
  }, [deck, version]);

  // The slide's board, fitted to the stage as the panel's is.
  const slide = deck?.slides[state.slide];
  const board = slide?.board;
  const lines = useMemo(() => slideBoardLines(slide, state.line, state.fraction, state.ended), [slide, state.line, state.fraction, state.ended]);
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useBoardFit(boxRef, contentRef, board);

  useEffect(() => playerRef.current?.setSpeed(speed), [speed]);
  useEffect(() => playerRef.current?.setVoice(voiceOn ? browserVoice() : undefined), [voiceOn]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  // Space plays or pauses; the arrows go a line back or on.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement | null)?.closest('textarea, input')) return;
      if (event.key === ' ') {
        event.preventDefault();
        playerRef.current?.toggle();
      } else if (event.key === 'ArrowRight') playerRef.current?.next();
      else if (event.key === 'ArrowLeft') playerRef.current?.prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Dropped anywhere on the page: a file's text, or text.
  const [dragging, setDragging] = useState(false);
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void file.text().then(load);
    else {
      const dropped = event.dataTransfer.getData('text/plain');
      if (dropped) load(dropped);
    }
  };

  const voices = useVoices();
  const line = deck?.slides[state.slide]?.lines[state.line];
  const noVoice = voiceOn && !!line && !voices.some(lang => lang.startsWith(line.lang));
  const said = line ? line.textToSay.slice(0, Math.round(state.chars)) : '';
  const toSay = line ? line.textToSay.slice(Math.round(state.chars)) : '';

  return (
    <div
      className="slides-lab"
      onDragOver={event => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={event => {
        if (event.currentTarget === event.target) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <header className="slides-lab-head">
        <h1 className="font-title">Slides lab</h1>
        <p>Drop the agent's output (a .json file or its text) anywhere, or paste it on the side. The prompt is <code>specs/slides-prompt.md</code>.</p>
      </header>

      <div className="slides-lab-main">
        <section className="slides-lab-card slides-lab-player">
          <div ref={boxRef} className="slides-lab-stage">
            <div ref={contentRef} className="slides-lab-board">
              {/* A new deck, a new board (its key): it starts as sent. */}
              {deck && <BoardView key={version} board={board} dir={dir} lines={lines} sounds={soundsOn} />}
            </div>
            {!deck && <div className="slides-lab-empty">{loaded.error ?? 'Nothing to play yet.'}</div>}
          </div>

          <p className="slides-lab-caption" dir={line?.lang === 'en' ? 'ltr' : 'rtl'}>
            <span>{said}</span>
            <span className="to-say">{toSay}</span>
          </p>

          <div className="slides-lab-controls">
            <button className="lab-round" onClick={() => playerRef.current?.prev()} aria-label="Previous line">
              <ChevronLeft size={20} />
            </button>
            <button className="lab-round lab-play" onClick={() => playerRef.current?.toggle()} aria-label={state.playing ? 'Pause' : 'Play'}>
              {state.ended ? <RotateCcw size={20} /> : state.playing ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <button className="lab-round" onClick={() => playerRef.current?.next()} aria-label="Next line">
              <ChevronRight size={20} />
            </button>
            <span className="slides-lab-where">
              {deck ? `Slide ${state.slide + 1}/${deck.slides.length} · line ${state.line + 1}/${deck.slides[state.slide]?.lines.length ?? 0}` : ''}
            </span>
            <div className="lab-segments" role="group" aria-label="Speed">
              {SPEEDS.map(value => (
                <button key={value} data-on={value === speed ? '' : undefined} onClick={() => setSpeed(value)}>
                  {value}×
                </button>
              ))}
            </div>
            <button className="lab-round" data-on={voiceOn ? '' : undefined} onClick={() => setVoiceOn(on => !on)} aria-label={voiceOn ? 'Voice off' : 'Voice on'}>
              {voiceOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>
            <button className="lab-round" data-on={soundsOn ? '' : undefined} onClick={() => setSoundsOn(on => !on)} aria-label={soundsOn ? 'Sounds off' : 'Sounds on'}>
              {soundsOn ? <Bell size={20} /> : <BellOff size={20} />}
            </button>
          </div>
          {noVoice && <p className="slides-lab-hint">This browser has no {line!.lang === 'ar' ? 'Arabic' : 'English'} voice: the line is timed by its length.</p>}
          <p className="slides-lab-hint">The bell: sounds for right, wrong, a note, a slide moving on and the end. Space plays or pauses; ← → go a line back or on (paused, on plays the line's animations).</p>
        </section>

        <aside className="slides-lab-side">
          <section className="slides-lab-card">
            <h2 className="font-title">Data</h2>
            <textarea value={draft} onChange={event => setDraft(event.target.value)} spellCheck={false} dir="ltr" />
            <div className="slides-lab-row">
              <button className="lab-button primary" onClick={() => load(draft)}>
                <Upload size={16} /> Load
              </button>
              {SAMPLES.map(sample => (
                <button key={sample.name} className="lab-button" onClick={() => load(sample.text)}>
                  {sample.name}
                </button>
              ))}
            </div>
            {(loaded.error || loaded.warnings.length > 0) && (
              <ul className="slides-lab-warnings">
                {loaded.error && <li>{loaded.error}</li>}
                {loaded.warnings.map(warning => <li key={warning}>{warning}</li>)}
              </ul>
            )}
          </section>

          {deck && <Outline deck={deck} state={state} onPick={(slide, line) => playerRef.current?.goTo(slide, line)} />}

          <section className="slides-lab-card">
            <h2 className="font-title">Animations</h2>
            <div className="slides-lab-chips">
              {Object.entries(BOARD_ANIMATIONS).map(([type, kind]) => (
                <span key={type} className="lab-chip" data-kind={kind}>{type}</span>
              ))}
            </div>
            <p className="slides-lab-hint">Entrance (hidden until then) · emphasis (its line) · mark (drawn, stays) · change (stays).</p>
          </section>
        </aside>
      </div>

      {dragging && <div className="slides-lab-drop">Drop to load</div>}
    </div>
  );
}

// The deck's slides and lines, the one playing marked; a tap goes there.
function Outline({ deck, state, onPick }: { deck: SlideDeck; state: SlidePlayerState; onPick: (slide: number, line: number) => void }) {
  return (
    <section className="slides-lab-card">
      <h2 className="font-title">{deck.title ?? 'Slides'}</h2>
      <ol className="slides-lab-outline">
        {deck.slides.map((slide, s) => (
          <li key={slide.stepId}>
            <div className="slides-lab-slide-name">
              {s + 1}. {slide.stepId} <span>{slide.board.type === 'general' ? slide.board.transition ?? 'fade' : ''}</span>
            </div>
            {slide.lines.map((line, l) => (
              <button
                key={line.lineId}
                className="slides-lab-line"
                data-on={state.slide === s && state.line === l ? '' : undefined}
                onClick={() => onPick(s, l)}
              >
                <span dir={line.lang === 'en' ? 'ltr' : 'rtl'}>{line.textToSay}</span>
                {!!line.visual?.effects.length && (
                  <span className="slides-lab-chips">
                    {line.visual.effects.map((effect, i) => (
                      <span key={i} className="lab-chip" data-kind={BOARD_ANIMATIONS[effect.type]}>
                        {effect.type} {effect.elementId}
                      </span>
                    ))}
                  </span>
                )}
              </button>
            ))}
          </li>
        ))}
      </ol>
    </section>
  );
}
