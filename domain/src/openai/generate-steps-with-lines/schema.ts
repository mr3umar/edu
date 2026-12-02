
import { z } from 'zod';

// --- Shared types --------------------------------------------------------------------

const LangSchema = z.enum(['ar', 'en']);

const SlideColorSchema = z.enum(['accent', 'good', 'warn', 'bad'])
    .describe('A colour by meaning: accent = the key idea, good = right, warn = careful, bad = wrong.');

const ElementIdSchema = z.string()
    .describe('The id of an element on the slide\'s HTML (or one a replace brought).');

export const SlideTransitionSchema = z.enum(['fade', 'push', 'morph', 'none'])
    .describe('How a slide comes in after the one before it. fade: cross-fades (default); push: the old slide pushed out in the reading direction (a new topic); morph: elements with the same id on both slides glide to their new place, the rest fades; none: at once.');

const SlideSoundSchema = z.enum(['right', 'wrong', 'pop', 'whoosh', 'done'])
    .describe('A short sound (≤ 0.4s, under the voice). Usual ones: check → right; cross, strike → wrong; callout → pop; push and morph transitions → whoosh; the answer\'s end → done. Others are silent.');

// --- Animations ----------------------------------------------------------------------

/** Entrances: the element is hidden until its animation plays. */
const EntranceAnimationSchema = z.discriminatedUnion('type', [
    z.object({
        type: z.literal('appear'),
    }),
    z.object({
        type: z.literal('fade'),
    }),
    z.object({
        type: z.literal('rise'),
    }).describe('Comes up into place.'),
    z.object({
        type: z.literal('slide'),
        from: z.enum(['start', 'end', 'top', 'bottom'])
            .nullable()
            .describe('start / end follow the reading direction. Default start.'),
    }),
    z.object({
        type: z.literal('zoom'),
    }).describe('Grows in.'),
    z.object({
        type: z.literal('wipe'),
    }).describe('Revealed in the reading direction.'),
    z.object({
        type: z.literal('type'),
    }).describe('Written a letter at a time (short text only; with maths or a drawing: wipe).'),
    z.object({
        type: z.literal('draw'),
    }).describe('An SVG drawing traced line by line, then filled (not a drawing: wipe).'),
    z.object({
        type: z.literal('build'),
    }).describe('The element\'s children shown one after another (a list\'s items).'),
    z.object({
        type: z.literal('count'),
        countFrom: z.number()
            .nullable()
            .describe('The number to count from. Defaults to 0.'),
    }).describe('Its number counts up to its value. Default countFrom 0.'),
]);

/** Emphasis: lasts for its line only. */
const EmphasisAnimationSchema = z.discriminatedUnion('type', [
    z.object({
        type: z.literal('highlight'),
    }).describe('A marker sweeps behind the words.'),
    z.object({
        type: z.literal('pulse'),
    }).describe('A gentle beat.'),
    z.object({
        type: z.literal('spotlight'),
    }).describe('Everything else on the slide dims.'),
    z.object({
        type: z.literal('focus'),
    }).describe('The camera moves in on the element.'),
]);

/** Marks: drawn by hand on the slide, they stay. Default colour: accent (check good, cross bad). */
const MarkAnimationSchema = z.discriminatedUnion('type', [
    z.object({
        type: z.literal('underline'),
        color: SlideColorSchema.nullable(),
    }),
    z.object({
        type: z.literal('circle'),
        color: SlideColorSchema.nullable(),
    }),
    z.object({
        type: z.literal('check'),
        color: SlideColorSchema.nullable(),
    }).describe('A tick beside the element.'),
    z.object({
        type: z.literal('cross'),
        color: SlideColorSchema.nullable(),
    }).describe('A cross beside the element.'),
    z.object({
        type: z.literal('callout'),
        text: z.string().describe('A short note by the element (a few words).'),
        color: SlideColorSchema.nullable(),
    }),
    z.object({
        type: z.literal('arrow'),
        to: ElementIdSchema,
        text: z.string()
            .nullable()
            .describe('A word or two on the arrow.'),
        color: SlideColorSchema.nullable(),
    }).describe('From the element to another; text: a word or two on the arrow.'),
]);

/** Changes: they stay. */
const ChangeAnimationSchema = z.discriminatedUnion('type', [
    z.object({
        type: z.literal('color'),
        color: SlideColorSchema.nullable(),
    }).describe('The element\'s text recoloured. Default accent.'),
    z.object({
        type: z.literal('dim'),
    }).describe('Faded back.'),
    z.object({
        type: z.literal('strike'),
        color: SlideColorSchema.nullable(),
    }).describe('Crossed out and faded (a wrong step).'),
    z.object({
        type: z.literal('hide'),
    }).describe('Taken away (its space stays).'),
    z.object({
        type: z.literal('replace'),
        newElement: z.string()
            .describe('The replacement content.'),
    }).describe('Its content changes: pieces that stay glide, new ones pop in. Keeps the element\'s own attributes.'),
    z.object({
        type: z.literal('move'),
        x: z.number().describe('Horizontal shift, in px.'),
        y: z.number().describe('Vertical shift, in px.'),
    }).describe('Shifted, in px.'),
]);

const SlideAnimationSchema = z.union([
    EntranceAnimationSchema,
    EmphasisAnimationSchema,
    MarkAnimationSchema,
    ChangeAnimationSchema,
]);

// --- Effects -------------------------------------------------------------------------

export const SlideEffectSchema = z.object({
    elementId: ElementIdSchema,
    animation: SlideAnimationSchema,
    atWord: z.string()
        .nullable()
        .describe('A word of the line\'s textToSay, written as it is there: the animation starts as it\'s said. Without it, with the line.'),
    sound: z.union([
        SlideSoundSchema,
        z.literal('none'),
    ]).nullable()
        .describe('Instead of the usual sound, or none for silence.'),
});

// --- Steps ---------------------------------------------------------------------------

const SlideLineSchema = z.object({
    lineId: z.string(),
    lang: LangSchema,
    textToSay: z.string()
        .describe('One or two sentences.'),
    effects: z.array(SlideEffectSchema)
        .nullable()
        .describe('In order; may be empty.'),
});

/** One slide: a step of the answer. */
export const SlideStepOutputChunkSchema = z.object({
    stepIndex: z.number().nullable(),
    stepId: z.string()
        .describe('Unique in the answer.'),
    transition: SlideTransitionSchema.nullable()
        .describe('Default fade.'),
    boardContent: z.object({
        type: z.literal('slide'),
        richHtmlWithSVGAndMathML: z.string()
            .describe('The slide\'s HTML, in the board kit (specs/board-guideline.md); 16:9.'),
    }),
    lines: z.array(SlideLineSchema),
});

// --- Inferred types ------------------------------------------------------------------

export type Lang = z.infer<typeof LangSchema>;
export type SlideColor = z.infer<typeof SlideColorSchema>;
export type ElementId = z.infer<typeof ElementIdSchema>;
export type SlideTransition = z.infer<typeof SlideTransitionSchema>;
export type SlideSound = z.infer<typeof SlideSoundSchema>;

export type EntranceAnimation = z.infer<typeof EntranceAnimationSchema>;
export type EmphasisAnimation = z.infer<typeof EmphasisAnimationSchema>;
export type MarkAnimation = z.infer<typeof MarkAnimationSchema>;
export type ChangeAnimation = z.infer<typeof ChangeAnimationSchema>;
export type SlideAnimation = z.infer<typeof SlideAnimationSchema>;

export type SlideEffect = z.infer<typeof SlideEffectSchema>;
export type SlideLine = z.infer<typeof SlideLineSchema>;
export type SlideStepOutputChunk = z.infer<typeof SlideStepOutputChunkSchema>;