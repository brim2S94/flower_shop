# Для компиляции TypeScript нужны зависимости разработки.
FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY src ./src
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

# В рабочий образ переносим готовый JavaScript и зависимости для запуска.
FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
RUN mkdir -p /app/uploads/products && chown -R node:node /app/uploads

USER node
EXPOSE 5000
# Применяем новые миграции до запуска API. Через exec Node получает сигналы остановки от Docker.
CMD ["sh", "-c", "npm run db:migrate && exec node dist/app.js"]
