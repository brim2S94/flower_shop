import { Products } from '../db/models/products.model.js'
import { Categories } from '../db/models/categories.model.js'
import { ProductsController } from '../controllers/products.controller.js'
import express, { type Router } from 'express'

const productsController = new ProductsController(Products, Categories)
export const productsRouter: Router = express.Router()

productsRouter.get('/', productsController.getProducts.bind(productsController))
productsRouter.get('/categories', productsController.getCategories.bind(productsController))
productsRouter.get('/:id', productsController.getProduct.bind(productsController))
