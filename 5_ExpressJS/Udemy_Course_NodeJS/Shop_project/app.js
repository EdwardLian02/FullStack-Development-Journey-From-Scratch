//import section
const express = require('express')
const path = require('path')
const sequelize = require('./util/database')
const rootDir = require('./util/path')
const adminRoutes = require('./routes/admin')
const shopRoutes = require('./routes/shop')
const { getPageNotFoundPage } = require('./controllers/404_controller')
const { handleError } = require('./controllers/error_controller')

const app = express();


//Middleware section
app.use(express.json())
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')))

//setup ejs template engine
app.set('view engine', 'ejs');
app.set('views', './views');

//expose current URL path to every view 
app.use((req, res, next) => {
    res.locals.currentPath = req.path
    next()
})

app.use('/admin', adminRoutes.routes) //only routes start with "/admin"
app.use( shopRoutes) //only routes start with "/shop"

app.use(getPageNotFoundPage)
app.use(handleError) // must be registered last, after every route and the 404 handler

//Sync database model first, only then accept requests
sequelize.sync()
    .then(() => {
        // Express 5 passes listen errors (e.g. EADDRINUSE) to this callback instead of throwing
        app.listen(3000, (err) => {
            if (err) {
                console.error('Could not start the server:', err.message)
                process.exit(1)
            }
            console.log("Server is hosting at http://localhost:3000")
        })
    })
    .catch((err) => {
        console.error('Could not connect/sync the database, server not started:', err.message)
        process.exit(1)
    })








