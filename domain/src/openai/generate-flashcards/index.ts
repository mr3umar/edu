import { Def } from './def.js';
import { createService } from './impl.js';

export type OpenaiGenerateFlashcards = Def;
export const openaiGenerateFlashcards = createService;
