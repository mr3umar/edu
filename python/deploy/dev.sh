#!/usr/bin/env bash
# Sync this project from the Mac to a GPU dev machine, then (re)start it
# there. Two targets, each with its settings in deploy/targets/<name>.env
# (copy the .example next to it): TARGET=aws (default) or TARGET=pc.
#
#   TARGET=pc deploy/dev.sh build
#
#   DEV_HOST=ubuntu@1.2.3.4 DEV_KEY=~/.ssh/aws.pem deploy/dev.sh          # sync + restart api
#   DEV_HOST=... DEV_KEY=... deploy/dev.sh build                            # first time / dependency change
#   DEV_HOST=... DEV_KEY=... deploy/dev.sh tunnel                           # open ports 8000 (api), 8001 (model), 8118 (paddle-vl-server)
#   DEV_HOST=... DEV_KEY=... deploy/dev.sh logs [vlm|paddle-vl-server]                       # follow api (or vlm) logs
#   DEV_HOST=... DEV_KEY=... deploy/dev.sh ps                               # container status
#   DEV_HOST=... DEV_KEY=... deploy/dev.sh pdf ../server/files/pdf/<file>   # upload one PDF
#   SYNC_PDFS=1 deploy/dev.sh ...                                            # also upload the whole PDF folder
set -euo pipefail

HERE="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="${TARGET:-aws}"
TARGET_FILE="$HERE/deploy/targets/$TARGET.env"
if [ -f "$TARGET_FILE" ]; then
    # Settings given on the command line win over the file's.
    cli_env="$(export -p)"
    set -a; . "$TARGET_FILE"; set +a
    eval "$cli_env" 2>/dev/null || true
fi

: "${DEV_HOST:?set DEV_HOST in $TARGET_FILE (copy the .example), e.g. ubuntu@1.2.3.4}"
DEV_KEY="${DEV_KEY:-}"
REMOTE_DIR="${REMOTE_DIR:-~/dev/python}"
# The admin panel's settings and the services to start at boot, on the
# remote machine (admin/server.py, deploy/services-state.sh).
CONF="~/.config/ai-services"
KEY_OPT=()
[ -n "$DEV_KEY" ] && KEY_OPT=(-i "${DEV_KEY/#\~/$HOME}")
SSH=(ssh ${KEY_OPT[@]+"${KEY_OPT[@]}"} -o StrictHostKeyChecking=accept-new "$DEV_HOST")
RSYNC_SSH="ssh ${KEY_OPT[*]+${KEY_OPT[*]}} -o StrictHostKeyChecking=accept-new"
# Settings the remote docker compose reads.
COMPOSE_ENV="PADDLE_CUDA=${PADDLE_CUDA:-cu126} VLM_MODEL=${VLM_MODEL:-Qwen/Qwen3-VL-8B-Instruct} VLM_GPU_UTIL=${VLM_GPU_UTIL:-0.75} VLM_MAX_LEN=${VLM_MAX_LEN:-16384} VLM_MAX_SEQS=${VLM_MAX_SEQS:-16} VLM_KV_DTYPE=${VLM_KV_DTYPE:-auto} PADDLE_VL_SERVER_TAG=${PADDLE_VL_SERVER_TAG:-latest-nvidia-gpu} COMPOSE_PROFILES=${COMPOSE_PROFILES:-} LLM_MODEL=${LLM_MODEL:-Qwen/Qwen3-1.7B-FP8} LLM_MAX_LEN=${LLM_MAX_LEN:-8192} LLM_GPU_UTIL=${LLM_GPU_UTIL:-0.3} TTS_MODEL=${TTS_MODEL:-KittenML/kitten-tts-2} TTS_WEIGHTS=${TTS_WEIGHTS:-} TTS_BACKEND=${TTS_BACKEND:-}"

sync() {
    "${SSH[@]}" "mkdir -p $REMOTE_DIR ~/dev/server/files"
    rsync -az --delete -e "$RSYNC_SSH" \
        --exclude tmp/ --exclude __pycache__/ --exclude '*.pyc' --exclude .git/ \
        --exclude deploy/targets/*.env \
        "$HERE/" "$DEV_HOST:$REMOTE_DIR/"
    # The whole PDF folder only with SYNC_PDFS=1 (it's big); otherwise
    # send single files with `deploy/dev.sh pdf <path>`.
    if [ "${SYNC_PDFS:-0}" = "1" ] && [ -d "$HERE/../server/files" ]; then
        rsync -az -e "$RSYNC_SSH" "$HERE/../server/files/" "$DEV_HOST:~/dev/server/files/"
    fi
}

compose() {
    # -t when run from a terminal, so docker shows live progress bars
    # instead of a new line for every update.
    local tty=()
    [ -t 1 ] && tty=(-t)
    # $CONF/deploy.env: these settings, for the admin panel. $CONF/admin.env:
    # the panel's changes, which win over them. Outside the project, so a
    # sync never touches them.
    ssh ${KEY_OPT[@]+"${KEY_OPT[@]}"} -o StrictHostKeyChecking=accept-new ${tty[@]+"${tty[@]}"} "$DEV_HOST" \
        "cd $REMOTE_DIR && mkdir -p $CONF && printf '%s\n' $COMPOSE_ENV > $CONF/deploy.env && set -a && . $CONF/deploy.env && { [ ! -f $CONF/admin.env ] || . $CONF/admin.env; } && set +a && docker compose -f deploy/docker-compose.gpu.yml $*"
}

case "${1:-sync}" in
    sync)   sync && compose restart api ;;
    build)  sync && compose up -d --build ;;
    up)     : "${2:?usage: deploy/dev.sh up <service>, e.g. up llm}"
            sync && compose up -d "${@:2}"           # one service, profiles included
            # Also at the machine's next startup (the admin panel starts it).
            case " ${*:2} " in *" --no-start "*) ;; *) "${SSH[@]}" "cd $REMOTE_DIR && deploy/services-state.sh enable ${*:2}" ;; esac ;;
    restart) : "${2:?usage: deploy/dev.sh restart <service>, e.g. restart admin tts}"
            sync && compose restart "${@:2}" ;;     # new code for a running service
    stop)   : "${2:?usage: deploy/dev.sh stop <service>}"
            compose stop "${@:2}"
            "${SSH[@]}" "cd $REMOTE_DIR && deploy/services-state.sh disable ${*:2}" ;;
    tunnel) echo "api: http://localhost:8000   vlm: http://localhost:8001   llm: http://localhost:8002   paddle-vl-server: http://localhost:8118   tts: http://localhost:8003   admin: http://localhost:8004   embed: http://localhost:8005  (Ctrl+C to close)"
            "${SSH[@]}" -N -L 8000:127.0.0.1:8000 -L 8001:127.0.0.1:8001 -L 8002:127.0.0.1:8002 -L 8118:127.0.0.1:8118 -L 8003:127.0.0.1:8003 -L 8004:127.0.0.1:8004 -L 8005:127.0.0.1:8005 ;;
    logs)   compose logs -f "${2:-api}" ;;          # or: logs paddle-vl-server
    ps)     compose ps ;;
    pdf)    # One PDF, to the same place under ~/dev/server as under ../server.
            : "${2:?usage: deploy/dev.sh pdf ../server/files/pdf/<file>}"
            local_path="$(cd "$(dirname "$2")" && pwd)/$(basename "$2")"
            server_root="$(cd "$HERE/.." && pwd)/server"
            case "$local_path" in
                "$server_root"/*) relative="${local_path#"$server_root"/}" ;;
                *) echo "the file must be under $server_root"; exit 2 ;;
            esac
            "${SSH[@]}" "mkdir -p ~/dev/server/$(dirname "$relative")"
            rsync -az --progress -e "$RSYNC_SSH" "$local_path" "$DEV_HOST:~/dev/server/$relative" ;;
    *)      echo "usage: deploy/dev.sh [sync|build|up <service>|restart <service>|stop <service>|tunnel|logs [service]|ps|pdf <file>]"; exit 2 ;;
esac
