const { DataTypes } = require("sequelize")
const client = require("../util/database")

module.exports = client.define('Link', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    code: {
        type: DataTypes.STRING(32),
        allowNull: false,
        unique: true,
    },
    targetUrl: {
        type: DataTypes.STRING(2048),
        allowNull: false,
    },
  
    clickCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: true,
    },
   
}, {

    charset: 'utf8mb4',
    collate: 'utf8mb4_bin',
})
