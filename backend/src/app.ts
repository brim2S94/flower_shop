import express, { type Express, type Request, type Response } from "express";
import { sequelize } from "./db/db.config.js";
import { redis } from "./db/redis.config.js";

const port = 5000;

const app: Express = express();

app.get("/", (req: Request, res: Response) => {
    res.send("Hello World!");
});

try {
    await sequelize.authenticate();
    console.log("Подклбючение к БД успешно!");
} catch (error) {
    console.error("Ошибка при подключении к БД", error);
}

await redis.connect();
console.log("Redis:", await redis.ping());

app.listen(port, () => {
    console.log(`Сервер работает на порту ${port}`);
});
