// Proposed data for slides (docs/slides.md): the agent's answer when each
// step's board is a presentation slide whose parts are animated as the
// lines are said. The same shape as src/domain.d.ts's TextStepsOutput /
// TextStepOutputChunk: a 'general' board (a slide is a general board, its
// HTML laid out for a 16:9 page), a transition per step, and more animation
// types (with atWord and sound) on each line's effects. A new board type only
// if slides come to serve another purpose than the general board.
// The agent's prompt: specs/slides-prompt.md. Samples: specs/slides-sample-ar.json,
// specs/slides-sample-en.json. Read and checked by core's lib/slideDeck.

// --- Shared ----------------------------------------------------------------------

type Lang = 'ar' | 'en';

/** A colour by meaning: accent = the key idea, good = right, warn = careful, bad = wrong. */
type SlideColor = 'accent' | 'good' | 'warn' | 'bad';

/** The id of an element on the slide's HTML (or one a replace brought). */
type ElementId = string;

/**
 * How a slide comes in after the one before it.
 * - fade: cross-fades (default)
 * - push: the old slide pushed out in the reading direction (a new topic)
 * - morph: elements with the same id on both slides glide to their new place; the rest fades
 * - none: at once
 */
type SlideTransition = 'fade' | 'push' | 'morph' | 'none';

/**
 * A short sound (≤ 0.4s, under the voice).
 * Usual ones: check → right; cross, strike → wrong; callout → pop;
 * push and morph transitions → whoosh; the answer's end → done. Others are silent.
 */
type SlideSound = 'right' | 'wrong' | 'pop' | 'whoosh' | 'done';

// --- Animations ----------------------------------------------------------------------

/** Entrances: the element is hidden until its animation plays. */
type EntranceAnimation =
    | { type: 'appear' }
    | { type: 'fade' }
    /** Comes up into place. */
    | { type: 'rise' }
    /** start / end follow the reading direction. Default 'start'. */
    | { type: 'slide'; from?: 'start' | 'end' | 'top' | 'bottom' }
    /** Grows in. */
    | { type: 'zoom' }
    /** Revealed in the reading direction. */
    | { type: 'wipe' }
    /** Written a letter at a time (short text only; with maths or a drawing: wipe). */
    | { type: 'type' }
    /** An SVG drawing traced line by line, then filled (not a drawing: wipe). */
    | { type: 'draw' }
    /** The element's children shown one after another (a list's items). */
    | { type: 'build' }
    /** Its number counts up to its value. Default countFrom 0. */
    | { type: 'count'; countFrom?: number };

/** Emphasis: lasts for its line only. */
type EmphasisAnimation =
    /** A marker sweeps behind the words. */
    | { type: 'highlight' }
    /** A gentle beat. */
    | { type: 'pulse' }
    /** Everything else on the slide dims. */
    | { type: 'spotlight' }
    /** The camera moves in on the element. */
    | { type: 'focus' };

/** Marks: drawn by hand on the slide, they stay. Default colour: accent (check good, cross bad). */
type MarkAnimation =
    | { type: 'underline'; color?: SlideColor }
    | { type: 'circle'; color?: SlideColor }
    /** A tick beside the element. */
    | { type: 'check'; color?: SlideColor }
    /** A cross beside the element. */
    | { type: 'cross'; color?: SlideColor }
    /** A short note by the element (a few words). */
    | { type: 'callout'; text: string; color?: SlideColor }
    /** From the element to another; text: a word or two on the arrow. */
    | { type: 'arrow'; to: ElementId; text?: string; color?: SlideColor };

/** Changes: they stay. */
type ChangeAnimation =
    /** The element's text recoloured. Default accent. */
    | { type: 'color'; color?: SlideColor }
    /** Faded back. */
    | { type: 'dim' }
    /** Crossed out and faded (a wrong step). */
    | { type: 'strike'; color?: SlideColor }
    /** Taken away (its space stays). */
    | { type: 'hide' }
    /** Its content changes: pieces that stay glide, new ones pop in. Keeps the element's own attributes. */
    | { type: 'replace'; newElement: string }
    /** Shifted, in px. */
    | { type: 'move'; x: number; y: number };

type SlideAnimation = EntranceAnimation | EmphasisAnimation | MarkAnimation | ChangeAnimation;

type SlideEffect = {
    elementId: ElementId;
    animation: SlideAnimation;
    /** A word of the line's textToSay, written as it is there: the animation starts as it's said. Without it, with the line. */
    atWord?: string;
    /** Instead of the usual sound, or 'none' for silence. */
    sound?: SlideSound | 'none';
};

// --- Steps ----------------------------------------------------------------------

type SlideLine = {
    lineId: string;
    lang: Lang;
    /** One or two sentences. */
    textToSay: string;
    /** In order; may be empty. */
    effects?: SlideEffect[];
};

/** One slide: a step of the answer. */
type SlideStepOutputChunk = {
    stepIndex?: number;
    /** Unique in the answer. */
    stepId: string;
    /** Default 'fade'. */
    transition?: SlideTransition;
    boardContent: {
        type: 'general';
        /** The slide's HTML, in the board kit (specs/board-guideline.md); 16:9. Parts an entrance brings in have the class `later`. */
        richHtmlWithSVGAndMathML: string;
    };
    lines: SlideLine[];
};

/**
 * The agent's answer. Streamed, it may come as chunks of a step: the first with
 * its board, then its lines (each chunk { stepId, lines }), joined by stepId.
 */
type SlideStepsOutput = {
    title?: string;
    steps: SlideStepOutputChunk[];
};

export type {
    Lang, SlideColor, ElementId, SlideTransition, SlideSound,
    EntranceAnimation, EmphasisAnimation, MarkAnimation, ChangeAnimation, SlideAnimation,
    SlideEffect, SlideLine, SlideStepOutputChunk, SlideStepsOutput,
};
