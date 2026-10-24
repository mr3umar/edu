import { Def } from './def.js';
import { createService } from './impl.js';

export type DeleteTarget = Def;
export const deleteTarget = createService;
