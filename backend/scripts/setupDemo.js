const mongoose = require('mongoose');
const Portfolio = require('../models/Portfolio');
const User = require('../models/User');
require('dotenv').config();

// Demo setup script
async function setupDemo() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/investment-dashboard', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Create demo user
    const demoUser = new User({
      username: 'demo',
      email: 'demo@example.com',
      password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' // password: demo123
    });
    
    await User.findOneAndDelete({ email: 'demo@example.com' });
    await demoUser.save();
    console.log('Demo user created: demo@example.com / demo123');

    // Sample portfolio data with realistic values
    const demoPortfolio = [
      {
        userId: demoUser._id,
        symbol: 'AAPL',
        name: 'Apple Inc.',
        shares: 25,
        avgPrice: 165.50
      },
      {
        userId: demoUser._id,
        symbol: 'GOOGL',
        name: 'Alphabet Inc.',
        shares: 15,
        avgPrice: 138.75
      },
      {
        userId: demoUser._id,
        symbol: 'MSFT',
        name: 'Microsoft Corporation',
        shares: 20,
        avgPrice: 365.25
      },
      {
        userId: demoUser._id,
        symbol: 'NVDA',
        name: 'NVIDIA Corporation',
        shares: 10,
        avgPrice: 890.00
      },
      {
        userId: demoUser._id,
        symbol: 'TSLA',
        name: 'Tesla, Inc.',
        shares: 30,
        avgPrice: 220.50
      }
    ];

    // Clear existing demo data
    await Portfolio.deleteMany({ userId: demoUser._id });
    
    // Insert demo portfolio
    await Portfolio.insertMany(demoPortfolio);
    
    console.log('Demo portfolio created successfully!');
    console.log('\nDemo Account:');
    console.log('Email: demo@example.com');
    console.log('Password: demo123');
    console.log('\nPortfolio includes: AAPL, GOOGL, MSFT, NVDA, TSLA');

  } catch (error) {
    console.error('Error setting up demo:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Setup complete!');
  }
}

if (require.main === module) {
  setupDemo();
}

module.exports = setupDemo;
