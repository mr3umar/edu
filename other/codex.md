docker run -it --name codex \
  --init \
  -v "$(pwd):/workspace" \
  -v codex-home:/root/.codex \
  -w /workspace \
  node:22-bookworm-slim \
  bash -lc "apt-get update && apt-get install -y procps && npm install -g @openai/codex && codex --dangerously-bypass-approvals-and-sandbox"