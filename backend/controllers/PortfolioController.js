const Portfolio = require('../models/Portfolio');
const StockController = require('./StockController');
const User = require('../models/User');
const marketHours = require('../utils/marketHours');

class PortfolioController {
  // Buy stock
  async buyStock(req, res) {
    try {
      console.log('Buy stock request received:', req.body);
      const { userId, symbol, shares, price } = req.body;

      // Validate input
      if (!userId || !symbol || !shares) {
        console.error('Missing required fields in buy stock:', { userId, symbol, shares });
        return res.status(400).json({ error: 'Missing required fields: userId, symbol, and shares are required' });
      }

      // Validate shares
      if (shares <= 0) {
        console.error('Invalid shares amount:', shares);
        return res.status(400).json({ error: 'Shares must be a positive number' });
      }

      // Validate price if provided
      if (price !== undefined && price <= 0) {
        console.error('Invalid price:', price);
        return res.status(400).json({ error: 'Price must be a positive number' });
      }

      // NOTE: Market hours check removed for testing purposes
      // To re-enable market hours validation, uncomment the following code:
      /*
      const marketStatus = marketHours.getMarketStatus();
      console.log('Market status:', marketStatus);
      if (!marketStatus.isOpen && !marketStatus.isExtended) {
        console.log('Trading blocked due to market hours');
        return res.status(403).json({
          error: 'Trading is not available at this time',
          marketStatus: marketStatus.message,
          nextOpen: marketStatus.nextOpen
        });
      }
      */

      let user;
      // Check if userId is an email or ObjectId
      if (userId.includes('@')) {
        // userId is an email
        console.log('Looking up user by email:', userId);
        user = await User.findOne({ email: userId });
      } else {
        // userId is likely an ObjectId
        console.log('Looking up user by ObjectId:', userId);
        user = await User.findById(userId);
      }

      if (!user) {
        console.error('User not found:', userId);
        return res.status(404).json({ error: 'User not found' });
      }
      console.log('User found:', user._id);

      // Get current market price for the stock (market order)
      let currentPrice = price; // Use provided price if available, otherwise fetch current price
      if (!price) {
        try {
          const priceData = await StockController.getCurrentPrices([symbol]);
          currentPrice = priceData[symbol];
          if (!currentPrice || currentPrice <= 0) {
            console.error('Unable to fetch current stock price for buying:', symbol);
            return res.status(500).json({ error: 'Unable to fetch current stock price. Please try again later.' });
          }
          console.log(`Fetched current price for ${symbol}: $${currentPrice}`);
        } catch (error) {
          console.error('Error fetching current price:', error);
          return res.status(500).json({ error: 'Unable to fetch current stock price. Please try again later.' });
        }
      }

      // Calculate total cost and check budget
      const totalCost = currentPrice * parseFloat(shares);
      console.log(`Total cost for ${shares} shares of ${symbol}: $${totalCost}`);

      if (user.virtualBudget < totalCost) {
        console.error('Insufficient budget:', { available: user.virtualBudget, required: totalCost });
        return res.status(400).json({
          error: 'Insufficient virtual budget',
          available: user.virtualBudget,
          required: totalCost,
          shortfall: totalCost - user.virtualBudget
        });
      }

      // Get stock data to validate symbol and get proper name
      let stockName = symbol;
      try {
        const stockData = await StockController.getCurrentPrices([symbol]);
        if (stockData && stockData[symbol]) {
          // Get stock name from StockController's mock data
          stockName = StockController.getStockName ? StockController.getStockName(symbol) : symbol;
        }
      } catch (error) {
        console.warn('Could not fetch stock data, using symbol as name:', error);
      }

      // Add stock to portfolio with proper user ObjectId
      const stockData = {
        userId: user._id,
        symbol: symbol.toUpperCase(),
        name: stockName,
        shares: parseFloat(shares),
        avgPrice: parseFloat(currentPrice),
      };

      // Use the internal method to add stock
      const stock = await this.addStockToPortfolioInternal(stockData);

      // Deduct the cost from user's virtual budget
      const previousBudget = user.virtualBudget;
      user.virtualBudget -= totalCost;
      await user.save();

      // Return proper response with stock details
      // Convert Mongoose document to plain object to ensure proper JSON serialization
      const stockObj = stock.toObject ? stock.toObject() : stock;

      res.json({
        success: true,
        message: 'Stock purchased successfully at market price',
        stock: {
          symbol: stockObj.symbol,
          name: stockObj.name,
          shares: stockObj.shares,
          avgPrice: stockObj.avgPrice,
          totalValue: stockObj.shares * stockObj.avgPrice,
          executionPrice: currentPrice
        },
        budget: {
          previous: previousBudget,
          current: user.virtualBudget,
          spent: totalCost
        }
      });
    } catch (error) {
      console.error('Error buying stock:', error);
      res.status(500).json({ error: 'Failed to buy stock' });
    }
  }

  // Internal method to add stock to portfolio
  async addStockToPortfolioInternal(stockData) {
    try {
      const { userId, symbol, name, shares, avgPrice } = stockData;

      // Validate input
      if (!userId || !symbol || !name || !shares || !avgPrice) {
        throw new Error('Missing required fields for adding stock to portfolio');
      }

      // Check if stock already exists in portfolio
      let stock = await Portfolio.findOne({ userId, symbol: symbol.toUpperCase() });
      
      if (stock) {
        // Update existing stock - calculate new average price
        const totalShares = stock.shares + shares;
        const totalCost = (stock.avgPrice * stock.shares) + (avgPrice * shares);
        const newAvgPrice = totalCost / totalShares;

        stock.shares = totalShares;
        stock.avgPrice = newAvgPrice;
        await stock.save();
      } else {
        // Add new stock
        stock = new Portfolio({
          userId,
          symbol: symbol.toUpperCase(),
          name,
          shares: parseFloat(shares),
          avgPrice: parseFloat(avgPrice),
          createdAt: new Date()
        });
        await stock.save();
      }

      return stock;
    } catch (error) {
      console.error('Error in addStockToPortfolioInternal:', error);
      throw error;
    }
  }

  // Sell stock
  async sellStock(req, res) {
    try {
      console.log('Sell stock request received:', req.body);
      const { userId, symbol, shares } = req.body;

      // Validate input
      if (!userId || !symbol || !shares) {
        console.error('Missing required fields in sell stock:', { userId, symbol, shares });
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Validate shares
      if (shares <= 0) {
        console.error('Invalid shares amount:', shares);
        return res.status(400).json({ error: 'Shares must be a positive number' });
      }

      // NOTE: Market hours check removed for sell function
      // To re-enable market hours validation, uncomment the following code:
      /*
      const marketStatus = marketHours.getMarketStatus();
      console.log('Market status for sell:', marketStatus);
      if (!marketStatus.isOpen && !marketStatus.isExtended) {
        console.log('Trading blocked due to market hours for sell');
        return res.status(403).json({
          error: 'Trading is not available at this time',
          marketStatus: marketStatus.message,
          nextOpen: marketStatus.nextOpen
        });
      }
      */

      let user;
      // Check if userId is an email or ObjectId
      if (userId.includes('@')) {
        // userId is an email
        console.log('Looking up user by email for sell:', userId);
        user = await User.findOne({ email: userId });
      } else {
        // userId is likely an ObjectId
        console.log('Looking up user by ObjectId for sell:', userId);
        user = await User.findById(userId);
      }

      if (!user) {
        console.error('User not found for sell:', userId);
        return res.status(404).json({ error: 'User not found' });
      }
      console.log('User found for sell:', user._id);

      // Check if stock exists in user's portfolio
      const stock = await Portfolio.findOne({ userId: user._id, symbol: symbol.toUpperCase() });
      console.log('Stock lookup result:', stock ? 'Found' : 'Not found');
      if (!stock) {
        console.error('Stock not found in portfolio:', { userId: user._id, symbol: symbol.toUpperCase() });
        return res.status(404).json({ error: 'Stock not found in portfolio' });
      }

      console.log('Stock shares available:', stock.shares, 'Requested to sell:', shares);
      if (stock.shares < shares) {
        console.error('Not enough shares to sell:', { available: stock.shares, requested: shares });
        return res.status(400).json({ error: 'Not enough shares to sell' });
      }

      // Calculate sale details
      const salePrice = await this.getCurrentStockPrice(symbol);
      if (salePrice <= 0) {
        console.error('Unable to fetch current stock price for selling:', symbol);
        return res.status(500).json({ error: 'Unable to fetch current stock price. Please try again later.' });
      }
      const saleValue = salePrice * shares;
      const costBasis = stock.avgPrice * shares;
      const profitLoss = saleValue - costBasis;
      const profitLossPercent = (profitLoss / costBasis) * 100;

      // Update shares or remove stock if all shares are sold
      stock.shares -= shares;

      // Add proceeds to user's virtual budget
      const previousBudget = user.virtualBudget;
      user.virtualBudget += saleValue;
      await user.save();

      if (stock.shares <= 0) {
        // Remove stock from portfolio if all shares are sold
        await Portfolio.findByIdAndDelete(stock._id);
        res.json({
          message: 'All shares sold successfully',
          symbol,
          sharesSold: shares,
          saleValue,
          profitLoss,
          profitLossPercent,
          removed: true,
          budget: {
            previous: previousBudget,
            current: user.virtualBudget,
            added: saleValue
          }
        });
      } else {
        // Update remaining shares
        await stock.save();
        res.json({
          message: 'Stock sold successfully',
          symbol,
          sharesSold: shares,
          remainingShares: stock.shares,
          saleValue,
          profitLoss,
          profitLossPercent,
          removed: false,
          budget: {
            previous: previousBudget,
            current: user.virtualBudget,
            added: saleValue
          }
        });
      }
    } catch (error) {
      console.error('Error selling stock:', error);
      res.status(500).json({ error: 'Failed to sell stock' });
    }
  }

  // Helper method to get current stock price
  async getCurrentStockPrice(symbol) {
    try {
      const prices = await StockController.getCurrentPrices([symbol]);
      return prices[symbol] || 0;
    } catch (error) {
      console.error('Error getting current stock price:', error);
      return 0;
    }
  }
  constructor() {
    this.getUserPortfolio = this.getUserPortfolio.bind(this);
    this.addStockToPortfolio = this.addStockToPortfolio.bind(this);
    this.updatePortfolioStock = this.updatePortfolioStock.bind(this);
    this.removeStockFromPortfolio = this.removeStockFromPortfolio.bind(this);
    this.addStockToPortfolioInternal = this.addStockToPortfolioInternal.bind(this);
    this.buyStock = this.buyStock.bind(this);
    this.sellStock = this.sellStock.bind(this);
  }

  // Get user's portfolio with current prices
  async getUserPortfolio(req, res) {
    try {
      const userIdParam = req.params.userId;
      
      let user;
      // Check if userIdParam is an email or ObjectId
      if (userIdParam.includes('@')) {
        // userIdParam is an email
        user = await User.findOne({ email: userIdParam });
      } else {
        // userIdParam is likely an ObjectId
        user = await User.findById(userIdParam);
      }
      
      if (!user) {
        return res.json({
          stocks: [],
          summary: {
            totalPortfolioValue: 0,
            totalGainLoss: 0,
            totalGainLossPercent: 0
          }
        });
      }
      
      const userId = user._id;
      const portfolio = await Portfolio.find({ userId }).sort({ symbol: 1 });
      
      if (!portfolio || portfolio.length === 0) {
        return res.json({
          stocks: [],
          summary: {
            totalPortfolioValue: 0,
            totalGainLoss: 0,
            totalGainLossPercent: 0
          }
        });
      }

      // Get current prices for all symbols
      const symbols = portfolio.map(stock => stock.symbol);
      const currentPrices = await StockController.getCurrentPrices(symbols);

      // Calculate totals and percentages
      const portfolioWithPrices = portfolio.map(stock => {
        const currentPrice = currentPrices[stock.symbol] || stock.avgPrice;
        const totalValue = currentPrice * stock.shares;
        const gainLoss = (currentPrice - stock.avgPrice) * stock.shares;
        const gainLossPercent = ((currentPrice - stock.avgPrice) / stock.avgPrice) * 100;

        return {
          ...stock.toObject(),
          currentPrice,
          totalValue,
          gainLoss,
          gainLossPercent
        };
      });

      // Calculate portfolio totals
      const totalPortfolioValue = portfolioWithPrices.reduce((sum, stock) => sum + stock.totalValue, 0);
      const totalGainLoss = portfolioWithPrices.reduce((sum, stock) => sum + stock.gainLoss, 0);
      const totalGainLossPercent = totalPortfolioValue > 0 ? (totalGainLoss / (totalPortfolioValue - totalGainLoss)) * 100 : 0;

      res.json({
        stocks: portfolioWithPrices,
        summary: {
          totalPortfolioValue,
          totalGainLoss,
          totalGainLossPercent
        }
      });
    } catch (error) {
      console.error('Error fetching portfolio:', error);
      res.status(500).json({ error: 'Failed to fetch portfolio' });
    }
  }

  // Add stock to portfolio
  async addStockToPortfolio(req, res) {
    try {
      const { userId, symbol, name, shares, avgPrice } = req.body;

      // Validate input
      if (!userId || !symbol || !name || !shares || !avgPrice) {
        return res.status(400).json({ 
          error: 'Missing required fields',
          required: ['userId', 'symbol', 'name', 'shares', 'avgPrice']
        });
      }

      // Validate data types and values
      if (shares <= 0 || avgPrice <= 0) {
        return res.status(400).json({ 
          error: 'Shares and price must be positive numbers' 
        });
      }

      // Find user by email to get the ObjectId
      const user = await User.findOne({ email: userId });
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Check if stock already exists in portfolio
      let stock = await Portfolio.findOne({ userId: user._id, symbol: symbol.toUpperCase() });
      
      if (stock) {
        // Update existing stock - calculate new average price
        const totalShares = stock.shares + parseFloat(shares);
        const totalCost = (stock.avgPrice * stock.shares) + (parseFloat(avgPrice) * parseFloat(shares));
        const newAvgPrice = totalCost / totalShares;

        stock.shares = totalShares;
        stock.avgPrice = newAvgPrice;
        await stock.save();
        
        return res.json({
          success: true,
          stock,
          message: 'Stock updated successfully'
        });
      }

      // Add new stock
      stock = new Portfolio({
        userId: user._id,
        symbol: symbol.toUpperCase(),
        name,
        shares: parseFloat(shares),
        avgPrice: parseFloat(avgPrice),
        createdAt: new Date()
      });
      
      await stock.save();
      
      res.json({
        success: true,
        stock,
        message: 'Stock added to portfolio successfully'
      });
    } catch (error) {
      console.error('Error adding stock to portfolio:', error);
      res.status(500).json({ 
        error: 'Failed to add stock to portfolio',
        details: error.message 
      });
    }
  }

  // Update stock in portfolio
  async updatePortfolioStock(req, res) {
    try {
      const { stockId } = req.params;
      const { shares, avgPrice } = req.body;

      const stock = await Portfolio.findByIdAndUpdate(
        stockId,
        { shares, avgPrice },
        { new: true }
      );

      if (!stock) {
        return res.status(404).json({ error: 'Stock not found' });
      }

      res.json(stock);
    } catch (error) {
      console.error('Error updating stock:', error);
      res.status(500).json({ error: 'Failed to update stock' });
    }
  }

  // Remove stock from portfolio
  async removeStockFromPortfolio(req, res) {
    try {
      const { userId, symbol } = req.body;
      
      // Validate input
      if (!userId || !symbol) {
        return res.status(400).json({ error: 'Missing required fields: userId and symbol' });
      }

      // Find user by email to get the ObjectId
      const user = await User.findOne({ email: userId });
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Find and delete the stock from portfolio
      const stock = await Portfolio.findOneAndDelete({ 
        userId: user._id, 
        symbol: symbol.toUpperCase() 
      });
      
      if (!stock) {
        return res.status(404).json({ error: 'Stock not found in portfolio' });
      }

      res.json({ 
        success: true,
        message: 'Stock removed from portfolio successfully',
        removedStock: stock
      });
    } catch (error) {
      console.error('Error removing stock from portfolio:', error);
      res.status(500).json({ 
        error: 'Failed to remove stock from portfolio',
        details: error.message 
      });
    }
  }
}

module.exports = new PortfolioController();
