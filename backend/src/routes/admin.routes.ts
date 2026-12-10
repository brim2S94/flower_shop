import express, { type RequestHandler, type Router } from "express";
import { AdminController } from "../controllers/admin.controller.js";
import { Categories } from "../db/models/categories.model.js";
import { OrderItems } from "../db/models/order_items.model.js";
import { Products } from "../db/models/products.model.js";
import { verifyAccessToken } from "../middlewares/auth.middleware.js";

const adminController = new AdminController(Products, Categories, OrderItems);
export const adminRouter: Router = express.Router();

const requireAdmin: RequestHandler = (_req, res, next) => {
    if (res.locals.role !== "admin") {
        res.status(403).json({ message: "Требуется роль администратора" });
        return;
    }

    next();
};

adminRouter.use(verifyAccessToken, requireAdmin);

adminRouter.get("/products", adminController.getProducts.bind(adminController));
adminRouter.get("/products/:id", adminController.getProduct.bind(adminController));
adminRouter.post("/products", adminController.createProduct.bind(adminController));
adminRouter.put("/products/:id", adminController.updateProduct.bind(adminController));
adminRouter.delete("/products/:id", adminController.deleteProduct.bind(adminController));

adminRouter.get("/categories", adminController.getCategories.bind(adminController));
adminRouter.get("/categories/:id", adminController.getCategory.bind(adminController));
adminRouter.post("/categories", adminController.createCategory.bind(adminController));
adminRouter.put("/categories/:id", adminController.updateCategory.bind(adminController));
adminRouter.delete("/categories/:id", adminController.deleteCategory.bind(adminController));
