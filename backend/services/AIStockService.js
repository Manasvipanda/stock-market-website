const axios = require('axios');
const NodeCache = require('node-cache');

class AIStockService {
  constructor() {
    this.cache = new NodeCache({ stdTTL: 300 }); // 5 minute cache
    this.baseURL = process.env.AI_SERVICE_URL || 'http://localhost:8080';
    this.modelName = process.env.AI_MODEL_NAME || 'blackbox-base';
    this.maxRetries = 3;
    this.retryDelay = 1000; // 1 second
  }

  async analyzeStock(symbol, data) {
    const cacheKey = `analysis_${symbol}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached) {
      console.log(`Returning cached analysis for ${symbol}`);
      return cached;
    }

    try {
      const analysis = await this.makeAIRequest('/analyze', {
        symbol,
        data,
        model: this.modelName
      });
      
      this.cache.set(cacheKey, analysis);
      return analysis;
    } catch (error) {
      console.error(`AI analysis failed for ${symbol}:`, error.message);
      return this.getFallbackAnalysis(symbol, data);
    }
  }

  async chatWithAI(message, context = {}) {
    const cacheKey = `chat_${message}`;
    const cached = this.cache.get(cacheKey);

    if (cached) {
      console.log(`Returning cached chat response for message: ${message}`);
      return cached;
    }

    try {
      const response = await this.makeAIRequest('/chat', {
        message,
        context,
        model: this.modelName
      });

      this.cache.set(cacheKey, response);
      return response;
    } catch (error) {
      console.error('AI chat failed:', error.message);
      return { error: 'AI chat service is currently unavailable. Please try again later.' };
    }
  }

  async getStockRecommendations(portfolio, marketData) {
    const cacheKey = `recommendations_${JSON.stringify(portfolio)}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached) {
      return cached;
    }

    try {
      const recommendations = await this.makeAIRequest('/recommendations', {
        portfolio,
        marketData,
        model: this.modelName
      });
      
      this.cache.set(cacheKey, recommendations);
      return recommendations;
    } catch (error) {
      console.error('AI recommendations failed:', error.message);
      return this.getFallbackRecommendations(portfolio, marketData);
    }
  }

  async makeAIRequest(endpoint, data) {
    const url = `${this.baseURL}${endpoint}`;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await axios.post(url, data, {
          timeout: 10000,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.AI_API_KEY || ''}`
          }
        });
        
        return response.data;
      } catch (error) {
        if (error.response?.status === 429) {
          console.log(`AI service unavailable (429), attempt ${attempt}/${this.maxRetries}`);
          
          if (attempt === this.maxRetries) {
            throw new Error('AI service temporarily unavailable');
          }
          
          await this.delay(this.retryDelay * attempt);
          continue;
        }
        
        throw error;
      }
    }
  }

  async getFallbackAnalysis(symbol, data) {
    // Simple fallback analysis based on price trends
    const price = data.price || 0;
    const change = data.change || 0;
    const changePercent = data.changePercent || 0;
    
    let sentiment = 'neutral';
    let confidence = 0.5;
    
    if (changePercent > 2) {
      sentiment = 'bullish';
      confidence = Math.min(0.8, changePercent / 10);
    } else if (changePercent < -2) {
      sentiment = 'bearish';
      confidence = Math.min(0.8, Math.abs(changePercent) / 10);
    }
    
    return {
      symbol,
      sentiment,
      confidence,
      reasoning: `Based on ${changePercent.toFixed(2)}% price change`,
      recommendation: this.getRecommendationFromSentiment(sentiment, confidence),
      fallback: true
    };
  }

  async getFallbackRecommendations(portfolio, marketData) {
    // Simple fallback recommendations
    const recommendations = [];
    
    if (portfolio && portfolio.length > 0) {
      portfolio.forEach(stock => {
        if (stock.gainLossPercent > 10) {
          recommendations.push({
            symbol: stock.symbol,
            action: 'hold',
            reasoning: 'Strong performance, consider taking profits',
            confidence: 0.7
          });
        } else if (stock.gainLossPercent < -10) {
          recommendations.push({
            symbol: stock.symbol,
            action: 'review',
            reasoning: 'Significant loss, consider stop-loss',
            confidence: 0.8
          });
        }
      });
    }
    
    return {
      recommendations,
      fallback: true
    };
  }

  async getRecommendationFromSentiment(sentiment, confidence) {
    const recommendations = {
      bullish: 'buy',
      bearish: 'sell',
      neutral: 'hold'
    };
    
    return {
      action: recommendations[sentiment] || 'hold',
      confidence,
      reasoning: `Sentiment analysis: ${sentiment}`
    };
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async healthCheck() {
    try {
      const response = await axios.get(`${this.baseURL}/health`, {
        timeout: 5000
      });
      return response.data.status === 'healthy';
    } catch (error) {
      console.error('AI service health check failed:', error.message);
      return false;
    }
  }
}

module.exports = new AIStockService();
