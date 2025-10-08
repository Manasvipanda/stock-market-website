const axios = require('axios');

const API_URL = 'http://localhost:5000/api';
const testUserEmail = 'demo@example.com'; // Use the demo user email from setup

async function testTradingFunctionality() {
    console.log('🧪 Testing Stock Trading Functionality...\n');

    try {
        // Test 1: Get User Portfolio
        console.log('📊 Testing portfolio retrieval...');
        const portfolioResponse = await axios.get(`${API_URL}/portfolio/user/${testUserEmail}`);
        console.log('✅ Portfolio retrieved successfully');
        console.log(`   Holdings: ${portfolioResponse.data.stocks?.length || 0} stocks`);
        console.log(`   Total Portfolio Value: $${portfolioResponse.data.summary?.totalPortfolioValue || 0}`);
        
        // Test 2: Buy Stock
        console.log('\n💰 Testing buy functionality...');
        const buyData = {
            userId: testUserEmail,
            symbol: 'AAPL',
            shares: 10,
            price: 150.00
        };
        
        const buyResponse = await axios.post(`${API_URL}/portfolio/buy`, buyData);
        console.log('✅ Buy order executed successfully');
        console.log('   Full response:', JSON.stringify(buyResponse.data, null, 2));
        console.log(`   Transaction: ${buyResponse.data.message || 'Completed'}`);
        console.log(`   Stock: ${buyResponse.data.symbol} - ${buyResponse.data.shares} shares @ $${buyResponse.data.avgPrice}`);
        
        // Test 3: Sell Stock
        console.log('\n📈 Testing sell functionality...');
        const sellData = {
            userId: testUserEmail,
            symbol: 'AAPL',
            shares: 5
        };
        
        const sellResponse = await axios.post(`${API_URL}/portfolio/sell`, sellData);
        console.log('✅ Sell order executed successfully');
        console.log(`   Transaction: ${sellResponse.data.message || 'Completed'}`);
        console.log(`   Shares Sold: ${sellResponse.data.sharesSold || 'N/A'}`);
        console.log(`   Sale Value: $${sellResponse.data.saleValue || 'N/A'}`);
        console.log(`   Profit/Loss: $${sellResponse.data.profitLoss || 'N/A'}`);
        
        console.log('\n🎉 All trading functionality tests passed!');
        
    } catch (error) {
        console.error('❌ Trading test failed:', error.response?.data || error.message);
    }
}

// Run the test
testTradingFunctionality();
