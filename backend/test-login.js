const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function testLogin() {
  try {
    console.log('Testing login with demo user...');
    const response = await axios.post(`${API_URL}/users/login`, {
      email: 'demo@example.com',
      password: 'demo123456'
    });

    console.log('✅ Login successful!');
    console.log('Response:', response.data);
  } catch (error) {
    console.log('❌ Login failed:', error.response?.data || error.message);
  }
}

testLogin();
