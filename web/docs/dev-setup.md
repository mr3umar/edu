# Dev setup

## Build & type-check
- `tsc -b` / `npm run build` already fail on unrelated errors: `App.tsx` (`Mic` state typing, unused import), `socket.ts`, `api/book*`, `* copy*` files. Filter `npx tsc -b` output to the files you touched.

## Lint
- Existing errors: `HomeView.tsx` (`react-hooks/set-state-in-effect`), `token.ts` (`prefer-const`), `createRestService.ts` (unused `_scope`).

## Environment
- Vite "Cannot find native binding" (`@rolldown/binding-linux-x64-gnu`) = `node_modules` installed on another OS. Fix: `rm -rf node_modules && npm i`.
