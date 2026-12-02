# Web renderer

The web's own code run on the server, for what the backend needs drawn as the apps draw it. First job: pictures
of the companion's chat boards, drawn by the web's own board (`apps/web`'s `BoardView`, the same build the
phone shows) in headless Chrome, so a picture is the board the apps draw. The backend calls it as an answer is saved
and keeps the pictures; the conversation then gives their URLs. See `docs/web-renderer.md`.

```sh
npm run build:page -w @edu-ai/web-renderer   # dist/board-page.html (after any change to the web's board)
npx playwright install chromium                # once, on a machine (the Docker image has it)
npm start -w @edu-ai/web-renderer            # :8787 (PORT), 2 boards at once (BOARD_RENDER_PAGES)
```

`POST /renderBoard`, `{"params": {board, lines, state, session}}` in (the step's boardContent and lines as kept), `{"data": {...}}` out, errors as the backend's (a 500 with
`error.code`). The full contract: `specs/web-renderer.d.ts`. `GET /health`: up.

`fonts/`: the board's own maths font (STIX Two Math) and Arial's Arabic (Noto Sans Arabic), set on each board, so
every server draws alike. Both SIL Open Font License 1.1 (`OFL-*.txt`).
