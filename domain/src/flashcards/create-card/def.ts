import { FlashcardE } from "../../entities/Flashcard.js";

export const serviceName = 'createFlashcard';

export type Def = {
    Params: {
        practiceUid: string;
        knowledgeItemUids: FlashcardE["data"]["knowledgeItemUids"];
        order: FlashcardE["data"]["order"];
        front: FlashcardE["data"]["front"];
        back: FlashcardE["data"]["back"];
        reversed?: FlashcardE["data"]["reversed"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
    WarningCodes: never;
};
