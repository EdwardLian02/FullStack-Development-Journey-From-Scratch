const Product = require('../models/product_model');

// Error handling approach (Express 5):
//  - async handlers that reject are forwarded to next(err) automatically, so no try/catch is needed
//    unless we want to handle a *specific* error ourselves.
//  - "not found" is not an error: call next() with no args to fall through to the 404 middleware.
//  - everything else bubbles up to the error middleware in app.js.

const getIndexPage = (req, res) => {
    res.render('shop/index');
}

const getAddProductPage = (req, res) => {
    res.render('admin/add-product', { pageTitle: 'Add Product' })
}

const addProduct = async (req, res) => {
    const { title, description, price, imageUrl } = req.body;

    // Sequelize ValidationError (allowNull, bad price...) is turned into a 400 by the error middleware
    await Product.create({ title, description, price, imageUrl })
    res.redirect('/admin/products')
}

const getAllProductShopPage = async (req, res) => {
    const products = await Product.findAll({ raw: true })
    res.render('shop/product-list', { products, pageTitle: 'My Shop' })
}

const getAllProductAdminPage = async (req, res) => {
    const products = await Product.findAll({ raw: true })
    res.render('admin/products', { products, pageTitle: 'Admin Products Page' })
}

const getEditProductPage = async (req, res, next) => {
    const product = await Product.findByPk(req.params.productId, { raw: true })

    // unknown id > 404 instead of rendering the form with an empty product
    if (!product) return next()

    res.render('admin/edit-product', { product, pageTitle: 'Edit Product' })
}

const editProduct = async (req, res, next) => {
    // the form sends the id as a hidden field named "productId"
    const { productId, title, description, price, imageUrl } = req.body;

    // findByPk + save() runs model validation; Model.update() would too, but this also tells us if the row exists
    const product = await Product.findByPk(productId)
    if (!product) return next()

    await product.update({ title, description, price, imageUrl })
    res.redirect('/admin/products')
}

const deleteProduct = async (req, res) => {
    // destroy() resolves to the number of deleted rows; deleting something already gone is a harmless no-op
    await Product.destroy({ where: { id: req.body.productId } })
    res.redirect('/admin/products')
}

const getProductDetail = async (req, res, next) => {
    const product = await Product.findByPk(req.params.productId, { raw: true })
    if (!product) return next()

    res.render('shop/product-detail', { product, pageTitle: product.title })
}

exports.getAddProductPage = getAddProductPage;
exports.addProduct = addProduct;
exports.getAllProductShopPage = getAllProductShopPage;
exports.getIndexPage = getIndexPage;
exports.getEditProductPage = getEditProductPage;
exports.editProduct = editProduct;
exports.deleteProduct = deleteProduct;
exports.getProductDetail = getProductDetail;
exports.getAllProductAdminPage = getAllProductAdminPage;
