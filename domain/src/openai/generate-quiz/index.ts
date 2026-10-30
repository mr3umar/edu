import { Def } from './def.js';
import { createService } from './impl.js';

export type OpenaiGenerateQuiz = Def;
export const openaiGenerateQuiz = createService;
