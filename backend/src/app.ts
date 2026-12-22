import express, { type Express } from 'express'
import { sequelize } from './db/db.config.js'
import { redis } from './db/redis.config.js'
import './db/relations.js'
import cookieParser from 'cookie-parser'
import { authRouter } from './routes/auth.routes.js'
import { productsRouter } from './routes/product.routes.js'
import { ordersRouter } from './routes/order.routes.js'
import { adminRouter } from './routes/admin.routes.js'
import { productImageDirectory } from './controllers/admin.controller.js'
import { serverErrorMiddleware } from './middlewares/error.middleware.js'
import cors from 'cors'

const port = 5000

const app: Express = express()

app.use(cookieParser())
app.use(express.json())

app.use(
    cors({
        // В Docker сайт и API используют один домен. CORS нужен только для локального Vite.
        origin: process.env.NODE_ENV === 'production' ? false : 'http://localhost:5173',
        methods: 'GET, POST, PUT, DELETE',
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: true,
        // Без этого разрешения браузер покажет Authorization в DevTools, но скроет его от Axios при запросе с другого origin.
        exposedHeaders: ['Authorization'],
    })
)

app.get('/health', async (_req, res) => {
    try {
        if (!redis.isReady) return res.sendStatus(503)
        await Promise.all([sequelize.authenticate(), redis.ping()])
        return res.sendStatus(200)
    } catch {
        return res.sendStatus(503)
    }
})

app.use('/uploads/products', express.static(productImageDirectory, { index: false, immutable: true, maxAge: '1y' }))
app.use('/auth', authRouter)
app.use('/products', productsRouter)
app.use('/orders', ordersRouter)
app.use('/admin', adminRouter)
app.use(serverErrorMiddleware)

await sequelize.authenticate()
console.log('Подключение к БД установлено')

await redis.connect()
console.log('Redis:', await redis.ping())

app.listen(port, () => {
    console.log(`Сервер работает на порту ${port}`)
})
