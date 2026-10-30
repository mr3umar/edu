import { FlashcardE, FlashcardM } from "../../entities/Flashcard.js";
import { FlashcardsPractice, PracticeM } from "../../entities/Practice.js";

export const serviceName = 'rateFlashcard';

/**
 * Rates a card once turned. Updates the item's schedule. 'again' puts the
 * card once more at the end of this session.
 */
export type Def = {
    Params: {
        uid: string;
        rating: FlashcardE["data"]["rating"];
    };
    Data: {
        practice: PracticeM<FlashcardsPractice>;
        /** With 'again': the card added at the end. */
        repeat?: FlashcardM;
    };
    /** SessionFinished: the session is finished or abandoned. */
    ErrorCodes: 'NotFound' | 'SessionFinished';
    WarningCodes: never;
};
