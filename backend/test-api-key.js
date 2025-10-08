require('dotenv').config();

console.log('Checking API Key Configuration:');
console.log('ALPHA_VANTAGE_API_KEY:', process.env.ALPHA_VANTAGE_API_KEY ? 'Set' : 'Not Set');
console.log('API Key value:', process.env.ALPHA_VANTAGE_API_KEY || 'undefined');

if (process.env.ALPHA_VANTAGE_API_KEY && process.env.ALPHA_VANTAGE_API_KEY !== 'demo') {
  console.log('✅ API Key is configured and not demo');
} else {
  console.log('❌ API Key is not set or is still demo');
}
