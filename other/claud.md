docker build -t claude-dev .


cd ~/Documents/edu-ai-2

docker volume create claude-config

cd ./web

docker run -it \
  --name claude-dev \
  --network=bridge \
  --security-opt=no-new-privileges \
  -v "$PWD:/workspace" \
  -v claude-config:/root/.claude \
  -w /workspace \
  claude-dev

docker start -ai claude-dev

# 2nd session for web
docker volume create claude-config-2
docker run -it \
  --name claude-dev-2 \
  --network=bridge \
  --security-opt=no-new-privileges \
  -v "$PWD:/workspace" \
  -v claude-config-2:/root/.claude \
  -w /workspace \
  claude-dev

docker start -ai claude-dev-2


docker run -it \
  --name claude-dev-v2 \
  --network=bridge \
  --security-opt=no-new-privileges \
  -v "$PWD:/workspace" \
  -v claude-config:/home/claude/.claude \
  -w /workspace \
  --user claude \
  claude-dev

npm ci
npm run android -w @edu-ai/mobile
npm run android -w @edu-ai/mobile -- --variant release

# File Sync Issue:
sync

====
# Python app:
docker volume create claude-config-python
cd ./python

docker run -it \
  --name claude-dev-python \
  --network=bridge \
  --security-opt=no-new-privileges \
  -v "$PWD:/workspace" \
  -v claude-config-python:/root/.claude \
  -w /workspace \
  claude-dev

docker start -ai claude-dev-python


# 2nd session for python:

docker volume create claude-config-python-2

docker run -it \
  --name claude-dev-python-2 \
  --network=bridge \
  --security-opt=no-new-privileges \
  -v "$PWD:/workspace" \
  -v claude-config-python:/root/.claude \
  -w /workspace \
  claude-dev

docker start -ai claude-dev-python-2