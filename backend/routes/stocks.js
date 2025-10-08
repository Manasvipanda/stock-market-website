const express = require('express');
const router = express.Router();
const StockController = require('../controllers/StockController');

// Routes
router.get('/trending', StockController.getTrendingStocks);
router.get('/quote/:symbol', StockController.getStockQuote);
router.get('/ohlc/:symbol', StockController.getOHLCData);

module.exports = router;
