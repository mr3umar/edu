import { FlashcardsPractice, PracticeM } from "../../entities/Practice.js";

export const serviceName = 'restartFlashcardsPractice';

export type Def = {
    Params: {
        practiceUid: string;
    };
    Data: {
        newPractice: PracticeM<FlashcardsPractice>;
    };
    
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
