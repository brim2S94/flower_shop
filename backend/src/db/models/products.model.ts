import { sequelize } from "../db.config.js";
import type { InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";
import { DataTypes, Model } from "sequelize";

export class Products extends Model<InferAttributes<Products>, InferCreationAttributes<Products>> {
    declare product_id: CreationOptional<number | string>;
    declare product_name: string;
    declare product_image: string;
    declare product_description: string;
    declare category_id: CreationOptional<number>;
    declare price: number;
}

Products.init(
    {
        product_id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        product_name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        product_image: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        product_description: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        category_id: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        price: {
            type: DataTypes.NUMBER,
            allowNull: false,
        },
    },
    {
        sequelize,
        tableName: "products",
        timestamps: false,
    },
);
