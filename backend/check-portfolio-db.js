// Script to check portfolio data in database
const mongoose = require('mongoose');
const Portfolio = require('./models/Portfolio');
const User = require('./models/User');

const checkPortfolio = async () => {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/stocktrading';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Find demo user
    const user = await User.findOne({ email: 'demo@example.com' });
    if (!user) {
      console.log('Demo user not found');
      return;
    }

    console.log('User ID:', user._id);

    // Get all portfolio entries for this user
    const portfolio = await Portfolio.find({ userId: user._id }).sort({ symbol: 1 });
    console.log('Portfolio entries:');
    portfolio.forEach((stock, index) => {
      console.log(`${index + 1}. Symbol: ${stock.symbol}, Shares: ${stock.shares}, Avg Price: ${stock.avgPrice}, Created: ${stock.createdAt}`);
    });

    // Group by symbol to see totals
    const grouped = portfolio.reduce((acc, stock) => {
      if (!acc[stock.symbol]) {
        acc[stock.symbol] = { totalShares: 0, entries: [] };
      }
      acc[stock.symbol].totalShares += stock.shares;
      acc[stock.symbol].entries.push(stock);
      return acc;
    }, {});

    console.log('\nGrouped by symbol:');
    Object.keys(grouped).forEach(symbol => {
      console.log(`${symbol}: Total Shares = ${grouped[symbol].totalShares}, Entries = ${grouped[symbol].entries.length}`);
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

checkPortfolio();
