import type { NextFunction, Request, Response } from "express";
import { ForeignKeyConstraintError, UniqueConstraintError } from "sequelize";
import { z } from "zod";
import type { Categories } from "../db/models/categories.model.js";
import type { OrderItems } from "../db/models/order_items.model.js";
import type { Products } from "../db/models/products.model.js";

const nameSchema = z.string().trim().min(1).max(255);
const categorySchema = z.object({
    name: nameSchema,
});

const productSchema = z.object({
    product_name: nameSchema,
    product_image: nameSchema,
    product_description: nameSchema,
    category_id: z.number().int().positive(),
    price: z.number().finite().nonnegative(),
});

function readId(value: unknown): number | undefined {
    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
        return undefined;
    }

    const id = Number(value);
    return Number.isSafeInteger(id) ? id : undefined;
}

function handleDatabaseError(res: Response, next: NextFunction, error: unknown): void {
    if (error instanceof UniqueConstraintError) {
        res.status(409).json({ message: "Такая запись уже существует" });
        return;
    }

    if (error instanceof ForeignKeyConstraintError) {
        res.status(409).json({ message: "Операция конфликтует со связанными записями" });
        return;
    }

    next(error);
}

export class AdminController {
    constructor(
        private readonly productsModel: typeof Products,
        private readonly categoriesModel: typeof Categories,
        private readonly orderItemsModel: typeof OrderItems,
    ) {}

    async getProducts(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            res.json(await this.productsModel.findAll());
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }

    async getProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id);
        if (id === undefined) {
            res.status(400).json({ message: "Некорректный ID товара" });
            return;
        }

        try {
            const product = await this.productsModel.findByPk(id);
            if (!product) {
                res.status(404).json({ message: "Товар не найден" });
                return;
            }

            res.json(product);
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }

    async createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
        const productData = productSchema.safeParse(req.body);
        if (!productData.success) {
            res.status(400).json({ message: "Некорректные данные товара" });
            return;
        }

        try {
            const category = await this.categoriesModel.findByPk(productData.data.category_id);
            if (!category) {
                res.status(400).json({ message: "Категория не найдена" });
                return;
            }

            const product = await this.productsModel.create(productData.data);
            res.status(201).json(product);
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }

    async updateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id);
        const productData = productSchema.safeParse(req.body);
        if (id === undefined || !productData.success) {
            res.status(400).json({ message: "Некорректный ID или данные товара" });
            return;
        }

        try {
            const product = await this.productsModel.findByPk(id);
            if (!product) {
                res.status(404).json({ message: "Товар не найден" });
                return;
            }

            const category = await this.categoriesModel.findByPk(productData.data.category_id);
            if (!category) {
                res.status(400).json({ message: "Категория не найдена" });
                return;
            }

            await product.update(productData.data, { returning: true });
            res.json(product);
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }

    async deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id);
        if (id === undefined) {
            res.status(400).json({ message: "Некорректный ID товара" });
            return;
        }

        try {
            const orderItem = await this.orderItemsModel.findOne({
                where: { product_id: id },
                attributes: ["product_id"],
            });
            if (orderItem) {
                res.status(409).json({ message: "Товар используется в заказах" });
                return;
            }

            const deleted = await this.productsModel.destroy({ where: { product_id: id } });
            if (deleted === 0) {
                res.status(404).json({ message: "Товар не найден" });
                return;
            }

            res.status(204).end();
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }

    async getCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            res.json(await this.categoriesModel.findAll());
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }

    async getCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id);
        if (id === undefined) {
            res.status(400).json({ message: "Некорректный ID категории" });
            return;
        }

        try {
            const category = await this.categoriesModel.findByPk(id);
            if (!category) {
                res.status(404).json({ message: "Категория не найдена" });
                return;
            }

            res.json(category);
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }

    async createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        const categoryData = categorySchema.safeParse(req.body);
        if (!categoryData.success) {
            res.status(400).json({ message: "Укажите название категории" });
            return;
        }

        try {
            const category = await this.categoriesModel.create(categoryData.data);
            res.status(201).json(category);
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }

    async updateCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id);
        const categoryData = categorySchema.safeParse(req.body);
        if (id === undefined || !categoryData.success) {
            res.status(400).json({ message: "Некорректный ID или название категории" });
            return;
        }

        try {
            const category = await this.categoriesModel.findByPk(id);
            if (!category) {
                res.status(404).json({ message: "Категория не найдена" });
                return;
            }

            await category.update(categoryData.data);
            res.json(category);
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }

    async deleteCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        const id = readId(req.params.id);
        if (id === undefined) {
            res.status(400).json({ message: "Некорректный ID категории" });
            return;
        }

        try {
            const product = await this.productsModel.findOne({
                where: { category_id: id },
                attributes: ["product_id"],
            });
            if (product) {
                res.status(409).json({ message: "В категории есть товары" });
                return;
            }

            const deleted = await this.categoriesModel.destroy({ where: { id } });
            if (deleted === 0) {
                res.status(404).json({ message: "Категория не найдена" });
                return;
            }

            res.status(204).end();
        } catch (error) {
            handleDatabaseError(res, next, error);
        }
    }
}
