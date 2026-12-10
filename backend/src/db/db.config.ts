import { Sequelize } from "sequelize";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const { DB_NAME, DB_USER, DB_PASS, DB_HOST, DB_PORT } = process.env;

if (!DB_NAME || !DB_USER || DB_PASS === undefined) {
    throw new Error("Укажите DB_NAME, DB_USER и DB_PASS для подключения к PostgreSQL");
}

export const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
    dialect: "postgres",
    host: DB_HOST || "127.0.0.1",
    port: Number(DB_PORT || 5432),
    logging: false,
});
