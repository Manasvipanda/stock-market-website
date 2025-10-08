const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

async function fixDemoPassword() {
  try {
    console.log('🔧 Fixing demo user password...');

    // Connect to MongoDB
    await mongoose.connect('mongodb://localhost:27017/stock_website', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');

    // Find the demo user
    const demoUser = await User.findOne({ email: 'demo@example.com' });
    if (!demoUser) {
      console.log('❌ Demo user not found');
      return;
    }

    console.log('👤 Found demo user:', demoUser.email);

    // Hash the correct password
    const hashedPassword = await bcrypt.hash('demo123456', 10);

    // Update the password directly in the database
    await User.updateOne(
      { email: 'demo@example.com' },
      { $set: { password: hashedPassword } }
    );

    console.log('✅ Demo user password updated successfully');

    // Verify the password works
    const updatedUser = await User.findOne({ email: 'demo@example.com' });
    const isMatch = await updatedUser.comparePassword('demo123456');
    console.log('🔍 Password verification:', isMatch ? '✅ PASS' : '❌ FAIL');

  } catch (error) {
    console.error('❌ Error fixing password:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

fixDemoPassword();
