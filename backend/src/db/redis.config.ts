import { createClient } from "redis";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
    throw new Error("Переменная окружения REDIS_URL не задана");
}

export const redis = createClient({ url: redisUrl });

redis.on("error", (error) => {
    console.error("Ошибка Redis:", error);
});
