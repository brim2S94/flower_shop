import express, { type Express } from 'express' // express создаёт сервер, Express описывает его тип.
import { sequelize } from './db/db.config.js' // Подключение к PostgreSQL для моделей и запросов.
import { redis } from './db/redis.config.js' // Клиент Redis для хранения сеансов.
import './db/relations.js' // При загрузке модуль регистрирует связи между моделями Sequelize.
import cookieParser from 'cookie-parser' // Разбирает заголовок Cookie и заполняет req.cookies.
import { authRouter } from './routes/auth.routes.js' // Регистрация, вход, обновление токена и выход.
import { productsRouter } from './routes/product.routes.js' // Общедоступные товары и категории.
import { ordersRouter } from './routes/order.routes.js' // Корзина и заказы текущего покупателя.
import { adminRouter } from './routes/admin.routes.js' // Действия, для которых нужна роль администратора.
import { productImageDirectory } from './controllers/admin.controller.js' // Каталог загруженных фотографий.
import { serverErrorMiddleware } from './middlewares/error.middleware.js' // Общий обработчик ошибок сервера.
import cors from 'cors' // Правила доступа к API из браузера с другого адреса или порта.

// Внутри сети Docker Caddy обращается к этому приложению по адресу api:5000.
const port = 5000
const app: Express = express()

// Express вызывает обработчики по порядку. Сначала разбираем cookie и JSON из тела запроса.
app.use(cookieParser())
app.use(express.json())

app.use(
    cors({
        // В Docker сайт и API используют один домен. CORS нужен только для локального Vite.
        origin: process.env.NODE_ENV === 'production' ? false : 'http://localhost:5173',
        methods: 'GET, POST, PUT, DELETE',
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: true, // Разрешаем браузеру передавать cookie при запросах из Vite.
        // Даём Axios прочитать токен из заголовка ответа после входа.
        exposedHeaders: ['Authorization'],
    })
)

// Compose ждёт ответа 200 от API перед запуском фронтенда.
app.get('/health', async (_req, res) => {
    try {
        if (!redis.isReady) return res.sendStatus(503)
        // Обе проверки идут параллельно. Если одна завершится ошибкой, вернём 503.
        await Promise.all([sequelize.authenticate(), redis.ping()])
        return res.sendStatus(200)
    } catch {
        return res.sendStatus(503)
    }
})

// Загруженные фото раздаём прямо из каталога, который Docker сохраняет в отдельном томе.
app.use('/uploads/products', express.static(productImageDirectory, { index: false, immutable: true, maxAge: '1y' }))

// Префикс дополняет путь из роутера. Например, /auth и /login образуют POST /auth/login.
app.use('/auth', authRouter)
app.use('/products', productsRouter)
app.use('/orders', ordersRouter)
app.use('/admin', adminRouter)

// Ставим последним, чтобы сюда попадали ошибки из всех маршрутов через next(error).
app.use(serverErrorMiddleware)

// Начинаем принимать HTTP-запросы только после подключения к PostgreSQL и Redis.
await sequelize.authenticate()
console.log('Подключение к БД установлено')

await redis.connect()
console.log('Redis:', await redis.ping())

app.listen(port, () => {
    console.log(`Сервер работает на порту ${port}`)
})
