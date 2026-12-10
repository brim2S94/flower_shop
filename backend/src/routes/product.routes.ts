import { Products } from "../db/models/products.model.js";
import { ProductsController } from "../controllers/products.controller.js";
import express, { type Router } from "express";

const productsController = new ProductsController(Products);
export const productsRouter: Router = express.Router();

productsRouter.get("/", productsController.getProducts.bind(productsController));
