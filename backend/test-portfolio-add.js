// Simple test script to verify portfolio add endpoint
const axios = require('axios');

const testAddStock = async () => {
  try {
    const testData = {
      userId: 'test@example.com',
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
