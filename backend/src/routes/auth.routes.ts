import { AuthController } from '../controllers/auth.controller.js'
import { User } from '../db/models/users.model.js'
import { refreshTokenMiddleware } from '../middlewares/auth.middleware.js'
import express, { type Router } from 'express'

export const authRouter: Router = express.Router()
const authController = new AuthController(User)

authRouter.post('/register', authController.registerUser.bind(authController))
authRouter.post('/login', authController.logInUser.bind(authController))
authRouter.delete('/logout', authController.logOutUser.bind(authController))
authRouter.post('/refresh', refreshTokenMiddleware, (_req, res) => {
    res.json({ accessToken: res.locals.accessToken, userId: res.locals.userId, role: res.locals.role })
})
