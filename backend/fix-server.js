const express = require('express');
const http = require('http');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Initialize express app
const app = express();

// CORS configuration - FIX for frontend connection
const corsOptions = {
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ extended: false }));

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'Stock Website API Running with CORS fix...' });
});

// Market status endpoint - FIX for dashboard
app.get('/api/portfolio/market-status', (req, res) => {
  try {
    const now = new Date();
    const hour = now.getHours();
    const day = now.getDay();

    const isWeekday = day >= 1 && day <= 5;
    const isMarketHours = hour >= 9 && hour < 16;

    if (isWeekday && isMarketHours) {
      res.json({
        status: 'open',
        message: 'Market is open',
        nextUpdate: new Date(now.getTime() + 60000).toISOString()
      });
    } else {
      res.json({
        status: 'closed',
        message: 'Market is closed',
        nextUpdate: new Date(now.getTime() + 60000).toISOString()
      });
    }
  } catch (error) {
    console.error('Error fetching market status:', error);
    res.status(500).json({
      status: 'error',
      message: 'Unable to determine market status'
    });
  }
});

// Mock portfolio endpoint - FIX for testing
app.get('/api/portfolio/user/:userId', (req, res) => {
  const userId = req.params.userId;
  console.log(`Mock portfolio request for user: ${userId}`);

  // Return mock portfolio data
  res.json({
    holdings: [
      {
        symbol: 'AAPL',
        name: 'Apple Inc.',
        shares: 10,
        avgPrice: 150.00,
        currentPrice: 155.00,
        totalValue: 1550.00,
        gainLoss: 50.00,
        gainLossPercent: 3.33
      },
      {
        symbol: 'GOOGL',
        name: 'Alphabet Inc.',
        shares: 5,
        avgPrice: 2800.00,
        currentPrice: 2850.00,
        totalValue: 14250.00,
        gainLoss: 250.00,
        gainLossPercent: 0.89
      }
    ],
    summary: {
      totalValue: 15800.00,
      totalGainLoss: 300.00,
      totalGainLossPercent: 1.94
    }
  });
});

// Mock trending stocks endpoint
app.get('/api/stocks/trending', (req, res) => {
  console.log('Mock trending stocks request');

  res.json([
    { symbol: 'AAPL', name: 'Apple Inc.', price: 155.00, change: 2.5 },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 2850.00, change: 1.2 },
    { symbol: 'MSFT', name: 'Microsoft Corp.', price: 330.00, change: -0.8 },
    { symbol: 'TSLA', name: 'Tesla Inc.', price: 220.00, change: 5.1 }
  ]);
});

// Mock trade history endpoint
app.get('/api/portfolio/trade-history/:userId', (req, res) => {
  const userId = req.params.userId;
  console.log(`Mock trade history request for user: ${userId}`);

  res.json([
    {
      date: new Date().toISOString(),
      symbol: 'AAPL',
      type: 'buy',
      shares: 10,
      price: 150.00,
      total: 1500.00
    },
    {
      date: new Date(Date.now() - 86400000).toISOString(),
      symbol: 'GOOGL',
      type: 'buy',
      shares: 5,
      price: 2800.00,
      total: 14000.00
    }
  ]);
});

// Mock buy/sell endpoints
app.post('/api/portfolio/buy', (req, res) => {
  console.log('Mock buy request:', req.body);
  res.json({ success: true, message: 'Stock purchased successfully' });
});

app.post('/api/portfolio/sell', (req, res) => {
  console.log('Mock sell request:', req.body);
  res.json({ success: true, message: 'Stock sold successfully' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// Handle 404
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

server.listen(PORT, () => {
  console.log(`🚀 Mock Backend Server running on port ${PORT}`);
  console.log(`🌐 CORS enabled for: ${corsOptions.origin.join(', ')}`);
  console.log(`📊 Mock endpoints available:`);
  console.log(`   GET  /api/portfolio/market-status`);
  console.log(`   GET  /api/portfolio/user/:userId`);
  console.log(`   GET  /api/stocks/trending`);
  console.log(`   GET  /api/portfolio/trade-history/:userId`);
  console.log(`   POST /api/portfolio/buy`);
  console.log(`   POST /api/portfolio/sell`);
  console.log(`\n💡 Use this server for testing dashboard functionality`);
});

module.exports = app;
