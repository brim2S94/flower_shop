import { Orders } from '../db/models/orders.model.js'
import { OrderItems } from '../db/models/order_items.model.js'
import type { NextFunction, Request, Response } from 'express'
import { sequelize } from '../db/db.config.js'
import { Products } from '../db/models/products.model.js'
import { User } from '../db/models/users.model.js'
import { Op } from 'sequelize'
import { z } from 'zod'

const cartSchema = z.object({
    items: z.array(
        z.object({
            productId: z.string().regex(/^[1-9]\d*$/).refine(id => Number.isSafeInteger(Number(id))),
            quantity: z.number().int().min(1).max(2147483647),
        })
    ),
})
// Пустой список очищает корзину. Для оформления нужна хотя бы одна позиция.
const orderSchema = cartSchema.extend({ items: cartSchema.shape.items.min(1) })

export class OrdersController {
    constructor(
        private readonly ordersModel: typeof Orders,
        private readonly orderItemsModel: typeof OrderItems,
        private readonly productsModel: typeof Products
    ) {}

    async getOrders(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            // Владелец заказа определяется по проверенному JWT. Корзины в историю не входят.
            const orders = await this.ordersModel.findAll({
                where: { user_id: res.locals.userId, status: 'placed' },
                attributes: { exclude: ['user_id'] },
                order: [['createdAt', 'DESC'], ['id', 'DESC']],
                include: [
                    {
                        association: 'items',
                        include: [{ association: 'product', attributes: ['product_name', 'product_image'] }],
                    },
                ],
            })

            res.set('Cache-Control', 'no-store').json(orders)
        } catch (error) {
            next(error)
        }
    }

    async deleteOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = req.params.id
        if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
            res.status(400).json({ message: 'Некорректный ID заказа' })
            return
        }

        try {
            // Проверяем владельца и статус в самом DELETE. Позиции удалит PostgreSQL по ON DELETE CASCADE.
            const deleted = await this.ordersModel.destroy({
                where: { id: Number(id), user_id: res.locals.userId, status: 'placed' },
            })
            if (!deleted) {
                res.status(404).json({ message: 'Заказ не найден' })
                return
            }
            res.status(204).end()
        } catch (error) {
            next(error)
        }
    }

    async getCart(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const items = await this.orderItemsModel.findAll({
                attributes: ['product_id', 'quantity'],
                include: [{
                    association: 'order',
                    attributes: [],
                    required: true,
                    where: { user_id: res.locals.userId, status: 'cart' },
                }],
            })
            res.set('Cache-Control', 'no-store').json({
                items: items.map(item => ({ productId: String(item.product_id), quantity: item.quantity })),
            })
        } catch (error) {
            next(error)
        }
    }

    saveCart(req: Request, res: Response, next: NextFunction) {
        return this.saveOrder(req, res, next, 'cart')
    }

    createOrder(req: Request, res: Response, next: NextFunction) {
        return this.saveOrder(req, res, next, 'placed')
    }

    private async saveOrder(req: Request, res: Response, next: NextFunction, status: 'cart' | 'placed'): Promise<void> {
        const userId: string = res.locals.userId
        const orderData = (status === 'cart' ? cartSchema : orderSchema).safeParse(req.body ?? {})
        if (!orderData.success) {
            // Например, путь ["items", 2, "quantity"] указывает на ошибку в количестве третьего товара.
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

        // В заказе каждому товару соответствует одна строка. Две штуки передаются через quantity в одной позиции.
        const productIds = [...new Set(items.map(({ productId }) => productId))]

        if (productIds.length !== items.length) {
            res.status(400).json({ message: 'В списке есть повторяющиеся товары' })
            return
        }

        try {
            // Если вставка позиций выбросит ошибку, Sequelize откатит и создание заказа, и удаление корзины.
            const result = await sequelize.transaction(async transaction => {
                // У пользователя может ещё не быть корзины. Блокируем его строку, чтобы записи шли по очереди.
                await User.findByPk(userId, { attributes: ['id'], lock: transaction.LOCK.UPDATE, transaction })
                const cart = await this.ordersModel.findOne({
                    where: { user_id: userId, status: 'cart' },
                    transaction,
                })
                // Клиент присылает ID и количество. Цены для всех позиций читаем одним запросом.
                const products = await this.productsModel.findAll({
                    attributes: ['product_id', 'price'],
                    where: { product_id: { [Op.in]: productIds } },
                    transaction,
                })
                // Приводим ключи к строке, чтобы ID из запроса совпадали с ключами Map независимо от типа ID из БД.
                const prices = new Map(products.map(product => [String(product.product_id), Number(product.price)]))
                const missingIds = productIds.filter(id => !prices.has(id))
                // Возврат из функции транзакции завершает её успешно. Поэтому проверяем наличие товаров до удаления корзины.
                if (missingIds.length) return { missingIds }

                // PUT передаёт корзину целиком. При оформлении удаляем корзину и создаём отдельный заказ.
                if (cart) {
                    await this.orderItemsModel.destroy({ where: { order_id: cart.id }, transaction })
                    if (!items.length || status === 'placed') await cart.destroy({ transaction })
                }
                if (!items.length) return { order: null }

                const total = items.reduce((sum, item) => sum + prices.get(item.productId)! * item.quantity, 0)
                const order = cart && status === 'cart'
                    ? await cart.update({ total_price: total }, { transaction })
                    : await this.ordersModel.create({ user_id: userId, status, total_price: total }, { transaction })

                const orderItems = items.map(({ productId, quantity }) => ({
                    order_id: order.id,
                    product_id: productId,
                    quantity,
                }))

                await this.orderItemsModel.bulkCreate(orderItems, {
                    transaction,
                    validate: true,
                })

                return { order }
            })

            if (result.missingIds) {
                res.status(400).json({ message: 'Некоторые товары не найдены', missingIds: result.missingIds })
            } else if (status === 'cart' || !result.order) {
                res.status(204).end()
            } else {
                res.status(201).json({ orderId: result.order.id, totalPrice: result.order.total_price })
            }
        } catch (error) {
            next(error)
        }
    }
}
