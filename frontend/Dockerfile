# Vite собирает index.html, компоненты Vue и стили в каталог dist.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Браузер обращается к тому же сайту. Caddy перенаправит запросы /api в контейнер api.
ENV VITE_API_URL=/api
RUN npm run build

# Для раздачи готового сайта достаточно Caddy. Домен для HTTPS задаёт Compose.
FROM caddy:2-alpine
ENV SITE_ADDRESS=:80
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
