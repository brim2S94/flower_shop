import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { User, type UserRole } from '../db/models/users.model.js'
import type { NextFunction, Request, Response } from 'express'
import { hash, verify } from 'argon2'
import { UniqueConstraintError } from 'sequelize'
import { createHash, randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { redis } from '../db/redis.config.js'
import { stringNormalizer } from '../utils/stringNormalizer.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

function isValidEmail(email: string): boolean {
    const pattern = /^(?!\.)(?!.*\.\.)[a-z0-9_%+.'-]+(?<!\.)@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i
    return email.length <= 254 && pattern.test(email)
}

interface RefreshTokenOptions {
    token: string
    ttlSeconds: number
}

export class AuthController {
    constructor(private readonly model: typeof User) {}

    async registerUser(req: Request, res: Response, next: NextFunction): Promise<void> {
        const { username, email, password } = req.body ?? {}
        if (
            typeof username !== 'string' ||
            !username.trim() ||
            typeof email !== 'string' ||
            !email.trim() ||
            typeof password !== 'string' ||
            !password.trim()
        ) {
            res.status(400).json({ message: 'Заполните имя, почту и пароль' })
            return
        }
        const address = stringNormalizer(email)
        if (!isValidEmail(address)) {
            res.status(400).json({ message: 'Укажите почту в формате name@example.ru' })
            return
        }
        try {
            const passwordHash = await hash(password)

            await this.model.create({
                username: stringNormalizer(username),
                password_hash: passwordHash,
                email: address,
                role: 'user',
            })

            res.status(201).json({ message: 'Пользователь зарегистрирован' })
        } catch (error) {
            if (error instanceof UniqueConstraintError) {
                res.status(409).json({ message: 'Такой пользователь уже существует' })
                return
            }

            next(error)
        }
    }

    async logInUser(req: Request, res: Response, next: NextFunction): Promise<void> {
        const { email, password } = req.body ?? {}
        if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password.trim()) {
            res.status(400).json({ message: 'Заполните почту и пароль' })
            return
        }
        const address = stringNormalizer(email)
        if (!isValidEmail(address)) {
            res.status(400).json({ message: 'Укажите почту в формате name@example.ru' })
            return
        }

        try {
            const user = await this.model.findOne({
                where: {
                    email: address,
                },
            })

            if (!user || !(await verify(user.password_hash, password))) {
                res.status(401).json({ message: 'Неверная почта или пароль' })
                return
            }

            const userId = String(user.id)
            const userRole = user.role

            AuthController.signAccessToken(res, userId, userRole)
            const refresh = await AuthController.createRefreshToken(userId)

            res.cookie('refresh_token', refresh.token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: refresh.ttlSeconds * 1000,
            })

            res.status(200).json({ message: 'Успешный вход', userId, role: userRole })
        } catch (error) {
            next(error)
        }
    }

    async logOutUser(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const refreshToken = req.cookies?.refresh_token

            if (typeof refreshToken !== 'string' || refreshToken.length === 0) {
                res.status(400).json({ message: 'Токен обновления отсутствует' })
                return
            }

            const refreshHash = createHash('sha256').update(refreshToken).digest('hex')
            await redis.del(`auth:refresh:${refreshHash}`)

            res.clearCookie('refresh_token', {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
            })

            res.status(200).json({ message: 'Пользователь успешно вышел' })
        } catch (error) {
            next(error)
        }
    }

    static async createRefreshToken(userId: string): Promise<RefreshTokenOptions> {
        // Исходный токен уходит в HttpOnly-cookie. В Redis по его хешу находим владельца сессии.
        const refreshToken = randomBytes(32).toString('base64url')
        const refreshHash = createHash('sha256').update(refreshToken).digest('hex')
        const refreshTtlSeconds = 7 * 24 * 60 * 60

        await redis.set(`auth:refresh:${refreshHash}`, userId, {
            EX: refreshTtlSeconds,
        })

        return { token: refreshToken, ttlSeconds: refreshTtlSeconds }
    }

    static signAccessToken(res: Response, userId: string, role: UserRole): string {
        const jwtSecret = process.env.JWT_SECRET

        if (!jwtSecret) {
            throw new Error('Переменная окружения JWT_SECRET не задана')
        }

        const payload = {
            sub: userId,
            role: role,
        }

        const accessToken = jwt.sign(payload, jwtSecret, {
            algorithm: 'HS256',
            expiresIn: '15m',
        })
        res.header('Authorization', `Bearer ${accessToken}`)
        return accessToken
    }
}
