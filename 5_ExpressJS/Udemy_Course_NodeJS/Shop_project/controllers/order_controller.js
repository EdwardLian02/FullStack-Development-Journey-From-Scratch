// admin/orders.ejs expects: orders = Sequelize Orders with OrderItems included (order.OrderItems)

const Cart = require('../models/cart_model')
const Order = require('../models/order_model')
const OrderItem = require('../models/order_item_model')
const sequelize = require('../util/database')

const PAYMENT_METHODS = ['cash-on-delivery', 'bank-transfer']

const getOrdersPage = async (req, res, next) => {
    try {
        const orders = await req.user.getOrders({
            include: [OrderItem],              // adds order.OrderItems to each order
            order: [['createdAt', 'DESC']],    // newest first
        })

        console.log("orders", orders)

        res.render('admin/orders', { pageTitle: 'Orders', orders })
    } catch (error) {
        next(error)
    }
}



const createOrder = async (req, res, next) => {
    try {
        const { email, fullName, address, city, postalCode, country, paymentMethod } = req.body
        const text = (v) => String(v || '').trim()

        const fields = { email, fullName, address, city, postalCode, country }
        const missing = Object.values(fields).some((v) => !text(v))
        if (missing || !PAYMENT_METHODS.includes(paymentMethod)) {
            return res.redirect('/checkout')
        }

        const cart = await req.user.getCart()
        const products = cart ? await cart.getProducts() : []
        if (products.length === 0) {
            return res.redirect('/cart')
        }

        const total = products
            .reduce((sum, p) => sum + Number(p.price) * p.CartItem.qty, 0)
            .toFixed(2)

        // all-or-nothing: either the order, its items and the cart clear all happen, or none do
        const order = await sequelize.transaction(async (t) => {
            const order = await req.user.createOrder({
                customerName: text(fullName),
                customerEmail: text(email),
                shippingAddress: text(address),
                shippingCity: text(city),
                shippingPostalCode: text(postalCode),
                shippingCountry: text(country),
                paymentMethod,
                total,
            }, { transaction: t })

            await Promise.all(products.map((p) =>
                order.createOrderItem({
                    productId: p.id,
                    title: p.title,
                    price: p.price,
                    qty: p.CartItem.qty,
                }, { transaction: t })
            ))

            await cart.setProducts(null, { transaction: t })   // empty the cart
            return order
        })

        res.redirect(`/order-confirmation/${order.id}`)
    } catch (error) {
        next(error)
    }
}

const getOrderConfirmationPage = async (req, res, next) => {
    try {
        // look the order up through the user, so nobody can open someone else's order by guessing an id
        const [order] = await req.user.getOrders({
            where: { id: req.params.orderId },
        })
        if (!order) return next() // falls through to the 404 page

        res.render('shop/order-confirmation', { pageTitle: 'Order placed', order })
    } catch (error) {
        next(error)
    }
}

const updateOrderStatus = async (req, res, next) => {
    try {
        const { orderId, status } = req.body

        // reject anything that isn't one of the ENUM values in order_model.js
        if (!Order.STATUSES.includes(status)) return res.redirect('/admin/orders')

        // getOrders returns an array, so take the first match
        const [order] = await req.user.getOrders({ where: { id: orderId } })
        if (!order) return res.redirect('/admin/orders')

        await order.update({ status })
        return res.redirect('/admin/orders')
    } catch (error) {
        next(error)
    }
}

exports.getOrdersPage = getOrdersPage;
exports.createOrder = createOrder;
exports.getOrderConfirmationPage = getOrderConfirmationPage;
exports.updateOrderStatus = updateOrderStatus;
