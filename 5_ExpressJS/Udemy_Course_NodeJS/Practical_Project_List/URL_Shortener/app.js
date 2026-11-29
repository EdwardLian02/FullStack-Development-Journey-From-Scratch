
const express = require('express');
const path = require('path');
const homeRouter = require('./routes/rhome')
const { getPageNotFoundPage } = require('./controllers/404_controller');
const dbClient = require('./util/database');
const { Sequelize } = require('sequelize');
const { handleError } = require('./controllers/error_controller');
const Click = require('./models/click');
const Link = require('./models/link');


//Necessary setup
const app = express();

app.use(express.json())
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')))

app.set('view engine', 'ejs'); // ejs setup
app.set('views', path.join(__dirname, 'views')); // absolute, so it works from any launch directory

//Middleware
app.use(homeRouter);
app.use(getPageNotFoundPage);

app.use(handleError)

//Model Relation
// Without an explicit foreignKey Sequelize would name the column "LinkId", not "linkId".
Click.belongsTo(Link, { foreignKey: 'linkId', onDelete: 'CASCADE' });
Link.hasMany(Click, { foreignKey: 'linkId', onDelete: 'CASCADE' });

//Listening
const PORT = 3000;
dbClient.sync({}).then(
    () => {
      app.listen(3000, (err) => {
            if (err) {
                console.error('Could not start the server:', err.message)
                process.exit(1)
            }
            console.log("Server is hosting at http://localhost:3000")
        })
    }
).catch((err)=>{
            console.error('Could not connect/sync the database, server not started:', err.message)

    process.exit(1);
});


