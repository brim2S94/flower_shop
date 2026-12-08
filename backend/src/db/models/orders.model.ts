import { sequelize } from "../db.config.js";
import type { InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";
import { DataTypes, Model } from "sequelize";

export class Orders extends Model<InferAttributes<Orders>, InferCreationAttributes<Orders>> {
    declare id: CreationOptional<number>;
    declare user_id: CreationOptional<number>;
    declare status: string;
}

Orders.init(
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        user_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM("cart", "placed"),
            allowNull: false,
        },
    },
    {
        sequelize,
        tableName: "orders",
        timestamps: false,
    },
);
