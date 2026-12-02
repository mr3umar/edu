# Development

## Why Docker on a Mac

PaddlePaddle's **macOS** builds don't include MKL-DNN (Intel's CPU
acceleration library); its **Linux** builds do. Without it, PaddleOCR
(`/analyze-pages` with `model: "paddle"`) runs many times slower: one
page took about 90 s with `fast: true` on an 8-core Intel Mac. You can
check a machine with:

```sh
python3.11 -c "import paddle; print(paddle.base.core.is_compiled_with_mkldnn())"
```

`False` means no MKL-DNN. Running the service in a Linux container fixes
this on an **Intel** Mac, where Docker runs Linux at near-native CPU
speed. Everything else (Tesseract, the other endpoints) works the same
either way.

## Setup

1. Install Docker Desktop for Mac. In Settings > Resources, give it as
   much memory as the Mac allows, plus some swap. With about 6 GB, an
   accurate-profile PaddleOCR request on a 300 dpi page got the container
   killed for running out of memory (exit code 137, the client sees
   "socket hang up"). Check with
   `docker inspect python-api-1 --format '{{.State.OOMKilled}}'`.
   If memory is tight: restart before testing the accurate profile, don't
   send fast requests in the same run (each profile's models stay loaded),
   and try `"dpi": 200`.
2. Check the volume paths in `docker-compose.yml`:
   - `../server:/server`: the folder holding the PDFs. Requests use paths
     like `../server/files/pdf/...`, relative to this project; the mount
     keeps the same relative location inside the container. Change the
     left side if your PDFs live elsewhere.
   - `~/.paddlex:/root/.paddlex`: PaddleOCR models already downloaded on
     the Mac. The files are the same on Linux, so nothing is downloaded
     again.
3. Build and start:

   ```sh
   docker compose up --build
   ```

   The first build takes a while (system packages, Tesseract language
   packs, Python packages). Later starts are quick.

The API is then on `http://localhost:8000` as before.

## Day to day

- **Code changes:** the project folder is mounted into the container, so
  edits are picked up after a restart: `docker compose restart`. No
  rebuild needed.
- **Dependency changes:** rebuild with `docker compose up --build`.
  Rebuilds are cached:
  - The large packages (PaddleOCR, torch, transformers, the
    diacritization model backends) are in `requirements-stable.txt`
    and install in their own layer, which is only rebuilt when that
    file changes. Add small packages to `requirements.txt`, so they
    don't trigger it.
  - Downloaded packages are kept in a build cache across builds, so even
    a rebuilt layer doesn't download them again.
  - `docker builder prune` clears that cache, if you ever need the disk
    space back.
- **Logs:** shown in the terminal running `docker compose up`, or
  `docker compose logs -f`.
- **Run a script inside the container**, e.g. download more PaddleOCR
  models:

  ```sh
  docker compose exec api python scripts/download_paddle_models.py --fast ar en
  ```

- **Check MKL-DNN inside the container** (should print `True`):

  ```sh
  docker compose exec api python -c "import paddle; print(paddle.base.core.is_compiled_with_mkldnn())"
  ```

## What's in the image

- Python 3.11 on Debian (`linux/amd64`).
- Tesseract with all 10 language packs.
- Everything in `requirements.txt` (which includes
  `requirements-stable.txt`), with **CPU-only torch** (the default
  torch package bundles several GB of GPU libraries the image doesn't
  use), and CPU PaddlePaddle.
- Diacritization packages are included: the server loads those models at
  startup and doesn't start without them.

## GPU server

This image is CPU-only. For an NVIDIA GPU server:

- use a CUDA base image, or install the NVIDIA container toolkit and run
  with GPU access (`gpus: all` in compose);
- install `paddlepaddle-gpu` for the server's CUDA version instead of
  `paddlepaddle` (see PaddlePaddle's install page);
- don't use the CPU-only torch index.

That's a separate, production image; set it up once the GPU server is
known.

## Apple silicon Macs

On an Apple silicon (M-series) Mac, `linux/amd64` containers run under
emulation and are slow. Use a `linux/arm64` image there instead (remove
the `platform:` line) and check that PaddlePaddle publishes Linux arm64
packages for the version you install.
