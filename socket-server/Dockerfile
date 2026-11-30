# Socket server image for Railway. Replaces Railpack's auto-detected build, whose
# Node/mise setup step kept timing out (DeadlineExceeded) before npm even ran.

FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# The Word Chain dictionary is read from <cwd>/src/data at runtime
COPY --from=build /app/src/data ./src/data
# Railway injects PORT
CMD ["node", "dist/server.js"]
