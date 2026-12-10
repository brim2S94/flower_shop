import type { ErrorRequestHandler } from "express";

export const serverErrorMiddleware: ErrorRequestHandler = (error: unknown, _req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    if (typeof error === "object" && error !== null) {
        const status = "status" in error ? error.status : "statusCode" in error ? error.statusCode : undefined;
        if (typeof status === "number" && status >= 400 && status < 500) {
            next(error);
            return;
        }
    }

    console.error(error);
    res.status(500).json({ message: "Ошибка сервера" });
};
