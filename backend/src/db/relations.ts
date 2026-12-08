import { User } from "./models/users.model.js";
import { Categories } from "./models/categories.model.js";
import { Products } from "./models/products.model.js";
import { Orders } from "./models/orders.model.js";
import { OrderItems } from "./models/order_items.model.js";

User.hasMany(Orders, { foreignKey: "user_id", as: "orders" });
Orders.belongsTo(User, { foreignKey: "user_id", as: "user" });

Categories.hasMany(Products, { foreignKey: "category_id", as: "products" });
Products.belongsTo(Categories, { foreignKey: "category_id", as: "category" });

Orders.hasMany(OrderItems, { foreignKey: "order_id", as: "items" });
OrderItems.belongsTo(Orders, { foreignKey: "order_id", as: "order" });

Products.hasMany(OrderItems, { foreignKey: "product_id", as: "orderItems" });
OrderItems.belongsTo(Products, { foreignKey: "product_id", as: "product" });
