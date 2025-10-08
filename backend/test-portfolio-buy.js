// Test script to verify portfolio buy endpoint
const axios = require('axios');

const testBuyStock = async () => {
  try {
    const testData = {
      userId: 'demo@example.com',  // Use the demo user email
      symbol: 'GOOGL',
      shares: 5,
      price: 2800.00
    };

    const response = await axios.post('http://localhost:5000/api/portfolio/buy', testData);
    console.log('Buy Success:', response.data);
  } catch (error) {
    console.error('Buy Error:', error.response?.data || error.message);
  }
};

// Run the test
testBuyStock();
