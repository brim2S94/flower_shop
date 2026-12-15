import { sequelize } from '../db.config.js'
import type { InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize'
import { DataTypes, Model } from 'sequelize'

export class Categories extends Model<InferAttributes<Categories>, InferCreationAttributes<Categories>> {
    declare id: CreationOptional<number>
    declare category_name: string
}

Categories.init(
    {
        id: {
            field: 'category_id',
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        category_name: {
            field: 'category_name',
            type: DataTypes.STRING,
            allowNull: false,
        },
    },
    {
        sequelize,
        tableName: 'product_categories',
        timestamps: false,
    }
)
