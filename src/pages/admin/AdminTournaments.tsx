import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { 
  useAdminTournaments, 
  useCreateTournament, 
  useUpdateTournament,
  useDeleteTournament,
  useFinalizeTournament,
  useSaveTournamentPrizes,
  useTournamentPrizes,
  useTournamentParticipants,
  Tournament,
  TournamentPrize
} from '@/hooks/useTournaments';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Trophy, 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  DollarSign, 
  Clock,
  PlayCircle,
  Pause,
  CheckCircle,
  Eye,
  EyeOff,
  Award,
  Loader2,
  Calendar,
  Settings,
  XCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

const AVAILABLE_ASSETS = [
  'BTC/USDT', 'ETH/USDT', 'EUR/USD', 'GBP/USD', 'USD/JPY', 
  'AUD/USD', 'USD/CAD', 'BNB/USDT', 'SOL/USDT', 'XRP/USDT',
  'OTC-EUR/USD', 'OTC-GBP/USD', 'OTC-BTC/USD', 'OTC-ETH/USD', 'OTC-GOLD'
];

const EXPIRY_OPTIONS = [
  { value: 30, label: '30 seconds' },
  { value: 60, label: '1 minute' },
  { value: 120, label: '2 minutes' },
  { value: 300, label: '5 minutes' },
  { value: 600, label: '10 minutes' },
  { value: 900, label: '15 minutes' },
];

interface TournamentFormData {
  name: string;
  description: string;
  entry_fee: number;
  prize_pool: number;
  start_time: string;
  end_time: string;
  registration_deadline: string;
  max_participants: number | null;
  initial_balance: number;
  allowed_assets: string[];
  fixed_payout_percentage: number;
  min_trades_required: number;
  allowed_expiry_times: number[];
  is_visible: boolean;
  show_leaderboard: boolean;
  hide_usernames: boolean;
  status: 'draft' | 'upcoming' | 'active' | 'finished' | 'cancelled';
}

const defaultFormData: TournamentFormData = {
  name: '',
  description: '',
  entry_fee: 0,
  prize_pool: 1000,
  start_time: '',
  end_time: '',
  registration_deadline: '',
  max_participants: null,
  initial_balance: 10000,
  allowed_assets: ['BTC/USDT', 'ETH/USDT', 'EUR/USD'],
  fixed_payout_percentage: 85,
  min_trades_required: 0,
  allowed_expiry_times: [30, 60, 120, 300],
  is_visible: true,
  show_leaderboard: true,
  hide_usernames: false,
  status: 'draft',
};

interface PrizeRow {
  rank_from: number;
  rank_to: number;
  prize_amount: number;
  prize_type: string;
}

const AdminTournamentsPage: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingTournament, setEditingTournament] = useState<Tournament | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingTournament, setDeletingTournament] = useState<Tournament | null>(null);
  const [prizesDialogOpen, setPrizesDialogOpen] = useState(false);
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [participantsDialogOpen, setParticipantsDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState<TournamentFormData>(defaultFormData);
  const [prizes, setPrizes] = useState<PrizeRow[]>([
    { rank_from: 1, rank_to: 1, prize_amount: 500, prize_type: 'cash' },
    { rank_from: 2, rank_to: 2, prize_amount: 300, prize_type: 'cash' },
    { rank_from: 3, rank_to: 3, prize_amount: 200, prize_type: 'cash' },
  ]);
  
  const { data: tournaments, isLoading: loadingTournaments } = useAdminTournaments();
  const { data: existingPrizes } = useTournamentPrizes(selectedTournament?.id);
  const { data: participants } = useTournamentParticipants(selectedTournament?.id);
  
  const createMutation = useCreateTournament();
  const updateMutation = useUpdateTournament();
  const deleteMutation = useDeleteTournament();
  const finalizeMutation = useFinalizeTournament();
  const savePrizesMutation = useSaveTournamentPrizes();
  
  if (authLoading) {
    return (
      <div className="min-h-screen admin-layout flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-admin-primary border-t-transparent rounded-full" />
      </div>
    );
  }
  
  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }
  
  const handleOpenCreate = () => {
    setEditingTournament(null);
    setFormData(defaultFormData);
    setFormDialogOpen(true);
  };
  
  const handleOpenEdit = (tournament: Tournament) => {
    setEditingTournament(tournament);
    setFormData({
      name: tournament.name,
      description: tournament.description || '',
      entry_fee: tournament.entry_fee,
      prize_pool: tournament.prize_pool,
      start_time: tournament.start_time.slice(0, 16),
      end_time: tournament.end_time.slice(0, 16),
      registration_deadline: tournament.registration_deadline?.slice(0, 16) || '',
      max_participants: tournament.max_participants,
      initial_balance: tournament.initial_balance,
      allowed_assets: tournament.allowed_assets,
      fixed_payout_percentage: tournament.fixed_payout_percentage,
      min_trades_required: tournament.min_trades_required,
      allowed_expiry_times: tournament.allowed_expiry_times,
      is_visible: tournament.is_visible,
      show_leaderboard: tournament.show_leaderboard,
      hide_usernames: tournament.hide_usernames,
      status: tournament.status,
    });
    setFormDialogOpen(true);
  };
  
  const handleSubmit = () => {
    if (!formData.name || !formData.start_time || !formData.end_time) {
      toast.error('Please fill in required fields');
      return;
    }
    
    const data = {
      ...formData,
      max_participants: formData.max_participants || null,
      registration_deadline: formData.registration_deadline || null,
    };
    
    if (editingTournament) {
      updateMutation.mutate({ id: editingTournament.id, ...data }, {
        onSuccess: () => setFormDialogOpen(false),
      });
    } else {
      createMutation.mutate(data as any, {
        onSuccess: () => setFormDialogOpen(false),
      });
    }
  };
  
  const handleDelete = () => {
    if (deletingTournament) {
      deleteMutation.mutate(deletingTournament.id, {
        onSuccess: () => {
          setDeleteDialogOpen(false);
          setDeletingTournament(null);
        },
      });
    }
  };
  
  const handleOpenPrizes = (tournament: Tournament) => {
    setSelectedTournament(tournament);
    if (existingPrizes && existingPrizes.length > 0) {
      setPrizes(existingPrizes.map(p => ({
        rank_from: p.rank_from,
        rank_to: p.rank_to,
        prize_amount: p.prize_amount,
        prize_type: p.prize_type,
      })));
    }
    setPrizesDialogOpen(true);
  };
  
  const handleSavePrizes = () => {
    if (selectedTournament) {
      savePrizesMutation.mutate({
        tournamentId: selectedTournament.id,
        prizes: prizes,
      }, {
        onSuccess: () => setPrizesDialogOpen(false),
      });
    }
  };
  
  const handleOpenParticipants = (tournament: Tournament) => {
    setSelectedTournament(tournament);
    setParticipantsDialogOpen(true);
  };
  
  const handleFinalize = (tournament: Tournament) => {
    if (confirm('Are you sure you want to finalize this tournament? This will calculate final rankings and distribute prizes.')) {
      finalizeMutation.mutate(tournament.id);
    }
  };
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-success/20 text-success border-success/30">Live</Badge>;
      case 'upcoming':
        return <Badge className="bg-primary/20 text-primary border-primary/30">Upcoming</Badge>;
      case 'finished':
        return <Badge variant="secondary">Finished</Badge>;
      case 'draft':
        return <Badge variant="outline">Draft</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };
  
  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 lg:p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold admin-gradient-text flex items-center gap-2">
                <Trophy className="w-7 h-7 text-admin-primary" />
                Tournament Management
              </h1>
              <p className="text-admin-muted-foreground">Create and manage trading competitions</p>
            </div>
            <Button onClick={handleOpenCreate} className="admin-primary-btn">
              <Plus className="w-4 h-4 mr-2" />
              Create Tournament
            </Button>
          </div>
          
          {/* Tournaments List */}
          <div className="admin-card">
            {loadingTournaments ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-admin-primary" />
              </div>
            ) : tournaments?.length === 0 ? (
              <div className="text-center py-12">
                <Trophy className="w-16 h-16 mx-auto text-admin-muted-foreground/30 mb-4" />
                <p className="text-admin-muted-foreground">No tournaments created yet</p>
                <Button className="mt-4 admin-primary-btn" onClick={handleOpenCreate}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Tournament
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full admin-table">
                  <thead>
                    <tr className="border-b border-admin-border text-left">
                      <th className="p-4 text-admin-muted-foreground font-medium">Tournament</th>
                      <th className="p-4 text-admin-muted-foreground font-medium">Status</th>
                      <th className="p-4 text-admin-muted-foreground font-medium">Entry</th>
                      <th className="p-4 text-admin-muted-foreground font-medium">Prize Pool</th>
                      <th className="p-4 text-admin-muted-foreground font-medium">Participants</th>
                      <th className="p-4 text-admin-muted-foreground font-medium">Schedule</th>
                      <th className="p-4 text-admin-muted-foreground font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tournaments?.map((tournament) => (
                      <tr key={tournament.id} className="border-b border-border/50 hover:bg-secondary/30">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                              <Trophy className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{tournament.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {tournament.is_visible ? 'Visible' : 'Hidden'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">{getStatusBadge(tournament.status)}</td>
                        <td className="p-4">
                          <span className={tournament.is_free ? 'text-success' : ''}>
                            {tournament.is_free ? 'FREE' : `$${tournament.entry_fee}`}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className="text-success font-medium">
                            ${tournament.prize_pool.toLocaleString()}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1">
                            <Users className="w-4 h-4 text-muted-foreground" />
                            {tournament.participant_count || 0}
                            {tournament.max_participants && (
                              <span className="text-muted-foreground">
                                /{tournament.max_participants}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-sm">
                          <div>
                            <p>Start: {format(new Date(tournament.start_time), 'MMM d, HH:mm')}</p>
                            <p className="text-muted-foreground">
                              End: {format(new Date(tournament.end_time), 'MMM d, HH:mm')}
                            </p>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center gap-1">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleOpenPrizes(tournament)}
                                className="text-xs"
                              >
                                <Award className="w-3.5 h-3.5 mr-1" />
                                Prizes
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleOpenParticipants(tournament)}
                                className="text-xs"
                              >
                                <Users className="w-3.5 h-3.5 mr-1" />
                                Users
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => handleOpenEdit(tournament)}
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              {tournament.status === 'active' && (
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={() => handleFinalize(tournament)}
                                  title="Finalize Tournament"
                                >
                                  <CheckCircle className="w-4 h-4 text-success" />
                                </Button>
                              )}
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => {
                                  setDeletingTournament(tournament);
                                  setDeleteDialogOpen(true);
                                }}
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
      
      {/* Create/Edit Tournament Dialog */}
      <Dialog open={formDialogOpen} onOpenChange={setFormDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTournament ? 'Edit Tournament' : 'Create Tournament'}
            </DialogTitle>
            <DialogDescription>
              Configure tournament settings
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="font-medium">Basic Information</h3>
              
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label>Tournament Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Daily Trading Championship"
                  />
                </div>
                
                <div className="space-y-2 sm:col-span-2">
                  <Label>Description</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Compete with other traders..."
                    rows={3}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(v) => setFormData({ ...formData, status: v as any })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="upcoming">Upcoming</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="finished">Finished</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Max Participants (optional)</Label>
                  <Input
                    type="number"
                    value={formData.max_participants || ''}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      max_participants: e.target.value ? parseInt(e.target.value) : null 
                    })}
                    placeholder="Unlimited"
                  />
                </div>
              </div>
            </div>
            
            {/* Timing */}
            <div className="space-y-4">
              <h3 className="font-medium">Schedule</h3>
              
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Start Time *</Label>
                  <Input
                    type="datetime-local"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>End Time *</Label>
                  <Input
                    type="datetime-local"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  />
                </div>
                
                <div className="space-y-2 sm:col-span-2">
                  <Label>Registration Deadline (optional)</Label>
                  <Input
                    type="datetime-local"
                    value={formData.registration_deadline}
                    onChange={(e) => setFormData({ ...formData, registration_deadline: e.target.value })}
                  />
                </div>
              </div>
            </div>
            
            {/* Entry & Prize */}
            <div className="space-y-4">
              <h3 className="font-medium">Entry & Prizes</h3>
              
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Entry Fee ($)</Label>
                  <Input
                    type="number"
                    value={formData.entry_fee}
                    onChange={(e) => setFormData({ ...formData, entry_fee: parseFloat(e.target.value) || 0 })}
                    min="0"
                    step="0.01"
                  />
                  <p className="text-xs text-muted-foreground">Set to 0 for free entry</p>
                </div>
                
                <div className="space-y-2">
                  <Label>Prize Pool ($)</Label>
                  <Input
                    type="number"
                    value={formData.prize_pool}
                    onChange={(e) => setFormData({ ...formData, prize_pool: parseFloat(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Initial Balance ($)</Label>
                  <Input
                    type="number"
                    value={formData.initial_balance}
                    onChange={(e) => setFormData({ ...formData, initial_balance: parseFloat(e.target.value) || 10000 })}
                    min="100"
                  />
                </div>
              </div>
            </div>
            
            {/* Trading Rules */}
            <div className="space-y-4">
              <h3 className="font-medium">Trading Rules</h3>
              
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Fixed Payout %</Label>
                  <Input
                    type="number"
                    value={formData.fixed_payout_percentage}
                    onChange={(e) => setFormData({ ...formData, fixed_payout_percentage: parseFloat(e.target.value) || 85 })}
                    min="1"
                    max="100"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Min Trades Required</Label>
                  <Input
                    type="number"
                    value={formData.min_trades_required}
                    onChange={(e) => setFormData({ ...formData, min_trades_required: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
                
                <div className="space-y-2 sm:col-span-2">
                  <Label>Allowed Assets</Label>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_ASSETS.map((asset) => (
                      <Badge
                        key={asset}
                        variant={formData.allowed_assets.includes(asset) ? 'default' : 'outline'}
                        className="cursor-pointer"
                        onClick={() => {
                          const newAssets = formData.allowed_assets.includes(asset)
                            ? formData.allowed_assets.filter(a => a !== asset)
                            : [...formData.allowed_assets, asset];
                          setFormData({ ...formData, allowed_assets: newAssets });
                        }}
                      >
                        {asset}
                      </Badge>
                    ))}
                  </div>
                </div>
                
                <div className="space-y-2 sm:col-span-2">
                  <Label>Allowed Expiry Times</Label>
                  <div className="flex flex-wrap gap-2">
                    {EXPIRY_OPTIONS.map((opt) => (
                      <Badge
                        key={opt.value}
                        variant={formData.allowed_expiry_times.includes(opt.value) ? 'default' : 'outline'}
                        className="cursor-pointer"
                        onClick={() => {
                          const newExpiries = formData.allowed_expiry_times.includes(opt.value)
                            ? formData.allowed_expiry_times.filter(e => e !== opt.value)
                            : [...formData.allowed_expiry_times, opt.value];
                          setFormData({ ...formData, allowed_expiry_times: newExpiries });
                        }}
                      >
                        {opt.label}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            
            {/* Visibility Settings */}
            <div className="space-y-4">
              <h3 className="font-medium">Visibility Settings</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Visible to Users</p>
                    <p className="text-sm text-muted-foreground">Show in tournament lobby</p>
                  </div>
                  <Switch
                    checked={formData.is_visible}
                    onCheckedChange={(v) => setFormData({ ...formData, is_visible: v })}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Show Leaderboard</p>
                    <p className="text-sm text-muted-foreground">Display live rankings</p>
                  </div>
                  <Switch
                    checked={formData.show_leaderboard}
                    onCheckedChange={(v) => setFormData({ ...formData, show_leaderboard: v })}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Hide Usernames</p>
                    <p className="text-sm text-muted-foreground">Show as "Trader #1, #2..."</p>
                  </div>
                  <Switch
                    checked={formData.hide_usernames}
                    onCheckedChange={(v) => setFormData({ ...formData, hide_usernames: v })}
                  />
                </div>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {(createMutation.isPending || updateMutation.isPending) && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {editingTournament ? 'Update' : 'Create'} Tournament
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Prize Structure Dialog */}
      <Dialog open={prizesDialogOpen} onOpenChange={setPrizesDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Prize Structure</DialogTitle>
            <DialogDescription>
              Configure prize distribution for {selectedTournament?.name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {prizes.map((prize, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="flex-1 grid grid-cols-4 gap-2">
                  <Input
                    type="number"
                    value={prize.rank_from}
                    onChange={(e) => {
                      const newPrizes = [...prizes];
                      newPrizes[index].rank_from = parseInt(e.target.value) || 1;
                      setPrizes(newPrizes);
                    }}
                    min="1"
                    placeholder="From"
                  />
                  <Input
                    type="number"
                    value={prize.rank_to}
                    onChange={(e) => {
                      const newPrizes = [...prizes];
                      newPrizes[index].rank_to = parseInt(e.target.value) || 1;
                      setPrizes(newPrizes);
                    }}
                    min="1"
                    placeholder="To"
                  />
                  <Input
                    type="number"
                    value={prize.prize_amount}
                    onChange={(e) => {
                      const newPrizes = [...prizes];
                      newPrizes[index].prize_amount = parseFloat(e.target.value) || 0;
                      setPrizes(newPrizes);
                    }}
                    min="0"
                    placeholder="Amount"
                  />
                  <Select
                    value={prize.prize_type}
                    onValueChange={(v) => {
                      const newPrizes = [...prizes];
                      newPrizes[index].prize_type = v;
                      setPrizes(newPrizes);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="bonus">Bonus</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setPrizes(prizes.filter((_, i) => i !== index))}
                >
                  <XCircle className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            ))}
            
            <Button
              variant="outline"
              onClick={() => setPrizes([...prizes, { rank_from: prizes.length + 1, rank_to: prizes.length + 1, prize_amount: 0, prize_type: 'cash' }])}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Prize Tier
            </Button>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setPrizesDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSavePrizes}
              disabled={savePrizesMutation.isPending}
            >
              {savePrizesMutation.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Save Prizes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Participants Dialog */}
      <Dialog open={participantsDialogOpen} onOpenChange={setParticipantsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Participants</DialogTitle>
            <DialogDescription>
              {selectedTournament?.name} - {participants?.length || 0} participants
            </DialogDescription>
          </DialogHeader>
          
          {participants?.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">No participants yet</p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-left">
                    <th className="p-2 text-muted-foreground text-sm">#</th>
                    <th className="p-2 text-muted-foreground text-sm">User</th>
                    <th className="p-2 text-muted-foreground text-sm text-center">Trades</th>
                    <th className="p-2 text-muted-foreground text-sm text-right">Profit</th>
                    <th className="p-2 text-muted-foreground text-sm text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {participants?.map((p, i) => (
                    <tr key={p.id} className="border-b border-border/50">
                      <td className="p-2">{i + 1}</td>
                      <td className="p-2">{p.user_profile?.full_name || p.user_id.slice(0, 8)}</td>
                      <td className="p-2 text-center">{p.total_trades}</td>
                      <td className={`p-2 text-right ${p.total_profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {p.total_profit >= 0 ? '+' : ''}${p.total_profit.toLocaleString()}
                      </td>
                      <td className="p-2 text-right font-mono">
                        ${p.tournament_balance.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tournament?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{deletingTournament?.name}" and all associated data.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminTournamentsPage;
