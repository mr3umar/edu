import { Def } from './def.js';
import { createService } from './impl.js';

export type GetLearningProgress = Def;
export const getLearningProgress = createService;
