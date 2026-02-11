import React, { useState } from 'react';

/**
 * Professional currency icons using CDN sources
 * - Crypto: cryptocurrency-icons via jsDelivr CDN
 * - Forex: country flags via flagcdn.com
 */

const CRYPTO_ICON_BASE = 'https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/svg/color';
const FLAG_ICON_BASE = 'https://flagcdn.com/w80';

// Crypto symbol to icon filename mapping
const CRYPTO_ICONS: Record<string, string> = {
  BTC: 'btc', ETH: 'eth', BNB: 'bnb', SOL: 'sol', XRP: 'xrp',
  ADA: 'ada', DOGE: 'doge', DOT: 'dot', MATIC: 'matic', LTC: 'ltc',
  LINK: 'link', AVAX: 'avax', ATOM: 'atom', UNI: 'uni', SHIB: 'shib',
  TRX: 'trx', NEAR: 'near', FTM: 'ftm', ALGO: 'algo', APE: 'ape',
  USDT: 'usdt', USDC: 'usdc',
};

// Forex currency to country flag code mapping
const FOREX_FLAGS: Record<string, string> = {
  USD: 'us', EUR: 'eu', GBP: 'gb', JPY: 'jp', AUD: 'au',
  CAD: 'ca', CHF: 'ch', NZD: 'nz', CNY: 'cn', SGD: 'sg',
  HKD: 'hk', SEK: 'se', NOK: 'no', DKK: 'dk', ZAR: 'za',
  INR: 'in', BRL: 'br', MXN: 'mx', KRW: 'kr', TRY: 'tr',
};

// Background colors per symbol
const BG_COLORS: Record<string, string> = {
  BTC: 'bg-amber-500/15', ETH: 'bg-purple-500/15', BNB: 'bg-yellow-500/15',
  SOL: 'bg-gradient-to-br from-purple-500/15 to-cyan-500/15',
  XRP: 'bg-slate-400/15', ADA: 'bg-blue-500/15', DOGE: 'bg-yellow-400/15',
  DOT: 'bg-pink-500/15', MATIC: 'bg-purple-600/15', LTC: 'bg-gray-400/15',
  LINK: 'bg-blue-400/15', AVAX: 'bg-red-500/15',
  EUR: 'bg-blue-600/15', GBP: 'bg-indigo-500/15', USD: 'bg-emerald-500/15',
  JPY: 'bg-red-400/15', AUD: 'bg-yellow-600/15', CAD: 'bg-red-500/15',
  CHF: 'bg-red-600/15', NZD: 'bg-cyan-500/15',
};

const FALLBACK_COLORS: Record<string, string> = {
  BTC: 'text-amber-500', ETH: 'text-purple-500', BNB: 'text-yellow-500',
  SOL: 'text-purple-400', XRP: 'text-slate-400', ADA: 'text-blue-500',
  DOGE: 'text-yellow-400', DOT: 'text-pink-500',
  EUR: 'text-blue-500', GBP: 'text-indigo-400', USD: 'text-emerald-500',
  JPY: 'text-red-400', AUD: 'text-yellow-500',
};

function getBaseSymbol(symbol: string): string {
  const cleaned = symbol.startsWith('OTC-') ? symbol.replace('OTC-', '') : symbol;
  return cleaned.split('/')[0].toUpperCase();
}

function getIconUrl(base: string): string | null {
  const cryptoKey = CRYPTO_ICONS[base];
  if (cryptoKey) return `${CRYPTO_ICON_BASE}/${cryptoKey}.svg`;
  
  const flagKey = FOREX_FLAGS[base];
  if (flagKey) return `${FLAG_ICON_BASE}/${flagKey}.png`;
  
  return null;
}

export function getCurrencyInfo(symbol: string) {
  const base = getBaseSymbol(symbol);
  const isOTC = symbol.startsWith('OTC-');
  const bg = BG_COLORS[base] || 'bg-primary/15';
  const fallbackColor = FALLBACK_COLORS[base] || 'text-primary';
  const iconUrl = getIconUrl(base);
  return { base, isOTC, bg, fallbackColor, iconUrl };
}

interface CurrencyIconProps {
  symbol: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = {
  xs: { container: 'w-6 h-6', img: 'w-4 h-4', text: 'text-[9px]' },
  sm: { container: 'w-7 h-7', img: 'w-5 h-5', text: 'text-[10px]' },
  md: { container: 'w-10 h-10', img: 'w-6 h-6', text: 'text-xs' },
  lg: { container: 'w-12 h-12', img: 'w-7 h-7', text: 'text-sm' },
};

const CurrencyIcon: React.FC<CurrencyIconProps> = ({ symbol, size = 'md', className = '' }) => {
  const { base, bg, fallbackColor, iconUrl } = getCurrencyInfo(symbol);
  const s = sizeMap[size];
  const [imgError, setImgError] = useState(false);

  return (
    <div className={`${s.container} rounded-full flex items-center justify-center ${bg} shrink-0 ${className}`}>
      {iconUrl && !imgError ? (
        <img
          src={iconUrl}
          alt={base}
          className={`${s.img} rounded-full object-contain`}
          onError={() => setImgError(true)}
          loading="lazy"
        />
      ) : (
        <span className={`${s.text} font-bold ${fallbackColor}`}>{base.slice(0, 3)}</span>
      )}
    </div>
  );
};

export default CurrencyIcon;
