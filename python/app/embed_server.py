"""Text embeddings in their own container (the `embed` service in
deploy/docker-compose.gpu.yml, on the llm service's vLLM image for its CUDA
PyTorch). The api's /embed forwards here. Models come from
app/embed_models.json; they are downloaded and started from the admin
panel only (never downloaded on demand here).

    uvicorn app.embed_server:app --host 0.0.0.0 --port 8000

POST /embed {"model", "input": [texts], "input_type": "document"|"query",
"dimensions", "sparse"} -> {"model", "dimensions", "data": [{"index",
"embedding", "sparse": {token: weight}}], "ms"}. Queries get the model's
query instruction; shorter dimensions (models that allow it) cut the vector
and normalize it again. sparse: keyword weights (BGE-M3 only).

Models added by hand in the admin panel (kind "embedding" in its
custom-models.json) load with sentence-transformers; their size is read
from the model when it starts.

GET /models: the started models. POST /models/load | /models/unload
{"model"}. GET /health: "loading" while the models chosen to run at startup
load (EMBED_MODELS in the admin panel's admin.env). Downloads:
app/hf_models.py (the admin panel's Install).
"""

import gc
import json
import logging
import os
import threading
import time
from contextlib import asynccontextmanager
from typing import Literal

logger = logging.getLogger("uvicorn.error")

CATALOG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "embed_models.json"),
                         encoding="utf-8"))
# Models added in the admin panel (mounted read-only from its config folder).
CUSTOM_FILE = os.environ.get("EMBED_CUSTOM_FILE") or "/config/custom-models.json"
CUSTOM_DEFAULTS = {"loader": "sentence-transformers", "dims": None, "dims_options": None, "max_tokens": 32768,
                   "sparse": False, "prompts": {}}


def catalog() -> dict:
    """app/embed_models.json plus the embedding models added by hand."""
    try:
        with open(CUSTOM_FILE, encoding="utf-8") as f:
            custom = json.load(f)
    except (FileNotFoundError, ValueError):
        custom = {}
    out = dict(CATALOG)
    for repo, entry in custom.items():
        if entry.get("kind") == "embedding" and repo not in out:
            out[repo] = {**CUSTOM_DEFAULTS, "name": repo, "custom": True}
    return out
# Longest input, in tokens (memory grows with it); each model's own limit
# applies when lower.
MAX_TOKENS = int(os.environ.get("EMBED_MAX_TOKENS") or 8192)
BATCH = int(os.environ.get("EMBED_BATCH") or 16)
# The admin panel's admin.env (mounted read-only): its EMBED_MODELS line
# lists the models to start with the service.
STATE_FILE = os.environ.get("EMBED_STATE_FILE") or "/config/admin.env"


def startup_models() -> list[str]:
    try:
        with open(STATE_FILE, encoding="utf-8") as f:
            for line in f:
                if line.startswith("EMBED_MODELS="):
                    known = catalog()
                    return [m for m in line.split("=", 1)[1].strip().split(",") if m in known]
    except FileNotFoundError:
        pass
    return []


# ---------------------------------------------------------------- models

def _device():
    import torch
    return os.environ.get("EMBED_DEVICE") or ("cuda" if torch.cuda.is_available() else "cpu")


class SentenceTransformerModel:
    def __init__(self, repo: str, info: dict):
        import torch
        from sentence_transformers import SentenceTransformer
        device = _device()
        self.model = SentenceTransformer(repo, device=device, local_files_only=True,
                                         model_kwargs={"torch_dtype": torch.bfloat16} if device == "cuda" else {})
        own = self.model.max_seq_length or MAX_TOKENS  # the model's own limit, when it has one
        self.model.max_seq_length = min(MAX_TOKENS, info["max_tokens"], own)
        self.dims = self.model.get_sentence_embedding_dimension()

    def encode(self, texts: list[str], prompt: str | None, sparse: bool):
        vectors = self.model.encode(texts, prompt=prompt or None, batch_size=BATCH, convert_to_numpy=True,
                                    normalize_embeddings=False)
        return vectors.astype("float32"), None


class BgeM3Model:
    """BGE-M3's dense vector (CLS, normalized) and keyword weights
    (relu(sparse_linear(token states)), the highest per token, special
    tokens left out), as its FlagEmbedding package computes them."""

    def __init__(self, repo: str, info: dict):
        import torch
        from huggingface_hub import hf_hub_download
        from transformers import AutoModel, AutoTokenizer
        self.device = _device()
        dtype = torch.bfloat16 if self.device == "cuda" else torch.float32
        self.tokenizer = AutoTokenizer.from_pretrained(repo, local_files_only=True)
        self.model = AutoModel.from_pretrained(repo, local_files_only=True, torch_dtype=dtype).to(self.device).eval()
        self.sparse_linear = torch.nn.Linear(self.model.config.hidden_size, 1)
        state = torch.load(hf_hub_download(repo, "sparse_linear.pt", local_files_only=True), map_location="cpu")
        self.sparse_linear.load_state_dict(state)
        self.sparse_linear.to(self.device, dtype=dtype).eval()
        self.special = set(self.tokenizer.all_special_ids)
        self.max_tokens = min(MAX_TOKENS, info["max_tokens"])
        self.dims = self.model.config.hidden_size

    def encode(self, texts: list[str], prompt: str | None, sparse: bool):
        import numpy as np
        import torch
        dense = [None] * len(texts)
        weights = [None] * len(texts)
        order = sorted(range(len(texts)), key=lambda i: -len(texts[i]))  # similar lengths: less padding
        with torch.inference_mode():
            for start in range(0, len(order), BATCH):
                idx = order[start:start + BATCH]
                enc = self.tokenizer([texts[i] for i in idx], padding=True, truncation=True,
                                     max_length=self.max_tokens, return_tensors="pt").to(self.device)
                hidden = self.model(**enc).last_hidden_state
                cls = hidden[:, 0].float().cpu().numpy()
                token_weights = torch.relu(self.sparse_linear(hidden)).squeeze(-1).float().cpu().tolist() if sparse else None
                for row, i in enumerate(idx):
                    dense[i] = cls[row]
                    if not sparse:
                        continue
                    best: dict = {}
                    for tid, w in zip(enc["input_ids"][row].tolist(), token_weights[row]):
                        if tid not in self.special and w > best.get(tid, 0):
                            best[tid] = w
                    tokens = self.tokenizer.convert_ids_to_tokens(list(best))
                    weights[i] = {t: round(w, 4) for t, w in zip(tokens, best.values())}
        return np.stack(dense).astype("float32"), (weights if sparse else None)


LOADERS = {"sentence-transformers": SentenceTransformerModel, "bge-m3": BgeM3Model}

_models: dict = {}       # repo -> {"model", "info", "lock", "loaded", "seconds"}
_errors: dict = {}       # repo -> last load error
_loading: set = set()
_load_lock = threading.Lock()


def load(repo: str) -> dict:
    known = catalog()
    if repo not in known:
        raise KeyError(f"unknown model {repo!r}")
    info = dict(known[repo])
    with _load_lock:
        if repo in _models:
            return _models[repo]
        _loading.add(repo)
        try:
            t0 = time.time()
            model = LOADERS[info["loader"]](repo, info)
            if not info.get("dims"):  # added by hand: the model's own size
                info["dims"], info["dims_options"] = model.dims, [model.dims]
            _models[repo] = {"model": model, "info": info, "lock": threading.Lock(), "loaded": time.time(),
                             "seconds": round(time.time() - t0, 1)}
            _errors.pop(repo, None)
            logger.info("embed: loaded %s in %.1fs", repo, time.time() - t0)
            return _models[repo]
        except OSError as e:
            _errors[repo] = f"not downloaded (install it from the admin panel): {e}"
            raise RuntimeError(_errors[repo]) from e
        except Exception as e:
            _errors[repo] = f"{type(e).__name__}: {e}"
            raise RuntimeError(_errors[repo]) from e
        finally:
            _loading.discard(repo)


def unload(repo: str) -> bool:
    with _load_lock:
        entry = _models.pop(repo, None)
    if entry is None:
        return False
    with entry["lock"]:  # let a running request finish
        pass
    entry = None
    gc.collect()
    try:
        import torch
        torch.cuda.empty_cache()
    except Exception:  # noqa: BLE001
        pass
    return True


def _startup_load():
    for repo in startup_models():
        try:
            load(repo)
        except Exception as e:  # noqa: BLE001 - logged, shown by /models
            logger.warning("embed: %s: %s", repo, e)


_starting = threading.Event()


# ---------------------------------------------------------------- http

from fastapi import FastAPI, HTTPException  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402


@asynccontextmanager
async def lifespan(app):
    def run():
        _starting.set()
        try:
            _startup_load()
        finally:
            _starting.clear()
    threading.Thread(target=run, daemon=True).start()
    yield


app = FastAPI(title="Embeddings", lifespan=lifespan)


class EmbedRequest(BaseModel):
    model: str
    input: list[str] = Field(min_length=1, max_length=256)
    input_type: Literal["document", "query"] = "document"
    dimensions: int | None = Field(default=None, ge=32)
    sparse: bool = False
    normalize: bool = True


class ModelRequest(BaseModel):
    model: str


@app.get("/health")
def health():
    return {"status": "loading" if _starting.is_set() or _loading else "ok", "models": sorted(_models)}


@app.get("/models")
def models():
    import torch
    gpu = None
    if torch.cuda.is_available():
        free, total = torch.cuda.mem_get_info()
        gpu = {"allocated_mib": round(torch.cuda.memory_allocated() / 2**20), "free_mib": round(free / 2**20),
               "total_mib": round(total / 2**20)}
    return {"device": _device(), "gpu": gpu, "loading": sorted(_loading), "errors": _errors,
            "loaded": [{"model": repo, "loaded": e["loaded"], "seconds": e["seconds"], "dims": e["info"]["dims"],
                        "dims_options": e["info"]["dims_options"]} for repo, e in _models.items()]}


@app.post("/models/load")
def models_load(request: ModelRequest):
    try:
        entry = load(request.model)
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"model": request.model, "seconds": entry["seconds"]}


@app.post("/models/unload")
def models_unload(request: ModelRequest):
    return {"model": request.model, "unloaded": unload(request.model)}


@app.post("/embed")
def embed(request: EmbedRequest):
    import numpy as np
    entry = _models.get(request.model)
    if entry is None:
        known = catalog()
        if request.model not in known:
            raise HTTPException(status_code=404, detail=f"unknown model {request.model!r}; known: {', '.join(known)}")
        raise HTTPException(status_code=400, detail=f"{request.model} is not started (admin panel → Models → Start)")
    info = entry["info"]
    dims = request.dimensions or info["dims"]
    if dims not in info["dims_options"]:
        raise HTTPException(status_code=400, detail=f"{request.model}: dimensions must be one of {info['dims_options']}")
    if request.sparse and not info["sparse"]:
        raise HTTPException(status_code=400, detail=f"{request.model} has no keyword (sparse) weights; BGE-M3 has")
    t0 = time.time()
    with entry["lock"]:
        vectors, sparse = entry["model"].encode(request.input, info["prompts"].get(request.input_type),
                                                request.sparse)
    vectors = vectors[:, :dims]
    if request.normalize:
        vectors = vectors / np.maximum(np.linalg.norm(vectors, axis=1, keepdims=True), 1e-12)
    data = []
    for i, v in enumerate(np.round(vectors, 6).tolist()):
        item = {"index": i, "embedding": v}
        if sparse is not None:
            item["sparse"] = sparse[i]
        data.append(item)
    return {"model": request.model, "dimensions": dims, "data": data, "ms": round((time.time() - t0) * 1000)}
