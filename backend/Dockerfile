FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# pull the latest OS security patches
RUN apk upgrade --no-cache

COPY package.json package-lock.json ./

# install app dependencies, then remove npm/corepack/yarn from the final image:
# the runtime only needs "node", and the tools bundled in the base image (e.g. node-tar)
# are where Trivy found the HIGH vulnerabilities
RUN npm ci --omit=dev && npm cache clean --force \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg

COPY src ./src

USER node
EXPOSE 3000
CMD ["node", "src/index.js"]
