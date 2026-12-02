# Diacritization

`GET /health`, `POST /diacritize`, `POST /diacritize-all`

The original purpose of this service: add Arabic diacritics (tashkeel) to
plain text, running one or more of five independent model backends
(`catt`, `tashkeel3`, `mishkal`, `ichkil`, `rawi`) concurrently and
returning all their results side by side.

## `GET /health`

No request body. Returns whether each model has been loaded into memory
yet — `tashkeel3` and `rawi` load at application startup (see the
`lifespan` handler in `app/api.py`); the other three load lazily on first
use and will show `false` until then.

```json
{
  "status": "ok",
  "models": {
    "catt": false,
    "tashkeel3": true,
    "mishkal": false,
    "ichkil": false,
    "rawi": true
  }
}
```

## `POST /diacritize`

```json
{"text": "مرحبا", "models": ["catt", "rawi"]}
```

Runs only the requested models (default: all five), concurrently via
`asyncio.gather` — `mishkal` specifically always runs in its own dedicated
worker thread (it isn't thread-safe for concurrent use the way the others
are), the rest via `asyncio.to_thread`.

Each model's result is either a success or an error — never both:

```json
{
  "input": "مرحبا",
  "results": {
    "catt": {"text": "مَرْحَبًا", "time_ms": 142.3},
    "rawi": {"error": "Rawi model is not initialized"}
  }
}
```

An unrecognized model name in `models` comes back as
`{"error": "Unknown model"}` for that entry rather than failing the whole
request — Pydantic validation actually prevents this today (`models` is
typed as a `Literal` of the five known names), but the dispatcher in
`app/inference.py` handles it defensively regardless.

## `POST /diacritize-all`

Same request/response shape as `/diacritize` — but **the `models` field
is ignored entirely**. This always runs all five models regardless of
what you send. That's existing behavior from before `models` was
introduced as a field, preserved intentionally rather than "fixed," since
changing it would be a behavior change for existing callers of this
specific endpoint. If you want to choose which models run, use
`/diacritize` instead.
