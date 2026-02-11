import React from 'react';

/**
 * Currency symbol/logo mapping
 * Uses Unicode symbols and emoji flags for visual currency identification
 */
const CURRENCY_LOGOS: Record<string, { symbol: string; bg: string; text: string }> = {
  // Crypto
  BTC:   { symbol: '₿',  bg: 'bg-amber-500/20',   text: 'text-amber-500' },
  ETH:   { symbol: 'Ξ',  bg: 'bg-purple-500/20',  text: 'text-purple-500' },
  BNB:   { symbol: '◆',  bg: 'bg-yellow-500/20',  text: 'text-yellow-500' },
  SOL:   { symbol: '◎',  bg: 'bg-gradient-to-br from-purple-500/20 to-cyan-500/20', text: 'text-purple-400' },
  XRP:   { symbol: '✕',  bg: 'bg-slate-400/20',   text: 'text-slate-400' },
  ADA:   { symbol: '₳',  bg: 'bg-blue-500/20',    text: 'text-blue-500' },
  DOGE:  { symbol: 'Ð',  bg: 'bg-yellow-400/20',  text: 'text-yellow-400' },
  DOT:   { symbol: '●',  bg: 'bg-pink-500/20',    text: 'text-pink-500' },
  MATIC: { symbol: '⬡',  bg: 'bg-purple-600/20',  text: 'text-purple-600' },
  LTC:   { symbol: 'Ł',  bg: 'bg-gray-400/20',    text: 'text-gray-400' },
  LINK:  { symbol: '⬡',  bg: 'bg-blue-400/20',    text: 'text-blue-400' },
  AVAX:  { symbol: '▲',  bg: 'bg-red-500/20',     text: 'text-red-500' },
  // Forex - using flag emojis
  EUR:   { symbol: '🇪🇺', bg: 'bg-blue-600/20',   text: 'text-blue-500' },
  GBP:   { symbol: '🇬🇧', bg: 'bg-indigo-500/20', text: 'text-indigo-400' },
  USD:   { symbol: '🇺🇸', bg: 'bg-emerald-500/20', text: 'text-emerald-500' },
  JPY:   { symbol: '🇯🇵', bg: 'bg-red-400/20',    text: 'text-red-400' },
  AUD:   { symbol: '🇦🇺', bg: 'bg-yellow-600/20', text: 'text-yellow-500' },
  CAD:   { symbol: '🇨🇦', bg: 'bg-red-500/20',    text: 'text-red-500' },
  CHF:   { symbol: '🇨🇭', bg: 'bg-red-600/20',    text: 'text-red-500' },
  NZD:   { symbol: '🇳🇿', bg: 'bg-cyan-500/20',   text: 'text-cyan-500' },
};

const OTC_STYLE = { symbol: '⊕', bg: 'bg-purple-500/20', text: 'text-purple-400' };
const DEFAULT_STYLE = { symbol: '○', bg: 'bg-primary/20', text: 'text-primary' };

export function getCurrencyInfo(symbol: string) {
  if (symbol.startsWith('OTC-')) {
    const base = symbol.replace('OTC-', '').split('/')[0].toUpperCase();
    const found = CURRENCY_LOGOS[base];
    return found ? { ...found, isOTC: true } : { ...OTC_STYLE, isOTC: true };
  }
  const base = symbol.split('/')[0].toUpperCase();
  return { ...(CURRENCY_LOGOS[base] || DEFAULT_STYLE), isOTC: false };
}

interface CurrencyIconProps {
  symbol: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-7 h-7 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
};

const CurrencyIcon: React.FC<CurrencyIconProps> = ({ symbol, size = 'md', className = '' }) => {
  const info = getCurrencyInfo(symbol);
  const sizeClass = sizeMap[size];

  return (
    <div className={`${sizeClass} rounded-full flex items-center justify-center ${info.bg} ${className}`}>
      <span className={info.text} role="img">{info.symbol}</span>
    </div>
  );
};

export default CurrencyIcon;
