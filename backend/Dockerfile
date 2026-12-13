FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# pull the latest OS security patches (fixes CVEs found by Trivy in the base image)
RUN apk upgrade --no-cache

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

USER node
EXPOSE 3000
CMD ["node", "src/index.js"]
