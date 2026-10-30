import { Def } from './def.js';
import { createService } from './impl.js';

export type GetUserBalance = Def;
export const getUserBalance = createService;
