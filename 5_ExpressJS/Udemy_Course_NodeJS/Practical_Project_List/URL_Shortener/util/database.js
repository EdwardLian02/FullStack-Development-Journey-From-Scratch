const { Sequelize } = require("sequelize");

const client = new Sequelize('url_shortener_db', 'root', 'sa', {
        host: 'localhost',
        dialect: 'mysql'
    }
)

module.exports = client;