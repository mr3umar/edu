# GPU dev environment (AWS or a local PC)

Edit code on the Mac; run it on a GPU machine. `dev.sh` copies the project
over with rsync and (re)starts it there. Builds, Docker images and model
downloads all happen on that machine, so the Mac only uploads code (and
the PDFs you choose).

There are two targets, picked with `TARGET` (default `aws`):

| Target | Machine | Settings file |
|---|---|---|
| `aws` | AWS GPU instance (L4 / A10G), section 1 | `deploy/targets/aws.env` |
| `pc` | Windows PC with an RTX 5070 (12 GB), through WSL2, section 1b | `deploy/targets/pc.env` |

Copy the `.example` next to each settings file and fill it in. The
`.env` files are never copied to the remote machine.

Without `TARGET`, every command uses `aws`. If `aws.env` doesn't exist,
`dev.sh` stops with this error:

```
deploy/dev.sh: line 24: DEV_HOST: set DEV_HOST in .../deploy/targets/aws.env (copy the .example), e.g. ubuntu@1.2.3.4
```

To fix it, either put `TARGET=pc` in front of the command for the PC, or
create the AWS settings file:

```sh
cp deploy/targets/aws.env.example deploy/targets/aws.env   # then fill in DEV_HOST and DEV_KEY
```

| File | What it is |
|---|---|
| `Dockerfile.gpu` | The API image with the GPU build of PaddleOCR (`paddlepaddle-gpu`). torch stays CPU-only (it only runs diacritization) |
| `docker-compose.gpu.yml` | Three services: `api` (this service, port 8000), `paddle-vl-server` (PaddleOCR-VL's reading model under vLLM, port 8118) and `vlm` (vLLM serving Qwen3-VL, port 8001, off unless asked for: see [The model](#the-model)). All are reachable only from the machine itself |
| `paddle-vl-server.yml` | vLLM settings for `paddle-vl-server`: GPU memory share, requests at once |
| `dev.sh` | Copies the project (and chosen PDFs) from the Mac, builds, restarts, logs, SSH tunnel |
| `targets/*.env` | Per-target settings: host, SSH key, CUDA build, model, GPU memory share |

### Target settings

| Setting | What it does | `aws` | `pc` |
|---|---|---|---|
| `DEV_HOST` | `user@host` to SSH to | `ubuntu@<instance-ip>` | `<wsl-user>@<pc-lan-ip>` |
| `DEV_KEY` | SSH key; empty uses your default key | the `.pem` | empty |
| `PADDLE_CUDA` | CUDA build of paddlepaddle-gpu | `cu126` (default) | `cu129` |
| `VLM_MODEL` | Model vLLM serves | `Qwen/Qwen3-VL-8B-Instruct` (default) | `Qwen/Qwen3-VL-4B-Instruct-FP8` |
| `VLM_GPU_UTIL` | Share of GPU memory for the model; the rest is PaddleOCR's | `0.75` (default) | `0.85` |
| `VLM_MAX_LEN` | Most tokens per request: image, prompt and answer together | `16384` (default) | `8192` |
| `VLM_MAX_SEQS` | Requests the model runs at once; vLLM reserves memory for all of them at startup | `16` (default) | `4` |
| `PADDLE_VL_SERVER_TAG` | Image tag of `paddle-vl-server` | `latest-nvidia-gpu` (default) | `latest-nvidia-gpu-sm120` (Blackwell) |
| `VLM_KV_DTYPE` | Precision of the model's cache: `auto` (the model's own) or `fp8`, which halves its memory so about twice the context fits. `fp8` is not yet tested on the RTX 5070 | `auto` (default) | `auto` |

Settings in the file can still be overridden on the command line, e.g.
`VLM_MODEL=... TARGET=pc deploy/dev.sh build`.

## 1. AWS: launch the instance (once)

### Settings

- **AMI**, either of:
  - Deep Learning Base OSS Nvidia Driver GPU AMI (Ubuntu 22.04)
  - Deep Learning OSS Nvidia Driver AMI GPU PyTorch 2.14 (Ubuntu 26.04)
    (`ami-066ec1ce5c4fc0ae2` in eu-north-1)

  Both include the NVIDIA driver, Docker and the NVIDIA container toolkit
  (the PyTorch on the second one goes unused: everything runs in
  containers).
- **Instance type:** `g6.2xlarge` (1× L4 24 GB, 8 vCPU, 32 GB; spot was
  about $0.22/hour). Fallbacks: `g6.xlarge` (4 vCPU, 16 GB: tight),
  `g5.xlarge` / `g5.2xlarge` (A10G). Picking two or three makes spot
  capacity more likely. Not the `c5`/`c6`/`c7` types: they have no GPU.
- **Storage:** root volume **150 GiB, gp3**. No extra volumes. Keep
  "Delete on termination" checked.
- **Security group:** SSH (22) from your IP only. The API and the model
  are reached through the SSH tunnel.
- **Spot interruption: Stop** (needs a persistent request). The disk,
  images and models then survive an interruption or a stop.

### Where to set them

**EC2 > Spot Requests > Request Spot Instances**

- Storage: Launch parameters > expand **Additional launch parameters** >
  EBS volumes: set the root device (`/dev/sda1`) to 150, gp3. If two
  extra 10 GiB volumes (`/dev/sdb`, `/dev/sdc`) are listed, tick them
  and click **Remove**: nothing uses them, and they'd cost extra and
  need mounting.
- Interruption: in **Target capacity**, tick **Maintain target capacity**
  (makes the request persistent), then set **Interruption behavior** to
  **Stop**.

**EC2 > Instances > Launch instance** (use this one if Spot Requests
fails with "not authorized to perform: ec2:RequestSpotFleet ... explicit
deny in a service control policy": the organization blocks that page)

- Storage: **Configure storage**: root volume 150 GiB, gp3.
- Spot: **Advanced details** > Purchasing option: **Spot**, Request type:
  **Persistent**, Interruption behavior: **Stop**.

If that's denied too, decode the error to see what the policy blocks
(spot, GPU types, the region or the AMI), then ask the organization's AWS
admin:

```sh
aws sts decode-authorization-message --encoded-message <message> --query DecodedMessage --output text
```

"Delete on termination" only matters when the instance is terminated for
good: it removes the 150 GB volume, which would otherwise keep costing
about $12/month unattached.

## 1b. PC: set up WSL2 (once)

The PC runs Windows; everything runs inside WSL2 (Ubuntu), which the Mac
reaches over the LAN with SSH.

1. **NVIDIA driver on Windows**, a recent Game Ready or Studio driver.
   Don't install a Linux driver inside WSL: WSL uses the Windows one.
2. **WSL2 with Ubuntu** (PowerShell as administrator):

   ```powershell
   wsl --install -d Ubuntu
   ```

3. **systemd and mirrored networking**, so sshd and Docker start by
   themselves and WSL shares the PC's LAN IP. In Ubuntu,
   `/etc/wsl.conf`:

   ```ini
   [boot]
   systemd=true
   ```

   On Windows, `%UserProfile%\.wslconfig`:

   ```ini
   [wsl2]
   networkingMode=mirrored
   # The api and paddle-vl-server containers use ~8 GB together. Leave
   # ~4 GB for Windows: 12GB on a 16 GB PC (more if the PC has more).
   # 9GB is the minimum (~8.5 GB used, little headroom); below ~8GB a
   # container gets killed (out of memory).
   # Processors: the PC's cores minus 2. Swap: a safety net, so a memory
   # peak slows things down instead of killing a container.
   memory=12GB
   processors=6
   swap=8GB
   ```

   Then `wsl --shutdown` in PowerShell and open Ubuntu again (and Docker
   Desktop, if you use it). The containers start again on their own.
   Check with `free -h` and `nproc` in Ubuntu.
4. **Docker Engine and the NVIDIA container toolkit inside Ubuntu**
   (Docker's and NVIDIA's apt instructions for Ubuntu), then
   `sudo nvidia-ctk runtime configure --runtime=docker` and
   `sudo systemctl restart docker`. Add your user to the `docker` group.
5. **SSH server inside Ubuntu**: `sudo apt install openssh-server`,
   `sudo systemctl enable --now ssh`, and put the Mac's public key in
   `~/.ssh/authorized_keys`.
6. **Windows firewall:** allow inbound TCP 22 from the LAN.
7. **Keep WSL running.** WSL stops when no Windows window uses it; keep an
   Ubuntu terminal open while you work (or start it at login).

Fill in `deploy/targets/pc.env` with the WSL user and the PC's LAN IP,
then check from the Mac (section 2 with `TARGET=pc`).

### Why these settings for the RTX 5070

- **`PADDLE_CUDA=cu129`:** Blackwell GPUs (RTX 50xx) need CUDA 12.8 or
  newer. The `cu126` build that AWS uses doesn't run on them.
- **`Qwen3-VL-4B-Instruct-FP8`:** 12 GB is too small for the 8B model.
  The 4B model in full precision (about 8.3 GiB) fits but leaves no room
  for its cache; the FP8 build takes about 5.2 GiB. Verified to run on
  this card with `vllm/vllm-openai:v0.11.0`.
- **Longer requests on the PC:** a request over `VLM_MAX_LEN` fails with
  "This model's maximum context length is 8192 tokens". Minify JSON you
  put in the prompt (`jq -c .`), lower `max_tokens`, or try
  `VLM_KV_DTYPE=fp8 VLM_MAX_LEN=16384 TARGET=pc deploy/dev.sh build`;
  if the log says the cache is too small, it prints the longest length
  that fits.
- **`VLM_GPU_UTIL=0.85`, `VLM_MAX_LEN=8192`, `VLM_MAX_SEQS=4`:** with the
  defaults, nothing is left for the model's cache after loading, and
  `logs vlm` repeats "No available memory for the cache blocks" (or
  "KV cache is needed, which is larger than the available KV cache
  memory"). The container restarts every few minutes, and requests get
  an empty reply. If the error comes back, lower `VLM_MAX_LEN` or raise
  `VLM_GPU_UTIL` a little; if vLLM then says free memory is less than
  the share asked for, PaddleOCR or Windows is using too much of the GPU
  (`nvidia-smi` on the PC shows it).
- **Slow model download:** the first start downloads about 6 GB from
  Hugging Face inside the container, with no progress in `logs vlm`. If
  it stalls, download it once in a one-off container that shows progress
  and resumes, then start `vlm` again:

  ```sh
  ssh -t <DEV_HOST> 'docker stop deploy-vlm-1; \
    rm -f ~/.cache/huggingface/hub/models--Qwen--Qwen3-VL-4B-Instruct-FP8/blobs/*.incomplete && \
    docker run --rm -it -e HF_HUB_DISABLE_XET=1 -v ~/.cache/huggingface:/root/.cache/huggingface \
      --entrypoint huggingface-cli vllm/vllm-openai:v0.11.0 \
      download Qwen/Qwen3-VL-4B-Instruct-FP8 && \
    docker start deploy-vlm-1'
  ```

  `HF_HUB_DISABLE_XET=1` (also set on the `vlm` and `llm` services) uses
  plain HTTP downloads. Hugging Face's newer "Xet" downloads stalled on the
  PC, and resuming one says "resume from N/N" (the full size) but restarts
  and stalls: the unfinished file is allocated full size but mostly empty.
  Delete the `.incomplete` files first, as above.

## 2. Check the GPU (once)

AWS (with `deploy/targets/aws.env` filled in):

```sh
set -a; . deploy/targets/aws.env; set +a
ssh -i "$DEV_KEY" "$DEV_HOST" 'nvidia-smi && docker run --rm --gpus all ubuntu nvidia-smi && docker compose version'
```

PC:

```sh
set -a; . deploy/targets/pc.env; set +a
ssh "$DEV_HOST" 'nvidia-smi && docker run --rm --gpus all ubuntu nvidia-smi && docker compose version'
```

All three must succeed; the first two show the GPU.

## 3. Build and start

```sh
deploy/dev.sh build              # AWS
TARGET=pc deploy/dev.sh build    # PC
```

The first build and the model download take a while. The
paddlepaddle-gpu wheel (about 1.9 GB) comes only from Paddle's own
server, which can be slow and drop the connection. The build downloads it
with curl, resumes where it stopped and retries up to 100 times. The
partial file is kept in a build cache, so if the build still fails,
running `build` again picks up the download where it was. Docker shows
live progress when `dev.sh` runs in a terminal. Then, in a second
terminal, open the tunnel and use `localhost:8000` for the API and
`localhost:8001` for the model, as on the Mac:

```sh
deploy/dev.sh tunnel
```

## Day to day

Run from the project folder on the Mac. Add `TARGET=pc` in front for the
PC (e.g. `TARGET=pc deploy/dev.sh logs`):

| Command | Does |
|---|---|
| `deploy/dev.sh` | After code changes: copy changed code, restart the API |
| `deploy/dev.sh build` | After dependency changes: copy code, rebuild and start everything |
| `deploy/dev.sh up <service>` / `stop <service>` | Start or stop one service, e.g. `up llm` (services off by default included) |
| `deploy/dev.sh tunnel` | Forward `localhost:8000` (API), `localhost:8001` (Qwen-VL), `localhost:8002` (`llm`) and `localhost:8118` (`paddle-vl-server`); keep it open |
| `deploy/dev.sh logs` | Follow the API logs (`logs paddle-vl-server`, `logs vlm` for the others) |
| `deploy/dev.sh ps` | Container status |
| `deploy/dev.sh pdf ../server/files/pdf/<file>` | Upload one PDF, to the same relative place |
| `SYNC_PDFS=1 deploy/dev.sh` | Also upload the whole PDF folder (big) |

Example:

```sh
deploy/dev.sh pdf ../server/files/pdf/01a17252-59c6-73b4-846f-d7baa4d20dbd             # AWS
TARGET=pc deploy/dev.sh pdf ../server/files/pdf/01a17252-59c6-73b4-846f-d7baa4d20dbd   # PC
```

Request paths stay the same as on the Mac (`../server/files/pdf/...`).

## PaddleOCR-VL server

`/analyze-pages` with `"model": "paddle", "vl": true` reads each block
through `paddle-vl-server`: PaddleOCR's own image running the 0.9B
reading model under vLLM, which reads many blocks at once on the GPU.
The `api` container finds it through `PADDLE_VL_SERVER_URL`
(`docker-compose.gpu.yml`). Speed on 12 test pages (RTX 5070): about
3 s per page one page per request, 1.5 s per page with many pages per
request, against about 2 minutes with Paddle's built-in engine.

- **Image:** about 13 GB, from Baidu's registry. Tag `latest-nvidia-gpu`
  for L4/A10G (AWS), `latest-nvidia-gpu-sm120` for RTX 50xx (needs a
  driver with CUDA 12.9 or newer). The pull is slow and an SSH drop
  stops it, losing unfinished layers. Pull it once in the background
  on the remote machine, then run `build`:

  ```sh
  ssh <DEV_HOST> 'nohup docker pull ccr-2vdh3abv-pub.cnc.bj.baidubce.com/paddlepaddle/paddleocr-genai-vllm-server:latest-nvidia-gpu-sm120 > ~/pull.log 2>&1 &'
  ssh <DEV_HOST> 'tail -n 2 ~/pull.log'   # done at "Downloaded newer image"
  ```

  A long pause at the end with no network traffic is Docker unpacking
  the layers, not a stall.
- **Model:** downloaded on first start (about 2 GB) into
  `~/.paddlex-vl-server` on the remote machine, which keeps it across
  rebuilds. Create that folder writable before the first start
  (`mkdir -p ~/.paddlex-vl-server && chmod 777 ~/.paddlex-vl-server`):
  the image runs as a non-root user. If the download doesn't move, copy
  the model the `api` container already downloaded:
  `cp -r ~/.paddlex/official_models/PaddleOCR-VL-1.6 ~/.paddlex-vl-server/official_models/`.
- **Ready** when `deploy/dev.sh logs paddle-vl-server` shows
  `Application startup complete`; `curl localhost:8118/v1/models`
  through the tunnel lists the model. Until then `"vl": true` fails with
  `Connection error`.
- **Memory:** `paddle-vl-server.yml` gives it 30% of the GPU
  (`gpu-memory-utilization: 0.3`, about 3.6 GB on 12 GB): the model
  1.8 GB, working memory about 0.6 GB, the rest its cache, which is
  far more than needed. With up to 64 blocks at once. At 0.5 it reads no
  faster (1.15–1.47 s per page against 1.35 s at 0.3, within run-to-run
  noise) and the card was at 11.6 of 12 GB instead of 8.6. It needs its
  share free when it starts: if it says free memory is less than asked
  for, restart `api` first (`docker restart deploy-api-1` on the remote
  machine), which frees PaddleOCR's memory. If it restarts in a loop with
  "No available memory for the cache blocks", raise the share a little.
  On a 24 GB GPU (AWS L4) memory isn't tight; 0.3 still works.
- **Config file:** mounted through the `deploy` folder, not on its own.
  Syncing replaces the file, and Docker Desktop (WSL2) then fails to
  start the container with "error mounting ... no such file or
  directory".
- **Qwen at the same time:** the two don't both fit on a 12 GB GPU. Stop
  one before starting the other.

## Text model (`llm`)

A text-only model for the structure experiments (`eval/run_structure.py`):
grouping PaddleOCR-VL's blocks into questions and sections, page type,
printed page numbers. Off by default:

```sh
TARGET=pc deploy/dev.sh up llm      # Qwen3-1.7B (FP8), port 8002
TARGET=pc deploy/dev.sh logs llm    # ready at "Application startup complete"
TARGET=pc deploy/dev.sh stop llm
```

`LLM_MODEL` picks the model (default `Qwen/Qwen3-1.7B-FP8`), `LLM_GPU_UTIL`
its GPU share (default 0.3: fits beside `paddle-vl-server` on 12 GB; if it
says free memory is too low, restart `api` first), `LLM_MAX_LEN` its
context (default 8192). For Qwen3-4B on the PC, stop `paddle-vl-server`
first: `LLM_MODEL=Qwen/Qwen3-4B-Instruct-2507-FP8 LLM_GPU_UTIL=0.6 TARGET=pc deploy/dev.sh up llm`.

## The model

The `vlm` service is off by default. Start it with the `qwen` profile:

```sh
COMPOSE_PROFILES=qwen TARGET=pc deploy/dev.sh build
```

A later `build` without `COMPOSE_PROFILES=qwen` leaves it running; stop
it with `ssh <DEV_HOST> 'docker stop deploy-vlm-1'`.

It serves `VLM_MODEL` from the target's settings file:
`Qwen/Qwen3-VL-8B-Instruct` on AWS by default,
`Qwen/Qwen3-VL-4B-Instruct-FP8` on the PC. To switch, change it in the
settings file (or put it in front of the command) and run `build` again:

```sh
VLM_MODEL=Qwen/Qwen3-VL-4B-Instruct deploy/dev.sh build
```

It takes `VLM_GPU_UTIL` of the GPU memory (75% on AWS, 85% on the PC);
the rest is for PaddleOCR in the `api` container. It accepts one image
per request and no video (reserving memory for video at startup leaves
too little on the PC). Models download into `~/.cache/huggingface` on
the remote machine and stay there.

The app doesn't call Qwen: `/analyze-pages` uses `tesseract`, `paddle`
(optionally with PaddleOCR-VL, above) or `hybrid` only. Call the model directly, with the tunnel open.

### Calling the model

Wait for `Application startup complete` in `deploy/dev.sh logs vlm`,
then check that the model is listed:

```sh
curl localhost:8001/v1/models
```

Send a page image with a prompt, as an OpenAI chat request
(`POST http://localhost:8001/v1/chat/completions`, raw JSON body in
Postman; no API key needed). `model` must match `VLM_MODEL`:

```json
{
  "model": "Qwen/Qwen3-VL-4B-Instruct-FP8",
  "messages": [
    {
      "role": "user",
      "content": [
        { "type": "image_url", "image_url": { "url": "data:image/png;base64,PASTE_BASE64_HERE" } },
        { "type": "text", "text": "Transcribe the Arabic text on this page." }
      ]
    }
  ],
  "max_tokens": 2048,
  "temperature": 0
}
```

To copy a page image as base64 on the Mac (here page 14; run from the
folder that holds `server/`):

```sh
base64 -i server/files/pdf-images/01a0daff-af75-71e10-a7be-9c20b4d667ae/14 | tr -d '\n' | pbcopy
```

The answer is in `choices[0].message.content`. Keep images under about
2000 px on the long side: image, prompt and answer must fit in
`VLM_MAX_LEN` tokens (8192 on the PC), and a full-resolution scan can go
over it. A "socket hang up" or an empty reply means `vlm` isn't up yet
(or keeps restarting): check `deploy/dev.sh logs vlm`.

## Cost (AWS)

You pay while the instance runs: stop it when you're done (EC2 >
Instances > Stop). The disk keeps everything; only the 150 GB volume is
billed while stopped (about $12/month).
