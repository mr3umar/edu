import asyncio
import re
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from threading import Lock
from typing import Literal

import torch
from fastapi import FastAPI
from pydantic import BaseModel, Field
from transformers import AutoModel, AutoTokenizer

import ichkil
from text2tashkeel import Diacritizer


# --------------------------------------------------
# Configuration
# --------------------------------------------------

torch.set_num_threads(2)

DEVICE = torch.device("cpu")
TASHKEEL3_MODEL_ID = "ahmedsamirtarjama/Tashkeel-v3"

# CATT: lazy initialization
catt_eo = None
catt_lock = Lock()

# Tashkeel-v3: initialized at startup
tashkeel3_model = None
tashkeel3_tokenizer = None
tashkeel3_lock = Lock()

# Mishkal: initialized and used in one dedicated thread
mishkal_model = None
mishkal_executor = ThreadPoolExecutor(max_workers=1)

# Ichkil: lazy initialization
ichkil_model = None
ichkil_lock = Lock()

# Rawi: initialized at startup
rawi_model = None
rawi_lock = Lock()


# --------------------------------------------------
# Model initialization
# --------------------------------------------------

def load_catt():
    global catt_eo

    if catt_eo is not None:
        return

    with catt_lock:
        if catt_eo is None:
            from catt_tashkeel import CATTEncoderOnly
            catt_eo = CATTEncoderOnly()


def load_tashkeel3():
    global tashkeel3_model, tashkeel3_tokenizer

    if tashkeel3_model is not None:
        return

    with tashkeel3_lock:
        if tashkeel3_model is None:
            tashkeel3_tokenizer = AutoTokenizer.from_pretrained(
                TASHKEEL3_MODEL_ID,
                trust_remote_code=True,
                clean_up_tokenization_spaces=False,
            )

            tashkeel3_model = AutoModel.from_pretrained(
                TASHKEEL3_MODEL_ID,
                trust_remote_code=True,
            ).to(DEVICE)

            tashkeel3_model.eval()


def load_mishkal():
    global mishkal_model

    if mishkal_model is None:
        from mishkal.tashkeel import TashkeelClass
        mishkal_model = TashkeelClass()


def load_ichkil():
    global ichkil_model

    if ichkil_model is not None:
        return

    with ichkil_lock:
        if ichkil_model is None:
            ichkil_model = ichkil.Diacritizer(num_threads=1)


# --------------------------------------------------
# Output cleanup
# --------------------------------------------------

def clean_mishkal_output(text: str) -> str:
    text = re.sub(r"[\x00-\x08\x0B-\x1F\x7F]", "", text)
    return text.strip()


# --------------------------------------------------
# Model inference
# --------------------------------------------------

def run_catt(text: str):
    load_catt()

    with catt_lock:
        start = time.perf_counter()

        result = catt_eo.do_tashkeel(text, verbose=False)

        elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }


def run_tashkeel3(text: str):
    load_tashkeel3()

    with tashkeel3_lock:
        start = time.perf_counter()

        with torch.inference_mode():
            result = tashkeel3_model.diacritize(
                text,
                tokenizer=tashkeel3_tokenizer,
                device=DEVICE,
            )

        elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }


def run_mishkal(text: str):
    load_mishkal()

    start = time.perf_counter()

    result = clean_mishkal_output(
        mishkal_model.tashkeel(text)
    )

    elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }


def run_ichkil(text: str):
    load_ichkil()

    with ichkil_lock:
        start = time.perf_counter()

        result = ichkil_model.diacritize(text)

        elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }


def run_rawi(text: str):
    if rawi_model is None:
        raise RuntimeError("Rawi model is not initialized")

    with rawi_lock:
        start = time.perf_counter()

        result = rawi_model.diacritize(text)

        elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }


# --------------------------------------------------
# Concurrent execution
# --------------------------------------------------

async def execute_one(name: str, text: str):
    try:
        if name == "mishkal":
            # Mishkal must always use its dedicated thread.
            loop = asyncio.get_running_loop()

            result = await loop.run_in_executor(
                mishkal_executor,
                run_mishkal,
                text,
            )

        elif name == "catt":
            result = await asyncio.to_thread(run_catt, text)

        elif name == "tashkeel3":
            result = await asyncio.to_thread(run_tashkeel3, text)

        elif name == "ichkil":
            result = await asyncio.to_thread(run_ichkil, text)

        elif name == "rawi":
            result = await asyncio.to_thread(run_rawi, text)

        else:
            return name, {"error": "Unknown model"}

        return name, result

    except Exception as e:
        return name, {"error": str(e)}


async def execute_models(text: str, models: list[str]):
    completed = await asyncio.gather(
        *(execute_one(name, text) for name in models)
    )

    return {
        name: result
        for name, result in completed
    }


# --------------------------------------------------
# API schema
# --------------------------------------------------

class DiacritizeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=10000)

    models: list[Literal[
        "catt",
        "tashkeel3",
        "mishkal",
        "ichkil",
        "rawi",
    ]] = Field(
        default=[
            "catt",
            "tashkeel3",
            "mishkal",
            "ichkil",
            "rawi",
        ],
        min_length=1,
    )


# --------------------------------------------------
# Application lifecycle
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    global rawi_model

    # Load Tashkeel-v3 once when the application starts.
    load_tashkeel3()

    # Load Rawi once when the application starts.
    rawi_model = Diacritizer("rawi-ensemble")

    print("Loaded Rawi model successfully!")

    yield

    rawi_model = None

    mishkal_executor.shutdown(wait=False)


app = FastAPI(
    title="Arabic Tashkeel API",
    version="1.0.0",
    lifespan=lifespan,
)


# --------------------------------------------------
# Endpoints
# --------------------------------------------------

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "models": {
            "catt": catt_eo is not None,
            "tashkeel3": tashkeel3_model is not None,
            "mishkal": mishkal_model is not None,
            "ichkil": ichkil_model is not None,
            "rawi": rawi_model is not None,
        },
    }


@app.post("/diacritize")
async def diacritize(request: DiacritizeRequest):
    results = await execute_models(
        request.text,
        ["catt", "tashkeel3", "mishkal", "ichkil", "rawi"],
    )

    return {
        "input": request.text,
        "results": results,
    }


@app.post("/diacritize-all")
async def diacritize_all(request: DiacritizeRequest):
    # Always execute all models, regardless of request.models.
    results = await execute_models(
        request.text,
        ["catt", "tashkeel3", "mishkal", "ichkil", "rawi"],
    )

    return {
        "input": request.text,
        "results": results,
    }


# --------------------------------------------------
# Run directly
# --------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "tashkeel_api:app",
        host="0.0.0.0",
        port=8000,
        workers=1,
    )