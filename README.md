# Листва · цветочный магазин

Магазин на Vue 3 и TypeScript с API на Express. Покупатель может выбрать букет, собрать корзину, оформить самовывоз и посмотреть свои заказы. В админке доступны товары, загрузка фотографий, категории, статистика и заказы.

## Подготовка

Понадобятся Docker с Linux-контейнерами и Docker Compose с поддержкой `--wait`. На Windows запусти Docker Desktop. Выполняй команды из корня проекта, где лежит `compose.yaml`. Для запуска через Docker устанавливать Node.js и базы данных на хост не нужно.

**Только при первой установке** создай файл `.env.docker`. Если он уже есть, сохрани текущие пароли и настройки. Для локальной проверки и сервера используй разные секреты.

**Windows, PowerShell**

```powershell
if (!(Test-Path .env.docker)) { Copy-Item .env.example .env.docker }
1..2 | ForEach-Object {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    [BitConverter]::ToString($bytes).Replace('-', '')
}
notepad .env.docker
```

**Linux**

```sh
cp -n .env.example .env.docker
chmod 600 .env.docker
openssl rand -hex 32
openssl rand -hex 32
nano .env.docker
```

Впиши первое случайное значение в `DB_PASS`, второе в `JWT_SECRET`. Не публикуй файл с секретами. Для локального запуска оставь `DOMAIN` пустым. На сервере задай в нём имя сайта, например `DOMAIN=shop.example.org`, без `https://`, порта и пути.

## Локальная проверка по HTTP

```sh
docker compose --env-file .env.docker up -d --build --wait
docker compose --env-file .env.docker ps
```

Compose автоматически подключает `compose.override.yaml`. Порты привязаны к этому компьютеру. Если порт занят, измени соответствующее значение в `.env.docker` и повтори запуск.

| Что открыть | Адрес по умолчанию | Переменная порта |
| --- | --- | --- |
| Магазин | [Главная](http://localhost:8080/) · [Помощь](http://localhost:8080/help) | `WEB_PORT` |
| Проверка API через сайт | [Состояние](http://localhost:8080/api/health) · [Товары](http://localhost:8080/api/products) | `WEB_PORT` |
| API напрямую для Postman и Vite | http://localhost:5000/products | `APP_HOST_PORT` |
| PostgreSQL для клиента БД | `127.0.0.1:5433` | `DB_HOST_PORT` |

При исправном подключении к PostgreSQL и Redis запрос `/api/health` вернёт `200 OK`. На новой базе список товаров пустой, ответ `[]` ожидаем. Чтобы добавить букеты, [создай администратора](#первый-администратор).

Для остановки локальной версии с сохранением данных выполни `docker compose --env-file .env.docker down`.

## Сервер с HTTPS

1. Скопируй проект на сервер и подготовь там свой `.env.docker` по инструкции выше.
2. Укажи в DNS запись A для домена с публичным IPv4 сервера. Если есть запись AAAA, убедись, что IPv6 тоже ведёт на этот сервер и доступен извне.
3. Освободи и открой входящие TCP-порты 80 и 443 в настройках сервера и хостинга. Для HTTP/3 можно открыть UDP 443. Если перед сервером роутер, настрой проброс портов.
4. Проверь `DOMAIN`. Запусти Compose с двумя указанными файлами. Явный список исключает локальные настройки и оставляет доступными снаружи только порты Caddy.

```sh
docker compose --env-file .env.docker -f compose.yaml -f compose.prod.yaml config --quiet
docker compose --env-file .env.docker -f compose.yaml -f compose.prod.yaml up -d --build --wait
docker compose --env-file .env.docker -f compose.yaml -f compose.prod.yaml ps
```

[Caddy автоматически получает и продлевает сертификат](https://caddyserver.com/docs/automatic-https) и перенаправляет HTTP на HTTPS. Проверка готовности контейнеров проходит внутри сети Docker. Выдачу сертификата проверь отдельно с другого устройства, подставив свой домен.

```sh
curl -I http://shop.example.org/help
curl -fsS https://shop.example.org/api/health
```

Ожидаются перенаправление на HTTPS и ответ `OK`. Если сайт недоступен, проверь DNS и порты, затем посмотри журнал.

```sh
docker compose --env-file .env.docker -f compose.yaml -f compose.prod.yaml logs --tail=100 web api db redis
```

Для обновления после получения новой версии кода повтори серверную команду `up -d --build --wait` с обоими файлами. Для остановки используй ту же команду с `down` вместо `up -d --build --wait`. Не запускай на сервере локальную команду без `-f`, иначе включится HTTP-режим для разработки.

## Первый администратор

1. Открой `/login` на сайте и нажми «Зарегистрироваться». Введи имя, почту и пароль. Войди и убедись, что это твой аккаунт. Затем выйди.
2. Открой psql командой для нужного режима. Если менял `DB_USER` или `DB_NAME`, подставь их вместо `flower_shop`.

```sh
# Локально
docker compose --env-file .env.docker exec db psql -U flower_shop -d flower_shop

# На сервере
docker compose --env-file .env.docker -f compose.yaml -f compose.prod.yaml exec db psql -U flower_shop -d flower_shop
```

3. Подставь почту созданного аккаунта в нижнем регистре. Проверь, что изменена ровно одна запись (`UPDATE 1`). Чтобы выйти из psql, введи `\q`.

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.org';
```

4. Войди через `/admin/login`. На странице «Товары» добавь категорию и нажми «Добавить товар». Подойдут JPG, PNG или WebP до 5 МБ и 25 мегапикселей. Для проверки заказа открой сайт в другом браузере под обычным аккаунтом.

## Что запускается и где лежат данные

- `web` собирает Vue и раздаёт его через Caddy. Переход по прямой ссылке, например `/help`, открывает приложение. Запросы к `/api/...` идут в Express без префикса `/api`. Адрес API задан при сборке, поэтому для Docker файл `frontend/.env` не требуется.
- `api` ждёт готовности PostgreSQL и Redis, применяет миграции и запускает Express. В режиме HTTPS сессионная cookie получает флаг `Secure`. Загруженные фото хранятся в томе `product_images`.
- `db` использует PostgreSQL 18 с функцией `uuidv7()` и томом `postgres_data`. Применённые миграции отмечаются в `schema_migrations`. Изменение старой миграции в исходниках не обновит уже созданные таблицы. Для базы с ручной схемой сначала проверь совместимость на копии. Смена `DB_PASS` в файле не меняет пароль в существующей базе.
- `redis` хранит сессии в томе `redis_data`. При их потере пользователям понадобится снова войти. Тома `caddy_data` и `caddy_config` сохраняют данные Caddy, включая сертификаты и ключи.

**Не используй `down -v` для рабочего магазина.** Эта команда удаляет тома. Перед обновлением сделай резервные копии базы и фото. При переносе на другой сервер перенеси данные отдельно от исходного кода. Сохраняй имя проекта Compose при повторном запуске, иначе Docker может создать новые пустые тома.

## Разработка без Docker

Нужны Node.js 24, PostgreSQL 18 с созданной базой и Redis. Из `.env.example` создай `.env` в корне и заполни `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `REDIS_URL` и `JWT_SECRET`. В `frontend/.env` задай `VITE_API_URL=http://localhost:5000`.

В первом терминале запусти API. Для команды миграций нужен собранный JavaScript. После запуска nodemon следит за изменениями TypeScript.

```sh
cd backend
npm ci
npm run build
npm run db:migrate
npm start
```

Во втором терминале из корня проекта запусти фронтенд и открой [localhost:5173](http://localhost:5173). Этот адрес разрешён в локальной настройке CORS.

```sh
cd frontend
npm ci
npm run dev
```

Для однократного запуска тестов выполни `npm run test:unit -- --run` в папке `frontend`. Тесты используют заданные ответы API, поэтому им не нужна рабочая база магазина.
