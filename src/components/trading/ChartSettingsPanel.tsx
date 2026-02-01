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
  Moon,
  Sun,
  Briefcase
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
  CHART_THEME_PRESETS,
  ChartThemePreset,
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
  { id: 'colors', label: 'Colors', icon: Palette },
  { id: 'background', label: 'Background', icon: Image },
  { id: 'timezone', label: 'Time Zone', icon: Globe },
  { id: 'behavior', label: 'Behavior', icon: Sliders },
  { id: 'candles', label: 'Candles', icon: BarChart3 },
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
  
  // Preview image using object URL (separate from saved)
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewOpacity, setPreviewOpacity] = useState<number>(settings.background.opacity);
  
  // Get current section index for slide animation
  const activeSectionIndex = useMemo(() => 
    sections.findIndex(s => s.id === activeSection), 
    [activeSection]
  );

  // Handle section change with smooth slide
  const handleSectionChange = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
  }, []);

  // Swipe gesture handlers - only trigger on the slide container edges, not content
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    // Don't start swipe if touching interactive elements
    const target = e.target as HTMLElement;
    const isInteractive = target.closest('button, input, [role="slider"], .scroll-area-viewport, [data-radix-scroll-area-viewport]');
    if (isInteractive) {
      setTouchStart(null);
      return;
    }
    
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
    
    // Only start horizontal swipe if horizontal movement > vertical movement significantly
    // and we haven't started vertical scrolling
    if (!isSwiping && Math.abs(deltaX) > Math.abs(deltaY) * 1.5 && Math.abs(deltaX) > 20) {
      setIsSwiping(true);
    }
    
    if (isSwiping) {
      e.preventDefault(); // Prevent vertical scrolling during horizontal swipe
      setTouchCurrent(touch.clientX);
    }
  }, [touchStart, isSwiping]);

  const handleTouchEnd = useCallback(() => {
    if (!touchStart || touchCurrent === null || !isSwiping) {
      setTouchStart(null);
      setTouchCurrent(null);
      setIsSwiping(false);
      return;
    }

    const deltaX = touchCurrent - touchStart.x;
    const threshold = 60; // Minimum swipe distance (increased for better UX)

    if (Math.abs(deltaX) > threshold) {
      if (deltaX < 0 && activeSectionIndex < sections.length - 1) {
        // Swipe left - go to next section
        setActiveSection(sections[activeSectionIndex + 1].id);
      } else if (deltaX > 0 && activeSectionIndex > 0) {
        // Swipe right - go to previous section
        setActiveSection(sections[activeSectionIndex - 1].id);
      }
    }

    setTouchStart(null);
    setTouchCurrent(null);
    setIsSwiping(false);
  }, [touchStart, touchCurrent, activeSectionIndex, isSwiping]);

  // Calculate swipe offset for visual feedback
  const swipeOffset = useMemo(() => {
    if (!isSwiping || !touchStart || touchCurrent === null) return 0;
    const delta = touchCurrent - touchStart.x;
    // Limit the swipe offset and add resistance at edges
    const maxOffset = 100;
    const atStart = activeSectionIndex === 0 && delta > 0;
    const atEnd = activeSectionIndex === sections.length - 1 && delta < 0;
    
    if (atStart || atEnd) {
      return delta * 0.3; // Resistance at edges
    }
    return Math.max(-maxOffset, Math.min(maxOffset, delta));
  }, [isSwiping, touchStart, touchCurrent, activeSectionIndex]);
  
  // Sync preview state with settings
  useEffect(() => {
    setPreviewOpacity(settings.background.opacity);
    // If there's a saved image URL that's a data URL, use it for preview
    if (settings.background.imageUrl && !previewImageUrl) {
      setPreviewImageUrl(settings.background.imageUrl);
    }
  }, [settings.background.imageUrl, settings.background.opacity]);

  // Live clock update for timezone preview
  useEffect(() => {
    const updateClock = () => {
      const option = TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone);
      if (!option) {
        setLiveClock('--:--:--');
        return;
      }
      
      if (settings.timezone === 'LOCAL') {
        setLiveClock(new Date().toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit', 
          second: '2-digit',
          hour12: false 
        }));
      } else {
        const now = new Date();
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
        const targetTime = new Date(utcTime + (option.offset * 3600000));
        setLiveClock(targetTime.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit', 
          second: '2-digit',
          hour12: false 
        }));
      }
    };
    
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [settings.timezone]);

  // Filter timezones by search
  const filteredTimezones = useMemo(() => {
    if (!timezoneSearch.trim()) return TIMEZONE_OPTIONS;
    const search = timezoneSearch.toLowerCase();
    return TIMEZONE_OPTIONS.filter(tz => 
      tz.label.toLowerCase().includes(search) ||
      tz.value.toLowerCase().includes(search)
    );
  }, [timezoneSearch]);

  // Handle image upload with object URL for instant preview
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Revoke old preview URL if exists
      if (previewImageUrl && previewImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewImageUrl);
      }
      
      // Create object URL for instant preview
      const objectUrl = URL.createObjectURL(file);
      setPreviewImageUrl(objectUrl);
      
      // Also convert to data URL for localStorage persistence
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result;
        if (typeof result === 'string') {
          onBackgroundImageChange(result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle remove background
  const handleRemoveBackground = () => {
    if (previewImageUrl && previewImageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewImageUrl);
    }
    setPreviewImageUrl(null);
    onBackgroundImageChange(null);
  };

  // Handle opacity change with live preview
  const handleOpacityChange = (value: number) => {
    setPreviewOpacity(value);
    onBackgroundOpacityChange(value);
  };

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (previewImageUrl && previewImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewImageUrl);
      }
    };
  }, []);

  // Content component shared between mobile drawer and desktop panel
  const SettingsContent = () => (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Section Tabs - Fixed header with horizontal scroll */}
      <div className="flex-shrink-0 border-b border-border/50 bg-card/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-0.5 sm:gap-1 p-1.5 sm:p-2 overflow-x-auto scrollbar-hide">
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => handleSectionChange(section.id)}
              className={cn(
                'flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-md sm:rounded-lg text-[10px] sm:text-xs font-medium transition-all whitespace-nowrap flex-shrink-0 min-h-[32px] sm:min-h-[36px]',
                activeSection === section.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              )}
            >
              <section.icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span className="hidden xs:inline sm:inline">{section.label}</span>
            </button>
          ))}
        </div>
        {/* Mobile dot indicators */}
        {isMobile && (
          <div className="flex justify-center gap-1.5 pb-2">
            {sections.map((section, index) => (
              <div
                key={section.id}
                className={cn(
                  'w-1.5 h-1.5 rounded-full transition-all',
                  activeSectionIndex === index
                    ? 'bg-primary w-4'
                    : 'bg-muted-foreground/30'
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* Sliding Content Area with momentum scrolling and swipe gestures */}
      <div 
        ref={swipeContainerRef}
        className="flex-1 overflow-hidden relative touch-pan-y"
        style={{ 
          WebkitOverflowScrolling: 'touch',
        }}
        onTouchStart={isMobile ? handleTouchStart : undefined}
        onTouchMove={isMobile ? handleTouchMove : undefined}
        onTouchEnd={isMobile ? handleTouchEnd : undefined}
        onTouchCancel={isMobile ? handleTouchEnd : undefined}
      >
        {/* Horizontal slide container */}
        <div 
          ref={slideContainerRef}
          className={cn(
            "flex h-full",
            !isSwiping && "transition-transform duration-300 ease-out"
          )}
          style={{ 
            width: `${sections.length * 100}%`,
            transform: `translateX(calc(-${activeSectionIndex * (100 / sections.length)}% + ${swipeOffset}px))`,
          }}
        >
          {/* Colors Section */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-4 space-y-4 sm:space-y-6 pb-20 sm:pb-24">
              {/* Theme Presets */}
              <div className="space-y-2 sm:space-y-3">
                <h3 className="text-xs sm:text-sm font-semibold text-foreground">Quick Themes</h3>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Select a preset theme for your chart
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                  {CHART_THEME_PRESETS.map((theme) => {
                    const isActive = settings.candleColors.bullish === theme.bullish && 
                                    settings.candleColors.bearish === theme.bearish;
                    const ThemeIcon = theme.icon === 'moon' ? Moon : theme.icon === 'sun' ? Sun : Briefcase;
                    
                    return (
                      <button
                        key={theme.id}
                        onClick={() => {
                          onBullishColorChange(theme.bullish);
                          onBearishColorChange(theme.bearish);
                        }}
                        className={cn(
                          'flex flex-col items-start p-2.5 sm:p-3 rounded-lg sm:rounded-xl border-2 transition-all',
                          isActive
                            ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                            : 'border-border/50 bg-secondary/30 hover:bg-secondary/50 hover:border-border'
                        )}
                      >
                        <div className="flex items-center gap-1.5 sm:gap-2 mb-2">
                          <ThemeIcon className={cn(
                            'w-3.5 h-3.5 sm:w-4 sm:h-4',
                            isActive ? 'text-primary' : 'text-muted-foreground'
                          )} />
                          <span className={cn(
                            'text-xs sm:text-sm font-medium',
                            isActive ? 'text-primary' : 'text-foreground'
                          )}>
                            {theme.name}
                          </span>
                          {isActive && (
                            <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-primary ml-auto" />
                          )}
                        </div>
                        <p className="text-[9px] sm:text-[10px] text-muted-foreground text-left line-clamp-1 mb-2">
                          {theme.description}
                        </p>
                        {/* Color preview */}
                        <div className="flex items-center gap-1 w-full">
                          <div 
                            className="flex-1 h-1.5 sm:h-2 rounded-full" 
                            style={{ backgroundColor: theme.bullish }}
                          />
                          <div 
                            className="flex-1 h-1.5 sm:h-2 rounded-full" 
                            style={{ backgroundColor: theme.bearish }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border/50" />
                <span className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide">Or customize</span>
                <div className="flex-1 h-px bg-border/50" />
              </div>

              {/* Bullish (Up) Candle Color */}
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 sm:w-4 sm:h-4 rounded" 
                    style={{ backgroundColor: settings.candleColors.bullish }}
                  />
                  <h3 className="text-xs sm:text-sm font-semibold text-foreground">Up Trend (Bullish)</h3>
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Color for candles that closed higher than they opened
                </p>
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                  {BULLISH_COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      onClick={() => onBullishColorChange(color)}
                      className={cn(
                        'aspect-square w-full max-w-[40px] rounded-md sm:rounded-lg border-2 transition-all hover:scale-110 relative',
                        settings.candleColors.bullish === color
                          ? 'border-white ring-2 ring-primary ring-offset-1 sm:ring-offset-2 ring-offset-card'
                          : 'border-transparent'
                      )}
                      style={{ backgroundColor: color }}
                    >
                      {settings.candleColors.bullish === color && (
                        <Check className="w-3 h-3 sm:w-4 sm:h-4 text-white absolute inset-0 m-auto drop-shadow-lg" />
                      )}
                    </button>
                  ))}
                </div>
                {/* Custom color input */}
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={settings.candleColors.bullish}
                    onChange={(e) => onBullishColorChange(e.target.value)}
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-md sm:rounded-lg cursor-pointer border-0 bg-transparent"
                  />
                  <span className="text-[10px] sm:text-xs font-mono text-muted-foreground uppercase">
                    {settings.candleColors.bullish}
                  </span>
                </div>
              </div>

              {/* Bearish (Down) Candle Color */}
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 sm:w-4 sm:h-4 rounded" 
                    style={{ backgroundColor: settings.candleColors.bearish }}
                  />
                  <h3 className="text-xs sm:text-sm font-semibold text-foreground">Down Trend (Bearish)</h3>
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Color for candles that closed lower than they opened
                </p>
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                  {BEARISH_COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      onClick={() => onBearishColorChange(color)}
                      className={cn(
                        'aspect-square w-full max-w-[40px] rounded-md sm:rounded-lg border-2 transition-all hover:scale-110 relative',
                        settings.candleColors.bearish === color
                          ? 'border-white ring-2 ring-primary ring-offset-1 sm:ring-offset-2 ring-offset-card'
                          : 'border-transparent'
                      )}
                      style={{ backgroundColor: color }}
                    >
                      {settings.candleColors.bearish === color && (
                        <Check className="w-3 h-3 sm:w-4 sm:h-4 text-white absolute inset-0 m-auto drop-shadow-lg" />
                      )}
                    </button>
                  ))}
                </div>
                {/* Custom color input */}
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={settings.candleColors.bearish}
                    onChange={(e) => onBearishColorChange(e.target.value)}
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-md sm:rounded-lg cursor-pointer border-0 bg-transparent"
                  />
                  <span className="text-[10px] sm:text-xs font-mono text-muted-foreground uppercase">
                    {settings.candleColors.bearish}
                  </span>
                </div>
              </div>

              {/* Preview */}
              <div className="p-3 sm:p-4 rounded-lg sm:rounded-xl bg-secondary/30 border border-border/50">
                <p className="text-[10px] sm:text-xs text-muted-foreground mb-2 sm:mb-3">Preview</p>
                <div className="flex items-end justify-center gap-1.5 sm:gap-2 h-12 sm:h-16">
                  {[true, false, true, true, false, true, false, false, true].map((isBullish, i) => (
                    <div
                      key={i}
                      className="w-2 sm:w-3 rounded-sm transition-colors"
                      style={{
                        height: `${30 + Math.random() * 40}%`,
                        backgroundColor: isBullish 
                          ? settings.candleColors.bullish 
                          : settings.candleColors.bearish
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Background Section */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-4 space-y-4 sm:space-y-6 pb-20 sm:pb-24">
              <div className="space-y-2 sm:space-y-3">
                <h3 className="text-xs sm:text-sm font-semibold text-foreground">Background Image</h3>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Upload a custom background for your chart
                </p>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />

                {(previewImageUrl || settings.background.imageUrl) ? (
                  <div className="space-y-3 sm:space-y-4">
                    {/* Image preview with separate opacity overlay */}
                    <div className="relative rounded-lg sm:rounded-xl overflow-hidden border border-border h-32 sm:h-40">
                      {/* Base image at full opacity */}
                      <img
                        src={previewImageUrl || settings.background.imageUrl || ''}
                        alt="Chart background"
                        className="w-full h-full object-cover"
                      />
                      {/* Opacity overlay */}
                      <div 
                        className="absolute inset-0 bg-card"
                        style={{ opacity: 1 - (previewOpacity / 100) }}
                      />
                      {/* Gradient overlay for button visibility */}
                      <div className="absolute inset-0 bg-gradient-to-t from-card/90 via-transparent to-transparent" />
                      {/* Action buttons */}
                      <div className="absolute bottom-2 sm:bottom-3 left-2 sm:left-3 right-2 sm:right-3 flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="flex-1 h-8 sm:h-9 text-xs"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            fileInputRef.current?.click();
                          }}
                        >
                          <Upload className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1" />
                          Change
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          className="h-8 sm:h-9 w-8 sm:w-9 p-0"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleRemoveBackground();
                          }}
                        >
                          <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Opacity slider - always visible when image exists */}
                    <div className="space-y-2 sm:space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs sm:text-sm font-semibold text-foreground">Opacity</h3>
                        <span className="text-xs sm:text-sm font-mono text-primary">{previewOpacity}%</span>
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
                        Lower opacity keeps candles more visible
                      </p>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="w-full h-28 sm:h-36 rounded-lg sm:rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors flex flex-col items-center justify-center gap-1.5 sm:gap-2 text-muted-foreground hover:text-foreground"
                  >
                    <Upload className="w-6 h-6 sm:w-8 sm:h-8" />
                    <span className="text-xs sm:text-sm">Upload Background Image</span>
                    <span className="text-[10px] sm:text-xs text-muted-foreground">PNG, JPG up to 5MB</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Timezone Section */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-4 space-y-4 sm:space-y-6 pb-20 sm:pb-24">
              <div className="space-y-3 sm:space-y-4">
                <h3 className="text-xs sm:text-sm font-semibold text-foreground">Chart Time Zone</h3>
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Select your preferred time zone for chart timestamps and trade expiry
                </p>
                
                {/* Live clock preview */}
                <div className="p-3 sm:p-4 rounded-lg sm:rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
                  <div className="flex items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
                    <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-primary animate-pulse" />
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Current time in selected zone</p>
                  </div>
                  <p className="text-2xl sm:text-3xl font-mono font-bold text-foreground tracking-wider">
                    {liveClock}
                  </p>
                  <p className="text-[10px] sm:text-xs text-primary mt-1">
                    {TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone)?.label || settings.timezone}
                  </p>
                </div>

                {/* Searchable timezone dropdown */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                    <Input
                      value={timezoneSearch}
                      onChange={(e) => setTimezoneSearch(e.target.value)}
                      placeholder="Search timezones..."
                      className="pl-8 sm:pl-9 bg-secondary/30 h-9 sm:h-10 text-xs sm:text-sm"
                    />
                  </div>
                  
                  {/* Timezone list */}
                  <div className="border border-border rounded-md sm:rounded-lg overflow-hidden">
                    <ScrollArea className="h-40 sm:h-56">
                      <div className="divide-y divide-border/50">
                        {filteredTimezones.map((tz) => (
                          <button
                            key={tz.value}
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onTimezoneChange(tz.value);
                              setTimezoneSearch('');
                            }}
                            className={cn(
                              'w-full px-3 sm:px-4 py-2.5 sm:py-3 text-left transition-colors flex items-center justify-between min-h-[44px]',
                              settings.timezone === tz.value
                                ? 'bg-primary/10 text-primary'
                                : 'hover:bg-secondary/50 text-foreground'
                            )}
                          >
                            <div>
                              <p className="text-xs sm:text-sm font-medium">{tz.value}</p>
                              <p className="text-[10px] sm:text-xs text-muted-foreground">{tz.label}</p>
                            </div>
                            {settings.timezone === tz.value && (
                              <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary flex-shrink-0" />
                            )}
                          </button>
                        ))}
                        {filteredTimezones.length === 0 && (
                          <div className="px-3 sm:px-4 py-6 sm:py-8 text-center text-muted-foreground text-xs sm:text-sm">
                            No timezones found
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Behavior Section */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-4 space-y-2.5 sm:space-y-4 pb-20 sm:pb-24">
              <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-md sm:rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors min-h-[52px]">
                <div className="flex-1 mr-3">
                  <p className="text-xs sm:text-sm font-medium text-foreground">Show Grid Lines</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Display horizontal price levels</p>
                </div>
                <Switch
                  checked={settings.behavior.showGrid}
                  onCheckedChange={onShowGridChange}
                />
              </div>

              <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-md sm:rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors min-h-[52px]">
                <div className="flex-1 mr-3">
                  <p className="text-xs sm:text-sm font-medium text-foreground">Show Price Scale</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Display price axis on right side</p>
                </div>
                <Switch
                  checked={settings.behavior.showPriceScale}
                  onCheckedChange={onShowPriceScaleChange}
                />
              </div>

              <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-md sm:rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors min-h-[52px]">
                <div className="flex-1 mr-3">
                  <p className="text-xs sm:text-sm font-medium text-foreground">Show Time Scale</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Display time axis at bottom</p>
                </div>
                <Switch
                  checked={settings.behavior.showTimeScale}
                  onCheckedChange={onShowTimeScaleChange}
                />
              </div>

              <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-md sm:rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors min-h-[52px]">
                <div className="flex-1 mr-3">
                  <p className="text-xs sm:text-sm font-medium text-foreground">Smooth Animations</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Animate candle transitions</p>
                </div>
                <Switch
                  checked={settings.behavior.smoothAnimations}
                  onCheckedChange={onSmoothAnimationsChange}
                />
              </div>
            </div>
          </div>

          {/* Candles Section */}
          <div className="w-full h-full overflow-y-auto overscroll-contain" style={{ flex: `0 0 ${100 / sections.length}%` }}>
            <div className="p-3 sm:p-4 space-y-4 sm:space-y-6 pb-20 sm:pb-24">
              {/* Candle Spacing */}
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-semibold text-foreground">Candle Spacing</h3>
                  <span className="text-xs sm:text-sm font-mono text-primary">{settings.candleAppearance.spacing}</span>
                </div>
                <Slider
                  value={[settings.candleAppearance.spacing]}
                  onValueChange={([v]) => onCandleSpacingChange(v)}
                  min={1}
                  max={10}
                  step={1}
                  className="w-full"
                />
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Adjust the gap between candles
                </p>
              </div>

              {/* Candle Thickness */}
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-semibold text-foreground">Candle Thickness</h3>
                  <span className="text-xs sm:text-sm font-mono text-primary">{settings.candleAppearance.thickness}</span>
                </div>
                <Slider
                  value={[settings.candleAppearance.thickness]}
                  onValueChange={([v]) => onCandleThicknessChange(v)}
                  min={1}
                  max={10}
                  step={1}
                  className="w-full"
                />
                <p className="text-[10px] sm:text-xs text-muted-foreground">
                  Adjust the width of candle bodies
                </p>
              </div>

              {/* Preview */}
              <div className="p-3 sm:p-4 rounded-lg sm:rounded-xl bg-secondary/30 border border-border/50">
                <p className="text-[10px] sm:text-xs text-muted-foreground mb-2 sm:mb-3">Preview</p>
                <div 
                  className="flex items-end justify-center h-14 sm:h-20"
                  style={{ gap: `${settings.candleAppearance.spacing * 2}px` }}
                >
                  {[true, false, true, true, false, true, false].map((isBullish, i) => (
                    <div
                      key={i}
                      className="rounded-sm transition-all"
                      style={{
                        height: `${40 + Math.random() * 50}%`,
                        width: `${settings.candleAppearance.thickness * 3 + 4}px`,
                        backgroundColor: isBullish 
                          ? settings.candleColors.bullish 
                          : settings.candleColors.bearish
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer - Fixed at bottom */}
      <div className="flex-shrink-0 p-3 sm:p-4 border-t border-border/50 bg-card safe-area-inset-bottom">
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1 h-10 sm:h-11 text-xs sm:text-sm"
            onClick={onReset}
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
            Reset
          </Button>
          <Button
            className="flex-1 h-10 sm:h-11 text-xs sm:text-sm"
            onClick={onClose}
          >
            <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
            Done
          </Button>
        </div>
      </div>
    </div>
  );

  // Mobile: Use Drawer
  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DrawerContent className="bg-card border-border h-[85vh] max-h-[85vh]">
          <DrawerHeader className="flex-shrink-0 border-b border-border/50 pb-2 pt-1">
            <DrawerTitle className="flex items-center gap-2 text-sm">
              <Sliders className="w-4 h-4 text-primary" />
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

  // Desktop: Use slide-in panel with full height scroll
  return (
    <div
      className={cn(
        'fixed inset-y-0 right-0 w-96 bg-card/98 backdrop-blur-xl border-l border-border shadow-2xl z-50 transition-transform duration-300 ease-out flex flex-col',
        isOpen ? 'translate-x-0' : 'translate-x-full'
      )}
    >
      {/* Header - Fixed */}
      <div className="flex-shrink-0 flex items-center justify-between p-4 border-b border-border/50">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <Sliders className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Chart Settings</h2>
            <p className="text-xs text-muted-foreground">Customize your trading view</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="w-5 h-5" />
        </Button>
      </div>
      
      {/* Content - Scrollable */}
      <div className="flex-1 overflow-hidden">
        <SettingsContent />
      </div>
    </div>
  );
};

export default ChartSettingsPanel;
