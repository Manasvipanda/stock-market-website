const WebSocket = require('ws');
const axios = require('axios');

class StockWebSocket {
  constructor(server, path = '/ws/stocks') {
    this.wss = new WebSocket.Server({
      server,
      path,
      perSocketPingInterval: 30000, // Ping every 30 seconds
      perSocketPingTimeout: 5000   // Timeout after 5 seconds of no pong
    });
    this.clients = new Map();
    this.subscribedSymbols = new Set();
    this.priceUpdateInterval = null;
    this.alphaVantageApiKey = process.env.ALPHA_VANTAGE_API_KEY || 'demo';

    this.setupWebSocket();
  }

  setupWebSocket() {
    this.wss.on('connection', (ws, req) => {
      const clientId = this.generateClientId();
      this.clients.set(clientId, ws);
      
      console.log(`Client ${clientId} connected`);
      
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          this.handleMessage(clientId, data);
        } catch (error) {
          console.error('Error parsing message:', error);
        }
      });
      
      ws.on('close', () => {
        console.log(`Client ${clientId} disconnected`);
        this.clients.delete(clientId);
        this.cleanupClientSubscriptions(clientId);
      });
      
      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
      
      // Send welcome message
      ws.send(JSON.stringify({
        type: 'connection_status',
        message: 'Connected to stock WebSocket',
        clientId
      }));
    });
  }

  handleMessage(clientId, data) {
    const ws = this.clients.get(clientId);
    if (!ws) return;

    switch (data.type) {
      case 'subscribe':
        this.subscribeToSymbols(clientId, data.symbols);
        break;
      case 'unsubscribe':
        this.unsubscribeFromSymbols(clientId, data.symbols);
        break;
      case 'ping':
        // Respond to heartbeat ping with pong
        ws.send(JSON.stringify({
          type: 'pong',
          timestamp: new Date().toISOString()
        }));
        break;
      default:
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Unknown message type'
        }));
    }
  }

  subscribeToSymbols(clientId, symbols) {
    symbols.forEach(symbol => {
      if (!this.subscribedSymbols.has(symbol)) {
        this.subscribedSymbols.add(symbol);
      }
    });
    
    this.startPriceUpdates();
  }

  unsubscribeFromSymbols(clientId, symbols) {
    symbols.forEach(symbol => {
      this.subscribedSymbols.delete(symbol);
    });
    
    if (this.subscribedSymbols.size === 0) {
      this.stopPriceUpdates();
    }
  }


  startPriceUpdates() {
    if (this.priceUpdateInterval) return;

    this.priceUpdateInterval = setInterval(() => {
      this.updateStockPrices();
    }, 30000); // Update every 30 seconds
  }

  async updateStockPrices() {
    if (this.subscribedSymbols.size === 0) return;

    const symbols = Array.from(this.subscribedSymbols);

    try {
      const updates = await Promise.all(
        symbols.map(async (symbol) => {
          try {
            if (this.alphaVantageApiKey === 'demo') {
              // Mock data for demo with reduced volatility
              return this.getMockStockData(symbol);
            }

            const response = await axios.get('https://www.alphavantage.co/query', {
              params: {
                function: 'GLOBAL_QUOTE',
                symbol: symbol,
                apikey: this.alphaVantageApiKey
              },
              timeout: 5000
            });

            const quote = response.data['Global Quote'];

            if (!quote || !quote['01. symbol']) {
              return this.getMockStockData(symbol);
            }

            // Calculate price change percentage
            const newPrice = parseFloat(quote['05. price']);
            const oldPrice = this.previousPrices ? this.previousPrices[symbol] : null;
            const changePercent = oldPrice ? Math.abs((newPrice - oldPrice) / oldPrice) * 100 : 100;

            // Only update if price change > 0.5%
            if (changePercent < 0.5) {
              return null;
            }

            // Save new price for next comparison
            if (!this.previousPrices) {
              this.previousPrices = {};
            }
            this.previousPrices[symbol] = newPrice;

            return {
              symbol: quote['01. symbol'],
              price: newPrice,
              change: parseFloat(quote['09. change']),
              changePercent: parseFloat(quote['10. change percent'].replace('%', '')),
              volume: parseInt(quote['06. volume']),
              lastUpdated: new Date().toISOString()
            };
          } catch (error) {
            console.error(`Error fetching ${symbol}:`, error);
            return this.getMockStockData(symbol);
          }
        })
      );

      // Filter out null updates (no significant change)
      const filteredUpdates = updates.filter(update => update !== null);

      if (filteredUpdates.length > 0) {
        this.broadcastPriceUpdates(filteredUpdates);
      }
    } catch (error) {
      console.error('Error updating stock prices:', error);
    }
  }

  stopPriceUpdates() {
    if (this.priceUpdateInterval) {
      clearInterval(this.priceUpdateInterval);
      this.priceUpdateInterval = null;
    }
  }

  getMockStockData(symbol) {
    const mockData = {
      'AAPL': { price: 175.43 + (Math.random() - 0.5) * 2, change: (Math.random() - 0.5) * 2, changePercent: (Math.random() - 0.5) * 2 },
      'GOOGL': { price: 142.65 + (Math.random() - 0.5) * 2, change: (Math.random() - 0.5) * 2, changePercent: (Math.random() - 0.5) * 2 },
      'MSFT': { price: 378.91 + (Math.random() - 0.5) * 2, change: (Math.random() - 0.5) * 2, changePercent: (Math.random() - 0.5) * 2 },
      'TSLA': { price: 250.75 + (Math.random() - 0.5) * 2, change: (Math.random() - 0.5) * 2, changePercent: (Math.random() - 0.5) * 2 },
      'NVDA': { price: 875.3 + (Math.random() - 0.5) * 2, change: (Math.random() - 0.5) * 2, changePercent: (Math.random() - 0.5) * 2 },
      'AMZN': { price: 178.45 + (Math.random() - 0.5) * 2, change: (Math.random() - 0.5) * 2, changePercent: (Math.random() - 0.5) * 2 },
      'META': { price: 485.9 + (Math.random() - 0.5) * 2, change: (Math.random() - 0.5) * 2, changePercent: (Math.random() - 0.5) * 2 }
    };
    
    return mockData[symbol] || mockData['AAPL'];
  }

  broadcastPriceUpdates(updates) {
    const message = {
      type: 'price_update',
      data: updates
    };

    this.clients.forEach((ws, clientId) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
      }
    });
  }

  generateClientId() {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  cleanupClientSubscriptions(clientId) {
    // Remove client-specific subscriptions
    // This would be more complex in a real implementation
  }
}

module.exports = StockWebSocket;
