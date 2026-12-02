"""Download or delete a Hugging Face model in the local cache: the admin
panel's Install and Remove. Needs only huggingface_hub; the admin panel
runs it in a throwaway container of the llm service's image (which has it
and mounts the cache):

    python3 app/hf_models.py download <repo> [kind]
    python3 app/hf_models.py remove <repo>

kind "embedding": only what PyTorch needs (no ONNX / OpenVINO copies, no
.bin weights when safetensors are there). Other kinds: the whole repo (the
small KittenTTS models are ONNX).
"""

import os
import shutil
import sys


def download(repo: str, kind: str = "") -> None:
    from huggingface_hub import list_repo_files, snapshot_download
    ignore = None
    if kind == "embedding":
        files = list_repo_files(repo)
        ignore = ["onnx/*", "*.onnx", "*.onnx_data", "openvino/*", "*.msgpack", "*.h5", "*.ot", "*.tflite"]
        if any(f.endswith(".safetensors") for f in files):
            ignore.append("*.bin")
    print(f"downloading {repo} ...", flush=True)
    path = snapshot_download(repo, ignore_patterns=ignore)
    print(f"done: {path}", flush=True)


def remove(repo: str) -> None:
    from huggingface_hub.constants import HF_HUB_CACHE
    path = os.path.join(HF_HUB_CACHE, "models--" + repo.replace("/", "--"))
    if not os.path.isdir(path):
        print(f"{repo}: not downloaded", flush=True)
        return
    shutil.rmtree(path)
    print(f"removed {path}", flush=True)


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in ("download", "remove"):
        sys.exit("usage: python3 app/hf_models.py download|remove <repo> [kind]")
    if sys.argv[1] == "download":
        download(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "")
    else:
        remove(sys.argv[2])
