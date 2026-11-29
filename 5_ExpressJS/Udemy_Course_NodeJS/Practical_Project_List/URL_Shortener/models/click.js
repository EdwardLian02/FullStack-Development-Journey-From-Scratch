const { DataTypes } = require("sequelize");
const client = require("../util/database");

module.exports = client.define('Click', {
    id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
    },

    linkId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    clickedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
    referrer: {
        type: DataTypes.STRING(255),
        allowNull: true,
    },
    userAgent: {
        type: DataTypes.STRING(512),
        allowNull: true,
    },
}, {
    timestamps: false,
    indexes: [{ fields: ['linkId', 'clickedAt'] }],
})
