const { DataTypes } = require('sequelize')
const sequelize = require('../util/database')

// One line of an order. title/price are a SNAPSHOT taken when the order is placed,
// so later product edits or deletes never change an existing order.
const OrderItem = sequelize.define('OrderItem', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true,
    },
    // plain column on purpose (not a foreign key): the order survives if the product is deleted.
    // UUID because Product.id is a UUID.
    productId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    title: { type: DataTypes.STRING, allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    qty: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
        validate: { min: 1 },
    },
})

module.exports = OrderItem
