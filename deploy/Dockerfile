# Use the official lightweight Node.js 12 image.
# https://hub.docker.com/_/node
# FROM node:20-alpine 
FROM node:22-bookworm-slim
# node:14-slim

ARG CACHEBUST=1

# to fix package git dependencies and this works with node:14-alpine 
# RUN apk add --no-cache git
# RUN apt-get update \
#     && apt-get install -y --no-install-recommends git \
#     && rm -rf /var/lib/apt/lists/*

# Create and change to the app directory.
WORKDIR /usr/src/server

COPY ./node_modules /usr/src/node_modules
COPY ./package-deply.json /usr/src/package.json

# Install Linux Sharp binaries
RUN set -eux; \
    cd /tmp; \
    SHARP_VERSION=$(node -p "require('/usr/src/node_modules/sharp/package.json').version"); \
    LIBVIPS_VERSION=$(node -p "require('/usr/src/node_modules/sharp/package.json').optionalDependencies['@img/sharp-libvips-linux-x64']"); \
    npm pack @img/sharp-linux-x64@$SHARP_VERSION; \
    npm pack @img/sharp-libvips-linux-x64@$LIBVIPS_VERSION; \
    mkdir -p /usr/src/node_modules/@img/sharp-linux-x64 \
             /usr/src/node_modules/@img/sharp-libvips-linux-x64; \
    tar -xzf img-sharp-linux-x64-*.tgz -C /usr/src/node_modules/@img/sharp-linux-x64 --strip-components=1; \
    tar -xzf img-sharp-libvips-linux-x64-*.tgz -C /usr/src/node_modules/@img/sharp-libvips-linux-x64 --strip-components=1; \
    rm -f /tmp/*.tgz

# Install Linux Sherpa binaries
RUN npm pack sherpa-onnx-linux-x64 --pack-destination /tmp \
    && mkdir -p /usr/src/node_modules/sherpa-onnx-linux-x64 \
    && tar -xzf /tmp/sherpa-onnx-linux-x64-*.tgz \
       -C /usr/src/node_modules/sherpa-onnx-linux-x64 \
       --strip-components=1 \
    && rm -f /tmp/sherpa-onnx-linux-x64-*.tgz \
    && test -f /usr/src/node_modules/sherpa-onnx-linux-x64/sherpa-onnx.node

ENV LD_LIBRARY_PATH=/usr/src/node_modules/sherpa-onnx-linux-x64

COPY --from=tag-data . /usr/src/taj-data
RUN rm -rf /usr/src/node_modules/taj-data-server
RUN rm -rf /usr/src/node_modules/taj-data-services
RUN ln -s /usr/src/taj-data/packages/server /usr/src/node_modules/taj-data-server
RUN ln -s /usr/src/taj-data/packages/services /usr/src/node_modules/taj-data-services

# To force rebuild next commands:
RUN echo "$CACHEBUST"


COPY ./domain /usr/src/domain
COPY ./server ./



# RUN npm install --only=production

EXPOSE 80
EXPOSE 8080

# Run the web service on container startup.
CMD [ "npm", "run", "server", "80"]