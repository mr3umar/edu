import { Def } from './def.js';
import { createService } from './impl.js';

export type GetUserSubscription = Def;
export const getUserSubscription = createService;
