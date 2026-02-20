const axios = require('axios');
const AIStockService = require('../services/AIStockService');

// Mock trending symbols - in production, this would come from your database
const TRENDING_SYMBOLS = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'NVDA', 'AMZN', 'META', 'NFLX', 'AMD', 'INTC', 'CRM', 'ORCL', 'CSCO', 'ADBE', 'IBM', 'UBER', 'SPOT', 'PYPL', 'SQ', 'SHOP'];

// Alpha Vantage API configuration (free tier)
const ALPHA_VANTAGE_API_KEY = process.env.ALPHA_VANTAGE_API_KEY || 'demo';
const ALPHA_VANTAGE_BASE_URL = 'https://www.alphavantage.co/query';

class StockController {
  constructor() {
    // Bind methods to ensure proper context
    this.getTrendingStocks = this.getTrendingStocks.bind(this);
    this.getStockQuote = this.getStockQuote.bind(this);
    this.getAIAnalysis = this.getAIAnalysis.bind(this);
    this.getAIRecommendations = this.getAIRecommendations.bind(this);
    this.getEnhancedStockQuote = this.getEnhancedStockQuote.bind(this);
    this.getOHLCData = this.getOHLCData.bind(this);
    this.maxRetries = 3;
    this.retryDelay = 1000; // 1 second base delay
  }

  // Helper method for API requests with retry logic
  async makeAPIRequest(url, params, timeout = 10000) {
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await axios.get(url, {
          params,
          timeout
        });
        return response;
      } catch (error) {
        console.log(`API request attempt ${attempt}/${this.maxRetries} failed:`, error.message);
        
        if (attempt === this.maxRetries) {
          throw error;
        }
        
        // Exponential backoff
        const delay = this.retryDelay * Math.pow(2, attempt - 1);
        console.log(`Retrying in ${delay}ms...`);
        await this.delay(delay);
      }
    }
  }

  // Delay helper
  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get trending stocks with real-time data
  async getTrendingStocks(req, res) {
    try {
      const { includeAI = 'false' } = req.query;
      
      // Check if API key is valid
      if (!ALPHA_VANTAGE_API_KEY || ALPHA_VANTAGE_API_KEY === 'demo') {
        console.log('Using mock data - no valid API key provided');
        const mockStocks = TRENDING_SYMBOLS.map(symbol => this.getMockStock(symbol));
        
        if (includeAI === 'true') {
          const enhancedStocks = await Promise.all(
            mockStocks.map(async (stock) => {
              try {
                const aiAnalysis = await AIStockService.analyzeStock(stock.symbol, stock);
                return { ...stock, aiAnalysis };
              } catch (error) {
                console.error(`AI analysis failed for ${stock.symbol}:`, error.message);
                return { ...stock, aiAnalysis: null, aiError: 'AI analysis unavailable' };
              }
            })
          );
          return res.json(enhancedStocks);
        }
        
        return res.json(mockStocks);
      }

      const stocks = await Promise.all(
        TRENDING_SYMBOLS.map(async (symbol) => {
          try {
            const response = await this.makeAPIRequest(ALPHA_VANTAGE_BASE_URL, {
              function: 'GLOBAL_QUOTE',
              symbol: symbol,
              apikey: encodeURIComponent(ALPHA_VANTAGE_API_KEY)
            }, 10000);

            const quote = response.data['Global Quote'];

            if (!quote || !quote['01. symbol']) {
              console.log(`No data for ${symbol}, using mock data`);
              return this.getMockStock(symbol);
            }

            const stockData = {
              symbol: quote['01. symbol'],
              name: this.getStockName(quote['01. symbol']),
              price: parseFloat(quote['05. price']),
              change: parseFloat(quote['09. change']),
              changePercent: parseFloat(quote['10. change percent'].replace('%', '')),
              volume: parseInt(quote['06. volume']),
              lastUpdated: new Date().toISOString()
            };

            if (includeAI === 'true') {
              try {
                const aiAnalysis = await AIStockService.analyzeStock(symbol, stockData);
                return { ...stockData, aiAnalysis };
              } catch (error) {
                console.error(`AI analysis failed for ${symbol}:`, error.message);
                return { ...stockData, aiAnalysis: null, aiError: 'AI analysis unavailable' };
              }
            }

            return stockData;
          } catch (error) {
            console.error(`Error fetching ${symbol}:`, error.message);
            const fallbackStock = this.getMockStock(symbol);
            return includeAI === 'true' ? { ...fallbackStock, aiAnalysis: null, aiError: 'Data fetch failed' } : fallbackStock;
          }
        })
      );

      res.json(stocks);
    } catch (error) {
      console.error('Error fetching trending stocks:', error);
      const mockStocks = TRENDING_SYMBOLS.map(symbol => this.getMockStock(symbol));
      
      if (includeAI === 'true') {
        const enhancedStocks = mockStocks.map(stock => ({
          ...stock,
          aiAnalysis: null,
          aiError: 'Service error'
        }));
        return res.json(enhancedStocks);
      }
      
      res.json(mockStocks);
    }
  }

  // Get single stock quote with fallback options
  async getStockQuote(req, res) {
    try {
      const { symbol } = req.params;

      if (!symbol || symbol.trim() === '') {
        return res.status(400).json({ error: 'Symbol is required' });
      }

      const upperSymbol = symbol.toUpperCase();
      console.log(`[DEBUG] Making API request for symbol: ${upperSymbol}`);
      console.log(`[DEBUG] API Key encoded: ${encodeURIComponent(ALPHA_VANTAGE_API_KEY)}`);

      // Check if API key is valid
      if (!ALPHA_VANTAGE_API_KEY || ALPHA_VANTAGE_API_KEY === 'demo') {
        console.log('Using mock data - no valid API key provided');
        const mockData = this.getMockStock(upperSymbol);
        return res.json(mockData);
      }

      // Try GLOBAL_QUOTE first
      try {
        console.log(`[DEBUG] Attempting GLOBAL_QUOTE for ${upperSymbol}`);
        const response = await this.makeAPIRequest(ALPHA_VANTAGE_BASE_URL, {
          function: 'GLOBAL_QUOTE',
          symbol: upperSymbol,
          apikey: encodeURIComponent(ALPHA_VANTAGE_API_KEY)
        }, 10000);

        console.log(`[DEBUG] GLOBAL_QUOTE API Response status: ${response.status}`);
        console.log(`[DEBUG] GLOBAL_QUOTE API Response data:`, JSON.stringify(response.data, null, 2));

        const quote = response.data['Global Quote'];

        // Check for rate limit message
        if (response.data['Information'] && response.data['Information'].includes('rate limit')) {
          console.log(`[DEBUG] API rate limit reached, falling back to mock data`);
          const mockData = this.getMockStock(upperSymbol);
          return res.json({
            ...mockData,
            source: 'MOCK_DATA_RATE_LIMIT',
            note: 'API rate limit reached, using mock data'
          });
        }

        if (quote && quote['01. symbol']) {
          console.log(`[DEBUG] Valid quote data found via GLOBAL_QUOTE`);
          return res.json({
            symbol: quote['01. symbol'],
            name: this.getStockName(quote['01. symbol']),
            price: parseFloat(quote['05. price']),
            change: parseFloat(quote['09. change']),
            changePercent: parseFloat(quote['10. change percent'].replace('%', '')),
            volume: parseInt(quote['06. volume']),
            lastUpdated: new Date().toISOString()
          });
        } else {
          console.log(`[DEBUG] GLOBAL_QUOTE returned invalid data, trying alternative...`);
        }
      } catch (globalQuoteError) {
        console.log(`[DEBUG] GLOBAL_QUOTE failed: ${globalQuoteError.message}, trying alternative...`);
      }

      // Try TIME_SERIES_INTRADAY as alternative
      try {
        console.log(`[DEBUG] Attempting TIME_SERIES_INTRADAY for ${upperSymbol}`);
        const response = await this.makeAPIRequest(ALPHA_VANTAGE_BASE_URL, {
          function: 'TIME_SERIES_INTRADAY',
          symbol: upperSymbol,
          interval: '1min',
          apikey: encodeURIComponent(ALPHA_VANTAGE_API_KEY)
        }, 10000);

        console.log(`[DEBUG] TIME_SERIES_INTRADAY API Response status: ${response.status}`);

        const timeSeries = response.data['Time Series (1min)'];
        if (timeSeries) {
          const latestTimestamp = Object.keys(timeSeries)[0];
          const latestData = timeSeries[latestTimestamp];

          if (latestData && latestData['1. open']) {
            console.log(`[DEBUG] Valid intraday data found via TIME_SERIES_INTRADAY`);
            const price = parseFloat(latestData['4. close']);
            const previousClose = parseFloat(latestData['1. open']); // Using open as previous close approximation
            const change = price - previousClose;
            const changePercent = previousClose > 0 ? (change / previousClose) * 100 : 0;

            return res.json({
              symbol: upperSymbol,
              name: this.getStockName(upperSymbol),
              price: price,
              change: change,
              changePercent: changePercent,
              volume: parseInt(latestData['5. volume'] || 0),
              lastUpdated: new Date().toISOString(),
              source: 'TIME_SERIES_INTRADAY'
            });
          }
        }
        console.log(`[DEBUG] TIME_SERIES_INTRADAY returned invalid data, falling back to mock...`);
      } catch (intradayError) {
        console.log(`[DEBUG] TIME_SERIES_INTRADAY failed: ${intradayError.message}, falling back to mock...`);
      }

      // Fallback to mock data
      console.log(`[DEBUG] All API attempts failed, using mock data for ${upperSymbol}`);
      const mockData = this.getMockStock(upperSymbol);
      return res.json({
        ...mockData,
        source: 'MOCK_DATA',
        note: 'API data unavailable, using mock data'
      });

    } catch (error) {
      console.error(`Error in getStockQuote for ${req.params.symbol}:`, error.message);

      // Final fallback to mock data on any unexpected error
      console.log(`[DEBUG] Unexpected error, using mock data for ${req.params.symbol}`);
      const mockData = this.getMockStock(req.params.symbol.toUpperCase());
      return res.json({
        ...mockData,
        source: 'MOCK_DATA_ERROR',
        note: 'Error occurred, using mock data'
      });
    }
  }

  // Get enhanced stock quote with AI analysis
  async getEnhancedStockQuote(req, res) {
    try {
      const { symbol } = req.params;
      const { includeAI = 'true' } = req.query;

      if (!symbol || symbol.trim() === '') {
        return res.status(400).json({ error: 'Symbol is required' });
      }

      const response = await axios.get(ALPHA_VANTAGE_BASE_URL, {
        params: {
          function: 'GLOBAL_QUOTE',
          symbol: symbol.toUpperCase(),
          apikey: encodeURIComponent(ALPHA_VANTAGE_API_KEY)
        }
      });

      const quote = response.data['Global Quote'];
      
      if (!quote || !quote['01. symbol']) {
        return res.status(404).json({ 
          error: 'Stock not found',
          symbol: symbol.toUpperCase()
        });
      }

      const stockData = {
        symbol: quote['01. symbol'],
        name: this.getStockName(quote['01. symbol']),
        price: parseFloat(quote['05. price']),
        change: parseFloat(quote['09. change']),
        changePercent: parseFloat(quote['10. change percent'].replace('%', '')),
        volume: parseInt(quote['06. volume']),
        lastUpdated: new Date().toISOString()
      };

      let enhancedData = { ...stockData };

      if (includeAI === 'true') {
        try {
          const aiAnalysis = await AIStockService.analyzeStock(symbol, stockData);
          enhancedData.aiAnalysis = aiAnalysis;
        } catch (error) {
          console.error(`AI analysis failed for ${symbol}:`, error.message);
          enhancedData.aiAnalysis = null;
          enhancedData.aiError = 'AI analysis temporarily unavailable';
        }
      }

      res.json(enhancedData);
    } catch (error) {
      console.error(`Error fetching enhanced data for ${symbol}:`, error.message);
      
      if (error.response?.status === 404) {
        return res.status(404).json({ 
          error: 'Stock not found',
          symbol: symbol.toUpperCase()
        });
      }
      
      res.status(500).json({ 
        error: 'Failed to fetch enhanced stock data',
        details: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  // Get AI analysis for a specific stock
  async getAIAnalysis(req, res) {
    try {
      const { symbol } = req.params;
      
      if (!symbol || symbol.trim() === '') {
        return res.status(400).json({ error: 'Symbol is required' });
      }

      // First get current stock data
      let stockData;
      try {
        const response = await axios.get(ALPHA_VANTAGE_BASE_URL, {
          params: {
            function: 'GLOBAL_QUOTE',
            symbol: symbol.toUpperCase(),
            apikey: encodeURIComponent(ALPHA_VANTAGE_API_KEY)
          }
        });

        const quote = response.data['Global Quote'];
        
        if (!quote || !quote['01. symbol']) {
          return res.status(404).json({ 
            error: 'Stock not found',
            symbol: symbol.toUpperCase()
          });
        }

        stockData = {
          symbol: quote['01. symbol'],
          name: this.getStockName(quote['01. symbol']),
          price: parseFloat(quote['05. price']),
          change: parseFloat(quote['09. change']),
          changePercent: parseFloat(quote['10. change percent'].replace('%', '')),
          volume: parseInt(quote['06. volume']),
          lastUpdated: new Date().toISOString()
        };
      } catch (error) {
        console.error(`Error fetching stock data for AI analysis: ${symbol}`, error.message);
        return res.status(500).json({ 
          error: 'Failed to fetch stock data for analysis',
          details: error.message
        });
      }

      // Get AI analysis
      try {
        const aiAnalysis = await AIStockService.analyzeStock(symbol, stockData);
        res.json({
          symbol: symbol.toUpperCase(),
          stockData,
          aiAnalysis,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error(`AI analysis failed for ${symbol}:`, error.message);
        res.status(503).json({ 
          error: 'AI analysis service temporarily unavailable',
          details: error.message,
          fallback: true
        });
      }
    } catch (error) {
      console.error(`Error in AI analysis endpoint:`, error.message);
      res.status(500).json({ 
        error: 'Internal server error',
        details: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  // Get AI recommendations based on portfolio
  async getAIRecommendations(req, res) {
    try {
      const { portfolio } = req.body;
      
      if (!portfolio || !Array.isArray(portfolio)) {
        return res.status(400).json({ 
          error: 'Portfolio data is required and must be an array',
          example: [{ symbol: 'AAPL', shares: 10, avgPrice: 150 }]
        });
      }

      // Get current market data for portfolio stocks
      const symbols = portfolio.map(item => item.symbol);
      let marketData = {};
      
      try {
        marketData = await this.getCurrentPrices(symbols);
      } catch (error) {
        console.error('Error fetching market data for recommendations:', error.message);
        return res.status(500).json({ 
          error: 'Failed to fetch market data for recommendations',
          details: error.message
        });
      }

      // Calculate portfolio with current values
      const enhancedPortfolio = portfolio.map(item => {
        const currentPrice = marketData[item.symbol] || 0;
        const totalValue = currentPrice * item.shares;
        const totalCost = item.avgPrice * item.shares;
        const gainLoss = totalValue - totalCost;
        const gainLossPercent = totalCost > 0 ? (gainLoss / totalCost) * 100 : 0;

        return {
          ...item,
          currentPrice,
          totalValue,
          gainLoss,
          gainLossPercent
        };
      });

      // Get AI recommendations
      try {
        const recommendations = await AIStockService.getStockRecommendations(
          enhancedPortfolio, 
          marketData
        );
        
        res.json({
          portfolio: enhancedPortfolio,
          recommendations,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error('AI recommendations failed:', error.message);
        res.status(503).json({ 
          error: 'AI recommendations service temporarily unavailable',
          details: error.message,
          fallback: true
        });
      }
    } catch (error) {
      console.error('Error in AI recommendations endpoint:', error.message);
      res.status(500).json({ 
        error: 'Internal server error',
        details: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  // New endpoint to get OHLC time series data
  async getOHLCData(req, res) {
    try {
      const { symbol } = req.params;
      const { interval = 'daily' } = req.query; // daily, weekly, monthly

      if (!symbol || symbol.trim() === '') {
        return res.status(400).json({ error: 'Symbol is required' });
      }

      // Check if API key is valid
      if (!ALPHA_VANTAGE_API_KEY || ALPHA_VANTAGE_API_KEY === 'demo') {
        console.log('Using mock OHLC data - no valid API key provided');
        const mockData = this.getMockOHLCData(symbol, interval);
        return res.json(mockData);
      }

      let functionType;
      switch (interval.toLowerCase()) {
        case 'weekly':
          functionType = 'TIME_SERIES_WEEKLY';
          break;
        case 'monthly':
          functionType = 'TIME_SERIES_MONTHLY';
          break;
        case 'daily':
        default:
          functionType = 'TIME_SERIES_DAILY_ADJUSTED';
          break;
      }

      const response = await axios.get(ALPHA_VANTAGE_BASE_URL, {
        params: {
          function: functionType,
          symbol: symbol.toUpperCase(),
          apikey: encodeURIComponent(ALPHA_VANTAGE_API_KEY),
          outputsize: 'compact'
        },
        timeout: 7000
      });

      let timeSeriesKey;
      if (functionType === 'TIME_SERIES_DAILY_ADJUSTED') {
        timeSeriesKey = 'Time Series (Daily)';
      } else if (functionType === 'TIME_SERIES_WEEKLY') {
        timeSeriesKey = 'Weekly Time Series';
      } else if (functionType === 'TIME_SERIES_MONTHLY') {
        timeSeriesKey = 'Monthly Time Series';
      }

      const timeSeries = response.data[timeSeriesKey];
      if (!timeSeries) {
        console.log(`No time series data for ${symbol}, using mock data`);
        const mockData = this.getMockOHLCData(symbol, interval);
        return res.json(mockData);
      }

      // Format data for frontend chart consumption
      const formattedData = Object.entries(timeSeries).map(([date, values]) => ({
        date,
        open: parseFloat(values['1. open']),
        high: parseFloat(values['2. high']),
        low: parseFloat(values['3. low']),
        close: parseFloat(values['4. close']),
        adjustedClose: parseFloat(values['5. adjusted close'] || values['4. close']),
        volume: parseInt(values['6. volume'] || values['5. volume'] || 0)
      })).sort((a, b) => new Date(a.date) - new Date(b.date));

      res.json({
        symbol: symbol.toUpperCase(),
        interval,
        data: formattedData
      });
    } catch (error) {
      console.error(`Error fetching OHLC data for ${req.params.symbol}:`, error.message);
      console.log('Falling back to mock OHLC data');
      const mockData = this.getMockOHLCData(req.params.symbol, req.query.interval || 'daily');
      res.json(mockData);
    }
  }

  // Get current prices for multiple symbols
  async getCurrentPrices(symbols) {
    try {
      // Check if API key is valid
      if (!ALPHA_VANTAGE_API_KEY || ALPHA_VANTAGE_API_KEY === 'demo') {
        console.log('Using mock data - no valid API key provided');
        const mockPrices = {};
        symbols.forEach(symbol => {
          const mockData = this.getMockStock(symbol);
          mockPrices[symbol] = mockData.price;
        });
        return mockPrices;
      }

      const prices = {};
      
      // Fetch prices for all symbols
      await Promise.all(
        symbols.map(async (symbol) => {
          try {
            const response = await this.makeAPIRequest(ALPHA_VANTAGE_BASE_URL, {
              function: 'GLOBAL_QUOTE',
              symbol: symbol,
              apikey: encodeURIComponent(ALPHA_VANTAGE_API_KEY)
            }, 10000);

            const quote = response.data['Global Quote'];

            if (!quote || !quote['01. symbol']) {
              console.log(`No data for ${symbol}, using mock price`);
              const mockData = this.getMockStock(symbol);
              prices[symbol] = mockData.price;
            } else {
              const price = parseFloat(quote['05. price']);
              if (price > 0) {
                prices[symbol] = price;
              } else {
                console.log(`Invalid price ${price} for ${symbol}, using mock price`);
                const mockData = this.getMockStock(symbol);
                prices[symbol] = mockData.price;
              }
            }
          } catch (error) {
            console.error(`Error fetching ${symbol}:`, error.message);
            const mockData = this.getMockStock(symbol);
            prices[symbol] = mockData.price;
          }
        })
      );

      return prices;
    } catch (error) {
      console.error('Error fetching current prices:', error);
      // Return mock prices as fallback
      const mockPrices = {};
      symbols.forEach(symbol => {
        const mockData = this.getMockStock(symbol);
        mockPrices[symbol] = mockData.price;
      });
      return mockPrices;
    }
  }

  // Fallback mock data - static method
  getMockStock(symbol) {
    const mockData = {
      'AAPL': { name: 'Apple Inc.', price: 175.43, change: 2.34, changePercent: 1.35 },
      'GOOGL': { name: 'Alphabet Inc.', price: 142.65, change: -1.23, changePercent: -0.85 },
      'MSFT': { name: 'Microsoft Corporation', price: 378.91, change: 5.67, changePercent: 1.52 },
      'TSLA': { name: 'Tesla, Inc.', price: 238.45, change: -3.21, changePercent: -1.33 },
      'NVDA': { name: 'NVIDIA Corporation', price: 875.32, change: 12.45, changePercent: 1.44 },
      'AMZN': { name: 'Amazon.com Inc.', price: 178.23, change: 1.89, changePercent: 1.07 },
      'META': { name: 'Meta Platforms Inc.', price: 485.67, change: -2.34, changePercent: -0.48 },
      'NFLX': { name: 'Netflix Inc.', price: 623.45, change: 8.76, changePercent: 1.42 },
      'AMD': { name: 'Advanced Micro Devices Inc.', price: 122.84, change: -2.15, changePercent: -1.72 },
      'INTC': { name: 'Intel Corporation', price: 21.45, change: 0.32, changePercent: 1.51 },
      'CRM': { name: 'Salesforce Inc.', price: 234.67, change: 4.23, changePercent: 1.84 },
      'ORCL': { name: 'Oracle Corporation', price: 98.76, change: 1.45, changePercent: 1.49 },
      'CSCO': { name: 'Cisco Systems Inc.', price: 45.23, change: -0.67, changePercent: -1.46 },
      'ADBE': { name: 'Adobe Inc.', price: 567.89, change: 8.92, changePercent: 1.60 },
      'IBM': { name: 'International Business Machines', price: 156.78, change: 2.34, changePercent: 1.52 },
      'UBER': { name: 'Uber Technologies Inc.', price: 67.45, change: -1.23, changePercent: -1.79 },
      'SPOT': { name: 'Spotify Technology S.A.', price: 345.67, change: 5.43, changePercent: 1.60 },
      'PYPL': { name: 'PayPal Holdings Inc.', price: 78.90, change: 1.23, changePercent: 1.58 },
      'SQ': { name: 'Block Inc.', price: 89.12, change: -1.45, changePercent: -1.60 },
      'SHOP': { name: 'Shopify Inc.', price: 123.45, change: 3.21, changePercent: 2.67 }
    };

    const data = mockData[symbol] || { name: symbol, price: 100, change: 0, changePercent: 0 };
    return {
      symbol,
      name: data.name,
      price: data.price + (Math.random() - 0.5) * 2,
      change: data.change + (Math.random() - 0.5) * 0.5,
      changePercent: data.changePercent + (Math.random() - 0.5) * 0.2,
      volume: Math.floor(Math.random() * 10000000),
      lastUpdated: new Date().toISOString()
    };
  }

  // Get stock name from symbol - static method
  getStockName(symbol) {
    const names = {
      'AAPL': 'Apple Inc.',
      'GOOGL': 'Alphabet Inc.',
      'MSFT': 'Microsoft Corporation',
      'TSLA': 'Tesla, Inc.',
      'NVDA': 'NVIDIA Corporation',
      'AMZN': 'Amazon.com Inc.',
      'META': 'Meta Platforms Inc.',
      'NFLX': 'Netflix Inc.',
      'AMD': 'Advanced Micro Devices Inc.',
      'INTC': 'Intel Corporation',
      'CRM': 'Salesforce Inc.',
      'ORCL': 'Oracle Corporation',
      'CSCO': 'Cisco Systems Inc.',
      'ADBE': 'Adobe Inc.',
      'IBM': 'International Business Machines',
      'UBER': 'Uber Technologies Inc.',
      'SPOT': 'Spotify Technology S.A.',
      'PYPL': 'PayPal Holdings Inc.',
      'SQ': 'Block Inc.',
      'SHOP': 'Shopify Inc.'
    };
    return names[symbol] || symbol;
  }

  // Generate mock OHLC data for fallback
  getMockOHLCData(symbol, interval = 'daily') {
    const mockData = [];
    const basePrice = this.getMockStock(symbol).price;
    let periods;

    switch (interval.toLowerCase()) {
      case 'weekly':
        periods = 52; // 52 weeks
        break;
      case 'monthly':
        periods = 12; // 12 months
        break;
      case 'daily':
      default:
        periods = 30; // 30 days
        break;
    }

    let currentPrice = basePrice;

    for (let i = periods; i >= 0; i--) {
      const date = new Date();

      // Calculate date properly without overflow
      if (interval === 'weekly') {
        date.setTime(date.getTime() - (i * 7 * 24 * 60 * 60 * 1000)); // i weeks in milliseconds
      } else if (interval === 'monthly') {
        date.setTime(date.getTime() - (i * 30 * 24 * 60 * 60 * 1000)); // i months (approx 30 days) in milliseconds
      } else {
        date.setTime(date.getTime() - (i * 24 * 60 * 60 * 1000)); // i days in milliseconds
      }

      // Generate OHLC data with some volatility
      const volatility = currentPrice * 0.05; // 5% volatility
      const open = currentPrice + (Math.random() - 0.5) * volatility;
      const close = open + (Math.random() - 0.5) * volatility;
      const high = Math.max(open, close) + Math.random() * volatility * 0.5;
      const low = Math.min(open, close) - Math.random() * volatility * 0.5;
      const volume = Math.floor(Math.random() * 10000000) + 1000000;

      mockData.push({
        date: date.toISOString().split('T')[0],
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        adjustedClose: parseFloat(close.toFixed(2)),
        volume: volume
      });

      // Update current price for next iteration
      currentPrice = close;
    }

    return {
      symbol: symbol.toUpperCase(),
      interval,
      data: mockData.sort((a, b) => new Date(a.date) - new Date(b.date))
    };
  }
}

module.exports = new StockController();
