import React, { useState, useEffect } from 'react';
import { Navigate, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { TournamentTradingProvider, useTournamentTrading } from '@/contexts/TournamentTradingContext';
import CandlestickChart from '@/components/trading/CandlestickChart';
import TournamentTradingPanel from '@/components/tournament/TournamentTradingPanel';
import TournamentTradingTopBar from '@/components/tournament/TournamentTradingTopBar';
import TournamentAssetSelector from '@/components/tournament/TournamentAssetSelector';
import TournamentMobileControls from '@/components/tournament/TournamentMobileControls';
import TournamentTradeHistory from '@/components/tournament/TournamentTradeHistory';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Trophy, Loader2 } from 'lucide-react';

const TournamentTradingContent: React.FC = () => {
  const navigate = useNavigate();
  const { 
    tournament, 
    participant, 
    selectedMarket, 
    isLoading 
  } = useTournamentTrading();
  const [tradeAmount, setTradeAmount] = useState('100');
  const [participantCheckDone, setParticipantCheckDone] = useState(false);

  // Give participant data some time to load before showing "not joined" error
  useEffect(() => {
    if (!isLoading && tournament) {
      const timer = setTimeout(() => {
        setParticipantCheckDone(true);
      }, 1500); // Wait 1.5 seconds before showing error
      return () => clearTimeout(timer);
    }
  }, [isLoading, tournament]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading tournament...</p>
        </div>
      </div>
    );
  }

  // Show loading if tournament exists but participant is still loading
  if (tournament && !participant && !participantCheckDone) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your participation...</p>
        </div>
      </div>
    );
  }

  if (!tournament || (!participant && participantCheckDone)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Trophy className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground mb-4">Tournament not found or you haven't joined</p>
          <Button onClick={() => navigate('/tournaments')}>
            Go to Tournaments
          </Button>
        </div>
      </div>
    );
  }

  if (tournament.status !== 'active') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Trophy className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground mb-4">
            {tournament.status === 'upcoming' 
              ? 'Tournament has not started yet' 
              : 'Tournament has ended'}
          </p>
          <Button onClick={() => navigate(`/tournament/${tournament.id}`)}>
            View Tournament Details
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ==================== MOBILE LAYOUT ==================== */}
      <div className="lg:hidden flex flex-col h-[100dvh]">
        {/* Top Bar */}
        <div className="flex-shrink-0">
          <TournamentTradingTopBar />
        </div>

        {/* Chart Section */}
        <div className="flex-1 min-h-0 max-h-[55vh] relative overflow-hidden">
          {selectedMarket && (
            <CandlestickChart 
              currentPrice={selectedMarket.current_price} 
              symbol={selectedMarket.symbol}
            />
          )}
          
          {/* Floating Asset Selector */}
          <TournamentAssetSelector />
        </div>

        {/* Trade Controls */}
        <div className="flex-shrink-0">
          <TournamentMobileControls 
            amount={tradeAmount}
            onAmountChange={setTradeAmount}
          />
        </div>
      </div>

      {/* ==================== DESKTOP LAYOUT ==================== */}
      <div className="hidden lg:block">
        <main className="p-4 xl:p-6 min-h-screen">
          {/* Back Button */}
          <Button 
            variant="ghost" 
            onClick={() => navigate(`/tournament/${tournament.id}`)}
            className="mb-4 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Tournament
          </Button>

          <div className="flex gap-4 xl:gap-6">
            {/* Left Side: Chart (70%) */}
            <div className="flex-1 min-w-0">
              <div className="glass-card p-4 mb-4">
                {/* Chart Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                      <Trophy className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-foreground">{tournament.name}</h2>
                      <p className="text-sm text-muted-foreground">
                        {selectedMarket?.symbol} • {tournament.fixed_payout_percentage}% Payout
                      </p>
                    </div>
                  </div>
                  {selectedMarket && (
                    <div className="text-right">
                      <p className="text-2xl font-mono font-bold text-foreground">
                        {selectedMarket.current_price >= 1000 
                          ? `$${selectedMarket.current_price.toFixed(2)}` 
                          : selectedMarket.current_price.toFixed(5)}
                      </p>
                      <p className={`text-sm ${selectedMarket.change_24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {selectedMarket.change_24h >= 0 ? '+' : ''}{selectedMarket.change_24h?.toFixed(2) || '0.00'}%
                      </p>
                    </div>
                  )}
                </div>

                {/* Chart */}
                <div className="h-[400px] xl:h-[450px]">
                  {selectedMarket && (
                    <CandlestickChart 
                      currentPrice={selectedMarket.current_price}
                      symbol={selectedMarket.symbol}
                    />
                  )}
                </div>
              </div>

              {/* Trade History */}
              <TournamentTradeHistory />
            </div>

            {/* Right Side: Trading Panel (30%) - Sticky */}
            <div className="w-80 xl:w-96 flex-shrink-0">
              <div className="sticky top-4">
                <TournamentTradingPanel />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

const TournamentTrading: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, isAdmin, isLoading } = useAuth();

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

  if (!id) {
    return <Navigate to="/tournaments" />;
  }

  return (
    <TournamentTradingProvider tournamentId={id}>
      <TournamentTradingContent />
    </TournamentTradingProvider>
  );
};

export default TournamentTrading;
