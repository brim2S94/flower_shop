import { Products } from '../db/models/products.model.js'
import { Categories } from '../db/models/categories.model.js'
import type { NextFunction, Request, Response } from 'express'

export class ProductsController {
    constructor(
        private readonly productsModel: typeof Products,
        private readonly categoriesModel: typeof Categories
    ) {}

    async getProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
        // Без параметра возвращаем весь каталог. Переданный пустой categoryId считаем ошибкой.
        const { categoryId } = req.query
        if (
            categoryId !== undefined &&
            (typeof categoryId !== 'string' ||
                !/^[1-9]\d*$/.test(categoryId) ||
                !Number.isSafeInteger(Number(categoryId)))
        ) {
            res.status(400).json({ message: 'Некорректный ID категории' })
            return
        }
        try {
            const products = await this.productsModel.findAll(
                categoryId === undefined
                    ? {}
                    : {
                          where: { category_id: Number(categoryId) },
                      }
            )

            res.json(products)
        } catch (error) {
            next(error)
        }
    }

    async getProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
        const { id } = req.params

        if (!id || Array.isArray(id) || !/^[1-9]\d*$/.test(id)) {
            res.status(400).json({ message: 'Некорректный ID товара' })
            return
        }

        try {
            const product = await this.productsModel.findByPk(id, {
                include: [{ association: 'category', attributes: ['category_name'] }],
            })

            if (!product) {
                res.status(404).json({ message: 'Товар не найден' })
                return
            }

            res.json(product)
        } catch (error) {
            next(error)
        }
    }

    async getCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const categories = await this.categoriesModel.findAll()
            res.json(categories)
        } catch (error) {
            next(error)
        }
    }
}
