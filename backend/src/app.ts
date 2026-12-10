import express, { type Express } from "express";
import { sequelize } from "./db/db.config.js";
import { redis } from "./db/redis.config.js";
import cookieParser from "cookie-parser";
import { authRouter } from "./routes/auth.routes.js";
import { productsRouter } from "./routes/product.routes.js";
import { ordersRouter } from "./routes/order.routes.js";
import { adminRouter } from "./routes/admin.routes.js";
import { serverErrorMiddleware } from "./middlewares/error.middleware.js";

const port = 5000;

const app: Express = express();

app.use(cookieParser());
app.use(express.json());

app.use("/auth", authRouter);
app.use("/products", productsRouter);
app.use("/orders", ordersRouter);
app.use("/admin", adminRouter);
app.use(serverErrorMiddleware);

try {
    await sequelize.authenticate();
    console.log("Подключение к БД установлено");
} catch (error) {
    console.error("Ошибка при подключении к БД", error);
}

await redis.connect();
console.log("Redis:", await redis.ping());

app.listen(port, () => {
    console.log(`Сервер работает на порту ${port}`);
});
