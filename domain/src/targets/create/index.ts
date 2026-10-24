import { Def } from './def.js';
import { createService } from './impl.js';

export type CreateTarget = Def;
export const createTarget = createService;
