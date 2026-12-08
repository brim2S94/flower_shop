import { sequelize } from "../db.config.js";
import type { InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";
import { DataTypes, Model } from "sequelize";

export class OrderItems extends Model<InferAttributes<OrderItems>, InferCreationAttributes<OrderItems>> {
    declare order_id: CreationOptional<number>;
    declare product_id: CreationOptional<number>;
    declare quantity: CreationOptional<number>;
}

OrderItems.init(
    {
        order_id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        product_id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            allowNull: false,
        },
        quantity: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1,
            validate: {
                isInt: {
                    msg: "Количество товара должно быть целым числом",
                },
                min: {
                    args: [1],
                    msg: "Количество товара должно быть не меньше 1",
                },
            },
        },
    },
    {
        sequelize,
        tableName: "order_items",
        timestamps: false,
    },
);
