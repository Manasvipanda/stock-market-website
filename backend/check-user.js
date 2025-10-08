const mongoose = require('mongoose');
const User = require('./models/User');
const dotenv = require('dotenv');

dotenv.config();

async function checkUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/stock_website');
    console.log('Connected to MongoDB');

    const user = await User.findOne({ email: 'demo@example.com' });
    if (user) {
      console.log('User found:');
      console.log('ID:', user._id);
      console.log('Email:', user.email);
      console.log('Username:', user.username);
      console.log('Password hash:', user.password);
      console.log('Password hash length:', user.password.length);
    } else {
      console.log('User not found');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
  }
}

checkUser();
