const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// MongoDB startup command with updated parameters to fix deprecation warnings
// Replace deprecated parameters with canonical names:
// - internalQueryCacheSize → internalQueryCacheMaxEntriesPerCollection
// - oplogSamplingLogIntervalSeconds → collectionSamplingLogIntervalSeconds
// - sslMode → tlsMode
// - wiredTigerConcurrentReadTransactions → storageEngineConcurrentReadTransactions
// - wiredTigerConcurrentWriteTransactions → storageEngineConcurrentWriteTransactions

// Adjust the dbpath and other paths according to your MongoDB installation
const dbPath = 'D:/mongodb/data'; // Update this to your actual data directory
const logPath = 'D:/mongodb/log/mongod.log'; // Update this to your actual log file path

// Ensure directories exist
if (!fs.existsSync(dbPath)) {
  fs.mkdirSync(dbPath, { recursive: true });
  console.log(`Created data directory: ${dbPath}`);
}
const logDir = path.dirname(logPath);
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
  console.log(`Created log directory: ${logDir}`);
}

const configPath = path.join(__dirname, 'mongod.conf');

// Spawn the mongod process with config file
const mongod = spawn('mongod', ['--config', configPath], { stdio: 'inherit' });

mongod.on('error', (error) => {
  console.error(`Failed to start MongoDB: ${error.message}`);
});

mongod.on('close', (code) => {
  console.log(`MongoDB process exited with code ${code}`);
});

// Keep the script running to show logs
console.log('Starting MongoDB with updated parameters...');
console.log('MongoDB is running. Press Ctrl+C to stop.');

// Note: Adjust the values for --storageEngineConcurrentReadTransactions, --storageEngineConcurrentWriteTransactions,
// --internalQueryCacheMaxEntriesPerCollection, and --collectionSamplingLogIntervalSeconds based on your requirements.
// If you don't need TLS, keep --tlsMode disabled. If you need SSL/TLS, change to 'requireTLS' or 'allowTLS'.
