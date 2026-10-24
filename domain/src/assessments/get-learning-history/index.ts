import { Def } from './def.js';
import { createService } from './impl.js';

export type GetLearningHistory = Def;
export const getLearningHistory = createService;
