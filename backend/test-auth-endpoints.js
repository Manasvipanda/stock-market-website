const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function testAuthEndpoints() {
  console.log('🧪 Testing Authentication Endpoints...\n');

  // Test 1: Login with correct credentials
  try {
    console.log('1. Testing login with correct credentials...');
    const response = await axios.post(`${API_URL}/users/login`, {
      email: 'demo@example.com',
      password: 'demo123456'
    });
    console.log('✅ Login successful');
    const token = response.data.token;
    console.log('Token received:', token.substring(0, 50) + '...');

    // Test 2: Get user profile
    console.log('\n2. Testing get user profile...');
    const profileResponse = await axios.get(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Profile retrieved:', profileResponse.data.user.username);

    // Test 3: Update user profile
    console.log('\n3. Testing update user profile...');
    const updateResponse = await axios.put(`${API_URL}/users/update`, {
      firstName: 'Updated',
      lastName: 'Demo'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Profile updated:', updateResponse.data.user.firstName);

    return token;
  } catch (error) {
    console.log('❌ Error in authenticated tests:', error.response?.data || error.message);
    return null;
  }
}

async function testErrorScenarios() {
  console.log('\n🚨 Testing Error Scenarios...\n');

  // Test 4: Login with wrong password
  try {
    console.log('4. Testing login with wrong password...');
    await axios.post(`${API_URL}/users/login`, {
      email: 'demo@example.com',
      password: 'wrongpassword'
    });
    console.log('❌ Should have failed');
  } catch (error) {
    console.log('✅ Correctly rejected wrong password:', error.response?.data?.message);
  }

  // Test 5: Login with non-existent user
  try {
    console.log('\n5. Testing login with non-existent user...');
    await axios.post(`${API_URL}/users/login`, {
      email: 'nonexistent@example.com',
      password: 'password123'
    });
    console.log('❌ Should have failed');
  } catch (error) {
    console.log('✅ Correctly rejected non-existent user:', error.response?.data?.message);
  }

  // Test 6: User registration
  try {
    console.log('\n6. Testing user registration...');
    const registerResponse = await axios.post(`${API_URL}/users/register`, {
      username: 'testuser',
      email: 'test@example.com',
      password: 'testpass123'
    });
    console.log('✅ User registered successfully');
    return registerResponse.data.token;
  } catch (error) {
    console.log('❌ Registration failed:', error.response?.data || error.message);
    return null;
  }
}

async function testDeleteAccount(token) {
  if (!token) {
    console.log('\n⏭️  Skipping delete test - no token available');
    return;
  }

  try {
    console.log('\n7. Testing delete user account...');
    await axios.delete(`${API_URL}/users/delete`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Account deleted successfully');
  } catch (error) {
    console.log('❌ Delete failed:', error.response?.data || error.message);
  }
}

async function runAllTests() {
  const token = await testAuthEndpoints();
  const testToken = await testErrorScenarios();
  await testDeleteAccount(testToken);

  console.log('\n🎉 Authentication testing complete!');
}

runAllTests();
