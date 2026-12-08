import { sequelize } from "../db.config.js";
import type { InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";
import { DataTypes, Model } from "sequelize";

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
    declare id: CreationOptional<number>;
    declare username: string;
    declare email: string;
    declare password_hash: string;
}

User.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: sequelize.literal("uuidv7()"),
            primaryKey: true,
            autoIncrement: true,
        },
        username: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        password_hash: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    },
    {
        sequelize,
        tableName: "users",
        timestamps: false,
    },
);
