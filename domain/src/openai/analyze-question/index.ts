import { Def } from './def.js';
import { createService } from './impl.js';

export type OpenaiAnalyzeQuestion = Def;
export const openaiAnalyzeQuestion = createService;
