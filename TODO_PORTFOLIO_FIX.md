# Portfolio Add Stock Fix

## Issue
Stocks cannot be added to portfolio due to market hours restrictions in buyStock endpoint

## Root Cause
Frontend QuickAddStock component uses buyStock API which has market hours validation

## Solution
Change QuickAddStock to use addStockToPortfolio API instead of buyStock

## Tasks
- [x] Update QuickAddStock.js to use addStockToPortfolio method
- [x] Ensure proper data mapping (userId, symbol, name, shares, avgPrice)
- [x] Test the fix by adding a stock to portfolio
- [x] Verify error handling works correctly
