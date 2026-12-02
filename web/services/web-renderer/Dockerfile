# The web renderer (docs/web-renderer.md). Built from the repository's root, as it runs the web's own code:
#   docker build -f services/web-renderer/Dockerfile -t web-renderer .
#   docker run -p 8787:8787 web-renderer
# Playwright's image has Chromium and the system libraries it needs (the same version as package.json's).
FROM mcr.microsoft.com/playwright:v1.48.2-jammy
WORKDIR /repo
# The workspaces it builds from (the web's board, core) and its own; installed as the repository installs them.
COPY package.json package-lock.json ./
COPY packages ./packages
COPY apps/web ./apps/web
COPY services/web-renderer ./services/web-renderer
RUN npm ci --workspace @edu-ai/web-renderer --workspace @edu-ai/web --workspace @edu-ai/core --include-workspace-root --no-audit --no-fund \
 && npm run build:page -w @edu-ai/web-renderer
ENV PORT=8787 BOARD_RENDER_PAGES=2
EXPOSE 8787
CMD ["npm", "start", "-w", "@edu-ai/web-renderer"]
