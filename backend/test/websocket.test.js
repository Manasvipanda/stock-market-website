const WebSocket = require('ws');
const http = require('http');
const StockWebSocket = require('../websocket/StockWebSocket');

describe('StockWebSocket Critical Tests', () => {
  let server;
  let wss;
  let port;
  let ws;

  beforeAll((done) => {
    server = http.createServer();
    wss = new StockWebSocket(server);
    server.listen(0, () => {
      port = server.address().port;
      done();
    });
  });

  afterAll((done) => {
    server.close(done);
  });

  afterEach(() => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.close();
    }
  });

  test('should establish WebSocket connection successfully', (done) => {
    ws = new WebSocket(`ws://localhost:${port}`);
    
    ws.on('open', () => {
      expect(ws.readyState).toBe(WebSocket.OPEN);
      done();
    });
  });

  test('should send connection established message on connect', (done) => {
    ws = new WebSocket(`ws://localhost:${port}`);
    
    ws.on('message', (data) => {
      const message = JSON.parse(data);
      expect(message.type).toBe('connection_established');
      expect(message.connectionId).toBeDefined();
      expect(message.serverTime).toBeDefined();
      done();
    });
  });

  test('should handle subscription requests', (done) => {
    ws = new WebSocket(`ws://localhost:${port}`);
    
    ws.on('open', () => {
      const subscription = {
        type: 'subscribe',
        symbols: ['AAPL', 'GOOGL'],
        connectionId: 'test-connection'
      };
      ws.send(JSON.stringify(subscription));
    });

    ws.on('message', (data) => {
      const message = JSON.parse(data);
      if (message.type === 'price_update') {
        expect(Array.isArray(message.data)).toBe(true);
        expect(message.data.length).toBeGreaterThan(0);
        done();
      }
    });
  });

  test('should handle malformed messages gracefully', (done) => {
    ws = new WebSocket(`ws://localhost:${port}`);
    
    ws.on('open', () => {
      ws.send('invalid json');
    });

    ws.on('message', (data) => {
      const message = JSON.parse(data);
      if (message.type === 'error') {
        expect(message.error).toBe('Invalid message format');
        done();
      }
    });
  });

  test('should track connection metrics', () => {
    const metrics = wss.getConnectionMetrics();
    expect(metrics).toHaveProperty('totalConnections');
    expect(metrics).toHaveProperty('activeConnections');
    expect(metrics).toHaveProperty('totalMessages');
    expect(metrics).toHaveProperty('totalErrors');
    expect(metrics).toHaveProperty('timestamp');
  });

  test('should send initial data on connection', (done) => {
    ws = new WebSocket(`ws://localhost:${port}`);
    
    ws.on('message', (data) => {
      const message = JSON.parse(data);
      if (message.type === 'initial_data') {
        expect(Array.isArray(message.data)).toBe(true);
        expect(message.serverTime).toBeDefined();
        done();
      }
    });
  });
});
