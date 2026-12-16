import express, { type RequestHandler, type Router } from 'express'
import multer from 'multer'
import { AdminController } from '../controllers/admin.controller.js'
import { Categories } from '../db/models/categories.model.js'
import { OrderItems } from '../db/models/order_items.model.js'
import { Products } from '../db/models/products.model.js'
import { Orders } from '../db/models/orders.model.js'
import { verifyAccessToken } from '../middlewares/auth.middleware.js'

const adminController = new AdminController(Products, Categories, OrderItems, Orders)
export const adminRouter: Router = express.Router()

const requireAdmin: RequestHandler = (_req, res, next) => {
    if (res.locals.role !== 'admin') {
        res.status(403).json({ message: 'Требуется роль администратора' })
        return
    }

    next()
}

// Проверяем роль до разбора файла, чтобы только администратор мог начать загрузку.
adminRouter.use(verifyAccessToken, requireAdmin)

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5, fieldSize: 4096 },
}).single('image')

const readProductImage: RequestHandler = (req, res, next) => {
    upload(req, res, error => {
        if (!error) return next()

        if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({ message: 'Размер изображения не должен превышать 5 МБ.' })
            return
        }
        res.status(400).json({ message: 'Не удалось прочитать файл. Выберите одно изображение.' })
    })
}

adminRouter.get('/products', adminController.getProducts.bind(adminController))
adminRouter.get('/products/:id', adminController.getProduct.bind(adminController))
adminRouter.post('/products', readProductImage, adminController.saveProduct.bind(adminController))
adminRouter.put('/products/:id', readProductImage, adminController.saveProduct.bind(adminController))
adminRouter.delete('/products/:id', adminController.deleteProduct.bind(adminController))

adminRouter.get('/categories', adminController.getCategories.bind(adminController))
adminRouter.get('/categories/:id', adminController.getCategory.bind(adminController))
adminRouter.post('/categories', adminController.createCategory.bind(adminController))
adminRouter.put('/categories/:id', adminController.updateCategory.bind(adminController))
adminRouter.delete('/categories/:id', adminController.deleteCategory.bind(adminController))

adminRouter.get('/orders', adminController.getOrders.bind(adminController))
adminRouter.delete('/orders/:id', adminController.deleteOrder.bind(adminController))

adminRouter.delete('/order-items/:id', adminController.deleteOrderItem.bind(adminController))
