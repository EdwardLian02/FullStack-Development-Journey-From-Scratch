const { DataTypes } = require('sequelize')
const sequelize = require('../util/database')

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
const PAYMENT_METHODS = ['cash-on-delivery', 'bank-transfer']

// Order header. The line items live in OrderItem (see order_item_model.js).
// createdAt (added by Sequelize) is the order date.
const Order = sequelize.define('Order', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true,
    },
    status: {
        type: DataTypes.ENUM(...STATUSES),
        allowNull: false,
        defaultValue: 'pending',
    },
    paymentMethod: {
        type: DataTypes.ENUM(...PAYMENT_METHODS),
        allowNull: false,
    },

    // customer
    customerName: { type: DataTypes.STRING, allowNull: false },
    customerEmail: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: { isEmail: true },
    },

    // shipping address
    shippingAddress: { type: DataTypes.STRING, allowNull: false },
    shippingCity: { type: DataTypes.STRING, allowNull: false },
    shippingPostalCode: { type: DataTypes.STRING, allowNull: false },
    shippingCountry: { type: DataTypes.STRING, allowNull: false },

    // stored at purchase time so it never changes when products are edited
    total: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
    },
})

Order.STATUSES = STATUSES
Order.PAYMENT_METHODS = PAYMENT_METHODS

module.exports = Order
