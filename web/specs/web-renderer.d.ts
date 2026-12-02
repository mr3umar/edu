// PROPOSAL (2026-11-26, the user's call): pictures of the chat's boards, made on the server.
//
// Why: the phone's chat drew every board as a live web view, and a long conversation with boards held 20–30 of
// them while scrolling — the one thing that made scrolling stutter (its frames, not loading; turning the web views
// off made it smooth). With a picture of each board, the chat scrolls pictures; a board gets a live web view only
// while it plays (the live answer, a step played in place) or is read line by line stuck at the chat's top.
//
// 1. The web renderer (services/web-renderer, in this repository: the web's own code run on the server; first job,
//    the boards, drawn by the web's own board in headless Chrome, so the pictures are what the apps draw). The
//    backend calls it; nothing else does.
// 2. The backend keeps the pictures and gives their URLs in getConversationLite (below).
// Same payload pattern as every API: { "params": { ... } }.

// --- renderBoard (the renderer's endpoint: POST /renderBoard) --------------------------------------------------
// What a step's picture needs, no more (2026-11-26, the user's call): its board, its lines (start hides what later
// lines bring in, in their order; end has every line's effects — both are on the lines, not in the board's HTML),
// the state, and the session's attributes.
type RenderBoard = {
    Params: {
        /** The step's `boardContent`, as kept (an HTML board's is its HTML; a long division's its parts). */
        board: { type: string; content: unknown };
        /** The step's `lines`, as kept: their `lineId`, `className`, `lang` and `effects` are what's used. */
        lines: { lineId: string; className?: string; lang?: 'ar' | 'en'; effects?: unknown[] }[];
        /**
         * 'start': as the board is before its step plays (its first line's start: what later lines bring in faint),
         * as the chat shows a step not read yet. 'end': as its lines left it (every line's effects), as the chat
         * shows one read past.
         */
        state: 'start' | 'end';
        /**
         * The session the request came in, as the backend knows it — only the backend's own attributes, nothing of the
         * front end (no fonts, no app settings): each optional, more added as a board needs them.
         * `lang`: the session's language (a board's direction when its lines don't say).
         */
        session?: { lang?: 'ar' | 'en' };
    };
    Data: {
        /** A PNG, base64, of the board at its drawing size (350 × 200) at 2×. */
        image: string;
        width: number;
        height: number;
        scale: number;
    };
    /**
     * InvalidParams: a param missing or wrong. NoBoard: not a board the apps draw. RenderTimeout: the board didn't
     * finish drawing (8s). RenderFailed: anything else.
     */
    ErrorCodes: 'InvalidParams' | 'NoBoard' | 'RenderTimeout' | 'RenderFailed';
};

// A step without a board of its own, whose lines switch to another step's: not drawn by the renderer (the backend
// skips it; the apps draw it live).

// --- getConversationLite (changed): each step with a board, its pictures ---------------------------------------
// Rendered as the answer is saved (both states, with the session's attributes), in the background: until they're
// in (and for the live answer) the field is missing and the apps draw the board live, as today.
type StepBoardImages = {
    boardImages?: {
        /** URL of the 'start' picture. */
        start: string;
        /** URL of the 'end' picture. */
        end: string;
    };
};
