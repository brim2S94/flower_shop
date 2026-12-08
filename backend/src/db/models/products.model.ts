import { sequelize } from "../db.config.js";
import type { InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";
import { DataTypes, Model } from "sequelize";

export class Products extends Model<InferAttributes<Products>, InferCreationAttributes<Products>> {
    declare id: CreationOptional<number>;
    declare name: string;
    declare image: string;
    declare description: string;
    declare categoty_id: CreationOptional<number>;
    declare price: number;
}

Products.init(
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        image: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        description: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        categoty_id: {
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
