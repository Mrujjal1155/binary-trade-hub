import React from 'react';
import { useParams, Link } from 'react-router-dom';
import PageSEO from '@/components/PageSEO';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { ArrowLeft } from 'lucide-react';

const articlesData: Record<string, { title: string; description: string; date: string; category: string; content: React.ReactNode }> = {
  'what-is-forex-trading': {
    title: 'What Is Forex Trading? A Complete Beginner\'s Guide',
    description: 'Learn the fundamentals of Forex trading, how currency pairs work, and why the Forex market is the largest financial market in the world.',
    date: 'February 20, 2026',
    category: 'Forex',
    content: (
      <div className="space-y-6">
        <p>The Foreign Exchange (Forex or FX) market is the largest and most liquid financial market in the world, with a daily trading volume exceeding $7.5 trillion. Unlike stock markets, the Forex market operates 24 hours a day, five days a week, across major financial centers in London, New York, Tokyo, and Sydney.</p>
        
        <h2 className="text-2xl font-bold text-foreground">How Does Forex Trading Work?</h2>
        <p>Forex trading involves buying one currency while simultaneously selling another. Currencies are always traded in pairs, such as EUR/USD (Euro vs US Dollar) or GBP/JPY (British Pound vs Japanese Yen). The first currency in the pair is the "base currency" and the second is the "quote currency."</p>
        <p>When you buy EUR/USD at 1.1000, you are paying 1.10 US Dollars for 1 Euro. If the price rises to 1.1050, you've made a profit of 50 pips. A pip (percentage in point) is the smallest price movement in a currency pair.</p>

        <h2 className="text-2xl font-bold text-foreground">Major Currency Pairs</h2>
        <p>The most actively traded currency pairs include:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>EUR/USD</strong> – Euro vs US Dollar (most traded pair globally)</li>
          <li><strong>GBP/USD</strong> – British Pound vs US Dollar</li>
          <li><strong>USD/JPY</strong> – US Dollar vs Japanese Yen</li>
          <li><strong>USD/CHF</strong> – US Dollar vs Swiss Franc</li>
          <li><strong>AUD/USD</strong> – Australian Dollar vs US Dollar</li>
          <li><strong>USD/CAD</strong> – US Dollar vs Canadian Dollar</li>
        </ul>

        <h2 className="text-2xl font-bold text-foreground">Why Trade Forex?</h2>
        <p>Forex trading offers several advantages over other financial markets:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>High Liquidity:</strong> With trillions traded daily, you can enter and exit positions easily.</li>
          <li><strong>24/5 Market:</strong> Trade at any time during the week, across different time zones.</li>
          <li><strong>Low Barrier to Entry:</strong> Start trading with minimal capital using platforms like Bitoria Option.</li>
          <li><strong>Profit in Both Directions:</strong> You can profit whether a currency pair goes up (Call) or down (Put).</li>
        </ul>

        <h2 className="text-2xl font-bold text-foreground">Getting Started with Forex on Bitoria Option</h2>
        <p>Bitoria Option makes Forex trading accessible to everyone. Create a free account, practice with our $10,000 demo balance, and when you're ready, start live trading with real funds. Our platform offers real-time charts, technical indicators, and trade execution in milliseconds.</p>

        <h2 className="text-2xl font-bold text-foreground">Risk Management Tips</h2>
        <p>Never invest more than you can afford to lose. Use the following strategies to manage risk:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Start with a demo account to practice without risking real money</li>
          <li>Never risk more than 2-5% of your total balance on a single trade</li>
          <li>Study technical and fundamental analysis before trading</li>
          <li>Keep a trading journal to track your performance</li>
        </ul>
      </div>
    ),
  },
  'how-to-trade-bitcoin': {
    title: 'How to Trade Bitcoin: Strategies for Beginners and Experts',
    description: 'Discover effective Bitcoin trading strategies, technical analysis tips, and risk management techniques for crypto traders.',
    date: 'February 18, 2026',
    category: 'Crypto',
    content: (
      <div className="space-y-6">
        <p>Bitcoin (BTC) remains the world's most valuable and widely traded cryptocurrency. Since its creation in 2009, Bitcoin has evolved from a niche digital asset to a mainstream financial instrument traded by millions of people and institutions worldwide.</p>

        <h2 className="text-2xl font-bold text-foreground">Understanding Bitcoin Price Movements</h2>
        <p>Bitcoin's price is driven by supply and demand dynamics, macroeconomic factors, regulatory news, institutional adoption, and market sentiment. Unlike traditional assets, Bitcoin operates 24/7, making it one of the most dynamic markets to trade.</p>

        <h2 className="text-2xl font-bold text-foreground">Trading Strategies for Bitcoin</h2>
        <h3 className="text-xl font-semibold text-foreground">1. Trend Following</h3>
        <p>Identify the overall market trend using moving averages (MA). When the price is above the 50-period MA, consider placing Call (buy) trades. When below, consider Put (sell) trades.</p>

        <h3 className="text-xl font-semibold text-foreground">2. Support and Resistance</h3>
        <p>Identify key price levels where Bitcoin historically bounces (support) or gets rejected (resistance). Trade bounces off support with Call trades and rejections at resistance with Put trades.</p>

        <h3 className="text-xl font-semibold text-foreground">3. News-Based Trading</h3>
        <p>Major news events like regulatory announcements, ETF approvals, or halving events can cause significant price movements. Stay informed and position your trades accordingly.</p>

        <h2 className="text-2xl font-bold text-foreground">Bitcoin Trading on Bitoria Option</h2>
        <p>With Bitoria Option, you can trade Bitcoin binary options with expiry times ranging from 1 minute to several hours. Earn up to 90% profit on successful trades. Use our professional charts with technical indicators like RSI, MACD, and Bollinger Bands to make informed decisions.</p>

        <h2 className="text-2xl font-bold text-foreground">Common Mistakes to Avoid</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Trading without a clear strategy or plan</li>
          <li>Risking too much capital on a single trade</li>
          <li>Letting emotions (fear/greed) drive decisions</li>
          <li>Ignoring market conditions and trading against the trend</li>
          <li>Not using a demo account to practice first</li>
        </ul>
      </div>
    ),
  },
  'binary-options-explained': {
    title: 'Binary Options Explained: How Call and Put Options Work',
    description: 'Understand binary options trading mechanics, how to place Call and Put trades, and manage risk effectively.',
    date: 'February 15, 2026',
    category: 'Trading',
    content: (
      <div className="space-y-6">
        <p>Binary options are financial instruments that allow traders to predict whether the price of an asset will go up or down within a specific time period. The term "binary" refers to the two possible outcomes: you either win a fixed profit or lose your invested amount.</p>

        <h2 className="text-2xl font-bold text-foreground">How Binary Options Work</h2>
        <p>When you place a binary options trade, you choose:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>Asset:</strong> The market you want to trade (e.g., EUR/USD, BTC/USD)</li>
          <li><strong>Direction:</strong> Call (price will go up) or Put (price will go down)</li>
          <li><strong>Amount:</strong> How much you want to invest</li>
          <li><strong>Expiry Time:</strong> When the trade closes (e.g., 1 min, 5 min, 1 hour)</li>
        </ul>
        <p>If your prediction is correct at expiry, you earn a profit (typically 70-90% of your investment). If incorrect, you lose the invested amount.</p>

        <h2 className="text-2xl font-bold text-foreground">Call vs Put Options</h2>
        <p><strong>Call Option (Higher):</strong> You predict the price will be HIGHER than the entry price at expiry. Place a Call trade when you expect bullish movement.</p>
        <p><strong>Put Option (Lower):</strong> You predict the price will be LOWER than the entry price at expiry. Place a Put trade when you expect bearish movement.</p>

        <h2 className="text-2xl font-bold text-foreground">Example Trade</h2>
        <p>You open EUR/USD at 1.1000 and place a $100 Call trade with a 5-minute expiry and 85% payout. After 5 minutes, if EUR/USD is at 1.1010 (higher than entry), you win $85 profit. If it's at 1.0990 (lower), you lose $100.</p>

        <h2 className="text-2xl font-bold text-foreground">Tips for Binary Options Trading</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Always practice on a demo account before using real money</li>
          <li>Use technical analysis to improve prediction accuracy</li>
          <li>Trade during high-liquidity sessions (London, New York overlap)</li>
          <li>Stick to a money management plan</li>
          <li>Avoid overtrading — quality over quantity</li>
        </ul>
      </div>
    ),
  },
  'crypto-market-analysis-2026': {
    title: 'Crypto Market Analysis 2026: Top Coins to Watch',
    description: 'An in-depth analysis of the cryptocurrency market in 2026, covering Bitcoin, Ethereum, Solana, and emerging altcoins.',
    date: 'February 12, 2026',
    category: 'Crypto',
    content: (
      <div className="space-y-6">
        <p>The cryptocurrency market continues to evolve rapidly in 2026. With increased institutional adoption, clearer regulations, and technological advancements, the market presents both opportunities and challenges for traders.</p>

        <h2 className="text-2xl font-bold text-foreground">Bitcoin (BTC)</h2>
        <p>Bitcoin remains the dominant cryptocurrency by market cap. The post-halving cycle continues to drive bullish sentiment, and institutional investors are accumulating through ETFs. Key resistance and support levels are being closely watched by technical analysts worldwide.</p>

        <h2 className="text-2xl font-bold text-foreground">Ethereum (ETH)</h2>
        <p>Ethereum's transition to a deflationary model after the merge continues to impact its tokenomics positively. The growing DeFi and NFT ecosystems on Ethereum, along with Layer 2 scaling solutions, make ETH a strong contender for long-term growth.</p>

        <h2 className="text-2xl font-bold text-foreground">Solana (SOL)</h2>
        <p>Solana has emerged as a major competitor to Ethereum with its high throughput and low transaction costs. The ecosystem continues to attract developers and users, particularly in the DeFi and gaming sectors.</p>

        <h2 className="text-2xl font-bold text-foreground">Trading Crypto on Bitoria Option</h2>
        <p>Bitoria Option offers binary options trading on all major cryptocurrencies. Trade BTC, ETH, SOL, and more with real-time price feeds, advanced charting tools, and fast execution. Start with a demo account to practice your crypto trading strategies.</p>

        <h2 className="text-2xl font-bold text-foreground">Key Factors to Watch in 2026</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Regulatory developments across major economies</li>
          <li>Institutional adoption and ETF inflows</li>
          <li>Bitcoin halving cycle effects on price</li>
          <li>DeFi protocol innovations and TVL growth</li>
          <li>Central Bank Digital Currencies (CBDCs) impact</li>
        </ul>
      </div>
    ),
  },
  'forex-technical-analysis': {
    title: 'Forex Technical Analysis: Candlestick Patterns Every Trader Must Know',
    description: 'Master essential candlestick patterns to improve your Forex trading accuracy and timing.',
    date: 'February 10, 2026',
    category: 'Forex',
    content: (
      <div className="space-y-6">
        <p>Technical analysis is the study of historical price movements to forecast future price direction. Candlestick patterns are one of the most powerful tools in a Forex trader's arsenal, providing visual insights into market sentiment and potential reversals.</p>

        <h2 className="text-2xl font-bold text-foreground">Understanding Candlesticks</h2>
        <p>Each candlestick represents a specific time period and shows four price points: Open, High, Low, and Close (OHLC). A green (bullish) candle means the price closed higher than it opened. A red (bearish) candle means the price closed lower.</p>

        <h2 className="text-2xl font-bold text-foreground">Essential Candlestick Patterns</h2>

        <h3 className="text-xl font-semibold text-foreground">1. Doji</h3>
        <p>A Doji forms when the open and close prices are nearly equal, creating a small body with long wicks. It signals indecision and a potential reversal, especially when it appears after a strong trend.</p>

        <h3 className="text-xl font-semibold text-foreground">2. Hammer</h3>
        <p>A Hammer has a small body at the top with a long lower wick. It appears at the bottom of a downtrend and signals a potential bullish reversal. The long lower wick shows buyers stepped in aggressively.</p>

        <h3 className="text-xl font-semibold text-foreground">3. Engulfing Pattern</h3>
        <p>A Bullish Engulfing pattern occurs when a large green candle completely covers the previous red candle. A Bearish Engulfing is the opposite. These are strong reversal signals.</p>

        <h3 className="text-xl font-semibold text-foreground">4. Morning Star / Evening Star</h3>
        <p>These are three-candle patterns. A Morning Star (bullish reversal) consists of a bearish candle, a small-bodied candle, and a bullish candle. An Evening Star is the bearish equivalent.</p>

        <h2 className="text-2xl font-bold text-foreground">Using Patterns on Bitoria Option</h2>
        <p>Bitoria Option's professional chart interface supports candlestick charts with multiple timeframes. Combined with indicators like RSI and MACD, candlestick patterns can significantly improve your trade accuracy. Practice identifying patterns on our demo account before trading live.</p>
      </div>
    ),
  },
  'copy-trading-guide': {
    title: 'Copy Trading: How to Earn by Following Expert Traders',
    description: 'Learn how copy trading works and how to maximize your returns by following successful traders on Bitoria Option.',
    date: 'February 8, 2026',
    category: 'Trading',
    content: (
      <div className="space-y-6">
        <p>Copy trading is a revolutionary approach that allows you to automatically replicate the trades of experienced, successful traders. It's perfect for beginners who want to earn while learning, and for busy professionals who don't have time to analyze markets constantly.</p>

        <h2 className="text-2xl font-bold text-foreground">How Copy Trading Works</h2>
        <p>On Bitoria Option, copy trading is simple:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Browse our list of verified expert traders with proven track records</li>
          <li>Review their performance statistics, ROI, win rate, and risk level</li>
          <li>Choose a trader to follow and set your investment amount</li>
          <li>The system automatically copies their trading activity to your account</li>
          <li>Earn profits proportional to the expert's performance</li>
        </ul>

        <h2 className="text-2xl font-bold text-foreground">Choosing the Right Trader</h2>
        <p>When selecting a trader to copy, consider:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>ROI:</strong> Look for consistent returns over time, not just short-term spikes</li>
          <li><strong>Win Rate:</strong> A high win rate indicates reliable trading decisions</li>
          <li><strong>Risk Level:</strong> Match the trader's risk profile with your comfort level</li>
          <li><strong>AUM:</strong> Assets under management shows how many others trust this trader</li>
          <li><strong>Trading History:</strong> Longer track records provide more reliable performance data</li>
        </ul>

        <h2 className="text-2xl font-bold text-foreground">Benefits of Copy Trading</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>No trading experience required — let experts trade for you</li>
          <li>Diversify by following multiple traders with different strategies</li>
          <li>Learn trading by observing how professionals make decisions</li>
          <li>Available for both real and demo accounts</li>
        </ul>

        <h2 className="text-2xl font-bold text-foreground">Getting Started</h2>
        <p>Visit the Copy Trading section on Bitoria Option, explore available traders, and start with a small investment to test the waters. You can always adjust your allocation or switch traders based on performance.</p>
      </div>
    ),
  },
};

const BlogArticle: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const article = slug ? articlesData[slug] : null;

  if (!article) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-foreground mb-4">Article Not Found</h1>
            <Link to="/blog" className="text-primary hover:underline">← Back to Blog</Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <PageSEO
        title={article.title}
        description={article.description}
        path={`/blog/${slug}`}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: article.title, path: `/blog/${slug}` },
        ]}
      />
      <Navbar />
      <main className="min-h-screen bg-background pt-20">
        <article className="container mx-auto px-4 py-16 max-w-4xl">
          <Link to="/blog" className="inline-flex items-center gap-2 text-primary hover:underline mb-8">
            <ArrowLeft className="w-4 h-4" /> Back to Blog
          </Link>

          <div className="mb-8">
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary/10 text-primary">
              {article.category}
            </span>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mt-4 mb-2">{article.title}</h1>
            <p className="text-muted-foreground text-sm">{article.date}</p>
          </div>

          <div className="text-muted-foreground leading-relaxed">
            {article.content}
          </div>

          {/* CTA */}
          <div className="mt-12 p-8 rounded-xl bg-card border border-border text-center">
            <h3 className="text-xl font-bold text-foreground mb-2">Ready to Start Trading?</h3>
            <p className="text-muted-foreground mb-4">Practice with $10,000 demo balance — no deposit required.</p>
            <a href="/signup" className="inline-flex items-center justify-center rounded-lg bg-primary text-primary-foreground px-6 py-2.5 font-semibold hover:bg-primary/90 transition-colors">
              Create Free Account
            </a>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
};

export default BlogArticle;
