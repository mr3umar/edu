import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { DateTime, RichText } from '../types.js';

export type FlashcardE = {
    pk: ItemPK;
    data: {
            knowledgeItemUids: string[];
            /** 0-based position in the session. */
            order: number;
            front: FlashcardFace;
            back: FlashcardFace;
            /** Reversed: the description on the front, the name on the back. */
            reversed?: boolean;
            /** Set once rated. */
            rating?: FlashcardRating | null;
            ratedAt?: DateTime;

    };
    meta: MetaData
    links: {};
    childs: {
    }
};

export enum FlashcardLinkKeys {
}

export enum FlashcardChildsKeys {
    // terms = 'terms',
    // concepts = 'concepts',
    topics = 'topics',
    items = 'items',
}


export type FlashcardM = FlashcardE['data'] & FlashcardE['meta'] & {
    uid: string;
    id: string;
};

export const mapFlashcard = (item: FlashcardE) => {

    const map: FlashcardM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.flashcards.toUid(item.pk),
        id: item.pk.id,
    };

    return map;
};



/**
 * One side of a card. What goes on each side by item type (the server's):
 * - term: its name ↔ its description.
 * - concept: its name ↔ its description.
 * - formula: its name (and what it's for) ↔ the expression, with what each symbol means.
 * - rule: its name ↔ the statement, with the example.
 * - skill: its name ↔ the steps.
 * A card may also be reversed (description → name) for variety.
 */
type FlashcardFace = {
    text: RichText;
    /** A short line under the text, e.g. "Physics · Motion" on the front, the example on the back. */
    note?: RichText;
};


/**
 * How well the learner recalled the back, by their own rating after turning it.
 * - again: didn't know it (it comes back in this session, once, at the end).
 * - hard / good / easy: knew it, with that much effort.
 */
export type FlashcardRating = 'again' | 'hard' | 'good' | 'easy';