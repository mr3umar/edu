import { Def } from './def.js';
import { createService } from './impl.js';

export type GetTarget = Def;
export const getTarget = createService;
