// Views expect: cart = { items: [ { product: {id, title, price, imageUrl}, qty } ] }

const Cart = require('../models/cart_model');
const Product = require('../models/product_model');

const getCartPage = async (req, res, next) => {
    try {
        const cart = await req.user.getCart();

        // A user may not have a cart yet -> show the empty state
        const products = cart ? await cart.getProducts() : [];

        // Each product carries its join row as product.CartItem (see cart_item_model.js)
        const items = products.map((product) => ({
            product,
            qty: product.CartItem.qty,
        }));

        res.render('shop/cart', { pageTitle: 'Your Cart', cart: { items } });
    } catch (error) {
        next(error);
    }
}

const addToCart = async (req, res, next) => {
    const { productId, qty } = req.body;
    // await Cart.addProduct(productId, qty);
    // res.redirect('/cart')

    //fetch user's cart
    try {
        const cart = await req.user.getCart();
        

        if (!cart) {
            cart = await req.user.createCart({})
        }

        const products = await cart.getProducts({
            where: { id: productId }
        })

        let product;
        if (products.length > 0) {
            // Product already exists in cart
            product = products[0];

            const newQuantity = product.CartItem.qty + 1;

            await product.CartItem.update({
                qty: newQuantity
            });

        } else {
            // Product doesn't exist in cart
            const product = await Product.findByPk(productId);

            await cart.addProduct(product, {
                through: { quantity: qty }
            });
        }

        res.redirect('/cart');

    } catch (error) {
        next(error)
    }


}


const deleteCartItem = async (req, res) => {
    console.log('req body', req.body.productId)
  try {
    
    const cart =  await req.user.getCart();
    if(!cart) return res.redirect('/cart');

    await cart.removeProduct({where: {productId: req.body.productId}})
    res.redirect('/cart')
  } catch (error) {
    next(error)
  }
}

const getCheckoutPage = async (req, res) => {
    try {
        const cart = await req.user.getCart();

        // A user may not have a cart yet -> show the empty state
        const products = cart ? await cart.getProducts() : [];

        // Each product carries its join row as product.CartItem (see cart_item_model.js)
        const items = products.map((product) => ({
            product,
            qty: product.CartItem.qty,
        }));

        res.render('shop/checkout', { pageTitle: 'Checkout', cart: { items } })    } catch (error) {
        next(error);
    }
   
}

exports.getCartPage = getCartPage;
exports.addToCart = addToCart;
exports.deleteCartItem = deleteCartItem;
exports.getCheckoutPage = getCheckoutPage;
