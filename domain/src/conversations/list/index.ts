import { Def } from './def.js';
import { createService } from './impl.js';

export type ListConversations = Def;
export const listConversations = createService;
