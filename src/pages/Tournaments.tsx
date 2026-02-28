import React, { useState } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate } from 'react-router-dom';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { useTournaments, useJoinTournament, useMyParticipation, Tournament } from '@/hooks/useTournaments';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Trophy, 
  Users, 
  Clock, 
  DollarSign, 
  PlayCircle,
  Calendar,
  CheckCircle,
  Timer,
  Loader2,
  ChevronRight
} from 'lucide-react';
import { format, formatDistanceToNow, isPast, isFuture } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const TournamentCard: React.FC<{ 
  tournament: Tournament; 
  onJoin: () => void;
  onView: () => void;
  isJoining: boolean;
}> = ({ tournament, onJoin, onView, isJoining }) => {
  const { user } = useAuth();
  const { data: myParticipation } = useMyParticipation(tournament.id);
  
  const getStatusBadge = () => {
    switch (tournament.status) {
      case 'active':
        return <Badge className="bg-success/20 text-success border-success/30">🔴 LIVE</Badge>;
      case 'upcoming':
        return <Badge className="bg-primary/20 text-primary border-primary/30">Upcoming</Badge>;
      case 'finished':
        return <Badge variant="secondary">Finished</Badge>;
      default:
        return <Badge variant="outline">{tournament.status}</Badge>;
    }
  };
  
  const getTimeInfo = () => {
    const startTime = new Date(tournament.start_time);
    const endTime = new Date(tournament.end_time);
    
    if (tournament.status === 'active') {
      return `Ends ${formatDistanceToNow(endTime, { addSuffix: true })}`;
    } else if (tournament.status === 'upcoming') {
      return `Starts ${formatDistanceToNow(startTime, { addSuffix: true })}`;
    } else {
      return `Ended ${format(endTime, 'MMM d, yyyy')}`;
    }
  };
  
  const hasJoined = !!myParticipation;
  
  return (
    <div className="glass-card p-3 sm:p-4 lg:p-6 hover:border-primary/30 transition-all">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center flex-shrink-0">
            <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-foreground text-sm sm:text-base truncate">{tournament.name}</h3>
            <p className="text-xs sm:text-sm text-muted-foreground">{getTimeInfo()}</p>
          </div>
        </div>
        {getStatusBadge()}
      </div>
      
      <div className="grid grid-cols-2 gap-2 sm:gap-4 mb-3">
        <div className="flex items-center gap-1.5 text-xs sm:text-sm">
          <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-success flex-shrink-0" />
          <span className="text-muted-foreground">Prize:</span>
          <span className="font-semibold text-success">${tournament.prize_pool.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs sm:text-sm">
          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary flex-shrink-0" />
          <span className="text-muted-foreground">Players:</span>
          <span className="font-semibold">{tournament.participant_count || 0}</span>
          {tournament.max_participants && (
            <span className="text-muted-foreground">/{tournament.max_participants}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-xs sm:text-sm">
          <Timer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-warning flex-shrink-0" />
          <span className="text-muted-foreground">Entry:</span>
          <span className={`font-semibold ${tournament.is_free ? 'text-success' : 'text-foreground'}`}>
            {tournament.is_free ? 'FREE' : `$${tournament.entry_fee}`}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs sm:text-sm">
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
          <span className="text-muted-foreground">Balance:</span>
          <span className="font-semibold">${tournament.initial_balance.toLocaleString()}</span>
        </div>
      </div>
      
      {tournament.description && (
        <p className="text-xs sm:text-sm text-muted-foreground mb-3 line-clamp-2">
          {tournament.description}
        </p>
      )}
      
      <div className="flex gap-2">
        {hasJoined ? (
          <>
            <Button 
              className="flex-1" size="sm"
              onClick={onView}
            >
              <PlayCircle className="w-4 h-4 mr-1.5" />
              {tournament.status === 'active' ? 'Trade Now' : 'View Details'}
            </Button>
            <Badge variant="outline" className="flex items-center gap-1 px-2 text-xs">
              <CheckCircle className="w-3 h-3 text-success" />
              Joined
            </Badge>
          </>
        ) : (tournament.status === 'upcoming' || tournament.status === 'active') ? (
          <Button 
            className="flex-1" size="sm"
            onClick={onJoin}
            disabled={isJoining}
          >
            {isJoining ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <PlayCircle className="w-4 h-4 mr-1.5" />
            )}
            {tournament.status === 'active' ? 'Join & Trade' : 'Join Tournament'}
          </Button>
        ) : (
          <Button 
            variant="outline" size="sm"
            className="flex-1"
            onClick={onView}
          >
            View Results
            <ChevronRight className="w-4 h-4 ml-1.5" />
          </Button>
        )}
      </div>
    </div>
  );
};

const TournamentsPage: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('active');
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  
  const { data: tournaments, isLoading: loadingTournaments } = useTournaments();
  const joinMutation = useJoinTournament();
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  
  if (isAdmin) {
    return <Navigate to="/admin" />;
  }
  
  const filteredTournaments = tournaments?.filter(t => {
    if (activeTab === 'active') return t.status === 'active';
    if (activeTab === 'upcoming') return t.status === 'upcoming';
    if (activeTab === 'finished') return t.status === 'finished';
    return true;
  }) || [];
  
  const handleJoinClick = (tournament: Tournament) => {
    setSelectedTournament(tournament);
    setJoinDialogOpen(true);
  };
  
  const handleConfirmJoin = () => {
    if (selectedTournament) {
      joinMutation.mutate(selectedTournament.id, {
        onSuccess: () => {
          setJoinDialogOpen(false);
          setSelectedTournament(null);
        },
      });
    }
  };
  
  const handleViewTournament = (tournament: Tournament) => {
    navigate(`/tournament/${tournament.id}`);
  };
  
  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Tournaments" description="Join live trading tournaments, compete with traders worldwide and win prizes on Bitoria Option." path="/tournaments" breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Tournaments', path: '/tournaments' }]} />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 pb-24 lg:pb-0 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6 max-w-[1400px] mx-auto">
          {/* Header */}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
              <Trophy className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
              Tournaments
            </h1>
            <p className="text-sm text-muted-foreground">Compete with other traders and win prizes</p>
          </div>
          
          {/* Hero Banner */}
          <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-r from-primary/20 via-accent/20 to-success/20 p-4 sm:p-6 lg:p-8">
            <div className="absolute inset-0 bg-[url('/placeholder.svg')] opacity-5" />
            <div className="relative z-10">
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground mb-1 sm:mb-2">
                <Trophy className="w-5 h-5 sm:w-6 sm:h-6 inline text-yellow-400" /> Join Trading Competitions
              </h2>
              <p className="text-sm text-muted-foreground max-w-xl">
                Test your skills against other traders. Trade with virtual balance 
                and win real cash prizes!
              </p>
            </div>
          </div>
          
          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
              <TabsTrigger value="active" className="flex items-center gap-1.5 text-xs sm:text-sm">
                <PlayCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                Live
                {tournaments?.filter(t => t.status === 'active').length ? (
                  <Badge variant="secondary" className="ml-0.5 text-[10px] px-1.5">
                    {tournaments.filter(t => t.status === 'active').length}
                  </Badge>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value="upcoming" className="flex items-center gap-1.5 text-xs sm:text-sm">
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                Upcoming
              </TabsTrigger>
              <TabsTrigger value="finished" className="flex items-center gap-1.5 text-xs sm:text-sm">
                <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                Finished
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value={activeTab} className="mt-6">
              {loadingTournaments ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : filteredTournaments.length === 0 ? (
                <div className="text-center py-12">
                  <Trophy className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium text-muted-foreground">
                    No {activeTab} tournaments
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Check back later for new competitions
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredTournaments.map((tournament) => (
                    <TournamentCard 
                      key={tournament.id}
                      tournament={tournament}
                      onJoin={() => handleJoinClick(tournament)}
                      onView={() => handleViewTournament(tournament)}
                      isJoining={joinMutation.isPending && selectedTournament?.id === tournament.id}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </main>
      </div>
      
      {/* Join Confirmation Dialog */}
      <Dialog open={joinDialogOpen} onOpenChange={setJoinDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" />
              Join Tournament
            </DialogTitle>
            <DialogDescription>
              You're about to join "{selectedTournament?.name}"
            </DialogDescription>
          </DialogHeader>
          
          {selectedTournament && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-secondary/50 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Entry Fee:</span>
                  <span className={`font-semibold ${selectedTournament.is_free ? 'text-success' : 'text-foreground'}`}>
                    {selectedTournament.is_free ? 'FREE' : `$${selectedTournament.entry_fee}`}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Starting Balance:</span>
                  <span className="font-semibold">${selectedTournament.initial_balance.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Prize Pool:</span>
                  <span className="font-semibold text-success">${selectedTournament.prize_pool.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Payout:</span>
                  <span className="font-semibold">{selectedTournament.fixed_payout_percentage}%</span>
                </div>
              </div>
              
              <div className="text-sm text-muted-foreground">
                <p className="font-medium mb-2">Tournament Rules:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Trade only with your tournament balance (${selectedTournament.initial_balance})</li>
                  <li>All trades use fixed {selectedTournament.fixed_payout_percentage}% payout</li>
                  <li>Allowed assets: {selectedTournament.allowed_assets.join(', ')}</li>
                  <li>Rankings based on profit, then win rate</li>
                  {selectedTournament.min_trades_required > 0 && (
                    <li>Minimum {selectedTournament.min_trades_required} trades required</li>
                  )}
                </ul>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setJoinDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmJoin} disabled={joinMutation.isPending}>
              {joinMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              {selectedTournament?.is_free ? 'Join Now' : `Pay $${selectedTournament?.entry_fee} & Join`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TournamentsPage;
