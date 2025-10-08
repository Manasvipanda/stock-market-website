const WebSocket = require('ws');
const StockWebSocket = require('./websocket/StockWebSocket');

console.log('Testing WebSocket server setup...');

// Mock server for testing
const mockServer = { on: () => {} };
const wsServer = new StockWebSocket(mockServer);

console.log('WebSocket server initialized successfully');
console.log('Subscribed symbols:', Array.from(wsServer.subscribedSymbols));
console.log('Price update interval:', wsServer.priceUpdateInterval ? 'Active' : 'Inactive');

// Test mock data generation
const mockData = wsServer.getMockStockData('AAPL');
console.log('Mock data for AAPL:', JSON.stringify(mockData, null, 2));

// Test subscription
wsServer.subscribeToSymbols(wsServer.clients.get('test'), ['AAPL', 'GOOGL']);
console.log('After subscription - Subscribed symbols:', Array.from(wsServer.subscribedSymbols));
console.log('Price update interval after subscription:', wsServer.priceUpdateInterval ? 'Active' : 'Inactive');

console.log('Backend WebSocket server test completed successfully');
