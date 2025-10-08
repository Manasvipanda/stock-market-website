const express = require('express');
const http = require('http');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const connectDB = require('./config/db');
const StockWebSocket = require('./websocket/StockWebSocket');

// Load environment variables
dotenv.config();

// Function to start MongoDB automatically
const startMongoDB = () => {
  return new Promise((resolve, reject) => {
    const configPath = path.join(__dirname, 'scripts', 'mongod.conf');

    // Check if config file exists
    if (!fs.existsSync(configPath)) {
      console.log('MongoDB config file not found, skipping auto-start');
      resolve();
      return;
    }

    console.log('Starting MongoDB automatically...');

    const mongod = spawn('mongod', ['--config', configPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true
    });

    let started = false;

    mongod.stdout.on('data', (data) => {
      const output = data.toString();
      console.log('MongoDB:', output.trim());
      if (output.includes('waiting for connections') && !started) {
        started = true;
        console.log('✅ MongoDB started successfully');
        resolve();
      }
    });

    mongod.stderr.on('data', (data) => {
      console.error('MongoDB Error:', data.toString().trim());
    });

    mongod.on('error', (error) => {
      console.error('Failed to start MongoDB:', error.message);
      reject(error);
    });

    // Timeout after 30 seconds
    setTimeout(() => {
      if (!started) {
        console.log('MongoDB startup timeout, proceeding anyway...');
        resolve();
      }
    }, 30000);

    // Store mongod process reference for cleanup
    process.mongodProcess = mongod;
  });
};

// Start MongoDB and then connect
(async () => {
  try {
    await startMongoDB();
    await connectDB();
  } catch (error) {
    console.error('Error starting services:', error);
    process.exit(1);
  }
})();

// Initialize express app
const app = express();

// Rate limiting (disabled for testing)
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 100, // limit each IP to 100 requests per windowMs
// });
// app.use(limiter);

// Security middleware
app.use(helmet());
app.use(cors());

// Body parsing middleware
app.use(express.json({ extended: false }));

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'Stock Website API Running...' });
});

// Routes
app.use('/api/users', require('./routes/users'));
app.use('/api/stocks', require('./routes/stocks'));
app.use('/api/portfolio', require('./routes/portfolio'));
app.use('/api/chat', require('./routes/chat'));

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

// Create HTTP server and attach WebSocket
const server = http.createServer(app);
new StockWebSocket(server);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server running on ws://localhost:${PORT}`);
});

// Cleanup on process exit
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  if (process.mongodProcess) {
    console.log('Stopping MongoDB...');
    process.mongodProcess.kill();
  }
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Shutting down server...');
  if (process.mongodProcess) {
    console.log('Stopping MongoDB...');
    process.mongodProcess.kill();
  }
  process.exit(0);
});
