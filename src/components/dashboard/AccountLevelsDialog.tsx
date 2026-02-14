import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useCurrentAccountLevel } from '@/hooks/useAccountLevel';
import { Star, Trophy, Diamond, Percent } from 'lucide-react';

const iconMap: Record<string, React.FC<any>> = {
  star: Star,
  trophy: Trophy,
  diamond: Diamond,
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AccountLevelsDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { currentLevel, levels, realBalance } = useCurrentAccountLevel();

  if (!levels) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <Star className="w-4 h-4 text-primary" />
            </div>
            Account Levels
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {levels
            .sort((a, b) => a.min_balance - b.min_balance)
            .map((level) => {
              const isActive = currentLevel?.name === level.name;
              const IconComp = iconMap[level.icon] || Star;

              return (
                <div
                  key={level.name}
                  className={`relative rounded-xl border p-4 transition-all ${
                    isActive
                      ? 'border-primary/50 bg-primary/5'
                      : 'border-border/50 bg-card/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="relative">
                      <div
                        className="w-14 h-14 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: level.color + '20' }}
                      >
                        <IconComp className="w-7 h-7" style={{ color: level.color }} />
                      </div>
                      {level.bonus_percentage > 0 && (
                        <div
                          className="absolute -top-2 -right-2 text-[10px] font-bold text-white rounded-full w-7 h-7 flex items-center justify-center"
                          style={{ backgroundColor: level.color }}
                        >
                          +{level.bonus_percentage}%
                        </div>
                      )}
                      <Badge
                        className="mt-1.5 text-[10px] px-2 py-0.5 justify-center w-full"
                        variant={isActive ? 'default' : 'secondary'}
                      >
                        {isActive ? 'ACTIVE' : 'INACTIVE'}
                      </Badge>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-lg text-foreground">{level.name}</h3>
                        {level.min_balance > 0 && (
                          <span className="text-xs bg-muted/50 border border-border/50 rounded px-2 py-0.5 text-muted-foreground">
                            Balance from {level.min_balance.toLocaleString()}.00 $
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">{level.description}</p>

                      <div className="mt-2 space-y-1.5">
                        {level.benefits.map((benefit, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <Percent className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: level.color }} />
                            <span>{benefit}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AccountLevelsDialog;
