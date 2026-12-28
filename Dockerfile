FROM node:22-alpine

WORKDIR /app

COPY package.json LICENSE README.md ./
COPY src ./src
COPY bin ./bin

USER node

ENTRYPOINT ["node", "bin/citecheck-mcp.mjs"]
