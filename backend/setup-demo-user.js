const mongoose = require('mongoose');
const User = require('./models/User');
const Portfolio = require('./models/Portfolio');
const bcrypt = require('bcryptjs');

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/stock_website';

async function setupDemoUser() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Create demo user
        const demoEmail = 'demo@example.com';
        const demoPassword = 'demo1234';
        const demoUsername = 'demo_user';

        // Check if user already exists
        let user = await User.findOne({ email: demoEmail });

        if (!user) {
            const hashedPassword = await bcrypt.hash(demoPassword, 10);
            user = new User({
                username: demoUsername,
                email: demoEmail,
                password: hashedPassword,
                firstName: 'Demo',
                lastName: 'User'
            });
            await user.save();
            console.log('✅ Demo user created:', demoEmail);
        } else {
            // Update password for existing user
            const hashedPassword = await bcrypt.hash(demoPassword, 10);
            user.password = hashedPassword;
            await user.save();
            console.log('✅ Demo user password updated:', demoEmail);
        }

        // Add some demo stocks to portfolio
        const demoStocks = [
            { symbol: 'AAPL', name: 'Apple Inc.', shares: 10, avgPrice: 150.00 },
            { symbol: 'GOOGL', name: 'Alphabet Inc.', shares: 5, avgPrice: 2500.00 },
            { symbol: 'MSFT', name: 'Microsoft Corporation', shares: 8, avgPrice: 300.00 }
        ];

        // Clear existing portfolio for demo user
        await Portfolio.deleteMany({ userId: user._id });

        // Add demo stocks
        for (const stock of demoStocks) {
            const portfolioStock = new Portfolio({
                userId: user._id,
                symbol: stock.symbol,
                name: stock.name,
                shares: stock.shares,
                avgPrice: stock.avgPrice,
                createdAt: new Date()
            });
            await portfolioStock.save();
            console.log(`✅ Added ${stock.symbol} to demo portfolio`);
        }

        console.log('\n🎉 Demo setup complete!');
        console.log('📧 Login with: demo@example.com');
        console.log('🔑 Password: demo1234');
        console.log('\n🚀 You can now test the trading functionality!');

    } catch (error) {
        console.error('❌ Setup failed:', error);
    } finally {
        await mongoose.disconnect();
    }
}

// Run setup
setupDemoUser();
