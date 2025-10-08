// Simple test script to verify portfolio add endpoint with correct user
const axios = require('axios');

const testAddStock = async () => {
  try {
    const testData = {
      userId: 'demo@example.com',  // Use the demo user email
      symbol: 'AAPL',
      name: 'Apple Inc.',
      shares: 10,
      avgPrice: 150.00
    };

    const response = await axios.post('http://localhost:5000/api/portfolio/add', testData);
    console.log('Success:', response.data);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
};

// Run the test
testAddStock();
