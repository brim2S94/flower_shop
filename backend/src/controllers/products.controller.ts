import { Products } from "../db/models/products.model.js";
import type { NextFunction, Request, Response } from "express";

export class ProductsController {
    constructor(private readonly model: typeof Products) {}

    async getProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
        const { categoryId } = req.query;
        if (categoryId !== undefined && (typeof categoryId !== "string" || !/^[1-9]\d*$/.test(categoryId) || !Number.isSafeInteger(Number(categoryId)))) {
            res.status(400).json({ message: "Некорректный ID категории" });
            return;
        }
        try {
            const products = await this.model.findAll(categoryId === undefined ? {} : { where: { category_id: Number(categoryId) } });

            res.json(products);
        } catch (error) {
            next(error);
        }
    }
}
