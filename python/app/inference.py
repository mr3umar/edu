import asyncio

from app.config import TASHKEEL3_ENABLED

from app.models import catt, ichkil, mishkal, rawi, tashkeel3


async def _run_catt(text: str):
    return await asyncio.to_thread(catt.run_catt, text)


async def _run_tashkeel3(text: str):
    return await asyncio.to_thread(tashkeel3.run_tashkeel3, text)


async def _run_mishkal(text: str):
    # Mishkal must always use its dedicated thread.
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(mishkal.executor, mishkal.run_mishkal, text)


async def _run_ichkil(text: str):
    return await asyncio.to_thread(ichkil.run_ichkil, text)


async def _run_rawi(text: str):
    return await asyncio.to_thread(rawi.run_rawi, text)


# Order defines the default model list exposed in the API schema.
MODEL_RUNNERS = {
    "catt": _run_catt,
    "tashkeel3": _run_tashkeel3,
    "mishkal": _run_mishkal,
    "ichkil": _run_ichkil,
    "rawi": _run_rawi,
}

if not TASHKEEL3_ENABLED:
    del MODEL_RUNNERS["tashkeel3"]


async def execute_one(name: str, text: str):
    try:
        runner = MODEL_RUNNERS.get(name)

        if runner is None:
            return name, {"error": "Unknown model"}

        result = await runner(text)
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
