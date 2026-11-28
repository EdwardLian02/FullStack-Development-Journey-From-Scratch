const express = require('express');
const getIndexPage = require('../controllers/home_controller');

const router = express.Router();

router.get('/', getIndexPage)

module.exports = router;