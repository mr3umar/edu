"""Admin panel for the GPU dev deployment: services (start, stop, restart,
health, logs), GPU memory, settings, downloaded models and API usage.

Runs as the `admin` service in deploy/docker-compose.gpu.yml, with the host's
Docker socket and the project folder mounted at the same path as on the host,
so the `docker compose` commands it runs behave exactly like deploy/dev.sh's.
Standard library only.

    python3 admin/server.py            # http://127.0.0.1:8004

Settings live outside the project, in CONFIG_DIR (~/.config/ai-services
on the host; ADMIN_CONFIG_DIR to change it), so syncing or replacing the
project never touches them: deploy.env is what deploy/dev.sh last passed
(target file and command line); admin.env holds the values changed here and
wins over it.
deploy/dev.sh reads both too, so the two stay in step.

Services at startup: admin.env's ENABLED_SERVICES lists the services
chosen to run (Start / Stop here, and deploy/dev.sh up / stop, update it).
When this panel starts (with Docker, e.g. after the machine boots: it has
restart: unless-stopped), it brings the machine to that list: starts the
chosen services one at a time, waiting for each to be ready (vLLM models
need their GPU share free when they start), and stops the others. So a
machine image (e.g. an AWS AMI) comes up with the services chosen on it.
"""

import json
import os
import re
import subprocess
import threading
import time
import urllib.error
import urllib.request
import uuid
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import embeddings

PROJECT = os.environ.get("PROJECT_DIR") or os.getcwd()
COMPOSE_FILE = os.path.join(PROJECT, "deploy", "docker-compose.gpu.yml")
CONFIG_DIR = os.environ.get("ADMIN_CONFIG_DIR") or os.path.join(os.path.expanduser("~"), ".config", "ai-services")
DEPLOY_ENV = os.path.join(CONFIG_DIR, "deploy.env")
ADMIN_ENV = os.path.join(CONFIG_DIR, "admin.env")
USAGE_LOG = os.path.join(PROJECT, "tmp", "usage.jsonl")
TTS_DIR = os.path.join(PROJECT, "tmp", "tts")
HF_HUB = os.path.join(os.path.expanduser("~"), ".cache", "huggingface", "hub")
PAGE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "index.html")
PORT = int(os.environ.get("ADMIN_PORT") or 8004)
# Try pages: requests go through here to the services on the compose network.
API_URL = os.environ.get("API_URL") or "http://api:8000"
TTS_URL = os.environ.get("TTS_URL") or "http://tts:8000"
EMBED_URL = embeddings.EMBED_URL

# Services, in display order. probe: health URL inside the compose network.
SERVICES = [
    {"name": "api", "title": "API", "about": "The app: /analyze-pages, /extract-pdf, /tts, ...",
     "probe": "http://api:8000/health", "optional": False},
    {"name": "paddle-vl-server", "title": "PaddleOCR-VL server",
     "about": "Reading model for /analyze-pages with vl: true", "probe": "http://paddle-vl-server:8118/v1/models",
     "optional": False},
    {"name": "llm", "title": "LLM", "about": "Text model (OpenAI API, port 8002) for structure steps",
     "probe": "http://llm:8000/v1/models", "optional": True},
    {"name": "vlm", "title": "VLM", "about": "Vision-language model (OpenAI API, port 8001)",
     "probe": "http://vlm:8000/v1/models", "optional": True},
    {"name": "tts", "title": "TTS", "about": "KittenTTS for /tts (port 8003)",
     "probe": "http://tts:8000/health", "optional": True},
    {"name": "embed", "title": "Embeddings", "about": "Embedding models for /embed (port 8005); models: Models page",
     "probe": "http://embed:8000/health", "optional": True},
    {"name": "admin", "title": "Admin", "about": "This panel (port 8004)", "probe": None, "optional": False},
]
SERVICE_NAMES = {s["name"] for s in SERVICES}

# Editable settings: (key, service, label, default, help, choices). choices
# None: free text; a list: suggestions (free text still allowed).
SETTINGS = [
    ("LLM_MODEL", "llm", "Model", "Qwen/Qwen3-1.7B-FP8", "Hugging Face repo id",
     ["Qwen/Qwen3-4B-Instruct-2507-FP8", "Qwen/Qwen3-8B-FP8", "Qwen/Qwen3-1.7B-FP8", "google/gemma-3-4b-it"]),
    ("LLM_GPU_UTIL", "llm", "GPU memory share", "0.3", "0-1 of the whole GPU; vLLM needs that much free at start", None),
    ("LLM_MAX_LEN", "llm", "Context length", "8192", "Tokens per request (prompt + answer)", None),
    ("LLM_MAX_SEQS", "llm", "Requests at once", "8", "", None),
    ("VLM_MODEL", "vlm", "Model", "Qwen/Qwen3-VL-8B-Instruct", "Hugging Face repo id",
     ["Qwen/Qwen3-VL-4B-Instruct-FP8", "Qwen/Qwen3-VL-8B-Instruct"]),
    ("VLM_GPU_UTIL", "vlm", "GPU memory share", "0.75", "0-1 of the whole GPU", None),
    ("VLM_MAX_LEN", "vlm", "Context length", "16384", "", None),
    ("VLM_MAX_SEQS", "vlm", "Requests at once", "16", "", None),
    ("VLM_KV_DTYPE", "vlm", "Cache precision", "auto", "fp8 halves the cache's memory", ["auto", "fp8"]),
    ("TTS_MODEL", "tts", "Model", "KittenML/kitten-tts-2", "kitten-tts-2: GPU, best; nano / pico / mini: CPU, fast",
     ["KittenML/kitten-tts-2", "KittenML/kitten-tts-2-nano", "KittenML/kitten-tts-2-pico", "KittenML/kitten-tts-2-mini"]),
    ("TTS_BACKEND", "tts", "Backend", "", "kitten-tts-2: empty = PyTorch, vllm = vLLM", ["", "vllm"]),
    ("TTS_WEIGHTS", "tts", "Weights", "", "kitten-tts-2: empty = packed", ["", "packed", "emb4", "full"]),
    ("EMBED_MAX_TOKENS", "embed", "Longest input (tokens)", "8192", "Longer inputs are cut; memory grows with it", None),
    ("HF_TOKEN", "embed", "Hugging Face token", "", "For gated models (EmbeddingGemma): an account that accepted the license", None),
    ("PADDLE_VL_SERVER_TAG", "paddle-vl-server", "Image tag", "latest-nvidia-gpu",
     "latest-nvidia-gpu-sm120 for RTX 50xx", ["latest-nvidia-gpu", "latest-nvidia-gpu-sm120"]),
    ("PADDLE_VL_MAX_CONCURRENCY", "api", "VL requests at once", "32", "Blocks sent to the PaddleOCR-VL server at once", None),
    ("PADDLE_VL_PAGES_PER_CALL", "api", "VL pages per call", "8", "", None),
    ("PADDLE_VL_USE_QUEUES", "api", "VL queues", "1", "1 = pipelined, 0 = off", ["1", "0"]),
]
SETTING_KEYS = {s[0] for s in SETTINGS}
_VALUE = re.compile(r"^[A-Za-z0-9._:/@+-]*$")  # no spaces or shell characters

_env_lock = threading.Lock()


# ---------------------------------------------------------------- env files

def read_env(path: str) -> dict:
    values = {}
    try:
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, value = line.split("=", 1)
                    values[key.strip()] = value.strip()
    except FileNotFoundError:
        pass
    return values


def write_env(path: str, values: dict) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write("# Written by the admin panel (admin/server.py). Wins over deploy.env.\n")
        for key in sorted(values):
            f.write(f"{key}={values[key]}\n")
    os.replace(tmp, path)


def compose_env() -> dict:
    env = dict(os.environ)
    env.update(read_env(DEPLOY_ENV))
    env.update(read_env(ADMIN_ENV))
    env["PWD"] = PROJECT
    return env


# ---------------------------------------------------------------- enabled services

ENABLED_KEY = "ENABLED_SERVICES"
CORE = ["api", "paddle-vl-server", "admin"]  # always enabled


def enabled_services() -> list:
    value = read_env(ADMIN_ENV).get(ENABLED_KEY)
    chosen = [n for n in (value.split(",") if value else []) if n in SERVICE_NAMES]
    return [s["name"] for s in SERVICES if s["name"] in CORE or s["name"] in chosen]


def set_enabled(name: str, on: bool) -> None:
    with _env_lock:
        admin = read_env(ADMIN_ENV)
        current = enabled_services()
        names = [n for n in current if n != name] + ([name] if on else [])
        admin[ENABLED_KEY] = ",".join(s["name"] for s in SERVICES if s["name"] in names)
        write_env(ADMIN_ENV, admin)


# ---------------------------------------------------------------- commands

def compose_cmd(*args: str) -> list:
    return ["docker", "compose", "-f", COMPOSE_FILE, *args]


def run(cmd: list, timeout: float = 30) -> tuple[int, str]:
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, env=compose_env(), cwd=PROJECT)
        return p.returncode, (p.stdout + p.stderr)
    except subprocess.TimeoutExpired:
        return 124, f"timed out after {timeout:.0f}s"
    except FileNotFoundError as e:
        return 127, str(e)


JOBS: dict = {}


def _stream(cmd: list, job: dict) -> int:
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                         env=compose_env(), cwd=PROJECT)
    for line in p.stdout:
        job["output"] = (job["output"] + line)[-20000:]
    return p.wait()


def start_job(title: str, cmd: list | None = None, work=None) -> str:
    """Run a long command (up, stop, restart), or work(job), in the
    background; its output is read with GET /api/jobs/<id>."""
    job_id = uuid.uuid4().hex[:8]
    job = {"id": job_id, "title": title, "cmd": " ".join(cmd[4:]) if cmd else "", "output": "",
           "done": False, "code": None, "started": time.time()}
    JOBS[job_id] = job

    def run_job():
        try:
            job["code"] = work(job) if work else _stream(cmd, job)
        except Exception as e:  # noqa: BLE001 - shown to the user
            job["output"] += f"\n{e}"
            job["code"] = -1
        job["done"] = True

    threading.Thread(target=run_job, daemon=True).start()
    for old in sorted(JOBS.values(), key=lambda j: j["started"])[:-30]:
        JOBS.pop(old["id"], None)
    return job_id


# ---------------------------------------------------------------- status

def _probe(url: str) -> dict:
    t0 = time.time()
    try:
        with urllib.request.urlopen(url, timeout=2) as r:
            body = r.read(20000).decode(errors="replace")
            info = {"ok": True, "ms": round((time.time() - t0) * 1000)}
    except urllib.error.HTTPError as e:
        return {"ok": e.code < 500, "ms": round((time.time() - t0) * 1000), "detail": f"HTTP {e.code}"}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "detail": type(e).__name__}
    try:
        data = json.loads(body)
        if isinstance(data, dict) and isinstance(data.get("data"), list):  # OpenAI /v1/models
            info["models"] = [m.get("id") for m in data["data"]]
        elif isinstance(data, dict) and "status" in data:
            info["detail"] = data.get("status")
            if data.get("status") not in ("ok", None):
                info["ok"] = False
            if "model" in data:
                info["models"] = [data["model"]]
            elif isinstance(data.get("models"), list):
                info["models"] = data["models"]
    except ValueError:
        pass
    return info


def _containers() -> dict:
    """Service -> {Name, State, Status}, from the containers' compose labels
    (`docker compose ps` can leave out services whose profile is off)."""
    project = os.environ.get("COMPOSE_PROJECT_NAME") or "deploy"
    code, out = run(["docker", "ps", "-a", "--filter", f"label=com.docker.compose.project={project}",
                     "--format", "{{json .}}"])
    found = {}
    for line in out.splitlines() if code == 0 else []:
        try:
            row = json.loads(line)
        except ValueError:
            continue
        labels = dict(kv.split("=", 1) for kv in (row.get("Labels") or "").split(",") if "=" in kv)
        service = labels.get("com.docker.compose.service")
        if service:
            found[service] = {"Name": row.get("Names"), "State": row.get("State"), "Status": row.get("Status")}
    return found


def gpu(containers: dict) -> dict | None:
    # Alpine can't run nvidia-smi itself: ask a running GPU container.
    for name in ("api", "paddle-vl-server", "llm", "tts", "vlm", "embed"):
        c = containers.get(name)
        if c and c.get("State") == "running":
            code, out = run(["docker", "exec", c["Name"], "nvidia-smi",
                             "--query-gpu=name,memory.used,memory.total,utilization.gpu",
                             "--format=csv,noheader,nounits"], timeout=10)
            if code == 0 and out.strip():
                name_, used, total, util = [x.strip() for x in out.strip().splitlines()[0].split(",")]
                return {"name": name_, "used_mib": int(float(used)), "total_mib": int(float(total)),
                        "util": int(float(util)) if util.replace(".", "").isdigit() else None}
    return None


def status() -> dict:
    containers = _containers()
    with ThreadPoolExecutor(8) as pool:
        probes = {s["name"]: pool.submit(_probe, s["probe"])
                  for s in SERVICES if s["probe"] and containers.get(s["name"], {}).get("State") == "running"}
        gpu_info = pool.submit(gpu, containers)
        services = []
        chosen = enabled_services()
        for s in SERVICES:
            c = containers.get(s["name"]) or {}
            services.append({**{k: s[k] for k in ("name", "title", "about", "optional")},
                             "state": c.get("State") or "not created", "status": c.get("Status") or "",
                             "at_startup": s["name"] in chosen,
                             "health": probes[s["name"]].result() if s["name"] in probes else None})
        return {"services": services, "gpu": gpu_info.result(), "time": time.time()}


# ---------------------------------------------------------------- settings

def settings() -> dict:
    deploy, admin = read_env(DEPLOY_ENV), read_env(ADMIN_ENV)
    rows = []
    for key, service, label, default, help_, choices in SETTINGS:
        source = "admin" if key in admin else "deploy" if key in deploy else "default"
        value = admin.get(key, deploy.get(key, default))
        rows.append({"key": key, "service": service, "label": label, "default": default, "help": help_,
                     "choices": choices, "value": value, "source": source, "deploy_value": deploy.get(key)})
    return {"settings": rows, "deploy_env_found": os.path.exists(DEPLOY_ENV), "config_dir": CONFIG_DIR}


def save_settings(changes: dict) -> dict:
    """changes: {key: value or null}; null removes the override (back to
    the deploy / default value). Returns the services to recreate."""
    errors = {k: "unknown setting" for k in changes if k not in SETTING_KEYS}
    errors.update({k: "letters, digits and . _ : / @ + - only" for k, v in changes.items()
                   if v is not None and not _VALUE.match(str(v))})
    if errors:
        return {"ok": False, "errors": errors}
    with _env_lock:
        admin = read_env(ADMIN_ENV)
        before = {k: admin.get(k) for k in changes}
        for key, value in changes.items():
            if value is None:
                admin.pop(key, None)
            else:
                admin[key] = str(value)
        write_env(ADMIN_ENV, admin)
    service_of = {s[0]: s[1] for s in SETTINGS}
    affected = sorted({service_of[k] for k in changes if before[k] != admin.get(k)})
    return {"ok": True, "affected": affected}


# ---------------------------------------------------------------- models

def _dir_size(path: str) -> tuple[int, int]:
    size, incomplete = 0, 0
    for root, _, files in os.walk(path):
        for f in files:
            full = os.path.join(root, f)
            if os.path.islink(full):
                continue
            try:
                size += os.path.getsize(full)
            except OSError:
                pass
            incomplete += f.endswith(".incomplete")
    return size, incomplete


# Every model the Models page shows, by kind: embedding models from
# app/embed_models.json, the others from admin/models.json, models added by
# hand (CUSTOM_FILE) and anything else found in the Hugging Face cache.
KINDS = [
    {"kind": "embedding", "title": "Embeddings", "about": "For /embed (embed service). Start loads a model on the GPU."},
    {"kind": "llm", "title": "LLM (text)", "about": "For the llm service. Use sets LLM_MODEL; the service then needs a recreate."},
    {"kind": "vlm", "title": "VLM (vision)", "about": "For the vlm service. Use sets VLM_MODEL."},
    {"kind": "tts", "title": "Text to speech", "about": "For the tts service. Use sets TTS_MODEL."},
    {"kind": "other", "title": "Other", "about": "Found in the Hugging Face cache, or added as other."},
]
KIND_NAMES = {k["kind"] for k in KINDS}
USE_SETTING = {"llm": "LLM_MODEL", "vlm": "VLM_MODEL", "tts": "TTS_MODEL"}
OTHER_CATALOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models.json")
NOTES_FILE = os.path.join(CONFIG_DIR, "model-notes.json")
_REPO = re.compile(r"^[A-Za-z0-9][\w.-]*/[\w.-]+$")
EMBED_KEY = "EMBED_MODELS"  # admin.env: the started embedding models, loaded again when embed starts


def _read_json(path: str) -> dict:
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, ValueError):
        return {}


def _write_json(path: str, data: dict) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(path + ".tmp", path)


def embed_enabled() -> list:
    value = read_env(ADMIN_ENV).get(EMBED_KEY)
    return [m for m in value.split(",") if m] if value else []


def set_embed_enabled(repo: str, on: bool) -> None:
    with _env_lock:
        admin = read_env(ADMIN_ENV)
        names = [m for m in embed_enabled() if m != repo] + ([repo] if on else [])
        if names:
            admin[EMBED_KEY] = ",".join(names)
        else:
            admin.pop(EMBED_KEY, None)
        write_env(ADMIN_ENV, admin)


def save_notes(repo: str, changes: dict) -> dict:
    with _env_lock:
        notes = _read_json(NOTES_FILE)
        entry = notes.get(repo, {})
        if "notes" in changes:
            entry["notes"] = str(changes["notes"] or "")[:5000]
        if "starred" in changes:
            entry["starred"] = bool(changes["starred"])
        notes[repo] = entry
        _write_json(NOTES_FILE, notes)
    return entry


def _catalog(embed_state: dict) -> dict:
    out = {repo: {**info, "kind": "embedding"} for repo, info in embeddings.catalog(embed_state).items()}
    for repo, info in _read_json(OTHER_CATALOG).items():
        out.setdefault(repo, info)
    for repo, entry in _read_json(embeddings.CUSTOM_FILE).items():
        out.setdefault(repo, {"kind": entry.get("kind", "other"), "name": repo})
        out[repo]["custom"] = True
    return out


def models() -> dict:
    containers = _containers()
    embed_running = (containers.get("embed") or {}).get("State") == "running"
    state = embeddings.service_models() if embed_running else {"loaded": []}
    loaded = {m["model"]: m for m in state.get("loaded", [])}
    cat = _catalog(state)
    try:
        for name in os.listdir(HF_HUB):
            if name.startswith("models--"):
                cat.setdefault(name[len("models--"):].replace("--", "/"), {"kind": "other", "unlisted": True})
    except FileNotFoundError:
        pass
    values = {r["key"]: r["value"] for r in settings()["settings"]}
    notes, enabled = _read_json(NOTES_FILE), embed_enabled()
    rows = []
    for repo, info in cat.items():
        path = os.path.join(HF_HUB, "models--" + repo.replace("/", "--"))
        size, incomplete = _dir_size(path) if os.path.isdir(path) else (0, 0)
        kind = info["kind"] if info.get("kind") in KIND_NAMES else "other"
        row = {"name": repo, "description": "", "pros": [], "cons": [], "facts": [], **info, "model": repo, "kind": kind,
               "bytes": size, "incomplete": incomplete, "installed": size > 0 and not incomplete,
               "notes": "", "starred": False, **notes.get(repo, {})}
        if kind == "embedding":
            row.update(started=repo in loaded, loading=repo in state.get("loading", []),
                       error=(state.get("errors") or {}).get(repo), at_startup=repo in enabled,
                       load_seconds=(loaded.get(repo) or {}).get("seconds"))
        elif kind in USE_SETTING:
            row.update(in_use=values.get(USE_SETTING[kind]) == repo,
                       service_state=(containers.get(kind) or {}).get("State") or "not created")
        rows.append(row)
    return {"kinds": KINDS, "models": rows, "embed_service": (containers.get("embed") or {}).get("State") or "not created",
            "gpu": state.get("gpu"), "embed_error": state.get("error"), "found": os.path.isdir(HF_HUB)}


def embed_models() -> dict:
    """The embedding models only (the Try page)."""
    m = models()
    return {"models": [r for r in m["models"] if r["kind"] == "embedding"], "service": m["embed_service"],
            "gpu": m["gpu"], "service_error": m["embed_error"]}


def _hf_job(title: str, *args: str) -> str:
    """app/hf_models.py in a throwaway container of the llm service's image
    (huggingface_hub, the cache mounted read-write; no ports, no GPU use)."""
    return start_job(title, compose_cmd("run", "--rm", "--no-deps", "-T", "-e", "HF_TOKEN",
                                        "-v", f"{os.path.join(PROJECT, 'app')}:/hf:ro", "--entrypoint", "python3",
                                        "llm", "/hf/hf_models.py", *args))


def model_action(action: str, b: dict) -> dict:
    repo, kind = (b.get("model") or "").strip(), b.get("kind")
    if action == "notes":
        return save_notes(repo, b)
    if action == "add":  # any Hugging Face repo, by hand
        if not _REPO.match(repo):
            raise ValueError("a Hugging Face repo id, e.g. org/model-name")
        if kind not in KIND_NAMES:
            raise ValueError(f"kind: one of {', '.join(sorted(KIND_NAMES))}")
        with _env_lock:
            custom = _read_json(embeddings.CUSTOM_FILE)
            known = _catalog({"loaded": []})
            if repo not in known or repo in custom:
                custom[repo] = {"kind": kind, "added": time.time()}
                _write_json(embeddings.CUSTOM_FILE, custom)
        return {"job": _hf_job(f"install {repo}", "download", repo, known.get(repo, {}).get("kind") or kind)}
    m = next((r for r in models()["models"] if r["model"] == repo), None)
    if m is None:
        raise ValueError(f"unknown model {repo}")
    if action == "install":
        return {"job": _hf_job(f"install {repo}", "download", repo, m["kind"])}
    if action == "remove":
        if m.get("started") or m.get("in_use"):
            raise ValueError("in use: stop it (or use another model) first")
        return {"job": _hf_job(f"remove {repo}", "remove", repo)}
    if action == "forget":  # added by hand: off the list (the files stay until Remove)
        with _env_lock:
            custom = _read_json(embeddings.CUSTOM_FILE)
            custom.pop(repo, None)
            _write_json(embeddings.CUSTOM_FILE, custom)
        return {"ok": True}
    if action == "use":
        if m["kind"] not in USE_SETTING:
            raise ValueError("Use is for llm / vlm / tts models")
        return save_settings({USE_SETTING[m["kind"]]: repo})
    if action in ("start", "stop"):
        if m["kind"] != "embedding":
            raise ValueError("Start / Stop is for embedding models; others: Use, then the service")
        if (_containers().get("embed") or {}).get("State") != "running":
            raise ValueError("the embed service is not running: Services → Embeddings → Start")

        def work(job):
            if action == "start":
                job["output"] += f"loading {repo} ...\n"
                r = embeddings.call(EMBED_URL + "/models/load", {"model": repo}, timeout=900)
                set_embed_enabled(repo, True)
                job["output"] += f"started in {r['seconds']}s (also at the embed service's next start)\n"
            else:
                set_embed_enabled(repo, False)
                r = embeddings.call(EMBED_URL + "/models/unload", {"model": repo}, timeout=120)
                job["output"] += "stopped, memory freed\n" if r.get("unloaded") else "was not running\n"
            return 0

        return {"job": start_job(f"{action} {repo}", work=work)}
    raise ValueError("unknown action")


# ---------------------------------------------------------------- try pages

CHAT_SERVICES = {"llm": "http://llm:8000", "vlm": "http://vlm:8000"}  # OpenAI-compatible (vLLM)


def _running(name: str) -> dict:
    c = _containers().get(name) or {}
    if c.get("State") != "running":
        raise ValueError(f"the {name} service is not running: Services → Start")
    return c


def pdf_files() -> dict:
    """PDFs the api can read (its /server mount), for the Analyze page."""
    c = _running("api")
    code, out = run(["docker", "exec", c["Name"], "sh", "-c", "find /server -iname '*.pdf' -type f 2>/dev/null | sort | head -3000"],
                    timeout=30)
    return {"files": [line for line in out.splitlines() if line.startswith("/")]}


_PAGE_PNG = ("import sys, pymupdf\n"
             "doc = pymupdf.open(sys.argv[1])\n"
             "if len(sys.argv) > 4: print(len(doc)); sys.exit()\n"
             "sys.stdout.buffer.write(doc[int(sys.argv[2])].get_pixmap(dpi=int(sys.argv[3])).tobytes('png'))")


def page_image(path: str, page: int, dpi: int) -> bytes:
    """One PDF page as PNG, rendered by the api container (it has PyMuPDF
    and the files)."""
    c = _running("api")
    p = subprocess.run(["docker", "exec", c["Name"], "python", "-c", _PAGE_PNG, path, str(page), str(dpi)],
                       capture_output=True, timeout=60)
    if p.returncode != 0:
        raise ValueError(p.stderr.decode(errors="replace").strip().splitlines()[-1] if p.stderr else "render failed")
    return p.stdout


def page_count(path: str) -> int:
    c = _running("api")
    p = subprocess.run(["docker", "exec", c["Name"], "python", "-c", _PAGE_PNG, path, "0", "72", "count"],
                       capture_output=True, timeout=60)
    if p.returncode != 0:
        raise ValueError(p.stderr.decode(errors="replace").strip().splitlines()[-1] if p.stderr else "open failed")
    return int(p.stdout.strip())


# ---------------------------------------------------------------- usage

def _percentile(values: list, q: float):
    if not values:
        return None
    values = sorted(values)
    return values[min(len(values) - 1, int(q * len(values)))]


def usage(hours: float) -> dict:
    since = time.time() - hours * 3600
    per_path: dict = {}
    buckets: dict = {}
    bucket_s = 3600 if hours > 6 else 300
    try:
        size = os.path.getsize(USAGE_LOG)
        with open(USAGE_LOG, "rb") as f:
            f.seek(max(0, size - 50_000_000))  # the last 50 MB at most
            lines = f.read().decode(errors="replace").splitlines()
    except FileNotFoundError:
        lines = []
    for line in lines:
        try:
            r = json.loads(line)
        except ValueError:
            continue
        if r.get("t", 0) < since:
            continue
        key = f"{r.get('method')} {r.get('path')}"
        p = per_path.setdefault(key, {"endpoint": key, "count": 0, "errors": 0, "ms": [], "last": 0})
        p["count"] += 1
        p["errors"] += r.get("status", 200) >= 400
        p["ms"].append(r.get("ms", 0))
        p["last"] = max(p["last"], r["t"])
        b = int(r["t"] // bucket_s * bucket_s)
        buckets.setdefault(b, [0, 0])
        buckets[b][0] += 1
        buckets[b][1] += r.get("status", 200) >= 400
    rows = []
    for p in per_path.values():
        ms = p.pop("ms")
        rows.append({**p, "avg_ms": round(sum(ms) / len(ms)), "p50_ms": _percentile(ms, 0.5),
                     "p95_ms": _percentile(ms, 0.95)})
    rows.sort(key=lambda r: -r["count"])
    start = int(since // bucket_s * bucket_s)
    series = [{"t": t, "count": buckets.get(t, [0, 0])[0], "errors": buckets.get(t, [0, 0])[1]}
              for t in range(start, int(time.time()) + 1, bucket_s)]
    tts_files, tts_bytes = 0, 0
    try:
        for f in os.scandir(TTS_DIR):
            if f.name.endswith(".wav"):
                tts_files += 1
                tts_bytes += f.stat().st_size
    except FileNotFoundError:
        pass
    return {"hours": hours, "bucket_s": bucket_s, "endpoints": rows, "series": series,
            "total": sum(r["count"] for r in rows), "errors": sum(r["errors"] for r in rows),
            "tts_files": tts_files, "tts_bytes": tts_bytes, "log_found": os.path.exists(USAGE_LOG)}


# ---------------------------------------------------------------- http

class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def _send(self, code: int, body, content_type="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def _proxy(self, url: str, body: bytes | None = None):
        """Forward to a service and pass its answer on as it arrives
        (streams included: HTTP/1.0, the body ends when the connection
        closes)."""
        request = urllib.request.Request(url, data=body, method="POST" if body is not None else "GET",
                                         headers={"Content-Type": "application/json"} if body is not None else {})
        try:
            upstream = urllib.request.urlopen(request, timeout=900)
        except urllib.error.HTTPError as e:
            return self._send(e.code, e.read(), e.headers.get("Content-Type") or "application/json")
        except urllib.error.URLError as e:
            return self._send(502, {"detail": f"{url}: {e.reason}"})
        with upstream:
            self.send_response(upstream.status)
            for header in ("Content-Type", "X-Saved-Path"):
                if upstream.headers.get(header):
                    self.send_header(header, upstream.headers[header])
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            while chunk := upstream.read1(65536):
                self.wfile.write(chunk)
                self.wfile.flush()

    def _body(self) -> dict:
        length = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(length) or b"{}") if length else {}

    def _embed_post(self, path: str, b: dict):
        try:
            if path == "/api/try/embed/docs":  # {"items": [{"title", "content"}], "model", "dims"}
                ids = embeddings.add_docs(b.get("items") or [])
                job = start_job(f"embed {len(ids)} texts", work=lambda j: embeddings.fill_space(
                    j, b["model"], int(b.get("dims") or 0))) if ids and b.get("model") else None
                return self._send(200, {"ids": ids, "job": job})
            if path == "/api/try/embed/docs/delete":
                embeddings.delete_doc(int(b["id"]))
                return self._send(200, {"ok": True})
            if path == "/api/try/embed/fill":  # embed what the space lacks: also "move to another model"
                return self._send(200, {"job": start_job(f"embed into {b['model']} @ {b.get('dims') or 'full'}",
                                                         work=lambda j: embeddings.fill_space(
                                                             j, b["model"], int(b.get("dims") or 0)))})
            if path == "/api/try/embed/spaces/delete":
                embeddings.delete_space(b["model"], int(b["dims"]))
                return self._send(200, {"ok": True})
            if path == "/api/try/embed/search":
                return self._send(200, embeddings.search(
                    b["model"], int(b.get("dims") or 0), b.get("query") or "", b.get("mode") or "dense",
                    int(b.get("k") or 10), float(b.get("dense_weight", 1.0)), float(b.get("sparse_weight", 0.3))))
            self._send(404, {"error": "not found"})
        except (ValueError, RuntimeError, KeyError) as e:
            self._send(400, {"error": str(e)})

    def do_GET(self):
        url = urlparse(self.path)
        q = parse_qs(url.query)
        parts = url.path.strip("/").split("/")
        try:
            if url.path in ("/", "/index.html"):
                with open(PAGE, "rb") as f:
                    return self._send(200, f.read(), "text/html; charset=utf-8")
            if url.path == "/api/status":
                return self._send(200, status())
            if url.path == "/api/settings":
                return self._send(200, settings())
            if url.path == "/api/models":
                return self._send(200, models())
            if url.path == "/api/usage":
                return self._send(200, usage(float(q.get("hours", ["24"])[0])))
            if parts[:2] == ["api", "logs"] and len(parts) == 3 and parts[2] in SERVICE_NAMES:
                tail = str(min(5000, int(q.get("tail", ["300"])[0])))
                code, out = run(compose_cmd("logs", "--no-color", "--no-log-prefix", "--timestamps",
                                            "--tail", tail, parts[2]), timeout=20)
                return self._send(200, {"service": parts[2], "code": code, "output": out})
            if parts[:2] == ["api", "jobs"] and len(parts) == 3:
                job = JOBS.get(parts[2])
                return self._send(200 if job else 404, job or {"error": "no such job"})
            if url.path == "/api/try/tts/voices":
                return self._proxy(TTS_URL + "/voices")
            if url.path == "/api/try/api-health":
                return self._proxy(API_URL + "/health")
            if url.path == "/api/try/pdfs":
                return self._send(200, pdf_files())
            if url.path == "/api/try/pdf-pages":
                return self._send(200, {"pages": page_count(q["path"][0])})
            if url.path == "/api/try/page-image":
                return self._send(200, page_image(q["path"][0], int(q.get("page", ["0"])[0]),
                                                  min(300, int(q.get("dpi", ["96"])[0]))), "image/png")
            if parts[:3] == ["api", "try", "chat"] and len(parts) == 5 and parts[4] == "models" \
                    and parts[3] in CHAT_SERVICES:
                return self._proxy(CHAT_SERVICES[parts[3]] + "/v1/models")
            if url.path == "/api/jobs":
                return self._send(200, sorted(JOBS.values(), key=lambda j: -j["started"]))
            if url.path == "/api/embed/models":
                return self._send(200, embed_models())
            if url.path == "/api/try/embed/docs":
                return self._send(200, embeddings.docs())
            if url.path == "/api/try/embed/spaces":
                return self._send(200, embeddings.spaces())
            self._send(404, {"error": "not found"})
        except Exception as e:  # noqa: BLE001
            self._send(500, {"error": str(e)})

    def do_POST(self):
        url = urlparse(self.path)
        parts = url.path.strip("/").split("/")
        try:
            # /api/services/<name>/<start|stop|restart|recreate>
            if parts[:2] == ["api", "services"] and len(parts) == 4:
                name, action = parts[2], parts[3]
                if name not in SERVICE_NAMES:
                    return self._send(404, {"error": "unknown service"})
                if name == "admin":
                    return self._send(400, {"error": "the admin panel can't stop itself; use deploy/dev.sh"})
                commands = {"start": compose_cmd("up", "-d", name), "recreate": compose_cmd("up", "-d", name),
                            "stop": compose_cmd("stop", name), "restart": compose_cmd("restart", name)}
                if action not in commands:
                    return self._send(400, {"error": "unknown action"})
                if action in ("start", "stop") and name not in CORE:
                    set_enabled(name, action == "start")
                return self._send(200, {"job": start_job(f"{action} {name}", commands[action])})
            if url.path == "/api/settings":
                return self._send(200, save_settings(self._body().get("changes") or {}))
            if url.path == "/api/try/tts":  # the api's /tts, as a client would call it
                length = int(self.headers.get("Content-Length") or 0)
                return self._proxy(API_URL + "/tts", self.rfile.read(length))
            # The api's endpoints, as a client would call them.
            if url.path in ("/api/try/analyze", "/api/try/diacritize"):
                length = int(self.headers.get("Content-Length") or 0)
                target = "/analyze-pages" if url.path.endswith("analyze") else "/diacritize"
                return self._proxy(API_URL + target, self.rfile.read(length))
            if parts[:3] == ["api", "try", "chat"] and len(parts) == 4 and parts[3] in CHAT_SERVICES:
                length = int(self.headers.get("Content-Length") or 0)  # streams (SSE) pass through
                return self._proxy(CHAT_SERVICES[parts[3]] + "/v1/chat/completions", self.rfile.read(length))
            if parts[:2] == ["api", "models"] and len(parts) == 3:  # /api/models/<action> {"model", ...}
                try:
                    return self._send(200, model_action(parts[2], self._body()))
                except ValueError as e:
                    return self._send(400, {"error": str(e)})
            if url.path.startswith("/api/try/embed/"):
                return self._embed_post(url.path, self._body())
            self._send(404, {"error": "not found"})
        except Exception as e:  # noqa: BLE001
            self._send(500, {"error": str(e)})


# ---------------------------------------------------------------- startup

def _wait_ready(name: str, job: dict, timeout: float = 900) -> bool:
    """Until the service answers its health probe (or stops, or times out)."""
    probe = next(s["probe"] for s in SERVICES if s["name"] == name)
    t0 = time.time()
    while time.time() - t0 < timeout:
        if (_containers().get(name) or {}).get("State") not in ("running", "restarting", "created"):
            job["output"] += f"{name}: not running\n"
            return False
        if probe and _probe(probe).get("ok"):
            job["output"] += f"{name}: ready after {time.time() - t0:.0f}s\n"
            return True
        time.sleep(5)
    job["output"] += f"{name}: not ready after {timeout:.0f}s, going on\n"
    return False


def reconcile(job: dict) -> int:
    """Start the enabled services, one at a time, and stop the others."""
    for _ in range(60):  # Docker may still be starting
        if run(["docker", "info"], timeout=10)[0] == 0:
            break
        time.sleep(5)
    time.sleep(10)  # let Docker's own restarts (restart: unless-stopped) begin
    chosen = enabled_services()
    job["output"] += f"enabled: {', '.join(chosen)}\n"
    containers = _containers()
    for s in SERVICES:
        name = s["name"]
        state = (containers.get(name) or {}).get("State")
        if name == "admin":
            continue
        if name not in chosen:
            if state == "running":
                job["output"] += f"{name}: not enabled, stopping\n"
                _stream(compose_cmd("stop", name), job)
            continue
        if state != "running":
            job["output"] += f"{name}: starting\n"
            if _stream(compose_cmd("up", "-d", name), job) != 0:
                continue
        _wait_ready(name, job)
    return 0


if __name__ == "__main__":
    import signal
    import sys
    # PID 1 in its container: without a handler, Docker's stop signal is
    # ignored and the container is killed after 10 s (exit 137).
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    print(f"admin panel on :{PORT} (project {PROJECT})", flush=True)
    if (os.environ.get("ADMIN_RECONCILE") or "1") != "0":
        start_job("startup: enabled services", work=reconcile)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
