const express = require('express');
const router = express.Router();
const PortfolioController = require('../controllers/PortfolioController');
const marketHours = require('../utils/marketHours');

// Get market status
router.get('/market-status', (req, res) => {
  try {
    const status = marketHours.getMarketStatus();
    res.json(status);
  } catch (error) {
    console.error('Error getting market status:', error);
    res.status(500).json({ error: 'Failed to get market status' });
  }
});

// Get user's portfolio
router.get('/user/:userId', PortfolioController.getUserPortfolio);

// Add stock to portfolio
router.post('/add', PortfolioController.addStockToPortfolio);

// Update portfolio stock
router.put('/update/:stockId', PortfolioController.updatePortfolioStock);

// Remove stock from portfolio
router.delete('/remove', PortfolioController.removeStockFromPortfolio);

// Buy stock
router.post('/buy', PortfolioController.buyStock);

// Sell stock
router.post('/sell', PortfolioController.sellStock);

module.exports = router;
