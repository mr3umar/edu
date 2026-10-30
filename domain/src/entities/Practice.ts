import { groupBy, ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { DateTime, TimeZone } from '../types.js';
import { FlashcardE, FlashcardM, FlashcardRating, mapFlashcard } from './Flashcard.js';
import { mapQuizQuestion, QuizQuestionE, QuizQuestionM, QuizQuestionType } from './QuizQuestion.js';
import { KnowledgeItemAssessmentE } from './KnowledgeItemAssessment.js';

export type PracticeE = {
    pk: ItemPK;
    data: {
        kind: PracticeKind;
        scope?: PracticeScope;
        focus?: PracticeFocus;
        /** The app's language at start (instructions, feedback, explanations). */
        language: string;
        timeZone: TimeZone;
        status: PracticeStatus;
        /** The items picked, in order (≤ the count asked for). */
        knowledgeItemUids: string[];
        finishedAt?: DateTime | null;
        error?: {
            code: 'NoItems' | 'GenerationFailed';
            description: string;
        } | null;

        // quiz and flashcards specific data:
        count: number;

        // quiz specific data:
        questionTypes?: QuizQuestionType[]
    };
    meta: MetaData
    links: {};
    childs: {        
        flashcards?: FlashcardE[];
        quizQuestions?: QuizQuestionE[];
    }
};

export enum PracticeLinkKeys {
}

export enum PracticeChildsKeys {
    flashcards = 'flashcards',
    quizQuestions = 'quizQuestions',
}


export type PracticeM<ExtraT> = PracticeE['data'] & PracticeE['meta'] & {
    uid: string;

    userUid: string;

    /** Seconds from start to the last answer. */
    durationSeconds: number;

    extra?: ExtraT
};

export const mapPractice = (item: PracticeE) => {

    let extra: any
    if(item.data.kind == "flashcards") {
        const flashcards = (item.childs.flashcards ?? []).map(mapFlashcard)
        const byRating = groupBy(flashcards.filter(fc => fc.rating), fc => fc.rating!)
        const _extra: FlashcardsPractice = {
            flashcards,
            total: item.childs.flashcards?.length ?? 0,
            done: flashcards?.filter(fc => fc.ratedAt).length,
            ratings: Object.fromEntries(
                Object.entries(byRating).map(([key, arr]) => [
                  key as any,
                  arr.length,
                ])
              ),
              items: [],
              newlyLearned: 0,
            // items: {
            //     knowledgeItemUid: string;
            //     from?: KnowledgeItemAssessmentE["data"]["level"];
            //     to?: KnowledgeItemAssessmentE["data"]["level"]
            // }[];
            // newlyLearned: number;
        }

        extra = _extra
    }

    if(item.data.kind == "quiz") {
        const quizQuestions = (item.childs.quizQuestions ?? []).map(mapQuizQuestion)
        const _extra: QuizPractice = {
            quizQuestions,
            total: item.childs.flashcards?.length ?? 0,
            done: quizQuestions?.filter(q => q.answer).length,
              items: [],
              newlyLearned: 0,
            // items: {
            //     knowledgeItemUid: string;
            //     from?: KnowledgeItemAssessmentE["data"]["level"];
            //     to?: KnowledgeItemAssessmentE["data"]["level"]
            // }[];
            // newlyLearned: number;
        }

        extra = _extra
    }
    let status = item.data.status
    if(status == "inProgress" && 
        new Date().getTime() - 
            new Date(item.meta.updatedAt ?? item.meta.createdAt!).getTime() > 
            1000 * 60 * 60 * 24 * 3) {
        status = "abandoned"
    }
    const map: PracticeM<any> = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.practices.toUid(item.pk),
        userUid: item.pk.pid!,
        status,
        durationSeconds: ((item.data.finishedAt ? new Date(item.data.finishedAt).getTime() : Date.now()) - 
            new Date(item.meta.createdAt!).getTime()
        ) / 1000,
        extra,
        // flashcards: item.childs?.flashcards ? item.childs?.flashcards.map(mapFlashcard) : undefined,
        // quizQuestions: item.childs?.quizQuestions ? item.childs?.quizQuestions.map(mapQuizQuestion) : undefined,
    };

    return map;
};


export type PracticeKind = 'flashcards' | 'quiz';

/**
 * Which items to practise. The fields narrow each other (a topic within a
 * plan…); none at all means across everything the learner has.
 */
export type PracticeScope = {
    subjectKey?: string;
    topicUid?: string;
    resourceUid?: string;
    /** With resourceUid: a page range (the reader's), inclusive. */
    fromPageIndex?: number;
    toPageIndex?: number;
    targetUid?: string;
    /** Exactly these items (the item sheet's "Test me": one). */
    knowledgeItemUids?: string[];
};

/**
 * Which of the scope's items, before `count` picks from them.
 * - due (TBD): flashcards due for review (FlashcardScheduleE.dueAt ≤ now), then new ones.
 * - weak: the lowest levels first (low, then medium), then not yet assessed.
 * - learned: medium or high only.
 * - all: every item in the scope, learned or not.
 * Default: 'due' for flashcards, 'weak' for a quiz.
 */
export type PracticeFocus = 'weak' | 'learned' | 'all' //'due' | ;

/**
 * - preparing: the cards or questions are being written (by the AI, from the
 *   items); a 'practice' socket message says when it's ready or failed.
 * - ready: nothing answered yet.
 * - inProgress: at least one card rated or question answered.
 * - finished: FinishPractice was called, or the last one was answered.
 * - abandoned: not finished within 24h of its last answer.
 * - failed: couldn't be prepared (see `failure`).
 */
export type PracticeStatus = 'preparing' | 'ready' | 'inProgress' | 'finished' | 'abandoned' | 'failed';


/** A finished session in numbers, for its last screen. */
export type FlashcardsPractice = {

    flashcards?: FlashcardM[];

    total: number;
    done: number;
    /** Flashcards': how many of each rating (first ratings, not repeats). */
    ratings?: Record<FlashcardRating, number>;
    /** Per item: its level before and after (a quiz may change it). */
    items: {
        knowledgeItemUid: string;
        from?: KnowledgeItemAssessmentE["data"]["level"];
        to?: KnowledgeItemAssessmentE["data"]["level"]
    }[];
    /** Items that became learned (medium or high) in it. */
    newlyLearned: number;
    /** Flashcards': when the next of these cards is due. */
    // nextDueAt?: DateTime;
};


/** A finished session in numbers, for its last screen. */
export type QuizPractice = {
    quizQuestions?: QuizQuestionM[];
    total: number;
    done: number;
    /** A quiz's. */
    score?: number;
    /** Per item: its level before and after (a quiz may change it). */
    items: {
        knowledgeItemUid: string;
        from?: KnowledgeItemAssessmentE["data"]["level"];
        to?: KnowledgeItemAssessmentE["data"]["level"]
    }[];
    /** Items that became learned (medium or high) in it. */
    newlyLearned: number;
};