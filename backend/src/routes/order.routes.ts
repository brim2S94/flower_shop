import { Orders } from '../db/models/orders.model.js'
import { OrderItems } from '../db/models/order_items.model.js'
import { Products } from '../db/models/products.model.js'
import { OrdersController } from '../controllers/orders.controller.js'
import { verifyAccessToken } from '../middlewares/auth.middleware.js'
import express, { type Router } from 'express'

const ordersController = new OrdersController(Orders, OrderItems, Products)
export const ordersRouter: Router = express.Router()

ordersRouter.get('/', verifyAccessToken, ordersController.getOrders.bind(ordersController))
ordersRouter.get('/cart', verifyAccessToken, ordersController.getCart.bind(ordersController))
ordersRouter.put('/cart', verifyAccessToken, ordersController.saveCart.bind(ordersController))
ordersRouter.post('/', verifyAccessToken, ordersController.createOrder.bind(ordersController))
ordersRouter.delete('/:id', verifyAccessToken, ordersController.deleteOrder.bind(ordersController))
