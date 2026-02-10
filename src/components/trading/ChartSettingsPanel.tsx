import React, { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { 
  X, 
  Check, 
  Upload, 
  Trash2, 
  RotateCcw,
  Palette,
  Image,
  Globe,
  Sliders,
  BarChart3,
  Search,
  Clock,
  ImagePlus,
  Eye,
  Grid3X3,
  ChevronRight,
  Sparkles,
  Monitor,
  Smartphone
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
  onBackgroundImageChange: (imageUrl: string | null) => void;
  onBackgroundOpacityChange: (opacity: number) => void;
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
  { id: 'background', label: 'Background', icon: Image, emoji: '🖼️' },
  { id: 'timezone', label: 'Time Zone', icon: Globe, emoji: '🌍' },
  { id: 'behavior', label: 'Display', icon: Sliders, emoji: '⚙️' },
  { id: 'candles', label: 'Candles', icon: BarChart3, emoji: '📊' },
];

const ChartSettingsPanel: React.FC<ChartSettingsPanelProps> = ({
  settings,
  onBullishColorChange,
  onBearishColorChange,
  onBackgroundImageChange,
  onBackgroundOpacityChange,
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeSection, setActiveSection] = useState<string>('colors');
  const [timezoneSearch, setTimezoneSearch] = useState('');
  const [liveClock, setLiveClock] = useState<string>('--:--:--');
  const slideContainerRef = useRef<HTMLDivElement>(null);
  const swipeContainerRef = useRef<HTMLDivElement>(null);
  
  // Swipe gesture state
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const [touchCurrent, setTouchCurrent] = useState<number | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  
  // Preview image
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewOpacity, setPreviewOpacity] = useState<number>(settings.background.opacity);
  const [isDragOver, setIsDragOver] = useState(false);
  
  const activeSectionIndex = useMemo(() => 
    sections.findIndex(s => s.id === activeSection), 
    [activeSection]
  );

  const handleSectionChange = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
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
      if (deltaX < 0 && activeSectionIndex < sections.length - 1) {
        setActiveSection(sections[activeSectionIndex + 1].id);
      } else if (deltaX > 0 && activeSectionIndex > 0) {
        setActiveSection(sections[activeSectionIndex - 1].id);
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
  
  useEffect(() => {
    setPreviewOpacity(settings.background.opacity);
    if (settings.background.imageUrl && !previewImageUrl) {
      setPreviewImageUrl(settings.background.imageUrl);
    }
  }, [settings.background.imageUrl, settings.background.opacity]);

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

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  };

  const processImageFile = (file: File) => {
    if (previewImageUrl && previewImageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewImageUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewImageUrl(objectUrl);
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') onBackgroundImageChange(result);
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeave = () => setIsDragOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) processImageFile(file);
  };

  const handleRemoveBackground = () => {
    if (previewImageUrl && previewImageUrl.startsWith('blob:')) URL.revokeObjectURL(previewImageUrl);
    setPreviewImageUrl(null);
    onBackgroundImageChange(null);
  };

  const handleOpacityChange = (value: number) => {
    setPreviewOpacity(value);
    onBackgroundOpacityChange(value);
  };

  useEffect(() => {
    return () => {
      if (previewImageUrl && previewImageUrl.startsWith('blob:')) URL.revokeObjectURL(previewImageUrl);
    };
  }, []);

  // Candle preview heights (stable)
  const candleHeights = useMemo(() => [65, 40, 80, 55, 35, 70, 45, 60, 75], []);
  const candleHeights2 = useMemo(() => [50, 70, 40, 85, 55, 65, 45], []);

  const SettingsContent = () => (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Section Tabs - Enhanced pill design */}
      <div className="flex-shrink-0 bg-card/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-1 p-2 sm:p-2.5 overflow-x-auto scrollbar-hide">
          {sections.map((section, idx) => (
            <button
              key={section.id}
              onClick={() => handleSectionChange(section.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap flex-shrink-0',
                activeSection === section.id
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-[1.02]'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
              )}
            >
              <section.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{section.label}</span>
            </button>
          ))}
        </div>
        {/* Section progress bar */}
        <div className="h-0.5 bg-border/30 mx-2">
          <div 
            className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full transition-all duration-300"
            style={{ width: `${((activeSectionIndex + 1) / sections.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Sliding Content */}
      <div 
        ref={swipeContainerRef}
        className="flex-1 overflow-hidden relative touch-pan-y"
        style={{ WebkitOverflowScrolling: 'touch' }}
        onTouchStart={isMobile ? handleTouchStart : undefined}
        onTouchMove={isMobile ? handleTouchMove : undefined}
        onTouchEnd={isMobile ? handleTouchEnd : undefined}
        onTouchCancel={isMobile ? handleTouchEnd : undefined}
      >
        <div 
          ref={slideContainerRef}
          className={cn("flex h-full", !isSwiping && "transition-transform duration-300 ease-out")}
          style={{ 
            width: `${sections.length * 100}%`,
            transform: `translateX(calc(-${activeSectionIndex * (100 / sections.length)}% + ${swipeOffset}px))`,
          }}
        >
          {/* ========== COLORS SECTION ========== */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-5 space-y-5 sm:space-y-6 pb-24">
              {/* Bullish Color */}
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div 
                    className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg shadow-lg ring-2 ring-white/10" 
                    style={{ backgroundColor: settings.candleColors.bullish }}
                  />
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground">Up Trend (Bullish)</h3>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Candles that closed higher than open</p>
                  </div>
                </div>
                <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                  {BULLISH_COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      onClick={() => onBullishColorChange(color)}
                      className={cn(
                        'aspect-square rounded-xl border-2 transition-all hover:scale-110 active:scale-95 relative shadow-md',
                        settings.candleColors.bullish === color
                          ? 'border-white ring-2 ring-primary ring-offset-2 ring-offset-card scale-105'
                          : 'border-transparent hover:border-white/30'
                      )}
                      style={{ backgroundColor: color }}
                    >
                      {settings.candleColors.bullish === color && (
                        <Check className="w-4 h-4 sm:w-5 sm:h-5 text-white absolute inset-0 m-auto drop-shadow-lg" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2.5 p-2 rounded-lg bg-secondary/40">
                  <input
                    type="color"
                    value={settings.candleColors.bullish}
                    onChange={(e) => onBullishColorChange(e.target.value)}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg cursor-pointer border-0 bg-transparent"
                  />
                  <div>
                    <span className="text-xs font-mono text-muted-foreground uppercase block">{settings.candleColors.bullish}</span>
                    <span className="text-[10px] text-muted-foreground/60">Custom color</span>
                  </div>
                </div>
              </div>

              {/* Bearish Color */}
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div 
                    className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg shadow-lg ring-2 ring-white/10" 
                    style={{ backgroundColor: settings.candleColors.bearish }}
                  />
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground">Down Trend (Bearish)</h3>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Candles that closed lower than open</p>
                  </div>
                </div>
                <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                  {BEARISH_COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      onClick={() => onBearishColorChange(color)}
                      className={cn(
                        'aspect-square rounded-xl border-2 transition-all hover:scale-110 active:scale-95 relative shadow-md',
                        settings.candleColors.bearish === color
                          ? 'border-white ring-2 ring-primary ring-offset-2 ring-offset-card scale-105'
                          : 'border-transparent hover:border-white/30'
                      )}
                      style={{ backgroundColor: color }}
                    >
                      {settings.candleColors.bearish === color && (
                        <Check className="w-4 h-4 sm:w-5 sm:h-5 text-white absolute inset-0 m-auto drop-shadow-lg" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2.5 p-2 rounded-lg bg-secondary/40">
                  <input
                    type="color"
                    value={settings.candleColors.bearish}
                    onChange={(e) => onBearishColorChange(e.target.value)}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg cursor-pointer border-0 bg-transparent"
                  />
                  <div>
                    <span className="text-xs font-mono text-muted-foreground uppercase block">{settings.candleColors.bearish}</span>
                    <span className="text-[10px] text-muted-foreground/60">Custom color</span>
                  </div>
                </div>
              </div>

              {/* Live Candle Preview */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-secondary/50 to-secondary/20 border border-border/50 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs sm:text-sm font-semibold text-foreground">Live Preview</p>
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Sparkles className="w-3 h-3" />
                    <span>Real-time</span>
                  </div>
                </div>
                <div className="flex items-end justify-center gap-1.5 sm:gap-2 h-16 sm:h-20">
                  {candleHeights.map((h, i) => {
                    const isBullish = [true, false, true, true, false, true, false, false, true][i];
                    return (
                      <div key={i} className="flex flex-col items-center gap-0">
                        <div
                          className="w-0.5 rounded-full"
                          style={{
                            height: `${h * 0.15}%`,
                            backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish,
                            opacity: 0.5
                          }}
                        />
                        <div
                          className="w-2.5 sm:w-3.5 rounded-sm transition-colors duration-200"
                          style={{
                            height: `${h}%`,
                            backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish
                          }}
                        />
                        <div
                          className="w-0.5 rounded-full"
                          style={{
                            height: `${h * 0.1}%`,
                            backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish,
                            opacity: 0.5
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* ========== BACKGROUND SECTION ========== */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-5 space-y-4 sm:space-y-5 pb-24">
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <ImagePlus className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground">Chart Background</h3>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Upload a custom image for your chart</p>
                  </div>
                </div>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />

                {(previewImageUrl || settings.background.imageUrl) ? (
                  <div className="space-y-4">
                    {/* Image preview card */}
                    <div className="relative rounded-2xl overflow-hidden border border-border/50 shadow-xl group">
                      <div className="aspect-video">
                        <img
                          src={previewImageUrl || settings.background.imageUrl || ''}
                          alt="Chart background"
                          className="w-full h-full object-cover"
                        />
                        <div 
                          className="absolute inset-0 bg-card"
                          style={{ opacity: 1 - (previewOpacity / 100) }}
                        />
                      </div>
                      {/* Overlay controls */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-3">
                        <div className="flex justify-end">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 w-8 p-0 rounded-full shadow-lg"
                            onClick={handleRemoveBackground}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-9 text-xs rounded-xl shadow-lg"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload className="w-3.5 h-3.5 mr-1.5" />
                          Change Image
                        </Button>
                      </div>
                      {/* Mobile: always show buttons */}
                      {isMobile && (
                        <div className="absolute bottom-2 left-2 right-2 flex gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            className="flex-1 h-9 text-xs rounded-xl shadow-lg bg-secondary/90"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Upload className="w-3.5 h-3.5 mr-1" />
                            Change
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-9 w-9 p-0 rounded-xl shadow-lg"
                            onClick={handleRemoveBackground}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Opacity control */}
                    <div className="p-3 sm:p-4 rounded-xl bg-secondary/30 border border-border/30 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Eye className="w-4 h-4 text-muted-foreground" />
                          <h3 className="text-xs sm:text-sm font-semibold text-foreground">Opacity</h3>
                        </div>
                        <span className="text-sm sm:text-base font-mono font-bold text-primary">{previewOpacity}%</span>
                      </div>
                      <Slider
                        value={[previewOpacity]}
                        onValueChange={([v]) => handleOpacityChange(v)}
                        min={5}
                        max={100}
                        step={5}
                        className="w-full"
                      />
                      <p className="text-[10px] sm:text-xs text-muted-foreground">
                        Lower values make candles more visible over the background
                      </p>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={cn(
                      'w-full rounded-2xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center gap-3 cursor-pointer',
                      'py-10 sm:py-14',
                      isDragOver
                        ? 'border-primary bg-primary/10 scale-[1.02]'
                        : 'border-border/60 hover:border-primary/50 hover:bg-primary/5'
                    )}
                  >
                    <div className={cn(
                      'p-4 rounded-2xl transition-colors',
                      isDragOver ? 'bg-primary/20' : 'bg-secondary/50'
                    )}>
                      <ImagePlus className={cn('w-8 h-8 sm:w-10 sm:h-10', isDragOver ? 'text-primary' : 'text-muted-foreground')} />
                    </div>
                    <div className="text-center space-y-1">
                      <p className="text-sm sm:text-base font-semibold text-foreground">
                        {isDragOver ? 'Drop image here' : 'Upload Background'}
                      </p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">
                        {isMobile ? 'Tap to select image' : 'Drag & drop or click to browse'}
                      </p>
                      <p className="text-[10px] text-muted-foreground/60">PNG, JPG, WebP • Max 5MB</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ========== TIMEZONE SECTION ========== */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-5 space-y-4 sm:space-y-5 pb-24">
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground">Time Zone</h3>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Chart timestamps & trade expiry</p>
                  </div>
                </div>
                
                {/* Live clock */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-primary/15 via-primary/5 to-transparent border border-primary/20 shadow-lg shadow-primary/5">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">Live Clock</p>
                  </div>
                  <p className="text-3xl sm:text-4xl font-mono font-black text-foreground tracking-wider leading-none">
                    {liveClock}
                  </p>
                  <p className="text-xs sm:text-sm text-primary/80 mt-2 font-medium">
                    {TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone)?.label || settings.timezone}
                  </p>
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={timezoneSearch}
                    onChange={(e) => setTimezoneSearch(e.target.value)}
                    placeholder="Search timezones..."
                    className="pl-10 bg-secondary/30 h-10 sm:h-11 text-sm rounded-xl border-border/50"
                  />
                </div>
                
                {/* Timezone list */}
                <div className="border border-border/50 rounded-xl overflow-hidden shadow-sm">
                  <ScrollArea className="h-44 sm:h-60">
                    <div className="divide-y divide-border/30">
                      {filteredTimezones.map((tz) => (
                        <button
                          key={tz.value}
                          onClick={() => { onTimezoneChange(tz.value); setTimezoneSearch(''); }}
                          className={cn(
                            'w-full px-3.5 sm:px-4 py-3 text-left transition-all flex items-center justify-between min-h-[48px] group',
                            settings.timezone === tz.value
                              ? 'bg-primary/10'
                              : 'hover:bg-secondary/50'
                          )}
                        >
                          <div>
                            <p className={cn('text-xs sm:text-sm font-semibold', settings.timezone === tz.value ? 'text-primary' : 'text-foreground')}>
                              {tz.value}
                            </p>
                            <p className="text-[10px] sm:text-xs text-muted-foreground">{tz.label}</p>
                          </div>
                          {settings.timezone === tz.value ? (
                            <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                              <Check className="w-3 h-3 text-primary-foreground" />
                            </div>
                          ) : (
                            <ChevronRight className="w-4 h-4 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                          )}
                        </button>
                      ))}
                      {filteredTimezones.length === 0 && (
                        <div className="px-4 py-8 text-center text-muted-foreground text-sm">
                          No timezones found
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </div>
            </div>
          </div>

          {/* ========== BEHAVIOR / DISPLAY SECTION ========== */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-5 space-y-2.5 sm:space-y-3 pb-24">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Monitor className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground">Display Settings</h3>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Toggle chart elements</p>
                </div>
              </div>

              {[
                { label: 'Grid Lines', desc: 'Horizontal & vertical grid', icon: Grid3X3, checked: settings.behavior.showGrid, onChange: onShowGridChange },
                { label: 'Price Scale', desc: 'Price axis on right side', icon: BarChart3, checked: settings.behavior.showPriceScale, onChange: onShowPriceScaleChange },
                { label: 'Time Scale', desc: 'Time axis at bottom', icon: Clock, checked: settings.behavior.showTimeScale, onChange: onShowTimeScaleChange },
                { label: 'Smooth Animations', desc: 'Animate candle transitions', icon: Sparkles, checked: settings.behavior.smoothAnimations, onChange: onSmoothAnimationsChange },
              ].map((item, i) => (
                <div 
                  key={i}
                  className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-all border border-transparent hover:border-border/30 min-h-[56px] group cursor-pointer"
                  onClick={() => item.onChange(!item.checked)}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'p-1.5 rounded-lg transition-colors',
                      item.checked ? 'bg-primary/15 text-primary' : 'bg-muted/50 text-muted-foreground'
                    )}>
                      <item.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-foreground">{item.label}</p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                  <Switch
                    checked={item.checked}
                    onCheckedChange={item.onChange}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* ========== CANDLES SECTION ========== */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-5 space-y-5 sm:space-y-6 pb-24">
              <div className="flex items-center gap-2.5 mb-1">
                <div className="p-2 rounded-lg bg-primary/10">
                  <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground">Candle Appearance</h3>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Adjust spacing & thickness</p>
                </div>
              </div>

              {/* Spacing */}
              <div className="p-3 sm:p-4 rounded-xl bg-secondary/30 border border-border/30 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-semibold text-foreground">Candle Spacing</h3>
                  <span className="text-sm sm:text-base font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                    {settings.candleAppearance.spacing}
                  </span>
                </div>
                <Slider
                  value={[settings.candleAppearance.spacing]}
                  onValueChange={([v]) => onCandleSpacingChange(v)}
                  min={1}
                  max={10}
                  step={1}
                  className="w-full"
                />
                <p className="text-[10px] sm:text-xs text-muted-foreground">Gap between candle bodies</p>
              </div>

              {/* Thickness */}
              <div className="p-3 sm:p-4 rounded-xl bg-secondary/30 border border-border/30 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-semibold text-foreground">Candle Thickness</h3>
                  <span className="text-sm sm:text-base font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                    {settings.candleAppearance.thickness}
                  </span>
                </div>
                <Slider
                  value={[settings.candleAppearance.thickness]}
                  onValueChange={([v]) => onCandleThicknessChange(v)}
                  min={1}
                  max={10}
                  step={1}
                  className="w-full"
                />
                <p className="text-[10px] sm:text-xs text-muted-foreground">Width of candle bodies</p>
              </div>

              {/* Candle Preview */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-secondary/50 to-secondary/20 border border-border/50">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs sm:text-sm font-semibold text-foreground">Preview</p>
                </div>
                <div 
                  className="flex items-end justify-center h-16 sm:h-24"
                  style={{ gap: `${settings.candleAppearance.spacing * 2 + 1}px` }}
                >
                  {candleHeights2.map((h, i) => {
                    const isBullish = [true, false, true, true, false, true, false][i];
                    return (
                      <div key={i} className="flex flex-col items-center">
                        <div
                          className="w-0.5 rounded-full mb-0"
                          style={{
                            height: `${h * 0.15}%`,
                            backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish,
                            opacity: 0.5,
                          }}
                        />
                        <div
                          className="rounded-sm transition-all duration-200"
                          style={{
                            height: `${h}%`,
                            width: `${settings.candleAppearance.thickness * 3 + 4}px`,
                            backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish,
                          }}
                        />
                        <div
                          className="w-0.5 rounded-full mt-0"
                          style={{
                            height: `${h * 0.1}%`,
                            backgroundColor: isBullish ? settings.candleColors.bullish : settings.candleColors.bearish,
                            opacity: 0.5,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex-shrink-0 p-3 sm:p-4 border-t border-border/50 bg-card/95 backdrop-blur-sm safe-area-inset-bottom">
        <div className="flex gap-2.5">
          <Button
            variant="outline"
            className="flex-1 h-11 sm:h-12 text-xs sm:text-sm rounded-xl border-border/50"
            onClick={onReset}
          >
            <RotateCcw className="w-4 h-4 mr-1.5" />
            Reset All
          </Button>
          <Button
            className="flex-1 h-11 sm:h-12 text-xs sm:text-sm rounded-xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25"
            onClick={onClose}
          >
            <Check className="w-4 h-4 mr-1.5" />
            Apply
          </Button>
        </div>
      </div>
    </div>
  );

  // Mobile: Drawer
  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DrawerContent className="bg-card border-border h-[88vh] max-h-[88vh]">
          <DrawerHeader className="flex-shrink-0 border-b border-border/50 pb-2 pt-1">
            <DrawerTitle className="flex items-center gap-2.5 text-base">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Sliders className="w-4 h-4 text-primary" />
              </div>
              Chart Settings
            </DrawerTitle>
          </DrawerHeader>
          <div className="flex-1 overflow-hidden">
            <SettingsContent />
          </div>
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
      <div className="flex-1 overflow-hidden">
        <SettingsContent />
      </div>
    </div>
  );
};

export default ChartSettingsPanel;
