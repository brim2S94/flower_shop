import { sequelize } from "../db.config.js";
import type { InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";
import { DataTypes, Model } from "sequelize";

export class Categories extends Model<InferAttributes<Categories>, InferCreationAttributes<Categories>> {
    declare id: CreationOptional<number>;
    declare name: string;
}

Categories.init(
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
    },
    {
        sequelize,
        tableName: "categories",
        timestamps: false,
    },
);
