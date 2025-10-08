# TODO: Fix Combined Stock Chart Issues

## Issues to Fix
- Candlestick chart is not visible
- Bar graph is showing as line instead of bars

## Steps to Complete
- [ ] Verify and fix Chart component's type prop and dataset types for candlestick and bar charts
- [ ] Check and fix chart data structure for candlestick (ensure correct data keys: x, o, h, l, c)
- [ ] Check and fix options for scales (time scale for candlestick, category scale for bar)
- [ ] Investigate and fix key prop on Chart component (remove Date.now() to prevent unnecessary remounts)
- [ ] Test the fixes to ensure candlestick visibility and bar chart rendering
