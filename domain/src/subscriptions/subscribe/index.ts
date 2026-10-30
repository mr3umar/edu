import { Def } from './def.js';
import { createService } from './impl.js';

export type Subscribe = Def;
export const subscribe = createService;
