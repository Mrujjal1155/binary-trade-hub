import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminReferral } from '@/hooks/useReferral';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Users, 
  DollarSign, 
  TrendingUp,
  Plus,
  Minus,
  Save,
  RefreshCw,
  Wallet,
  BarChart3,
  Copy
} from 'lucide-react';
import { format } from 'date-fns';

// Smart amount formatter that shows enough decimals for micro-amounts
const formatSmartAmount = (amount: number): string => {
  if (amount === 0) return '0.00';
  if (Math.abs(amount) >= 0.01) return amount.toFixed(2);
  if (Math.abs(amount) >= 0.001) return amount.toFixed(4);
  return amount.toFixed(6);
};

interface LevelConfig {
  level: number;
  percentage: number;
}

const AdminReferral: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { 
    settings, 
    allCommissions, 
    stats, 
    isLoading, 
    updateSettings,
    refreshData 
  } = useAdminReferral();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  
  // Local state for editing
  const [depositEnabled, setDepositEnabled] = useState(true);
  const [depositLevels, setDepositLevels] = useState<LevelConfig[]>([]);
  const [tradeEnabled, setTradeEnabled] = useState(true);
  const [tradeLevels, setTradeLevels] = useState<LevelConfig[]>([]);
  const [copyTradeEnabled, setCopyTradeEnabled] = useState(true);
  const [copyTradeLevels, setCopyTradeLevels] = useState<LevelConfig[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize local state from settings
  React.useEffect(() => {
    const depositSettings = settings.find(s => s.commission_type === 'deposit');
    const tradeSettings = settings.find(s => s.commission_type === 'trade');
    const copyTradeSettings = settings.find(s => s.commission_type === 'copy_trade');

    if (depositSettings) {
      setDepositEnabled(depositSettings.is_enabled);
      setDepositLevels(depositSettings.levels);
    }
    if (tradeSettings) {
      setTradeEnabled(tradeSettings.is_enabled);
      setTradeLevels(tradeSettings.levels);
    }
    if (copyTradeSettings) {
      setCopyTradeEnabled(copyTradeSettings.is_enabled);
      setCopyTradeLevels(copyTradeSettings.levels);
    }
  }, [settings]);

  React.useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isAdmin)) {
      navigate('/admin/login');
    }
  }, [authLoading, isAuthenticated, isAdmin, navigate]);

  const addLevel = (type: 'deposit' | 'trade' | 'copy_trade') => {
    if (type === 'deposit') {
      const newLevel = depositLevels.length + 1;
      setDepositLevels([...depositLevels, { level: newLevel, percentage: 1 }]);
    } else if (type === 'trade') {
      const newLevel = tradeLevels.length + 1;
      setTradeLevels([...tradeLevels, { level: newLevel, percentage: 1 }]);
    } else {
      const newLevel = copyTradeLevels.length + 1;
      setCopyTradeLevels([...copyTradeLevels, { level: newLevel, percentage: 1 }]);
    }
  };

  const removeLevel = (type: 'deposit' | 'trade' | 'copy_trade') => {
    if (type === 'deposit' && depositLevels.length > 1) {
      setDepositLevels(depositLevels.slice(0, -1));
    } else if (type === 'trade' && tradeLevels.length > 1) {
      setTradeLevels(tradeLevels.slice(0, -1));
    } else if (type === 'copy_trade' && copyTradeLevels.length > 1) {
      setCopyTradeLevels(copyTradeLevels.slice(0, -1));
    }
  };

  const updateLevelPercentage = (type: 'deposit' | 'trade' | 'copy_trade', level: number, percentage: number) => {
    if (type === 'deposit') {
      setDepositLevels(depositLevels.map(l => 
        l.level === level ? { ...l, percentage } : l
      ));
    } else if (type === 'trade') {
      setTradeLevels(tradeLevels.map(l => 
        l.level === level ? { ...l, percentage } : l
      ));
    } else {
      setCopyTradeLevels(copyTradeLevels.map(l => 
        l.level === level ? { ...l, percentage } : l
      ));
    }
  };

  const handleSaveDeposit = async () => {
    setIsSaving(true);
    await updateSettings('deposit', depositEnabled, depositLevels);
    setIsSaving(false);
  };

  const handleSaveTrade = async () => {
    setIsSaving(true);
    await updateSettings('trade', tradeEnabled, tradeLevels);
    setIsSaving(false);
  };

  const handleSaveCopyTrade = async () => {
    setIsSaving(true);
    await updateSettings('copy_trade', copyTradeEnabled, copyTradeLevels);
    setIsSaving(false);
  };

  if (authLoading || isLoading) {
    return (
      <div className="flex min-h-screen admin-layout">
        <AdminSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <div className={`flex-1 flex items-center justify-center pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
          <div className="animate-spin w-8 h-8 border-4 border-admin-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen admin-layout">
      <AdminSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className={`flex-1 overflow-auto transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <div className="p-4 lg:p-6 space-y-6">
          {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-admin-primary/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-admin-primary" />
              </div>
              <div>
                <h1 className="text-xl lg:text-2xl font-bold admin-gradient-text">Referral Management</h1>
                <p className="text-admin-muted-foreground text-xs lg:text-sm">Configure multi-level referral commissions</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={refreshData}
              className="border-admin-border text-admin-foreground hover:bg-admin-sidebar-accent"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
            <Card className="bg-[#12122a] border-violet-500/20">
              <CardContent className="p-3 lg:p-4">
                <div className="flex items-center gap-2 lg:gap-3">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-lg bg-blue-500/20 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4 lg:w-5 lg:h-5 text-blue-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg lg:text-2xl font-bold text-white truncate">{stats.totalReferrals}</p>
                    <p className="text-[10px] lg:text-xs text-gray-400">Total Referrals</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#12122a] border-violet-500/20">
              <CardContent className="p-3 lg:p-4">
                <div className="flex items-center gap-2 lg:gap-3">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4 lg:w-5 lg:h-5 text-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg lg:text-2xl font-bold text-white truncate">${stats.totalDepositCommission.toFixed(2)}</p>
                    <p className="text-[10px] lg:text-xs text-gray-400">Deposit Commission</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#12122a] border-violet-500/20">
              <CardContent className="p-3 lg:p-4">
                <div className="flex items-center gap-2 lg:gap-3">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-lg bg-purple-500/20 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4 h-4 lg:w-5 lg:h-5 text-purple-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg lg:text-2xl font-bold text-white truncate">${stats.totalTradeCommission.toFixed(2)}</p>
                    <p className="text-[10px] lg:text-xs text-gray-400">Trade Commission</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#12122a] border-violet-500/20">
              <CardContent className="p-3 lg:p-4">
                <div className="flex items-center gap-2 lg:gap-3">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0">
                    <Copy className="w-4 h-4 lg:w-5 lg:h-5 text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg lg:text-2xl font-bold text-white truncate">${stats.totalCopyTradeCommission.toFixed(2)}</p>
                    <p className="text-[10px] lg:text-xs text-gray-400">Copy Trade Commission</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Settings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
            {/* Deposit Commission Settings */}
            <Card className="bg-[#12122a] border-violet-500/20">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-white">
                  <span className="flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-amber-400" />
                    Deposit Commission
                  </span>
                  <Switch
                    checked={depositEnabled}
                    onCheckedChange={setDepositEnabled}
                  />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-400">
                  Commission calculated on total deposit amount when referred user deposits.
                </p>
                <span className="inline-block text-xs font-medium bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full">
                  First deposit only
                </span>

                {/* Level Configuration */}
                <div className="space-y-3">
                  <Label className="text-gray-300">Commission Levels</Label>
                  {depositLevels.map((level) => (
                    <div key={level.level} className="flex items-center gap-3">
                      <span className="text-sm text-gray-400 w-16">Level {level.level}</span>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={level.percentage}
                        onChange={(e) => updateLevelPercentage('deposit', level.level, parseFloat(e.target.value) || 0)}
                        className="w-24 bg-[#1a1a3a] border-violet-500/30 text-white"
                      />
                      <span className="text-sm text-gray-400">%</span>
                    </div>
                  ))}
                </div>

                {/* Add/Remove Level */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addLevel('deposit')}
                    className="border-violet-500/50 text-violet-400 hover:bg-violet-500/10"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Level
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeLevel('deposit')}
                    disabled={depositLevels.length <= 1}
                    className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                  >
                    <Minus className="w-4 h-4 mr-1" />
                    Remove
                  </Button>
                </div>

                <Button 
                  onClick={handleSaveDeposit} 
                  disabled={isSaving}
                  className="w-full bg-violet-600 hover:bg-violet-700"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Deposit Settings
                </Button>
              </CardContent>
            </Card>

            {/* Trade Commission Settings */}
            <Card className="bg-[#12122a] border-violet-500/20">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-white">
                  <span className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-purple-400" />
                    Trade Commission
                  </span>
                  <Switch
                    checked={tradeEnabled}
                    onCheckedChange={setTradeEnabled}
                  />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-400">
                  Commission calculated <strong>only on profit</strong> when referred user wins a trade.
                </p>

                {/* Level Configuration */}
                <div className="space-y-3">
                  <Label className="text-gray-300">Commission Levels</Label>
                  {tradeLevels.map((level) => (
                    <div key={level.level} className="flex items-center gap-3">
                      <span className="text-sm text-gray-400 w-16">Level {level.level}</span>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={level.percentage}
                        onChange={(e) => updateLevelPercentage('trade', level.level, parseFloat(e.target.value) || 0)}
                        className="w-24 bg-[#1a1a3a] border-violet-500/30 text-white"
                      />
                      <span className="text-sm text-gray-400">%</span>
                    </div>
                  ))}
                </div>

                {/* Add/Remove Level */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addLevel('trade')}
                    className="border-violet-500/50 text-violet-400 hover:bg-violet-500/10"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Level
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeLevel('trade')}
                    disabled={tradeLevels.length <= 1}
                    className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                  >
                    <Minus className="w-4 h-4 mr-1" />
                    Remove
                  </Button>
                </div>

                <Button 
                  onClick={handleSaveTrade} 
                  disabled={isSaving}
                  className="w-full bg-violet-600 hover:bg-violet-700"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Trade Settings
                </Button>
              </CardContent>
            </Card>

            {/* Copy Trade Commission Settings */}
            <Card className="bg-[#12122a] border-violet-500/20">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-white">
                  <span className="flex items-center gap-2">
                    <Copy className="w-5 h-5 text-emerald-400" />
                    Copy Trade Commission
                  </span>
                  <Switch
                    checked={copyTradeEnabled}
                    onCheckedChange={setCopyTradeEnabled}
                  />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-400">
                  Commission calculated <strong>only on profit</strong> when referred user earns from copy trading.
                </p>

                <div className="space-y-3">
                  <Label className="text-gray-300">Commission Levels</Label>
                  {copyTradeLevels.map((level) => (
                    <div key={level.level} className="flex items-center gap-3">
                      <span className="text-sm text-gray-400 w-16">Level {level.level}</span>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={level.percentage}
                        onChange={(e) => updateLevelPercentage('copy_trade', level.level, parseFloat(e.target.value) || 0)}
                        className="w-24 bg-[#1a1a3a] border-violet-500/30 text-white"
                      />
                      <span className="text-sm text-gray-400">%</span>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addLevel('copy_trade')}
                    className="border-violet-500/50 text-violet-400 hover:bg-violet-500/10"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Level
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeLevel('copy_trade')}
                    disabled={copyTradeLevels.length <= 1}
                    className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                  >
                    <Minus className="w-4 h-4 mr-1" />
                    Remove
                  </Button>
                </div>

                <Button 
                  onClick={handleSaveCopyTrade} 
                  disabled={isSaving}
                  className="w-full bg-violet-600 hover:bg-violet-700"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Copy Trade Settings
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Recent Commissions */}
          <Card className="bg-[#12122a] border-violet-500/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <BarChart3 className="w-5 h-5" />
                Recent Commissions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {allCommissions.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <DollarSign className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No commissions generated yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-violet-500/20">
                        <TableHead className="text-gray-400">Date</TableHead>
                        <TableHead className="text-gray-400">Earner</TableHead>
                        <TableHead className="text-gray-400">Type</TableHead>
                        <TableHead className="text-gray-400">Level</TableHead>
                        <TableHead className="text-gray-400">Reference Amount</TableHead>
                        <TableHead className="text-gray-400">Rate</TableHead>
                        <TableHead className="text-gray-400">Commission</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allCommissions.slice(0, 20).map((commission) => (
                        <TableRow key={commission.id} className="border-violet-500/10">
                          <TableCell className="text-gray-300 text-sm">
                            {format(new Date(commission.created_at), 'MMM d, HH:mm')}
                          </TableCell>
                          <TableCell className="text-gray-300 font-mono text-xs">
                            {commission.user_id.slice(0, 8)}...
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant="outline"
                              className={
                                commission.commission_type === 'deposit' 
                                  ? 'border-amber-500/50 text-amber-400' 
                                  : commission.commission_type === 'copy_trade'
                                    ? 'border-emerald-500/50 text-emerald-400'
                                    : 'border-purple-500/50 text-purple-400'
                              }
                            >
                              {commission.commission_type === 'copy_trade' ? 'copy trade' : commission.commission_type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-gray-300">
                            Level {commission.level}
                          </TableCell>
                          <TableCell className="text-gray-300">
                            ${formatSmartAmount(Number(commission.reference_amount))}
                          </TableCell>
                          <TableCell className="text-gray-300">
                            {commission.commission_percentage}%
                          </TableCell>
                          <TableCell className="text-emerald-400 font-medium">
                            +${formatSmartAmount(Number(commission.commission_amount))}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminReferral;
