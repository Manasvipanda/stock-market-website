# Dashboard Real-Time Data Testing Plan

## Issues to Investigate
- Dashboard keeps loading whole page instead of showing real-time data
- WebSocket connection stability
- Data fetching and update mechanisms
- UI responsiveness during updates

## Testing Checklist

### Backend Testing
- [ ] Verify backend server starts correctly on port 5000
- [ ] Verify WebSocket server initializes on /ws/stocks path
- [ ] Test WebSocket connection handling and client management
- [ ] Verify price update broadcasting every 30 seconds
- [ ] Test price change threshold filtering (>0.5%)
- [ ] Verify mock data fallback when API fails

### Frontend Testing
- [ ] Verify React app builds and starts correctly
- [ ] Test dashboard route accessibility
- [ ] Verify WebSocketService singleton instantiation
- [ ] Test initial dashboard data loading
- [ ] Verify WebSocket connection establishment
- [ ] Test real-time price updates display
- [ ] Verify debounced updates (2-second delay)
- [ ] Test error handling and loading states
- [ ] Verify UI doesn't reload entire page on updates

### Integration Testing
- [ ] Test full user flow: login → dashboard → real-time updates
- [ ] Verify portfolio data loads correctly
- [ ] Test WebSocket subscription to portfolio symbols
- [ ] Verify price updates reflect in portfolio calculations
- [ ] Test connection recovery after disconnection
- [ ] Verify no memory leaks or multiple connections

### Error Scenarios
- [ ] Test behavior when backend is unavailable
- [ ] Test WebSocket connection failures
- [ ] Test API failures with retry logic
- [ ] Test authentication failures
- [ ] Verify graceful degradation

### Performance Testing
- [ ] Monitor memory usage during extended use
- [ ] Verify no excessive re-renders
- [ ] Test with multiple portfolio stocks
- [ ] Verify update frequency doesn't cause UI lag

## Expected Results
- Dashboard loads within 3 seconds
- WebSocket connects successfully
- Real-time updates appear without page reload
- UI remains responsive during updates
- Error states display appropriate messages
- Connection recovers automatically on failure
