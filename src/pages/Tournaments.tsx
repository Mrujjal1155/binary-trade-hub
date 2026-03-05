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
  Trophy, PlayCircle, Calendar, CheckCircle, Loader2
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import TournamentCard from '@/components/tournament/TournamentCard';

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
  
  if (!isAuthenticated) return <Navigate to="/login" />;
  if (isAdmin) return <Navigate to="/admin" />;
  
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
  
  const activeCounts = tournaments?.filter(t => t.status === 'active').length || 0;
  
  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Tournaments" description="Join live trading tournaments, compete with traders worldwide and win prizes on Bitoria Option." path="/tournaments" breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Tournaments', path: '/tournaments' }]} />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-14 pb-20 lg:pb-0 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-3 sm:p-4 lg:p-6 space-y-3 sm:space-y-4 lg:space-y-6 max-w-[1400px] mx-auto">
          {/* Header - hidden on mobile since MobileHeader shows */}
          <div className="hidden lg:block">
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Trophy className="w-7 h-7 text-primary" />
              Tournaments
            </h1>
            <p className="text-sm text-muted-foreground">Compete with other traders and win prizes</p>
          </div>
          
          {/* Hero Banner */}
          <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-r from-primary/20 via-accent/20 to-success/20 p-3 sm:p-5 lg:p-8">
            <div className="absolute inset-0 bg-[url('/placeholder.svg')] opacity-5" />
            <div className="relative z-10">
              <h2 className="text-sm sm:text-lg lg:text-2xl font-bold text-foreground mb-0.5 sm:mb-1.5">
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 inline text-yellow-400" /> Join Trading Competitions
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
                Test your skills against other traders. Trade with virtual balance and win real cash prizes!
              </p>
            </div>
          </div>
          
          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3 h-9 sm:h-10 lg:w-auto lg:inline-grid">
              <TabsTrigger value="active" className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs lg:text-sm px-2 sm:px-3">
                <PlayCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" />
                <span>Live</span>
                {activeCounts > 0 && (
                  <Badge variant="secondary" className="ml-0.5 text-[9px] sm:text-[10px] px-1 sm:px-1.5 h-4 sm:h-5">
                    {activeCounts}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="upcoming" className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs lg:text-sm px-2 sm:px-3">
                <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" />
                Upcoming
              </TabsTrigger>
              <TabsTrigger value="finished" className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs lg:text-sm px-2 sm:px-3">
                <CheckCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" />
                Finished
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value={activeTab} className="mt-3 sm:mt-4 lg:mt-6">
              {loadingTournaments ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : filteredTournaments.length === 0 ? (
                <div className="text-center py-10 sm:py-12">
                  <Trophy className="w-12 h-12 sm:w-16 sm:h-16 mx-auto text-muted-foreground/30 mb-3 sm:mb-4" />
                  <h3 className="text-sm sm:text-lg font-medium text-muted-foreground">
                    No {activeTab} tournaments
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Check back later for new competitions
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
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
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md mx-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm sm:text-base">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              Join Tournament
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              You're about to join "{selectedTournament?.name}"
            </DialogDescription>
          </DialogHeader>
          
          {selectedTournament && (
            <div className="space-y-3 sm:space-y-4">
              <div className="p-3 sm:p-4 rounded-lg bg-secondary/50 space-y-1.5 sm:space-y-2">
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">Entry Fee:</span>
                  <span className={`font-semibold ${selectedTournament.is_free ? 'text-success' : 'text-foreground'}`}>
                    {selectedTournament.is_free ? 'FREE' : `$${selectedTournament.entry_fee}`}
                  </span>
                </div>
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">Starting Balance:</span>
                  <span className="font-semibold">${selectedTournament.initial_balance.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">Prize Pool:</span>
                  <span className="font-semibold text-success">${selectedTournament.prize_pool.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">Payout:</span>
                  <span className="font-semibold">{selectedTournament.fixed_payout_percentage}%</span>
                </div>
              </div>
              
              <div className="text-xs sm:text-sm text-muted-foreground">
                <p className="font-medium mb-1.5 sm:mb-2">Tournament Rules:</p>
                <ul className="list-disc list-inside space-y-0.5 sm:space-y-1 text-[11px] sm:text-xs">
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
          
          <DialogFooter className="flex-row gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => setJoinDialogOpen(false)} className="flex-1 sm:flex-none h-9 text-xs sm:text-sm">
              Cancel
            </Button>
            <Button onClick={handleConfirmJoin} disabled={joinMutation.isPending} className="flex-1 sm:flex-none h-9 text-xs sm:text-sm">
              {joinMutation.isPending && <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 animate-spin" />}
              {selectedTournament?.is_free ? 'Join Now' : `Pay $${selectedTournament?.entry_fee} & Join`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TournamentsPage;
