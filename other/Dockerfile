
FROM node:22-bookworm

RUN apt-get update && \
    apt-get install -y git curl gosu && \
    rm -rf /var/lib/apt/lists/*

RUN npm install -g @anthropic-ai/claude-code

RUN useradd -m -s /bin/bash claude && \
    mkdir -p /workspace /home/claude/.claude && \
    chown -R claude:claude /home/claude /workspace

WORKDIR /workspace

CMD ["claude", "--dangerously-skip-permissions"]
