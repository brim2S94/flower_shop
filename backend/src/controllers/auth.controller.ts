import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { User } from "../db/models/users.model.js";
import type { Request, Response } from "express";
import { hash, verify } from "argon2";
import { UniqueConstraintError } from "sequelize";
import { createHash, randomBytes } from "node:crypto";
import jwt, { type Jwt } from "jsonwebtoken";
import { redis } from "../db/redis.config.js";
import { stringNormalizer } from "../utils/stringNormalizer.js";
import { number } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

interface RefreshTokenOptions {
    token: string;
    ttlSeconds: number;
}

export class AuthController {
    constructor(public model: typeof User) {
        this.model = model;
    }
    async registerUser(req: Request, res: Response): Promise<void> {
        const { username, email, password } = req.body ?? {};
        if (typeof username !== "string" || !username.trim() || typeof email !== "string" || !email.trim() || typeof password !== "string" || !password.trim()) {
            res.status(400).json({ message: "Заполните имя, почту и пароль" });
            return;
        }
        try {
            const passwordHash = await hash(password);

            await this.model.create({
                username: stringNormalizer(username),
                password_hash: passwordHash,
                email: stringNormalizer(email),
            });

            res.status(201).json({ message: "Пользователь зарегистрирован" });
        } catch (error) {
            if (error instanceof UniqueConstraintError) {
                res.status(409).json({ message: "Такой пользователь уже существует" });
                return;
            }

            console.error(error);
            res.status(500).json({ message: "Ошибка регистрации" });
        }
    }

    async logInUser(req: Request, res: Response): Promise<void> {
        const { email, password } = req.body ?? {};
        if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password.trim()) {
            res.status(400).json({ message: "Заполните почту и пароль" });
            return;
        }

        try {
            const user = await this.model.findOne({
                where: {
                    email: stringNormalizer(email),
                },
            });

            if (!user || !(await verify(user.password_hash, password))) {
                res.status(401).json({ message: "Неверная почта или пароль" });
                return;
            }

            const userId = String(user.id);

            const accessToken = AuthController.signAccessToken(userId, req, res);
            const refreshChars = await AuthController.createRefreshToken(userId, req, res);

            res.cookie("refresh_token", refreshChars.token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: refreshChars.ttlSeconds * 1000,
            });

            res.status(200).json({ message: "Успешнгый вход", accessToken });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: "Ошибка входа" });
        }
    }

    async logOutUser(req: Request, res: Response): Promise<void> {
        try {
            const refreshToken = req.cookies?.refresh_token;

            if (typeof refreshToken !== "string" || refreshToken.length === 0) {
                res.status(400).json({ message: "Токен обновления отсутствует" });
                return;
            }

            const refreshHash = createHash("sha256").update(refreshToken).digest("hex");
            await redis.del(`auth:refresh:${refreshHash}`);

            res.clearCookie("refresh_token", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
            });

            res.status(200).json({ message: "Пользователь успешно вышел" });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: "Ошибка выхода" });
        }
    }

    static async createRefreshToken(userId: string, req: Request, res: Response): Promise<RefreshTokenOptions> {
        try {
            const refreshToken = randomBytes(32).toString("base64url");
            const refreshHash = createHash("sha256").update(refreshToken).digest("hex");
            const refreshTtlSeconds = 7 * 24 * 60 * 60;

            await redis.set(`auth:refresh:${refreshHash}`, userId, {
                EX: refreshTtlSeconds,
            });

            return { token: refreshToken, ttlSeconds: refreshTtlSeconds };
        } catch (error) {
            throw error;
        }
    }

    static signAccessToken(userId: string, req: Request, res: Response): string {
        const jwtSecret = process.env.JWT_SECRET;

        if (!jwtSecret) {
            throw new Error("Переменная окружения JWT_SECRET не задана");
        }

        const accessToken = jwt.sign({}, jwtSecret, {
            algorithm: "HS256",
            subject: userId,
            expiresIn: "15m",
        });

        return accessToken;
    }
}
