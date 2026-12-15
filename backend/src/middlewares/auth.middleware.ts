import { createHash } from 'node:crypto'
import type { RequestHandler } from 'express'
import { redis } from '../db/redis.config.js'
import { AuthController } from '../controllers/auth.controller.js'
import jwt from 'jsonwebtoken'
import { User, isUserRole } from '../db/models/users.model.js'

const refreshCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
}

export const refreshTokenMiddleware: RequestHandler = async (req, res, next) => {
    const refreshToken = req.cookies?.refresh_token

    if (typeof refreshToken !== 'string' || refreshToken.length === 0) {
        res.status(401).json({ message: 'Токен обновления отсутствует' })
        return
    }

    try {
        // По значению cookie вычисляем тот же хеш, что и при входе. Сессию подтверждает существующая запись в Redis.
        const refreshHash = createHash('sha256').update(refreshToken).digest('hex')
        const userId = await redis.get(`auth:refresh:${refreshHash}`)

        if (!userId) {
            res.clearCookie('refresh_token', refreshCookieOptions)
            res.status(401).json({ message: 'Токен обновления недействителен или истёк' })
            return
        }

        // При обновлении берём актуальную роль из БД, поскольку она могла измениться после входа.
        const user = await User.findByPk(userId, { attributes: ['id', 'role'] })
        if (!user || !isUserRole(user.role)) {
            await redis.del(`auth:refresh:${refreshHash}`)
            res.clearCookie('refresh_token', refreshCookieOptions)
            res.status(401).json({ message: 'Сессия пользователя недействительна' })
            return
        }

        // res.locals доступен только обработчикам этого запроса. Ответ клиенту формирует маршрут /refresh.
        res.locals.userId = userId
        res.locals.role = user.role
        res.locals.accessToken = await AuthController.signAccessToken(res, userId, user.role)

        next()
    } catch (error) {
        next(error)
    }
}

export const verifyAccessToken: RequestHandler = (req, res, next) => {
    const token = req.get('Authorization')?.match(/^Bearer[ \t]+(\S+)$/i)?.[1]

    if (!token) {
        res.status(401).json({ message: 'Передайте access-токен' })
        return
    }

    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
        next(new Error('Переменная окружения JWT_SECRET не задана'))
        return
    }

    try {
        // Проверяем подпись и срок действия JWT до того, как использовать sub и role в обработчиках.
        const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] })

        if (typeof payload === 'string' || typeof payload.sub !== 'string' || !payload.sub) {
            res.status(401).json({ message: 'В токене нет ID пользователя' })
            return
        }

        const role: unknown = payload.role
        if (!isUserRole(role)) {
            res.status(401).json({ message: 'В токене нет допустимой роли пользователя' })
            return
        }

        res.locals.userId = payload.sub
        res.locals.role = role
        next()
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            res.status(401).json({ message: 'Токен недействителен или истёк' })
            return
        }
        next(error)
    }
}
