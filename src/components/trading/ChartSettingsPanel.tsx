import React, { useRef, useState } from 'react';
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
  BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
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

  const sections = [
    { id: 'colors', label: 'Colors', icon: Palette },
    { id: 'background', label: 'Background', icon: Image },
    { id: 'timezone', label: 'Time Zone', icon: Globe },
    { id: 'behavior', label: 'Behavior', icon: Sliders },
    { id: 'candles', label: 'Candles', icon: BarChart3 },
  ];

  // Content component shared between mobile drawer and desktop panel
  const SettingsContent = () => (
    <>
      {/* Section Tabs */}
      <div className="flex items-center gap-1 p-2 border-b border-border/50 overflow-x-auto">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap',
              activeSection === section.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
            )}
          >
            <section.icon className="w-3.5 h-3.5" />
            <span>{section.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <ScrollArea className={isMobile ? "h-[50vh]" : "h-[calc(100vh-180px)]"}>
        <div className="p-4 space-y-6">
          {/* === COLORS SECTION === */}
          {activeSection === 'colors' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* Bullish (Up) Candle Color */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-4 h-4 rounded" 
                    style={{ backgroundColor: settings.candleColors.bullish }}
                  />
                  <h3 className="text-sm font-semibold text-foreground">Up Trend (Bullish)</h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Color for candles that closed higher than they opened
                </p>
                <div className="grid grid-cols-6 gap-2">
                  {BULLISH_COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      onClick={() => onBullishColorChange(color)}
                      className={cn(
                        'w-10 h-10 rounded-lg border-2 transition-all hover:scale-110 relative',
                        settings.candleColors.bullish === color
                          ? 'border-white ring-2 ring-primary ring-offset-2 ring-offset-card'
                          : 'border-transparent'
                      )}
                      style={{ backgroundColor: color }}
                    >
                      {settings.candleColors.bullish === color && (
                        <Check className="w-4 h-4 text-white absolute inset-0 m-auto drop-shadow-lg" />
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
                    className="w-10 h-10 rounded-lg cursor-pointer border-0 bg-transparent"
                  />
                  <span className="text-xs font-mono text-muted-foreground uppercase">
                    {settings.candleColors.bullish}
                  </span>
                </div>
              </div>

              {/* Bearish (Down) Candle Color */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-4 h-4 rounded" 
                    style={{ backgroundColor: settings.candleColors.bearish }}
                  />
                  <h3 className="text-sm font-semibold text-foreground">Down Trend (Bearish)</h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Color for candles that closed lower than they opened
                </p>
                <div className="grid grid-cols-6 gap-2">
                  {BEARISH_COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      onClick={() => onBearishColorChange(color)}
                      className={cn(
                        'w-10 h-10 rounded-lg border-2 transition-all hover:scale-110 relative',
                        settings.candleColors.bearish === color
                          ? 'border-white ring-2 ring-primary ring-offset-2 ring-offset-card'
                          : 'border-transparent'
                      )}
                      style={{ backgroundColor: color }}
                    >
                      {settings.candleColors.bearish === color && (
                        <Check className="w-4 h-4 text-white absolute inset-0 m-auto drop-shadow-lg" />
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
                    className="w-10 h-10 rounded-lg cursor-pointer border-0 bg-transparent"
                  />
                  <span className="text-xs font-mono text-muted-foreground uppercase">
                    {settings.candleColors.bearish}
                  </span>
                </div>
              </div>

              {/* Preview */}
              <div className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                <p className="text-xs text-muted-foreground mb-3">Preview</p>
                <div className="flex items-end justify-center gap-2 h-16">
                  {[true, false, true, true, false, true, false, false, true].map((isBullish, i) => (
                    <div
                      key={i}
                      className="w-3 rounded-sm transition-colors"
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
          )}

          {/* === BACKGROUND SECTION === */}
          {activeSection === 'background' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* Background Image */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Background Image</h3>
                <p className="text-xs text-muted-foreground">
                  Upload a custom background for your chart
                </p>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />

                {settings.background.imageUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-border">
                    <img
                      src={settings.background.imageUrl}
                      alt="Chart background"
                      className="w-full h-32 object-cover"
                      style={{ opacity: settings.background.opacity / 100 }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent" />
                    <div className="absolute bottom-2 left-2 right-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="flex-1"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload className="w-3.5 h-3.5 mr-1" />
                        Change
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => onBackgroundImageChange(null)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-32 rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground"
                  >
                    <Upload className="w-8 h-8" />
                    <span className="text-sm">Upload Background Image</span>
                    <span className="text-xs text-muted-foreground">PNG, JPG up to 5MB</span>
                  </button>
                )}
              </div>

              {/* Background Opacity */}
              {settings.background.imageUrl && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">Opacity</h3>
                    <span className="text-sm font-mono text-primary">{settings.background.opacity}%</span>
                  </div>
                  <Slider
                    value={[settings.background.opacity]}
                    onValueChange={([v]) => onBackgroundOpacityChange(v)}
                    min={1}
                    max={100}
                    step={1}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    Lower opacity keeps candles more visible
                  </p>
                </div>
              )}
            </div>
          )}

          {/* === TIMEZONE SECTION === */}
          {activeSection === 'timezone' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Chart Time Zone</h3>
                <p className="text-xs text-muted-foreground">
                  Select your preferred time zone for chart timestamps
                </p>
                
                <Select
                  value={settings.timezone}
                  onValueChange={(v) => onTimezoneChange(v as TimezoneOption)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                  <p className="text-xs text-muted-foreground mb-2">Current time in selected zone</p>
                  <p className="text-2xl font-mono font-bold text-foreground">
                    {(() => {
                      const option = TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone);
                      if (!option) return '--:--';
                      if (settings.timezone === 'LOCAL') {
                        return new Date().toLocaleTimeString('en-US', { 
                          hour: '2-digit', 
                          minute: '2-digit', 
                          second: '2-digit',
                          hour12: false 
                        });
                      }
                      const now = new Date();
                      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
                      const targetTime = new Date(utcTime + (option.offset * 3600000));
                      return targetTime.toLocaleTimeString('en-US', { 
                        hour: '2-digit', 
                        minute: '2-digit', 
                        second: '2-digit',
                        hour12: false 
                      });
                    })()}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* === BEHAVIOR SECTION === */}
          {activeSection === 'behavior' && (
            <div className="space-y-4 animate-in fade-in-50 duration-200">
              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                <div>
                  <p className="text-sm font-medium text-foreground">Show Grid Lines</p>
                  <p className="text-xs text-muted-foreground">Display horizontal price levels</p>
                </div>
                <Switch
                  checked={settings.behavior.showGrid}
                  onCheckedChange={onShowGridChange}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                <div>
                  <p className="text-sm font-medium text-foreground">Show Price Scale</p>
                  <p className="text-xs text-muted-foreground">Display price axis on right side</p>
                </div>
                <Switch
                  checked={settings.behavior.showPriceScale}
                  onCheckedChange={onShowPriceScaleChange}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                <div>
                  <p className="text-sm font-medium text-foreground">Show Time Scale</p>
                  <p className="text-xs text-muted-foreground">Display time axis at bottom</p>
                </div>
                <Switch
                  checked={settings.behavior.showTimeScale}
                  onCheckedChange={onShowTimeScaleChange}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                <div>
                  <p className="text-sm font-medium text-foreground">Smooth Animations</p>
                  <p className="text-xs text-muted-foreground">Animate candle transitions</p>
                </div>
                <Switch
                  checked={settings.behavior.smoothAnimations}
                  onCheckedChange={onSmoothAnimationsChange}
                />
              </div>
            </div>
          )}

          {/* === CANDLES SECTION === */}
          {activeSection === 'candles' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* Candle Spacing */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Candle Spacing</h3>
                  <span className="text-sm font-mono text-primary">{settings.candleAppearance.spacing}</span>
                </div>
                <Slider
                  value={[settings.candleAppearance.spacing]}
                  onValueChange={([v]) => onCandleSpacingChange(v)}
                  min={1}
                  max={10}
                  step={1}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  Adjust the gap between candles
                </p>
              </div>

              {/* Candle Thickness */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Candle Thickness</h3>
                  <span className="text-sm font-mono text-primary">{settings.candleAppearance.thickness}</span>
                </div>
                <Slider
                  value={[settings.candleAppearance.thickness]}
                  onValueChange={([v]) => onCandleThicknessChange(v)}
                  min={1}
                  max={10}
                  step={1}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  Adjust the width of candle bodies
                </p>
              </div>

              {/* Preview */}
              <div className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                <p className="text-xs text-muted-foreground mb-3">Preview</p>
                <div 
                  className="flex items-end justify-center h-20"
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
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className={cn(
        "p-4 border-t border-border/50 bg-card/95 backdrop-blur-sm",
        !isMobile && "absolute bottom-0 left-0 right-0"
      )}>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onReset}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
          <Button
            className="flex-1"
            onClick={onClose}
          >
            <Check className="w-4 h-4 mr-2" />
            Done
          </Button>
        </div>
      </div>
    </>
  );

  // Mobile: Use Drawer
  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DrawerContent className="bg-card border-border max-h-[85vh]">
          <DrawerHeader className="border-b border-border/50">
            <DrawerTitle className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-primary" />
              Chart Settings
            </DrawerTitle>
          </DrawerHeader>
          <SettingsContent />
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: Use slide-in panel
  return (
    <div
      className={cn(
        'fixed inset-y-0 right-0 w-96 bg-card/95 backdrop-blur-xl border-l border-border shadow-2xl z-50 transition-transform duration-300 ease-out',
        isOpen ? 'translate-x-0' : 'translate-x-full'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border/50">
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
      
      <SettingsContent />
    </div>
  );
};

export default ChartSettingsPanel;
