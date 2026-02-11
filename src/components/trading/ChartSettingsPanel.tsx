import React, { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { 
  X, 
  Check, 
  RotateCcw,
  Palette,
  Globe,
  Sliders,
  BarChart3,
  Search,
  Clock,
  Grid3X3,
  ChevronRight,
  Sparkles,
  Monitor,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { 
  ChartSettings,
  BULLISH_COLOR_PRESETS,
  BEARISH_COLOR_PRESETS,
  TIMEZONE_OPTIONS,
  TimezoneOption,
} from '@/types/chartSettings';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';




interface ChartSettingsPanelProps {
  settings: ChartSettings;
  onBullishColorChange: (color: string) => void;
  onBearishColorChange: (color: string) => void;
  onTimezoneChange: (timezone: TimezoneOption) => void;
  onShowGridChange: (show: boolean) => void;
  onShowPriceScaleChange: (show: boolean) => void;
  onShowTimeScaleChange: (show: boolean) => void;
  onSmoothAnimationsChange: (enabled: boolean) => void;
  onCandleSpacingChange: (spacing: number) => void;
  onCandleThicknessChange: (thickness: number) => void;
  onReset: () => void;
  onClose: () => void;
  isOpen: boolean;
}

const sections = [
  { id: 'colors', label: 'Colors', icon: Palette, emoji: '🎨' },
  { id: 'timezone', label: 'Time Zone', icon: Globe, emoji: '🌍' },
  { id: 'behavior', label: 'Display', icon: Sliders, emoji: '⚙️' },
  { id: 'candles', label: 'Candles', icon: BarChart3, emoji: '📊' },
];

const ChartSettingsPanel: React.FC<ChartSettingsPanelProps> = ({
  settings,
  onBullishColorChange,
  onBearishColorChange,
  onTimezoneChange,
  onShowGridChange,
  onShowPriceScaleChange,
  onShowTimeScaleChange,
  onSmoothAnimationsChange,
  onCandleSpacingChange,
  onCandleThicknessChange,
  onReset,
  onClose,
  isOpen,
}) => {
  const isMobile = useIsMobile();
  const [activeSection, setActiveSection] = useState<string>('colors');
  const [timezoneSearch, setTimezoneSearch] = useState('');
  const [liveClock, setLiveClock] = useState<string>('--:--:--');
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  
  // Swipe gesture state
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const [touchCurrent, setTouchCurrent] = useState<number | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  
  const activeSectionIndex = useMemo(() => 
    sections.findIndex(s => s.id === activeSection), 
    [activeSection]
  );

  const handleSectionChange = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
    const idx = sections.findIndex(s => s.id === sectionId);
    if (idx >= 0 && tabRefs.current[idx]) {
      tabRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, []);

  // Swipe gesture handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    setTouchStart({ x: touch.clientX, y: touch.clientY });
    setTouchCurrent(touch.clientX);
    setIsSwiping(false);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStart) return;
    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;
    if (!isSwiping && Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
      setIsSwiping(true);
    }
    if (isSwiping) {
      e.preventDefault();
      setTouchCurrent(touch.clientX);
    }
  }, [touchStart, isSwiping]);

  const handleTouchEnd = useCallback(() => {
    if (!touchStart || touchCurrent === null) {
      setTouchStart(null);
      setTouchCurrent(null);
      setIsSwiping(false);
      return;
    }
    const deltaX = touchCurrent - touchStart.x;
    const threshold = 50;
    if (Math.abs(deltaX) > threshold) {
      let newIdx = activeSectionIndex;
      if (deltaX < 0 && activeSectionIndex < sections.length - 1) {
        newIdx = activeSectionIndex + 1;
        setActiveSection(sections[newIdx].id);
      } else if (deltaX > 0 && activeSectionIndex > 0) {
        newIdx = activeSectionIndex - 1;
        setActiveSection(sections[newIdx].id);
      }
      // Auto-scroll tab into view
      if (newIdx !== activeSectionIndex && tabRefs.current[newIdx]) {
        tabRefs.current[newIdx]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
    setTouchStart(null);
    setTouchCurrent(null);
    setIsSwiping(false);
  }, [touchStart, touchCurrent, activeSectionIndex]);

  const swipeOffset = useMemo(() => {
    if (!isSwiping || !touchStart || touchCurrent === null) return 0;
    const delta = touchCurrent - touchStart.x;
    const maxOffset = 100;
    const atStart = activeSectionIndex === 0 && delta > 0;
    const atEnd = activeSectionIndex === sections.length - 1 && delta < 0;
    if (atStart || atEnd) return delta * 0.3;
    return Math.max(-maxOffset, Math.min(maxOffset, delta));
  }, [isSwiping, touchStart, touchCurrent, activeSectionIndex]);
  
  // Live clock
  useEffect(() => {
    const updateClock = () => {
      const option = TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone);
      if (!option) { setLiveClock('--:--:--'); return; }
      if (settings.timezone === 'LOCAL') {
        setLiveClock(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
      } else {
        const now = new Date();
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
        const targetTime = new Date(utcTime + (option.offset * 3600000));
        setLiveClock(targetTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
      }
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [settings.timezone]);

  const filteredTimezones = useMemo(() => {
    if (!timezoneSearch.trim()) return TIMEZONE_OPTIONS;
    const search = timezoneSearch.toLowerCase();
    return TIMEZONE_OPTIONS.filter(tz => 
      tz.label.toLowerCase().includes(search) || tz.value.toLowerCase().includes(search)
    );
  }, [timezoneSearch]);

  // Candle preview heights (stable)
  const candleHeights = useMemo(() => [65, 40, 80, 55, 35, 70, 45, 60, 75], []);
  const candleHeights2 = useMemo(() => [50, 70, 40, 85, 55, 65, 45], []);

  const SettingsContent = () => (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Section Tabs - Horizontal scrollable */}
      <div className="flex-shrink-0 bg-card border-b border-border/40">
        <div 
          ref={tabsContainerRef} 
          className="flex items-center gap-0.5 p-1.5 sm:p-2 overflow-x-auto scroll-smooth"
          style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {sections.map((section, idx) => (
            <button
              key={section.id}
              ref={(el) => { tabRefs.current[idx] = el; }}
              onClick={() => handleSectionChange(section.id)}
              className={cn(
                'flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-xs font-semibold transition-all whitespace-nowrap flex-shrink-0',
                activeSection === section.id
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
              )}
            >
              <section.icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>{section.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Content - native touch scrolling */}
      <div 
        className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >




        {/* COLORS */}
        {activeSection === 'colors' && (
          <div className="p-3 sm:p-5 space-y-5 pb-28">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-lg shadow-lg ring-2 ring-white/10" style={{ backgroundColor: settings.candleColors.bullish }} />
                <div><h3 className="text-sm font-bold text-foreground">Up Trend (Bullish)</h3><p className="text-[10px] text-muted-foreground">Candles that closed higher</p></div>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {BULLISH_COLOR_PRESETS.map((color) => (
                  <button key={color} onClick={() => onBullishColorChange(color)} className={cn('aspect-square rounded-xl border-2 transition-all hover:scale-110 active:scale-95 relative shadow-md', settings.candleColors.bullish === color ? 'border-white ring-2 ring-primary ring-offset-2 ring-offset-card scale-105' : 'border-transparent hover:border-white/30')} style={{ backgroundColor: color }}>
                    {settings.candleColors.bullish === color && <Check className="w-4 h-4 text-white absolute inset-0 m-auto drop-shadow-lg" />}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-secondary/40">
                <input type="color" value={settings.candleColors.bullish} onChange={(e) => onBullishColorChange(e.target.value)} className="w-9 h-9 rounded-lg cursor-pointer border-0 bg-transparent" />
                <div><span className="text-xs font-mono text-muted-foreground uppercase block">{settings.candleColors.bullish}</span><span className="text-[10px] text-muted-foreground/60">Custom color</span></div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-lg shadow-lg ring-2 ring-white/10" style={{ backgroundColor: settings.candleColors.bearish }} />
                <div><h3 className="text-sm font-bold text-foreground">Down Trend (Bearish)</h3><p className="text-[10px] text-muted-foreground">Candles that closed lower</p></div>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {BEARISH_COLOR_PRESETS.map((color) => (
                  <button key={color} onClick={() => onBearishColorChange(color)} className={cn('aspect-square rounded-xl border-2 transition-all hover:scale-110 active:scale-95 relative shadow-md', settings.candleColors.bearish === color ? 'border-white ring-2 ring-primary ring-offset-2 ring-offset-card scale-105' : 'border-transparent hover:border-white/30')} style={{ backgroundColor: color }}>
                    {settings.candleColors.bearish === color && <Check className="w-4 h-4 text-white absolute inset-0 m-auto drop-shadow-lg" />}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-secondary/40">
                <input type="color" value={settings.candleColors.bearish} onChange={(e) => onBearishColorChange(e.target.value)} className="w-9 h-9 rounded-lg cursor-pointer border-0 bg-transparent" />
                <div><span className="text-xs font-mono text-muted-foreground uppercase block">{settings.candleColors.bearish}</span><span className="text-[10px] text-muted-foreground/60">Custom color</span></div>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-gradient-to-br from-secondary/50 to-secondary/20 border border-border/50">
              <p className="text-xs font-semibold text-foreground mb-3">Live Preview</p>
              <div className="flex items-end justify-center gap-1.5 h-16">
                {candleHeights.map((h, i) => {
                  const isBullish = [true, false, true, true, false, true, false, false, true][i];
                  return (
                    <div key={i} className="flex flex-col items-center gap-0">
                      <div className="w-0.5 rounded-full" style={{ height: `${h * 0.15}%`, backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish, opacity: 0.5 }} />
                      <div className="w-2.5 rounded-sm transition-colors duration-200" style={{ height: `${h}%`, backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish }} />
                      <div className="w-0.5 rounded-full" style={{ height: `${h * 0.1}%`, backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish, opacity: 0.5 }} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TIMEZONE */}
        {activeSection === 'timezone' && (
          <div className="p-3 sm:p-5 space-y-4 pb-28">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-primary/10"><Globe className="w-4 h-4 text-primary" /></div>
              <div><h3 className="text-sm font-bold text-foreground">Time Zone</h3><p className="text-[10px] text-muted-foreground">Chart timestamps & trade expiry</p></div>
            </div>
            <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/15 via-primary/5 to-transparent border border-primary/20">
              <div className="flex items-center gap-2 mb-2"><div className="w-2 h-2 rounded-full bg-primary animate-pulse" /><p className="text-[10px] text-muted-foreground font-medium">Live Clock</p></div>
              <p className="text-3xl font-mono font-black text-foreground tracking-wider leading-none">{liveClock}</p>
              <p className="text-xs text-primary/80 mt-2 font-medium">{TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone)?.label || settings.timezone}</p>
            </div>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={timezoneSearch} onChange={(e) => setTimezoneSearch(e.target.value)} placeholder="Search timezones..." className="pl-10 bg-secondary/30 h-10 text-sm rounded-xl border-border/50" />
            </div>
            <div className="border border-border/50 rounded-xl overflow-hidden shadow-sm">
              <ScrollArea className="h-44 sm:h-60">
                <div className="divide-y divide-border/30">
                  {filteredTimezones.map((tz) => (
                    <button key={tz.value} onClick={() => { onTimezoneChange(tz.value); setTimezoneSearch(''); }}
                      className={cn('w-full px-3.5 py-3 text-left transition-all flex items-center justify-between min-h-[48px]', settings.timezone === tz.value ? 'bg-primary/10' : 'hover:bg-secondary/50')}>
                      <div><p className={cn('text-xs font-semibold', settings.timezone === tz.value ? 'text-primary' : 'text-foreground')}>{tz.value}</p><p className="text-[10px] text-muted-foreground">{tz.label}</p></div>
                      {settings.timezone === tz.value ? (<div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center"><Check className="w-3 h-3 text-primary-foreground" /></div>) : (<ChevronRight className="w-4 h-4 text-muted-foreground/40" />)}
                    </button>
                  ))}
                  {filteredTimezones.length === 0 && (<div className="px-4 py-8 text-center text-muted-foreground text-sm">No timezones found</div>)}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}

        {/* DISPLAY */}
        {activeSection === 'behavior' && (
          <div className="p-3 sm:p-5 space-y-2.5 pb-28">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 rounded-lg bg-primary/10"><Monitor className="w-4 h-4 text-primary" /></div>
              <div><h3 className="text-sm font-bold text-foreground">Display Settings</h3><p className="text-[10px] text-muted-foreground">Toggle chart elements</p></div>
            </div>
            {[
              { label: 'Grid Lines', desc: 'Horizontal & vertical grid', icon: Grid3X3, checked: settings.behavior.showGrid, onChange: onShowGridChange },
              { label: 'Price Scale', desc: 'Price axis on right side', icon: BarChart3, checked: settings.behavior.showPriceScale, onChange: onShowPriceScaleChange },
              { label: 'Time Scale', desc: 'Time axis at bottom', icon: Clock, checked: settings.behavior.showTimeScale, onChange: onShowTimeScaleChange },
              { label: 'Smooth Animations', desc: 'Animate candle transitions', icon: Sparkles, checked: settings.behavior.smoothAnimations, onChange: onSmoothAnimationsChange },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-all border border-transparent hover:border-border/30 min-h-[52px] cursor-pointer" onClick={() => item.onChange(!item.checked)}>
                <div className="flex items-center gap-3">
                  <div className={cn('p-1.5 rounded-lg transition-colors', item.checked ? 'bg-primary/15 text-primary' : 'bg-muted/50 text-muted-foreground')}><item.icon className="w-4 h-4" /></div>
                  <div><p className="text-xs font-semibold text-foreground">{item.label}</p><p className="text-[10px] text-muted-foreground">{item.desc}</p></div>
                </div>
                <Switch checked={item.checked} onCheckedChange={item.onChange} onClick={(e) => e.stopPropagation()} />
              </div>
            ))}
          </div>
        )}

        {/* CANDLES */}
        {activeSection === 'candles' && (
          <div className="p-3 sm:p-5 space-y-5 pb-28">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-primary/10"><BarChart3 className="w-4 h-4 text-primary" /></div>
              <div><h3 className="text-sm font-bold text-foreground">Candle Appearance</h3><p className="text-[10px] text-muted-foreground">Adjust spacing & thickness</p></div>
            </div>
            <div className="p-3 rounded-xl bg-secondary/30 border border-border/30 space-y-3">
              <div className="flex items-center justify-between"><h3 className="text-xs font-semibold text-foreground">Candle Spacing</h3><span className="text-sm font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">{settings.candleAppearance.spacing}</span></div>
              <Slider value={[settings.candleAppearance.spacing]} onValueChange={([v]) => onCandleSpacingChange(v)} min={1} max={10} step={1} className="w-full" />
              <p className="text-[10px] text-muted-foreground">Gap between candle bodies</p>
            </div>
            <div className="p-3 rounded-xl bg-secondary/30 border border-border/30 space-y-3">
              <div className="flex items-center justify-between"><h3 className="text-xs font-semibold text-foreground">Candle Thickness</h3><span className="text-sm font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">{settings.candleAppearance.thickness}</span></div>
              <Slider value={[settings.candleAppearance.thickness]} onValueChange={([v]) => onCandleThicknessChange(v)} min={1} max={10} step={1} className="w-full" />
              <p className="text-[10px] text-muted-foreground">Width of candle bodies</p>
            </div>
            <div className="p-4 rounded-2xl bg-gradient-to-br from-secondary/50 to-secondary/20 border border-border/50">
              <p className="text-xs font-semibold text-foreground mb-3">Preview</p>
              <div className="flex items-end justify-center h-16" style={{ gap: `${settings.candleAppearance.spacing * 2 + 1}px` }}>
                {candleHeights2.map((h, i) => {
                  const isBullish = [true, false, true, true, false, true, false][i];
                  return (
                    <div key={i} className="flex flex-col items-center">
                      <div className="w-0.5 rounded-full" style={{ height: `${h * 0.15}%`, backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish, opacity: 0.5 }} />
                      <div className="rounded-sm transition-all duration-200" style={{ height: `${h}%`, width: `${settings.candleAppearance.thickness * 3 + 4}px`, backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish }} />
                      <div className="w-0.5 rounded-full" style={{ height: `${h * 0.1}%`, backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish, opacity: 0.5 }} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Footer */}
      <div className="flex-shrink-0 p-3 border-t border-border/50 bg-card safe-area-inset-bottom">
        <div className="flex gap-2.5">
          <Button variant="outline" className="flex-1 h-10 text-xs rounded-xl border-border/50" onClick={onReset}><RotateCcw className="w-4 h-4 mr-1.5" />Reset All</Button>
          <Button className="flex-1 h-10 text-xs rounded-xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25" onClick={onClose}><Check className="w-4 h-4 mr-1.5" />Apply</Button>
        </div>
      </div>
    </div>
  );

  // Mobile: Drawer
  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DrawerContent className="bg-card border-border !h-[85vh] !max-h-[85vh] flex flex-col">
          <DrawerHeader className="flex-shrink-0 border-b border-border/50 pb-2 pt-1">
            <DrawerTitle className="flex items-center gap-2.5 text-base">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Sliders className="w-4 h-4 text-primary" />
              </div>
              Chart Settings
            </DrawerTitle>
          </DrawerHeader>
          <SettingsContent />
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: slide-in panel
  return (
    <div
      className={cn(
        'fixed inset-y-0 right-0 w-[420px] bg-card/98 backdrop-blur-xl border-l border-border/50 shadow-2xl z-50 transition-transform duration-300 ease-out flex flex-col',
        isOpen ? 'translate-x-0' : 'translate-x-full'
      )}
    >
      <div className="flex-shrink-0 flex items-center justify-between p-4 sm:p-5 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 shadow-sm">
            <Sliders className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-black text-foreground">Chart Settings</h2>
            <p className="text-xs text-muted-foreground">Customize your trading view</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl hover:bg-secondary/50">
          <X className="w-5 h-5" />
        </Button>
      </div>
      <div className="flex-1 min-h-0">
        <SettingsContent />
      </div>
    </div>
  );
};

export default ChartSettingsPanel;
