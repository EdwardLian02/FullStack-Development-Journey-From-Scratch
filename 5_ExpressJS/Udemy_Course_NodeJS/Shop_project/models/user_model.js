const { DataTypes, Sequelize } = require('sequelize');
// const bcrypt = require('bcrypt');
const sequelize = require('../util/database');

const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER, 
        autoIncrement: true,
        allowNull: false, 
        primaryKey: true,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: false,
        
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            len: [8, 100] // Enforces minimum length before hashing
        }
    }
}, 
// {
//     hooks: {
//         // Hash the password automatically when a user is created or updated
//         beforeSave: async (user) => {
//             if (user.changed('password')) {
//                 const salt = await bcrypt.genSalt(12);
//                 user.password = await bcrypt.hash(user.password, salt);
//             }
//         }
//     },
//     defaultScope: {
//         // Exclude the password hash from standard queries by default
//         attributes: { exclude: ['password'] }
//     },
   
// }
);

module.exports = User;

