const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Portfolio = require('./models/Portfolio');
const bcrypt = require('bcryptjs');

// Load environment variables
dotenv.config();

// Define schemas for migration
const userSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
  firstName: String,
  lastName: String,
  date: Date
});

const portfolioSchema = new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId,
  symbol: String,
  name: String,
  shares: Number,
  avgPrice: Number,
  totalValue: Number,
  gainLoss: Number,
  gainLossPercent: Number,
  lastUpdated: Date
}, { timestamps: true });

const migrateData = async () => {
  try {
    console.log('🚀 Starting data migration from stockwebsite to stock_website...');

    // Connect to source database (stockwebsite)
    const sourceConn = mongoose.createConnection('mongodb://localhost:27017/stockwebsite');
    const SourceUser = sourceConn.model('User', userSchema);
    const SourcePortfolio = sourceConn.model('Portfolio', portfolioSchema);

    // Connect to target database (stock_website)
    const targetConn = mongoose.createConnection('mongodb://localhost:27017/stock_website');
    const TargetUser = targetConn.model('User', userSchema);
    const TargetPortfolio = targetConn.model('Portfolio', portfolioSchema);

    console.log('📊 Checking source database (stockwebsite)...');

    // Get all users from source
    const sourceUsers = await SourceUser.find({});
    console.log(`📋 Found ${sourceUsers.length} users in source database`);

    // Get all portfolios from source
    const sourcePortfolios = await SourcePortfolio.find({});
    console.log(`📋 Found ${sourcePortfolios.length} portfolios in source database`);

    if (sourceUsers.length === 0 && sourcePortfolios.length === 0) {
      console.log('ℹ️ No data to migrate from source database');
      await sourceConn.close();
      await targetConn.close();
      return;
    }

    // Migrate users
    console.log('👥 Migrating users...');
    for (const user of sourceUsers) {
      // Check if user already exists in target
      const existingUser = await TargetUser.findOne({ email: user.email });
      if (!existingUser) {
        const newUser = new TargetUser({
          username: user.username,
          email: user.email,
          password: user.password,
          firstName: user.firstName,
          lastName: user.lastName,
          date: user.date
        });
        await newUser.save();
        console.log(`✅ Migrated user: ${user.email}`);
      } else {
        console.log(`⚠️ User already exists: ${user.email}`);
      }
    }

    // Migrate portfolios
    console.log('📊 Migrating portfolios...');
    for (const portfolio of sourcePortfolios) {
      // Find the corresponding user in target database by email (since userId might be different)
      const sourceUser = await SourceUser.findById(portfolio.userId);
      if (sourceUser) {
        const targetUser = await TargetUser.findOne({ email: sourceUser.email });
        if (targetUser) {
          // Check if portfolio already exists
          const existingPortfolio = await TargetPortfolio.findOne({
            userId: targetUser._id,
            symbol: portfolio.symbol
          });

          if (!existingPortfolio) {
            const newPortfolio = new TargetPortfolio({
              userId: targetUser._id,
              symbol: portfolio.symbol,
              name: portfolio.name,
              shares: portfolio.shares,
              avgPrice: portfolio.avgPrice,
              totalValue: portfolio.totalValue || 0,
              gainLoss: portfolio.gainLoss || 0,
              gainLossPercent: portfolio.gainLossPercent || 0,
              lastUpdated: portfolio.lastUpdated || new Date()
            });
            await newPortfolio.save();
            console.log(`✅ Migrated portfolio: ${portfolio.symbol} for ${targetUser.email}`);
          } else {
            console.log(`⚠️ Portfolio already exists: ${portfolio.symbol} for ${targetUser.email}`);
          }
        } else {
          console.log(`⚠️ Could not find target user for portfolio: ${portfolio.symbol}`);
        }
      }
    }

    console.log('🎉 Migration completed successfully!');

    // Show final counts
    const finalUsers = await TargetUser.countDocuments();
    const finalPortfolios = await TargetPortfolio.countDocuments();

    console.log(`\n📊 Final counts in stock_website database:`);
    console.log(`👥 Users: ${finalUsers}`);
    console.log(`📊 Portfolios: ${finalPortfolios}`);

    // Close connections
    await sourceConn.close();
    await targetConn.close();

    console.log('\n✅ All data has been consolidated into stock_website database');
    console.log('🗑️ You can now safely remove the stockwebsite database');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
};

// Connect to MongoDB (this script runs independently)
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/stock_website', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const setupDemoUser = async () => {
  try {
    console.log('✅ Connected to MongoDB');

    // First, migrate data from stockwebsite to stock_website
    await migrateData();

    // Check if user already exists
    const existingUser = await User.findOne({ email: 'demo@example.com' });
    if (existingUser) {
      console.log('✅ Demo user already exists, updating password...');
      // Update password to ensure it matches the test
      existingUser.password = 'demo123456'; // Set plain password to match test
      existingUser.markModified('password'); // Mark as modified to trigger pre-save hook
      await existingUser.save();
      console.log('✅ Demo user password updated');
      return existingUser;
    }

    // If user doesn't exist, create a new one with hashed password
    const hashedPassword = await bcrypt.hash('demo123456', 10);
    const demoUser = new User({
      username: 'demo_user',
      email: 'demo@example.com',
      password: hashedPassword, // Use hashed password directly for new user
      firstName: 'Demo',
      lastName: 'User'
    });

    // Save the user
    const savedUser = await demoUser.save();
    console.log('✅ Demo user created successfully');
    console.log(`   User ID: ${savedUser._id}`);
    console.log(`   Username: ${savedUser.username}`);
    console.log(`   Email: ${savedUser.email}`);

    return savedUser;
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    throw error;
  } finally {
    mongoose.connection.close();
  }
};

// Run the setup
setupDemoUser()
  .then(user => {
    console.log('\n🎯 Ready for trading tests!');
    console.log('Use this user ID for testing:', user._id.toString());
  })
  .catch(err => {
    console.error('Setup error:', err);
    process.exit(1);
  });
