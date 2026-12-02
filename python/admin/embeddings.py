"""The admin panel's embeddings: the models of app/embed_models.json
(install, start, stop, remove, notes) and the Try page's demo store and
search. Standard library only.

The store is SQLite (DATA_DIR/embeddings-try.sqlite): the texts added on
the Try page and their vectors, one set per "space" (model + dimensions),
so the same texts can be moved to another model and compared. Search reads
every vector of the space (fine up to ~10k texts); for real data use a
vector database (e.g. Postgres + pgvector).

Vectors come from the api's /embed, as a client would get them.
"""

import json
import os
import sqlite3
import threading
import time
import urllib.error
import urllib.request
from array import array
from operator import mul

PROJECT = os.environ.get("PROJECT_DIR") or os.getcwd()
CATALOG_FILE = os.path.join(PROJECT, "app", "embed_models.json")
CONFIG_DIR = os.environ.get("ADMIN_CONFIG_DIR") or os.path.join(os.path.expanduser("~"), ".config", "ai-services")
# Models added by hand on the Models page: {repo: {"kind", "added"}}. The
# embed service reads it too (embedding ones).
CUSTOM_FILE = os.path.join(CONFIG_DIR, "custom-models.json")
DATA_DIR = os.environ.get("ADMIN_DATA_DIR") or os.path.join(os.path.expanduser("~"), ".local", "share", "ai-services")
DB_FILE = os.path.join(DATA_DIR, "embeddings-try.sqlite")
API_URL = os.environ.get("API_URL") or "http://api:8000"
EMBED_URL = os.environ.get("EMBED_URL") or "http://embed:8000"
BATCH = 16

_db_lock = threading.Lock()


def catalog(state: dict | None = None) -> dict:
    """app/embed_models.json plus the embedding models added by hand; their
    size comes from the embed service once started (state: its /models)."""
    with open(CATALOG_FILE, encoding="utf-8") as f:
        out = json.load(f)
    try:
        with open(CUSTOM_FILE, encoding="utf-8") as f:
            custom = json.load(f)
    except (FileNotFoundError, ValueError):
        custom = {}
    for repo, entry in custom.items():
        if entry.get("kind") == "embedding" and repo not in out:
            out[repo] = {"name": repo, "dims": None, "dims_options": [], "sparse": False, "prompts": {},
                         "description": "Added by hand: loaded with sentence-transformers, no query instruction.",
                         "pros": [], "cons": [], "custom": True}
    if any(not v["dims"] for v in out.values()):
        for m in (state if state is not None else service_models()).get("loaded", []):
            if m["model"] in out and not out[m["model"]]["dims"]:
                out[m["model"]].update(dims=m.get("dims"), dims_options=m.get("dims_options") or [])
    return out


# ---------------------------------------------------------------- http

def call(url: str, body: dict | None = None, timeout: float = 600) -> dict:
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"} if data else {})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        text = e.read().decode(errors="replace")
        try:
            text = json.loads(text).get("detail", text)
        except (ValueError, AttributeError):
            pass
        raise RuntimeError(text if isinstance(text, str) else json.dumps(text)) from None
    except urllib.error.URLError as e:
        raise RuntimeError(f"{url}: {e.reason}") from None


def embed(model: str, texts: list[str], input_type: str, dims: int, sparse: bool) -> dict:
    return call(API_URL + "/embed", {"model": model, "input": texts, "input_type": input_type,
                                     "dimensions": dims, "sparse": sparse})


def service_models() -> dict:
    """The embed service's started models, or {"error"} when it's down."""
    try:
        return call(EMBED_URL + "/models", timeout=5)
    except RuntimeError as e:
        return {"error": str(e), "loaded": []}


# ---------------------------------------------------------------- store

def _db() -> sqlite3.Connection:
    os.makedirs(DATA_DIR, exist_ok=True)
    con = sqlite3.connect(DB_FILE, timeout=30)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    con.executescript("""
        CREATE TABLE IF NOT EXISTS docs (
            id INTEGER PRIMARY KEY, title TEXT NOT NULL DEFAULT '', content TEXT NOT NULL,
            created REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS vectors (
            doc_id INTEGER NOT NULL REFERENCES docs(id) ON DELETE CASCADE,
            model TEXT NOT NULL, dims INTEGER NOT NULL,
            vector BLOB NOT NULL,      -- float32, unit length
            sparse TEXT,               -- JSON {token: weight}, BGE-M3 only
            created REAL NOT NULL,
            PRIMARY KEY (doc_id, model, dims));
    """)
    return con


def docs() -> dict:
    with _db_lock, _db() as con:
        rows = con.execute("""SELECT d.id, d.title, d.content, d.created,
                                     group_concat(v.model || '@' || v.dims, ',') AS spaces
                              FROM docs d LEFT JOIN vectors v ON v.doc_id = d.id
                              GROUP BY d.id ORDER BY d.id DESC""").fetchall()
    return {"docs": [{**dict(r), "spaces": r["spaces"].split(",") if r["spaces"] else []} for r in rows],
            "db": DB_FILE}


def add_docs(items: list[dict]) -> list[int]:
    ids = []
    with _db_lock, _db() as con:
        for item in items:
            content = (item.get("content") or "").strip()
            if content:
                cur = con.execute("INSERT INTO docs (title, content, created) VALUES (?, ?, ?)",
                                  ((item.get("title") or "").strip(), content, time.time()))
                ids.append(cur.lastrowid)
    return ids


def delete_doc(doc_id: int) -> None:
    with _db_lock, _db() as con:
        con.execute("DELETE FROM docs WHERE id = ?", (doc_id,))


def spaces() -> dict:
    with _db_lock, _db() as con:
        total = con.execute("SELECT count(*) FROM docs").fetchone()[0]
        rows = con.execute("""SELECT model, dims, count(*) AS docs, count(sparse) AS sparse, max(created) AS updated
                              FROM vectors GROUP BY model, dims ORDER BY max(created) DESC""").fetchall()
    return {"total_docs": total, "spaces": [dict(r) for r in rows]}


def delete_space(model: str, dims: int) -> None:
    with _db_lock, _db() as con:
        con.execute("DELETE FROM vectors WHERE model = ? AND dims = ?", (model, dims))


def fill_space(job: dict, model: str, dims: int) -> int:
    """Embed the texts the space doesn't have yet (adding texts, or moving
    the store to another model). A job: progress in its output."""
    info = catalog().get(model)
    if not info:
        raise RuntimeError(f"unknown model {model}")
    dims = dims or info["dims"]
    if not dims:
        raise RuntimeError(f"{model}: start it first (its size is read from the model)")
    sparse = bool(info["sparse"])
    with _db_lock, _db() as con:
        todo = con.execute("""SELECT id, title, content FROM docs WHERE id NOT IN
                                (SELECT doc_id FROM vectors WHERE model = ? AND dims = ?) ORDER BY id""",
                           (model, dims)).fetchall()
    job["output"] += f"{model} @ {dims} dimensions: {len(todo)} texts to embed\n"
    t0, done = time.time(), 0
    for start in range(0, len(todo), BATCH):
        batch = todo[start:start + BATCH]
        texts = [f"{r['title']}\n{r['content']}" if r["title"] else r["content"] for r in batch]
        result = embed(model, texts, "document", dims, sparse)
        with _db_lock, _db() as con:
            for r, item in zip(batch, result["data"]):
                con.execute("INSERT OR REPLACE INTO vectors VALUES (?, ?, ?, ?, ?, ?)",
                            (r["id"], model, dims, array("f", item["embedding"]).tobytes(),
                             json.dumps(item["sparse"], ensure_ascii=False) if "sparse" in item else None,
                             time.time()))
        done += len(batch)
        job["output"] += f"  {done}/{len(todo)}  ({result['ms']} ms for {len(batch)})\n"
    job["output"] += f"done in {time.time() - t0:.1f}s\n"
    return 0


# ---------------------------------------------------------------- search

def _clean(token: str) -> str:
    return token.replace("▁", "").strip() or token  # SentencePiece's word-start mark


def search(model: str, dims: int, query: str, mode: str = "dense", k: int = 10,
           dense_weight: float = 1.0, sparse_weight: float = 0.3) -> dict:
    """mode: "dense" (meaning: cosine of the vectors), "keyword" (shared
    tokens: the sum of query weight x text weight, BGE-M3) or "hybrid"
    (dense_weight x dense + sparse_weight x keyword, BGE-M3's own mix)."""
    info = catalog().get(model)
    if not info:
        raise RuntimeError(f"unknown model {model}")
    dims = dims or info["dims"]
    if mode != "dense" and not info["sparse"]:
        raise RuntimeError(f"{info['name']} has no keyword weights: dense only (BGE-M3 has them)")
    t0 = time.time()
    result = embed(model, [query], "query", dims, mode != "dense")
    t_embed = time.time() - t0
    q = array("f", result["data"][0]["embedding"])
    q_sparse = result["data"][0].get("sparse") or {}
    t1 = time.time()
    with _db_lock, _db() as con:
        rows = con.execute("""SELECT d.id, d.title, d.content, v.vector, v.sparse FROM vectors v
                              JOIN docs d ON d.id = v.doc_id WHERE v.model = ? AND v.dims = ?""",
                           (model, dims)).fetchall()
    hits = []
    for r in rows:
        vec = array("f")
        vec.frombytes(r["vector"])
        dense = sum(map(mul, q, vec))
        keyword, matched = None, {}
        if mode != "dense":
            weights = json.loads(r["sparse"] or "{}")
            for token, w in q_sparse.items():
                if token in weights:
                    matched[_clean(token)] = round(matched.get(_clean(token), 0) + w * weights[token], 4)
            keyword = sum(matched.values())
        score = dense if mode == "dense" else keyword if mode == "keyword" else \
            dense_weight * dense + sparse_weight * keyword
        if mode == "keyword" and not keyword:
            continue
        hits.append({"id": r["id"], "title": r["title"], "content": r["content"], "score": round(score, 4),
                     "dense": round(dense, 4), "keyword": None if keyword is None else round(keyword, 4),
                     "matched": dict(sorted(matched.items(), key=lambda kv: -kv[1]))})
    hits.sort(key=lambda h: -h["score"])
    return {"model": model, "dims": dims, "mode": mode, "searched": len(rows), "results": hits[:k],
            "query_keywords": {_clean(t): w for t, w in sorted(q_sparse.items(), key=lambda kv: -kv[1])},
            "ms": {"embed": round(t_embed * 1000), "search": round((time.time() - t1) * 1000)}}
