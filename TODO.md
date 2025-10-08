# TODO: Fix Stock API Timeouts and Websocket Issues

## Current Issues
- Stock API calls timing out at 5000ms for NVDA, ADBE, UBER
- PYPL returns no data, using mock
- Websocket clients connecting/disconnecting quickly
- Disk space full preventing npm start

## Tasks
- [ ] Increase API timeouts from 5000ms to 10000ms in StockController.js
- [ ] Add retry logic (3 attempts, exponential backoff) to StockController API calls
- [ ] Improve websocket heartbeat (ping every 10s, timeout 15s) in StockWebSocket.js
- [ ] Clear disk space to allow npm start
- [ ] Test stock API calls for reduced timeouts
- [ ] Monitor websocket connections for stability
- [ ] Verify API key configuration if issues persist
