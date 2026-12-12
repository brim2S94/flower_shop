import { Orders } from '../db/models/orders.model.js'
import { OrderItems } from '../db/models/order_items.model.js'
import type { NextFunction, Request, Response } from 'express'
import { sequelize } from '../db/db.config.js'
import { Products } from '../db/models/products.model.js'
import { Op } from 'sequelize'
import { z } from 'zod'

const orderSchema = z.object({
    items: z
        .array(
            z.object({
                productId: z.string().regex(/^[1-9]\d*$/),
                quantity: z.number().int().min(1),
            })
        )
        .min(1),
})

export class OrdersController {
    constructor(
        private readonly ordersModel: typeof Orders,
        private readonly orderItemsModel: typeof OrderItems,
        private readonly productsModel: typeof Products
    ) {}

    async createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
        const userId = res.locals.userId
        const orderData = orderSchema.safeParse(req.body ?? {})
        if (!orderData.success) {
            const field = orderData.error.issues[0]?.path[2]
            const index = orderData.error.issues[0]?.path[1]
            let message = 'Список товаров пуст'

            if (field === 'productId') {
                message = 'Некорректный ID товара'
            } else if (field === 'quantity') {
                message = 'Количество должно быть целым числом от 1'
            } else if (typeof index === 'number') {
                message = 'Некорректная позиция заказа'
            }

            res.status(400).json({ message })
            return
        }

        const { items } = orderData.data

        const productIds = [...new Set(items.map(({ productId }) => productId))]

        try {
            const products = await this.productsModel.findAll({
                attributes: ['product_id'],
                where: { product_id: { [Op.in]: productIds } },
            })

            const foundIds = new Set(products.map(product => String(product.product_id)))
            const missingIds = productIds.filter(id => !foundIds.has(id))

            if (missingIds.length > 0) {
                res.status(400).json({
                    message: 'Некоторые товары не найдены',
                    missingIds,
                })
                return
            }

            if (productIds.length !== items.length) {
                res.status(400).json({ message: 'В списке есть повторяющиеся товары' })
                return
            }

            const order = await sequelize.transaction(async transaction => {
                const order = await this.ordersModel.create({ user_id: userId, status: 'placed' }, { transaction })

                const orderItems = items.map(({ productId, quantity }) => ({
                    order_id: order.id,
                    product_id: productId,
                    quantity,
                }))

                await this.orderItemsModel.bulkCreate(orderItems, {
                    transaction,
                    validate: true,
                })

                return order
            })

            res.status(201).json({ orderId: order.id })
        } catch (error) {
            next(error)
        }
    }
}
