import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import { redis } from "../db/redis.config.js";
import { AuthController } from "../controllers/auth.controller.js";

const refreshCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
};

export const refreshTokenMiddleware: RequestHandler = async (req, res, next) => {
    const refreshToken = req.cookies?.refresh_token;

    if (typeof refreshToken !== "string" || refreshToken.length === 0) {
        res.status(401).json({ message: "Токен обновления отсутствует" });
        return;
    }

    try {
        const refreshHash = createHash("sha256").update(refreshToken).digest("hex");
        const userId = await redis.get(`auth:refresh:${refreshHash}`);

        if (!userId) {
            res.clearCookie("refresh_token", refreshCookieOptions);
            res.status(401).json({ message: "Токен обновления недействителен или истёк" });
            return;
        }

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            next(new Error("Переменная окружения JWT_SECRET не задана"));
            return;
        }

        res.locals.userId = userId;
        res.locals.accessToken = AuthController.signAccessToken(userId, req, res);

        next();
    } catch (error) {
        next(error);
    }
};
