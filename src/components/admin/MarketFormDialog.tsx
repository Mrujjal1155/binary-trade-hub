import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, TrendingUp } from 'lucide-react';
import { AdminMarket, useSaveMarket } from '@/hooks/useAdminData';

interface MarketFormDialogProps {
  market: AdminMarket | null;
  isNew: boolean;
  onClose: () => void;
}

const MarketFormDialog: React.FC<MarketFormDialogProps> = ({ market, isNew, onClose }) => {
  const [formData, setFormData] = useState({
    symbol: '',
    name: '',
    type: 'forex' as 'forex' | 'crypto' | 'otc',
    current_price: 0,
    profit_percentage: 85,
    is_active: true,
  });

  const saveMarket = useSaveMarket();

  useEffect(() => {
    if (market) {
      setFormData({
        symbol: market.symbol,
        name: market.name,
        type: market.type,
        current_price: market.current_price || 0,
        profit_percentage: market.profit_percentage || 85,
        is_active: market.is_active ?? true,
      });
    } else {
      setFormData({
        symbol: '',
        name: '',
        type: 'forex',
        current_price: 0,
        profit_percentage: 85,
        is_active: true,
      });
    }
  }, [market]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    await saveMarket.mutateAsync({
      id: market?.id,
      ...formData,
    });

    onClose();
  };

  const isOpen = isNew || !!market;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            {isNew ? 'Add New Market' : 'Edit Market'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="symbol">Symbol *</Label>
              <Input
                id="symbol"
                value={formData.symbol}
                onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                placeholder="EUR/USD"
                required
                className="bg-secondary/50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">Type *</Label>
              <Select
                value={formData.type}
                onValueChange={(value: 'forex' | 'crypto' | 'otc') => setFormData({ ...formData, type: value })}
              >
                <SelectTrigger className="bg-secondary/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="forex">Forex</SelectItem>
                  <SelectItem value="crypto">Crypto</SelectItem>
                  <SelectItem value="otc">OTC (Simulated)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Full Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Euro / US Dollar"
              required
              className="bg-secondary/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Current Price</Label>
              <Input
                id="price"
                type="number"
                step="0.00001"
                value={formData.current_price}
                onChange={(e) => setFormData({ ...formData, current_price: parseFloat(e.target.value) || 0 })}
                className="bg-secondary/50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profit">Profit % (Payout)</Label>
              <Input
                id="profit"
                type="number"
                min="1"
                max="100"
                value={formData.profit_percentage}
                onChange={(e) => setFormData({ ...formData, profit_percentage: parseInt(e.target.value) || 85 })}
                className="bg-secondary/50"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
            <div>
              <p className="font-medium">Active Status</p>
              <p className="text-sm text-muted-foreground">
                Inactive markets won't appear in trading terminal
              </p>
            </div>
            <Switch
              checked={formData.is_active}
              onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveMarket.isPending}>
              {saveMarket.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isNew ? 'Create Market' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default MarketFormDialog;
