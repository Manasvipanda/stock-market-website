const mongoose = require('mongoose');
const Portfolio = require('../models/Portfolio');
const User = require('../models/User');
require('dotenv').config();

// Sample portfolio data for testing
const samplePortfolioData = [
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    shares: 50,
    avgPrice: 150.00
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet Inc.',
    shares: 25,
    avgPrice: 140.00
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    shares: 30,
    avgPrice: 350.00
  },
  {
    symbol: 'TSLA',
    name: 'Tesla, Inc.',
    shares: 20,
    avgPrice: 250.00
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    shares: 15,
    avgPrice: 800.00
  }
];

async function seedPortfolio() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/investment-dashboard', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Find or create a test user
    let testUser = await User.findOne({ email: 'test@example.com' });
    
    if (!testUser) {
      testUser = new User({
        username: 'testuser',
        email: 'test@example.com',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' // password: password
      });
      await testUser.save();
      console.log('Test user created:', testUser.email);
    }

    // Clear existing portfolio for test user
    await Portfolio.deleteMany({ userId: testUser._id });
    console.log('Cleared existing portfolio data');

    // Add sample portfolio data
    const portfolioEntries = samplePortfolioData.map(stock => ({
      userId: testUser._id,
      symbol: stock.symbol,
      name: stock.name,
      shares: stock.shares,
      avgPrice: stock.avgPrice
    }));

    await Portfolio.insertMany(portfolioEntries);
    console.log('Sample portfolio data seeded successfully');

    // Display summary
    const portfolio = await Portfolio.find({ userId: testUser._id });
    console.log(`\nPortfolio Summary for ${testUser.email}:`);
    console.log(`Total stocks: ${portfolio.length}`);
    
    let totalValue = 0;
    portfolio.forEach(stock => {
      const currentValue = stock.shares * stock.avgPrice;
      totalValue += currentValue;
      console.log(`${stock.symbol}: ${stock.shares} shares @ $${stock.avgPrice} = $${currentValue.toFixed(2)}`);
    });
    
    console.log(`Total portfolio value: $${totalValue.toFixed(2)}`);
    console.log(`\nTest user credentials:`);
    console.log(`Email: test@example.com`);
    console.log(`Password: password`);

  } catch (error) {
    console.error('Error seeding portfolio:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the seed script
if (require.main === module) {
  seedPortfolio();
}

module.exports = seedPortfolio;
