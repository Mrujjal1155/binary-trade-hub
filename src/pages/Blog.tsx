import React from 'react';
import { Link } from 'react-router-dom';
import PageSEO from '@/components/PageSEO';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { Clock, ArrowRight, Flame } from 'lucide-react';

const newsArticles = [
  {
    slug: 'bitcoin-surges-past-95k-march-2026',
    title: 'Bitcoin Surges Past $95,000 as Institutional Demand Hits Record High',
    excerpt: 'Bitcoin has broken through the $95,000 resistance level today, driven by massive institutional inflows and growing ETF adoption. Analysts predict BTC could test $100K within weeks.',
    category: 'Crypto News',
    readTime: '4 min read',
    date: 'March 1, 2026',
    isNews: true,
  },
  {
    slug: 'ethereum-dencun-upgrade-impact-2026',
    title: 'Ethereum Layer-2 Fees Drop 90% After Latest Network Upgrade',
    excerpt: 'Ethereum\'s latest protocol upgrade has slashed Layer-2 transaction fees dramatically, boosting DeFi activity and driving ETH price above $4,200 today.',
    category: 'Crypto News',
    readTime: '3 min read',
    date: 'March 1, 2026',
    isNews: true,
  },
  {
    slug: 'fed-holds-rates-forex-impact',
    title: 'Fed Holds Interest Rates Steady — USD Weakens Against Major Pairs',
    excerpt: 'The Federal Reserve kept rates unchanged at 4.25%, signaling potential cuts in Q2. EUR/USD jumped to 1.0920 while GBP/USD rallied past 1.2850 on the dovish tone.',
    category: 'Forex News',
    readTime: '5 min read',
    date: 'March 1, 2026',
    isNews: true,
  },
  {
    slug: 'solana-hits-new-ath-defi-boom',
    title: 'Solana Hits New All-Time High as DeFi TVL Crosses $25 Billion',
    excerpt: 'Solana\'s price surged to $320 today as its DeFi ecosystem exploded with new protocols. SOL has outperformed most major altcoins this week with a 28% gain.',
    category: 'Crypto News',
    readTime: '4 min read',
    date: 'February 28, 2026',
    isNews: true,
  },
  {
    slug: 'eur-usd-technical-breakout-analysis',
    title: 'EUR/USD Breaks Key Resistance — Technical Analysis Points to 1.1000',
    excerpt: 'EUR/USD has broken above the 200-day moving average for the first time in months. Technical indicators suggest a bullish continuation toward the 1.1000 psychological level.',
    category: 'Forex News',
    readTime: '4 min read',
    date: 'February 28, 2026',
    isNews: true,
  },
  {
    slug: 'ripple-xrp-sec-settlement-rally',
    title: 'XRP Rallies 35% After Ripple-SEC Settlement Announcement',
    excerpt: 'Ripple and the SEC have reached a final settlement, ending years of legal uncertainty. XRP surged to $3.80, with trading volume hitting $12 billion in 24 hours.',
    category: 'Crypto News',
    readTime: '3 min read',
    date: 'February 27, 2026',
    isNews: true,
  },
];

const articles = [
  {
    slug: 'what-is-forex-trading',
    title: 'What Is Forex Trading? A Complete Beginner\'s Guide',
    excerpt: 'Learn the fundamentals of Forex trading, how currency pairs work, and why the $7.5 trillion daily Forex market is the largest financial market in the world.',
    category: 'Forex',
    readTime: '8 min read',
    date: 'February 20, 2026',
  },
  {
    slug: 'how-to-trade-bitcoin',
    title: 'How to Trade Bitcoin: Strategies for Beginners and Experts',
    excerpt: 'Discover effective Bitcoin trading strategies, technical analysis tips, and risk management techniques for both novice and experienced crypto traders.',
    category: 'Crypto',
    readTime: '10 min read',
    date: 'February 18, 2026',
  },
  {
    slug: 'binary-options-explained',
    title: 'Binary Options Explained: How Call and Put Options Work',
    excerpt: 'Understand binary options trading mechanics, how to place Call and Put trades, calculate profits, and manage risk effectively on modern trading platforms.',
    category: 'Trading',
    readTime: '7 min read',
    date: 'February 15, 2026',
  },
  {
    slug: 'crypto-market-analysis-2026',
    title: 'Crypto Market Analysis 2026: Top Coins to Watch',
    excerpt: 'An in-depth analysis of the cryptocurrency market in 2026, covering Bitcoin, Ethereum, Solana, and emerging altcoins with strong growth potential.',
    category: 'Crypto',
    readTime: '12 min read',
    date: 'February 12, 2026',
  },
  {
    slug: 'forex-technical-analysis',
    title: 'Forex Technical Analysis: Candlestick Patterns Every Trader Must Know',
    excerpt: 'Master essential candlestick patterns including Doji, Hammer, Engulfing, and Morning Star to improve your Forex trading accuracy and timing.',
    category: 'Forex',
    readTime: '9 min read',
    date: 'February 10, 2026',
  },
  {
    slug: 'copy-trading-guide',
    title: 'Copy Trading: How to Earn by Following Expert Traders',
    excerpt: 'Learn how copy trading works, how to choose the right traders to follow, and how to maximize your returns while minimizing risk on the Bitoria Option platform.',
    category: 'Trading',
    readTime: '6 min read',
    date: 'February 8, 2026',
  },
  {
    slug: 'ethereum-trading-guide',
    title: 'Ethereum Trading Guide: How to Trade ETH Profitably in 2026',
    excerpt: 'A comprehensive guide to Ethereum trading covering ETH price drivers, trading strategies, DeFi impact, and how to profit from Ethereum\'s volatility on Bitoria Option.',
    category: 'Crypto',
    readTime: '9 min read',
    date: 'January 28, 2026',
  },
  {
    slug: 'otc-markets-guide',
    title: 'OTC Markets Guide: Understanding Over-the-Counter Trading',
    excerpt: 'Learn how OTC markets work, why they offer unique trading opportunities, and how to trade OTC assets effectively with consistent profits on Bitoria Option.',
    category: 'Trading',
    readTime: '8 min read',
    date: 'January 25, 2026',
  },
  {
    slug: 'trading-tournaments-tips',
    title: 'Trading Tournament Tips: How to Win Competitions and Earn Prizes',
    excerpt: 'Discover winning strategies for trading tournaments, including bankroll management, aggressive vs conservative approaches, and how to climb the leaderboard on Bitoria Option.',
    category: 'Trading',
    readTime: '8 min read',
    date: 'January 22, 2026',
  },
  {
    slug: 'risk-management-trading',
    title: 'Risk Management in Trading: The Ultimate Guide to Protecting Your Capital',
    excerpt: 'Master the art of risk management with proven strategies like the 2% rule, position sizing, diversification, and emotional discipline to protect your trading capital.',
    category: 'Trading',
    readTime: '11 min read',
    date: 'February 5, 2026',
  },
  {
    slug: 'trading-psychology',
    title: 'Trading Psychology: How to Master Your Emotions and Trade Like a Pro',
    excerpt: 'Understand the psychological challenges of trading, overcome fear and greed, build discipline, and develop the mindset of consistently profitable traders.',
    category: 'Trading',
    readTime: '10 min read',
    date: 'February 3, 2026',
  },
  {
    slug: 'mobile-trading-tips',
    title: 'Mobile Trading Tips: How to Trade Effectively from Your Smartphone',
    excerpt: 'Discover essential tips for mobile trading, including best practices for chart analysis, trade execution, notifications, and staying profitable on the go.',
    category: 'Trading',
    readTime: '7 min read',
    date: 'February 1, 2026',
  },
];

const Blog: React.FC = () => {
  return (
    <>
      <PageSEO
        title="Blog - Forex & Crypto Trading Insights"
        description="Read the latest articles on Forex trading, cryptocurrency markets, binary options strategies, technical analysis, and trading tips from Bitoria Option experts."
        path="/blog"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]}
      />
      <Navbar />
      <main className="min-h-screen bg-background pt-20">
        <section className="container mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">Trading Blog</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Expert insights, market analysis, and trading strategies to help you become a better trader.
            </p>
          </div>

          {/* Latest News Section */}
          <div className="max-w-6xl mx-auto mb-16">
            <div className="flex items-center gap-2 mb-6">
              <Flame className="w-5 h-5 text-destructive" />
              <h2 className="text-2xl font-bold text-foreground">আজকের ক্রিপ্টো ও ফরেক্স নিউজ</h2>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-destructive/10 text-destructive animate-pulse">LIVE</span>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {newsArticles.map((article) => (
                <Link
                  key={article.slug}
                  to={`/blog/${article.slug}`}
                  className="group rounded-xl bg-card border border-destructive/20 overflow-hidden hover:border-destructive/50 transition-colors relative"
                >
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-destructive via-primary to-destructive" />
                  <div className="p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                        article.category === 'Crypto News' 
                          ? 'bg-chart-1/10 text-chart-1' 
                          : 'bg-chart-2/10 text-chart-2'
                      }`}>
                        {article.category}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" /> {article.readTime}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-foreground mb-2 group-hover:text-primary transition-colors line-clamp-2">
                      {article.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {article.excerpt}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{article.date}</span>
                      <span className="text-primary text-sm flex items-center gap-1 group-hover:gap-2 transition-all">
                        Read <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Articles Section */}
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl font-bold text-foreground mb-6">📚 ট্রেডিং গাইড ও আর্টিকেল</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {articles.map((article) => (
                <Link
                  key={article.slug}
                  to={`/blog/${article.slug}`}
                  className="group rounded-xl bg-card border border-border overflow-hidden hover:border-primary/50 transition-colors"
                >
                  <div className="p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                        {article.category}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" /> {article.readTime}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                      {article.title}
                    </h2>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                      {article.excerpt}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{article.date}</span>
                      <span className="text-primary text-sm flex items-center gap-1 group-hover:gap-2 transition-all">
                        Read More <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default Blog;
