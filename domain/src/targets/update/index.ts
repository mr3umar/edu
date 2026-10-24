import { Def } from './def.js';
import { createService } from './impl.js';

export type UpdateTarget = Def;
export const updateTarget = createService;
