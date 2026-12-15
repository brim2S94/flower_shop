import type { NextFunction, Request, Response } from 'express'
import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ForeignKeyConstraintError, UniqueConstraintError } from 'sequelize'
import sharp from 'sharp'
import { z } from 'zod'
import type { Categories } from '../db/models/categories.model.js'
import type { OrderItems } from '../db/models/order_items.model.js'
import type { Products } from '../db/models/products.model.js'
import type { Orders } from '../db/models/orders.model.js'

const nameSchema = z.string().trim().min(1).max(255)
const categorySchema = z.object({
    category_name: nameSchema,
})

const productSchema = z.object({
    product_name: nameSchema,
    product_image: nameSchema.optional(),
    product_description: nameSchema,
    category_id: z.number().int().positive(),
    price: z.number().finite().nonnegative(),
})

// В multipart числовые поля приходят строками. После преобразования применяем те же проверки, что для JSON.
const formSchema = productSchema.extend({
    category_id: z
        .string()
        .regex(/^[1-9]\d*$/)
        .transform(Number)
        .pipe(productSchema.shape.category_id),
    price: z
        .string()
        .regex(/^\d+(\.\d+)?$/)
        .transform(Number)
        .pipe(productSchema.shape.price),
})

export const productImageDirectory = fileURLToPath(new URL('../../uploads/products/', import.meta.url))

async function prepareImage(file: Express.Multer.File) {
    const image = sharp(file.buffer, { limitInputPixels: 25_000_000 })
    const { format } = await image.metadata()
    if (!['jpeg', 'png', 'webp'].includes(format) || file.mimetype !== `image/${format}`) {
        return null
    }

    return image
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer()
}

function readId(value: unknown): number | undefined {
    if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
        return undefined
    }

    const id = Number(value)
    return Number.isSafeInteger(id) ? id : undefined
}

function handleDatabaseError(res: Response, next: NextFunction, error: unknown): void {
    if (error instanceof UniqueConstraintError) {
        res.status(409).json({ message: 'Такая запись уже существует' })
        return
    }

    if (error instanceof ForeignKeyConstraintError) {
        res.status(409).json({ message: 'Операция конфликтует со связанными записями' })
        return
    }

    next(error)
}

export class AdminController {
    constructor(
        private readonly productsModel: typeof Products,
        private readonly categoriesModel: typeof Categories,
        private readonly orderItemsModel: typeof OrderItems,
        private readonly ordersModel: typeof Orders
    ) {}

    async getProducts(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            res.json(await this.productsModel.findAll())
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async getProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id)
        if (id === undefined) {
            res.status(400).json({ message: 'Некорректный ID товара' })
            return
        }

        try {
            const product = await this.productsModel.findByPk(id)
            if (!product) {
                res.status(404).json({ message: 'Товар не найден' })
                return
            }

            res.json(product)
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async saveProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
        const creating = req.method === 'POST'
        const id = readId(req.params.id)
        const schema = req.is('multipart/form-data') ? formSchema : productSchema
        const productData = schema.safeParse(req.body)
        if ((!creating && id === undefined) || !productData.success) {
            res.status(400).json({ message: 'Некорректный ID или данные товара' })
            return
        }

        try {
            const product = creating ? null : await this.productsModel.findByPk(id)
            if (!creating && !product) {
                res.status(404).json({ message: 'Товар не найден' })
                return
            }

            const category = await this.categoriesModel.findByPk(productData.data.category_id)
            if (!category) {
                res.status(400).json({ message: 'Категория не найдена' })
                return
            }

            let imagePath: string | undefined
            if (req.file) {
                const image = await prepareImage(req.file).catch(() => null)
                if (!image) {
                    res.status(400).json({ message: 'Выберите исправный JPG, PNG или WebP до 25 мегапикселей.' })
                    return
                }

                // На диске нужен абсолютный путь, а в БД сохраняем публичный путь относительно API.
                const filename = `${randomUUID()}.webp`
                imagePath = join(productImageDirectory, filename)
                await mkdir(productImageDirectory, { recursive: true })
                await writeFile(imagePath, image, { flag: 'wx' })
                productData.data.product_image = `/uploads/products/${filename}`
            }

            let savedProduct: Products
            try {
                const { product_image, ...fields } = productData.data
                if (product) {
                    savedProduct = await product.update(product_image ? { ...fields, product_image } : fields, {
                        returning: true,
                    })
                } else if (product_image) {
                    savedProduct = await this.productsModel.create({ ...fields, product_image })
                } else {
                    res.status(400).json({ message: 'Выберите фото товара.' })
                    return
                }
            } catch (error) {
                // PostgreSQL не откатывает запись на диск. При ошибке убираем только новый файл.
                if (imagePath) await unlink(imagePath)
                throw error
            }
            res.status(creating ? 201 : 200).json(savedProduct)
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id)
        if (id === undefined) {
            res.status(400).json({ message: 'Некорректный ID товара' })
            return
        }

        try {
            const orderItem = await this.orderItemsModel.findOne({
                where: { product_id: id },
                attributes: ['product_id'],
            })
            if (orderItem) {
                res.status(409).json({ message: 'Товар используется в заказах' })
                return
            }

            const deleted = await this.productsModel.destroy({ where: { product_id: id } })
            if (deleted === 0) {
                res.status(404).json({ message: 'Товар не найден' })
                return
            }

            res.status(204).end()
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async getCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            res.json(await this.categoriesModel.findAll())
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async getCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id)
        if (id === undefined) {
            res.status(400).json({ message: 'Некорректный ID категории' })
            return
        }

        try {
            const category = await this.categoriesModel.findByPk(id)
            if (!category) {
                res.status(404).json({ message: 'Категория не найдена' })
                return
            }

            res.json(category)
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        const categoryData = categorySchema.safeParse(req.body)
        if (!categoryData.success) {
            res.status(400).json({ message: 'Укажите название категории' })
            return
        }

        try {
            const category = await this.categoriesModel.create(categoryData.data)
            res.status(201).json(category)
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async updateCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id)
        const categoryData = categorySchema.safeParse(req.body)
        if (id === undefined || !categoryData.success) {
            res.status(400).json({ message: 'Некорректный ID или название категории' })
            return
        }

        try {
            const category = await this.categoriesModel.findByPk(id)
            if (!category) {
                res.status(404).json({ message: 'Категория не найдена' })
                return
            }

            await category.update(categoryData.data)
            res.json(category)
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async deleteCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id)
        if (id === undefined) {
            res.status(400).json({ message: 'Некорректный ID категории' })
            return
        }

        try {
            const product = await this.productsModel.findOne({
                where: { category_id: id },
                attributes: ['product_id'],
            })
            if (product) {
                res.status(409).json({ message: 'В категории есть товары' })
                return
            }

            const deleted = await this.categoriesModel.destroy({ where: { id } })
            if (deleted === 0) {
                res.status(404).json({ message: 'Категория не найдена' })
                return
            }

            res.status(204).end()
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async getOrders(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const orders = await this.ordersModel.findAll({
                where: { status: 'placed' },
                order: [
                    ['createdAt', 'DESC'],
                    ['id', 'DESC'],
                ],
                // По связям Sequelize получаем покупателя и позиции с товарами. Фронту не нужны отдельные запросы по каждому ID.
                include: [
                    {
                        association: 'user',
                        attributes: ['username'],
                    },
                    {
                        association: 'items',
                        include: [
                            {
                                association: 'product',
                                attributes: ['product_name', 'product_image'],
                            },
                        ],
                    },
                ],
            })

            res.json(orders)
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async deleteOrder(_req: Request, res: Response, next: NextFunction): Promise<void> {
        const { id } = _req.params
        if (!id || isNaN(Number(id))) {
            res.status(400).json({ message: 'Некорректный ID заказа' })
            return
        }
        try {
            const deleted = await this.ordersModel.destroy({ where: { id: Number(id) } })
            if (deleted === 0) {
                res.status(404).json({ message: 'Заказ не найден' })
                return
            }
            res.status(204).end()
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }

    async deleteOrderItem(req: Request, res: Response, next: NextFunction): Promise<void> {
        const { id, productId } = req.params
        console.log('Deleting order item with order_id:', id, 'and product_id:', productId)
        if (!id || isNaN(Number(id)) || !productId || isNaN(Number(productId))) {
            res.status(400).json({ message: 'Некорректные ID заказа или продукта' })
            return
        }
        try {
            const deleted = await this.orderItemsModel.destroy({
                where: { order_id: Number(id), product_id: Number(productId) },
            })
            if (deleted === 0) {
                res.status(404).json({ message: 'Позиция заказа не найдена' })
                return
            }
            res.status(204).end()
        } catch (error) {
            handleDatabaseError(res, next, error)
        }
    }
}
