require('dotenv').config();
const axios = require('axios');

const ALPHA_VANTAGE_API_KEY = process.env.ALPHA_VANTAGE_API_KEY;
const ALPHA_VANTAGE_BASE_URL = 'https://www.alphavantage.co/query';

async function testAlphaVantageAPI() {
  console.log('Testing Alpha Vantage API directly...');
  console.log('API Key:', ALPHA_VANTAGE_API_KEY);

  try {
    // Test GLOBAL_QUOTE
    console.log('\n=== Testing GLOBAL_QUOTE ===');
    const globalQuoteResponse = await axios.get(ALPHA_VANTAGE_BASE_URL, {
      params: {
        function: 'GLOBAL_QUOTE',
        symbol: 'AAPL',
        apikey: ALPHA_VANTAGE_API_KEY
      },
      timeout: 10000
    });

    console.log('Status:', globalQuoteResponse.status);
    console.log('Response data:', JSON.stringify(globalQuoteResponse.data, null, 2));

    // Test TIME_SERIES_INTRADAY
    console.log('\n=== Testing TIME_SERIES_INTRADAY ===');
    const intradayResponse = await axios.get(ALPHA_VANTAGE_BASE_URL, {
      params: {
        function: 'TIME_SERIES_INTRADAY',
        symbol: 'AAPL',
        interval: '1min',
        apikey: ALPHA_VANTAGE_API_KEY
      },
      timeout: 10000
    });

    console.log('Status:', intradayResponse.status);
    console.log('Response data keys:', Object.keys(intradayResponse.data));
    console.log('Has Time Series:', !!intradayResponse.data['Time Series (1min)']);

    if (intradayResponse.data['Time Series (1min)']) {
      const timestamps = Object.keys(intradayResponse.data['Time Series (1min)']);
      console.log('Latest timestamp:', timestamps[0]);
      console.log('Latest data:', intradayResponse.data['Time Series (1min)'][timestamps[0]]);
    }

  } catch (error) {
    console.error('API Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testAlphaVantageAPI();
