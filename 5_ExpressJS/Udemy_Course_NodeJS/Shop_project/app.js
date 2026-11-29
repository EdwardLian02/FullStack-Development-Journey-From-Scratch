//import section
const express = require('express')
const path = require('path')
const sequelize = require('./util/database')
const rootDir = require('./util/path')
const adminRoutes = require('./routes/admin')
const shopRoutes = require('./routes/shop')
const { getPageNotFoundPage } = require('./controllers/404_controller')
const { handleError } = require('./controllers/error_controller')
const Product = require('./models/product_model')
const User = require('./models/user_model')
const Cart = require('./models/cart_model')
const CartItem = require('./models/cart_item_model')
const Order = require('./models/order_model')
const OrderItem = require('./models/order_item_model')


const app = express();


//Middleware section
app.use(express.json())
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')))


app.use((req,res, next)=>{
    //setting up default user _> user 1
    User.findByPk(1, {})
        .then((user) => {
            req.user = user;
            next()
        })
        .catch(err => next(err))
})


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


//Table Relationship
Product.belongsTo(User, {constraints: true, onDelete: 'CASCADE'});
User.hasMany(Product)

User.hasOne(Cart);
Cart.belongsTo(User);

Cart.belongsToMany(Product, {through: CartItem});
Product.belongsToMany(Cart, {through: CartItem});

// a user has many orders; an order has many line items (one-to-many, so hasMany, not belongsToMany)
Order.belongsTo(User);
User.hasMany(Order);

Order.hasMany(OrderItem, {onDelete: 'CASCADE'});
OrderItem.belongsTo(Order);



//Sync database model first, only then accept requests
sequelize.sync({})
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








