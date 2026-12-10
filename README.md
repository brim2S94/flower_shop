# Flower Shop

Сервер цветочного магазина на Express, PostgreSQL и Redis. API включает регистрацию, вход, каталог, оформление заказов и админские маршруты для товаров и категорий.

## Быстрый запуск на Windows через Docker Compose

Нужен запущенный Docker Desktop с Linux-контейнерами. Из корня репозитория в PowerShell:

```powershell
Copy-Item .env.example .env.docker
notepad .env.docker
```

Создавай `.env.docker` только при первом запуске. Задай свой `DB_PASS` и длинный случайный `JWT_SECRET`. Например, такой секрет можно сгенерировать в PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
[Convert]::ToBase64String($bytes)
```

Вставь результат в `JWT_SECRET`, сохрани файл и запусти:

```powershell
docker compose --env-file .env.docker up --build -d
docker compose --env-file .env.docker logs -f api
```

Compose запускает PostgreSQL 18 и Redis, ждёт готовности обоих сервисов и применяет миграции перед стартом API. PostgreSQL 18 нужен для `uuidv7()`, которым генерируются ID пользователей.

Проверь каталог в браузере или Postman: `GET http://localhost:5000/products`. На чистой базе ответ будет `[]`. Если порт 5000 занят, измени `APP_HOST_PORT` в `.env.docker` и используй новый порт в URL. В Compose значения `DB_HOST`, `DB_PORT` и `REDIS_URL` заданы внутри сети контейнеров.

### Данные и повторный запуск

- PostgreSQL хранит данные в томе `postgres_data`. Команда `docker compose --env-file .env.docker down` останавливает сервисы, сохраняя том. Флаг `-v` удаляет том вместе с данными.
- Миграции записываются в таблицу `schema_migrations`. Повторный запуск пропускает уже применённые миграции. Первоначальные миграции рассчитаны на пустую базу. Для старой базы с таблицами, созданными вручную, используй отдельную пустую БД или новый том.
- Redis хранит временные записи refresh-токенов. Приложение само создаёт их при входе и удаляет при выходе, поэтому миграций для Redis нет. Если данные Redis очищены, нужно войти заново.

### Первый администратор и товары

Зарегистрируй пользователя через `POST /auth/register` с JSON-полями `username`, `email` и `password`. Для назначения роли на локальной базе открой psql, подставив свои `DB_USER` и `DB_NAME`, если менял их:

```powershell
docker compose --env-file .env.docker exec db psql -U flower_shop -d flower_shop
```

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

Подставь почту созданного пользователя, выйди из psql командой `\q` и войди через `POST /auth/login`. С полученным Bearer-токеном можно создать категорию через `POST /admin/categories` с телом `{"name":"Букеты"}`, затем добавить товар через `POST /admin/products`.

```json
{
    "product_name": "Букет роз",
    "product_image": "roses.jpg",
    "product_description": "Семь красных роз",
    "category_id": 1,
    "price": 1500
}
```

Подставь `id` из ответа создания категории.

## Запуск без Docker

Нужны Node.js 24, PostgreSQL 18 и Redis. Создай пустую базу PostgreSQL, запусти Redis и подготовь `.env` в корне по образцу `.env.example`. Если `.env` уже есть, проверь значения, не перезаписывая файл целиком. Затем из корня:

```powershell
cd backend
npm ci
npm run build
npm run db:migrate
npm start
```

При локальном запуске API слушает порт 5000. После новых изменений в TypeScript заново выполни `npm run build` перед стартом.
