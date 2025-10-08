const WebSocket = require('ws');
const http = require('http');
const StockWebSocket = require('../../backend/websocket/StockWebSocket');

describe('WebSocket Integration Tests', () => {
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

  test('should complete full connection lifecycle', (done) => {
    ws = new WebSocket(`ws://localhost:${port}`);
    
    let messagesReceived = 0;
    const expectedMessages = ['connection_established', 'initial_data', 'price_update'];
    
    ws.on('message', (data) => {
      const message = JSON.parse(data);
      
      if (expectedMessages.includes(message.type)) {
        messagesReceived++;
        
        if (message.type === 'connection_established') {
          // Send subscription after connection
          ws.send(JSON.stringify({
            type: 'subscribe',
            symbols: ['AAPL', 'GOOGL'],
            connectionId: 'test-integration'
          }));
        }
      }
      
      if (messagesReceived >= 3) {
        done();
      }
    });
  });

  test('should handle multiple concurrent connections', (done) => {
    const connections = 3;
    let connectedCount = 0;
    
    for (let i = 0; i < connections; i++) {
      const client = new WebSocket(`ws://localhost:${port}`);
      
      client.on('open', () => {
        connectedCount++;
        if (connectedCount === connections) {
          const metrics = wss.getConnectionMetrics();
          expect(metrics.activeConnections).toBe(connections);
          
          // Close all connections
          wss.clients.forEach(client => client.close());
          done();
        }
      });
    }
  });

  test('should maintain connection metrics across connections', (done) => {
    const initialMetrics = wss.getConnectionMetrics();
    const initialTotal = initialMetrics.totalConnections;
    
    ws = new WebSocket(`ws://localhost:${port}`);
    
    ws.on('open', () => {
      ws.close();
    });
    
    ws.on('close', () => {
      setTimeout(() => {
        const newMetrics = wss.getConnectionMetrics();
        expect(newMetrics.totalConnections).toBe(initialTotal + 1);
        done();
      }, 100);
    });
  });

  test('should handle rapid connect/disconnect cycles', (done) => {
    let cycles = 0;
    const maxCycles = 3;
    
    function cycle() {
      if (cycles >= maxCycles) {
        const metrics = wss.getConnectionMetrics();
        expect(metrics.totalConnections).toBeGreaterThanOrEqual(maxCycles);
        done();
        return;
      }
      
      const client = new WebSocket(`ws://localhost:${port}`);
      
      client.on('open', () => {
        client.close();
      });
      
      client.on('close', () => {
        cycles++;
        setTimeout(cycle, 50);
      });
    }
    
    cycle();
  });

  test('should validate subscription data integrity', (done) => {
    ws = new WebSocket(`ws://localhost:${port}`);
    
    ws.on('message', (data) => {
      const message = JSON.parse(data);
      
      if (message.type === 'price_update') {
        expect(Array.isArray(message.data)).toBe(true);
        expect(message.data.length).toBeGreaterThan(0);
        
        const update = message.data[0];
        expect(update).toHaveProperty('symbol');
        expect(update).toHaveProperty('price');
        expect(update).toHaveProperty('lastUpdated');
        expect(typeof update.price).toBe('number');
        
        done();
      }
    });
    
    ws.on('open', () => {
      ws.send(JSON.stringify({
        type: 'subscribe',
        symbols: ['AAPL'],
        connectionId: 'test-data-integrity'
      }));
    });
  });
});
