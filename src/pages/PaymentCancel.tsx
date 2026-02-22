import React from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { XCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PageSEO from '@/components/PageSEO';

const PaymentCancel: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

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

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <PageSEO title="Payment Cancelled" noIndex />
      <div className="glass-card p-8 max-w-md w-full text-center">
        {/* Status Icon */}
        <div className="w-20 h-20 mx-auto rounded-full bg-muted flex items-center justify-center mb-6">
          <XCircle className="w-10 h-10 text-muted-foreground" />
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-foreground mb-2">
          Payment Cancelled
        </h1>

        {/* Message */}
        <p className="text-muted-foreground mb-6">
          Your payment was cancelled. No charges were made to your account.
        </p>

        {/* Actions */}
        <div className="space-y-3">
          <Button 
            variant="hero" 
            className="w-full gap-2"
            onClick={() => navigate('/wallet')}
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </Button>
          <Button 
            variant="outline" 
            className="w-full gap-2"
            onClick={() => navigate('/dashboard')}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Button>
        </div>

        {/* Help Text */}
        <p className="text-xs text-muted-foreground mt-6">
          If you experienced any issues, please contact support.
        </p>
      </div>
    </div>
  );
};

export default PaymentCancel;
