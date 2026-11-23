 const { Sequelize } = require('sequelize');

 const sequelize = new Sequelize('shop_db', 'root', 'sa', {
    host: 'localhost',
    dialect: 'mysql',

 })

 module.exports = sequelize;


// const mysql = require('mysql2')

// const pool =  mysql.createPool({
//     host: '127.0.0.1', 
//     user: 'root', 
//     database: 'shop_db', 
//     password: 'sa', 
// })



// module.exports = pool.promise();