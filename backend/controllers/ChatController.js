const AIStockService = require('../services/AIStockService');

class ChatController {
  async chat(req, res) {
    try {
      const { message, context } = req.body;
      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Basic website-related question handling
      const basicResponses = {
        'hi': 'Hello! How can I assist you today?',
        'hello': 'Hello! How can I assist you today?',
        'hey': 'Hey there! How can I help you?',
        'what is this website': 'This website provides stock market information, portfolio management, and trading features.',
        'how to use this website': 'You can search for stocks, view your portfolio, trade stocks, and get market updates.',
        'who developed this website': 'This website was developed by TradeMark Inc.',
        'what can you do': 'I can help answer questions about this website and assist with stock market information.',
        'help': 'You can ask me about the website features, stock information, or how to trade.',
        'what is trademark': 'TradeMark is a stock market website where you can track stocks, manage portfolios, and trade.',
        'how does it work': 'You can search for stocks, view detailed charts, manage your portfolio, and execute trades during market hours.',
        'what features': 'Features include stock search, portfolio tracking, real-time updates, trading, and market analysis.',
        'login': 'To login, click the Login button and enter your credentials.',
        'signup': 'To sign up, click the Signup button and create an account.',
        'portfolio': 'Your portfolio shows your holdings, gains/losses, and allows you to trade stocks.',
        'dashboard': 'The dashboard displays your portfolio overview, recent trades, and market status.',
        'trading': 'You can buy and sell stocks through the trading section in your dashboard.',
        'stocks': 'Search for stocks by symbol to view detailed information and charts.',
        'how to buy stocks': 'To buy stocks, go to your dashboard, click the "Trade" button on any stock, select "buy", enter the number of shares and price, then confirm.',
        'how to sell stocks': 'To sell stocks, go to your portfolio, select a stock you own, click "Trade", choose "sell", enter the shares to sell, and confirm.',
        'what is a stock': 'A stock represents ownership in a company. You can buy and sell shares to potentially profit from price changes.',
        'how to search stocks': 'Use the search bar to enter a stock symbol (like AAPL for Apple) or company name to find and view stock information.',
        'market hours': 'Stock markets are typically open Monday-Friday, 9:30 AM - 4:00 PM Eastern Time.',
        'real time updates': 'The website provides real-time stock prices and updates during market hours.',
        'charts': 'View detailed price charts with various timeframes and technical indicators for each stock.',
        'account': 'Create an account to track your portfolio, execute trades, and manage your investments.',
        'password': 'If you forgot your password, use the reset password link on the login page.',
        'support': 'For technical support, please contact our support team through the help section.',
        'fees': 'Trading fees vary by broker. Check your account details for current fee schedules.',
        'risk': 'Stock trading involves risk. Past performance does not guarantee future results. Invest wisely.',
        'dividends': 'Some stocks pay dividends. Check individual stock details for dividend information.',
        'ipo': 'Initial Public Offerings are when companies first go public. You can trade IPO stocks once they\'re available.',
        'etf': 'ETFs are exchange-traded funds that track indices, sectors, or commodities.',
        'crypto': 'This platform focuses on traditional stocks. For cryptocurrency information, consider specialized platforms.',
        'options': 'Options trading is not currently available on this platform.',
        'futures': 'Futures trading is not currently available on this platform.',
        'forex': 'Foreign exchange trading is not available on this platform.',
        'news': 'Stock market news and updates are available in the market section.',
        'analysis': 'Technical analysis tools and indicators are available on stock detail pages.',
        'watchlist': 'Create a watchlist to track stocks you\'re interested in without owning them.',
        'alerts': 'Set price alerts to get notified when stocks reach certain price levels.',
        'mobile': 'The website is responsive and works on mobile devices.',
        'security': 'Your account is secured with encryption and secure authentication.',
        'demo': 'Try the demo account to practice trading without real money.',
        'tutorial': 'Check the help section for tutorials on using the platform.',
        'contact': 'Contact us through the support page for any questions.',
        'about': 'TradeMark is a comprehensive stock trading platform for investors of all levels.',
        'mission': 'Our mission is to make stock trading accessible and educational for everyone.',
        'team': 'Our team consists of experienced traders, developers, and financial experts.',
        'careers': 'Check our careers page for job opportunities.',
        'privacy': 'Your privacy is important. Review our privacy policy for details.',
        'terms': 'Please read our terms of service before using the platform.',
        'disclaimer': 'This platform is for educational and informational purposes. Not financial advice.',
      };

      const lowerMessage = message.toLowerCase().trim();

      for (const key in basicResponses) {
        if (lowerMessage.includes(key) || key.includes(lowerMessage)) {
          return res.json({ reply: basicResponses[key] });
        }
      }

      const response = await AIStockService.chatWithAI(message, context || {});
      if (response.error) {
        // Intelligent fallback response based on keywords
        const fallbackReply = this.getIntelligentFallback(message);
        return res.json({ reply: fallbackReply });
      }

      // Ensure response is a string reply
      let replyText = '';
      if (typeof response === 'string') {
        replyText = response;
      } else if (response && typeof response === 'object') {
        replyText = response.reply || response.message || JSON.stringify(response);
      } else {
        replyText = "I'm here to help with questions about this website. You can ask about features, how to use it, or stock information.";
      }
      res.json({ reply: replyText });
    } catch (error) {
      console.error('ChatController error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  getIntelligentFallback(message) {
    const lowerMessage = message.toLowerCase();

    // Check for specific keywords and provide relevant responses
    if (lowerMessage.includes('buy') || lowerMessage.includes('purchase') || lowerMessage.includes('invest')) {
      return "To buy stocks on this platform, go to your dashboard and click the 'Trade' button on any stock. Select 'buy', enter the number of shares and price per share, then confirm your order. Make sure you have sufficient funds in your account.";
    }

    if (lowerMessage.includes('sell') || lowerMessage.includes('sale')) {
      return "To sell stocks, navigate to your portfolio and select a stock you own. Click the 'Trade' button, choose 'sell', enter the number of shares you want to sell, and confirm the transaction.";
    }

    if (lowerMessage.includes('price') || lowerMessage.includes('value') || lowerMessage.includes('worth')) {
      return "Stock prices are displayed in real-time during market hours. You can view current prices on the dashboard, search for specific stocks, or check your portfolio for your holdings' values.";
    }

    if (lowerMessage.includes('chart') || lowerMessage.includes('graph') || lowerMessage.includes('trend')) {
      return "Detailed price charts are available for each stock. You can view different timeframes, technical indicators, and candlestick patterns to analyze price movements and trends.";
    }

    if (lowerMessage.includes('portfolio') || lowerMessage.includes('holdings') || lowerMessage.includes('investments')) {
      return "Your portfolio shows all your stock holdings, including current values, gains/losses, and performance metrics. You can access it from the main navigation menu.";
    }

    if (lowerMessage.includes('market') || lowerMessage.includes('open') || lowerMessage.includes('close') || lowerMessage.includes('hours')) {
      return "Stock markets are typically open Monday through Friday from 9:30 AM to 4:00 PM Eastern Time. The platform provides real-time updates during these hours.";
    }

    if (lowerMessage.includes('fee') || lowerMessage.includes('cost') || lowerMessage.includes('commission')) {
      return "Trading fees and commissions vary by broker and account type. You can find detailed fee information in your account settings or contact support for specific rates.";
    }

    if (lowerMessage.includes('account') || lowerMessage.includes('profile') || lowerMessage.includes('settings')) {
      return "You can manage your account settings, update your profile, and view account information through the profile section. This includes security settings, notification preferences, and account details.";
    }

    if (lowerMessage.includes('search') || lowerMessage.includes('find') || lowerMessage.includes('look')) {
      return "Use the search bar at the top of the page to find stocks by symbol (like AAPL) or company name. The search will show matching results with current prices and basic information.";
    }

    if (lowerMessage.includes('news') || lowerMessage.includes('update') || lowerMessage.includes('information')) {
      return "Market news and updates are available in the market section. You can also view company-specific news on individual stock detail pages.";
    }

    if (lowerMessage.includes('technical') || lowerMessage.includes('analysis') || lowerMessage.includes('indicator')) {
      return "Technical analysis tools including various indicators (moving averages, RSI, MACD, etc.) are available on stock detail pages to help with your trading decisions.";
    }

    if (lowerMessage.includes('watchlist') || lowerMessage.includes('favorite') || lowerMessage.includes('track')) {
      return "Create a watchlist to track stocks you're interested in. You can add stocks to your watchlist from search results or stock detail pages, and monitor their performance without owning them.";
    }

    if (lowerMessage.includes('alert') || lowerMessage.includes('notification') || lowerMessage.includes('notify')) {
      return "Set price alerts to get notified when stocks reach specific price levels. You can configure alerts in your account settings or on individual stock pages.";
    }

    if (lowerMessage.includes('mobile') || lowerMessage.includes('phone') || lowerMessage.includes('app')) {
      return "The platform is fully responsive and works on mobile devices and tablets. You can access all features including trading, portfolio management, and market data on the go.";
    }

    if (lowerMessage.includes('security') || lowerMessage.includes('safe') || lowerMessage.includes('secure')) {
      return "Your account security is our top priority. We use industry-standard encryption, secure authentication, and follow best practices to protect your data and transactions.";
    }

    if (lowerMessage.includes('demo') || lowerMessage.includes('practice') || lowerMessage.includes('test')) {
      return "Try our demo account to practice trading with virtual money. This is a great way to learn the platform and test strategies without risking real funds.";
    }

    if (lowerMessage.includes('support') || lowerMessage.includes('help') || lowerMessage.includes('contact')) {
      return "For additional support, please visit our help section, check the FAQ, or contact our support team through the contact page. We're here to help!";
    }

    // Default fallback for unrecognized queries
    return "I'm here to help with questions about this stock trading platform! You can ask me about buying/selling stocks, portfolio management, market features, account settings, or general trading information. What would you like to know?";
  }
}

module.exports = new ChatController();
