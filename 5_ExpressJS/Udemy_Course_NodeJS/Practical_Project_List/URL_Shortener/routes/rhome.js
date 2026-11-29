const express = require('express');
const { getIndexPage, shortenLink, getErrorPage, getStatsPage, redirectToTarget } = require('../controllers/home_controller');

const router = express.Router();

router.get('/', getIndexPage);
router.post('/shorten', shortenLink);
router.get('/error', getErrorPage);
router.get('/stats/:code', getStatsPage);
router.get('/:code', redirectToTarget);

module.exports = router;
