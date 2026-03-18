import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { CheckCircle, Loader2, XCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import PageSEO from '@/components/PageSEO';

type PaymentStatus = 'verifying' | 'success' | 'pending' | 'failed';

const PaymentSuccess: React.FC = () => {
  const { isAuthenticated, isLoading: authLoading, refreshWallet, session } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<PaymentStatus>('verifying');
  const [message, setMessage] = useState('Verifying your payment...');
  const [amount, setAmount] = useState<number | null>(null);
  const hasVerified = React.useRef(false);

  useEffect(() => {
    const verifyPayment = async () => {
      const gateway = searchParams.get('gateway');
      const transactionId = searchParams.get('transactionId');
      const orderId = searchParams.get('order_id');
      const paymentStatus = searchParams.get('status');
      const paymentRefId = searchParams.get('payment_ref_id') || searchParams.get('paymentRefId');

      // Determine which gateway to use
      const isNagad = gateway === 'nagad' || orderId?.startsWith('ORD');

      if (isNagad) {
        // Handle Nagad payment verification
        if (!orderId || !session?.access_token) {
          setStatus('failed');
          setMessage('Invalid payment session');
          return;
        }

        // Check if status already indicates success/failure
        if (paymentStatus === 'Success') {
          try {
            const response = await supabase.functions.invoke('nagad-verify-payment', {
              body: {
                order_id: orderId,
                payment_ref_id: paymentRefId,
                status: paymentStatus,
                amount: parseFloat(searchParams.get('amount') || '0'),
              },
            });

            if (response.error) {
              throw new Error(response.error.message);
            }

            const data = response.data;

            if (data.success && data.status === 'approved') {
              setStatus('success');
              setAmount(data.amount);
              setMessage(`BDT ${data.amount?.toFixed(2) || 0} has been added to your balance!`);
              await refreshWallet();
              toast.success('Payment successful!', {
                description: `$${data.amount?.toFixed(2) || 0} has been added to your balance.`,
                duration: 5000,
                style: {
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--success) / 0.3)',
                  color: 'hsl(var(--foreground))',
                },
              });
            } else {
              setStatus('pending');
              setMessage('Your payment is being processed. This may take a few minutes.');
            }
          } catch (error: unknown) {
            console.error('Nagad verification error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to verify payment';
            setStatus('failed');
            setMessage(errorMessage);
          }
        } else if (paymentStatus === 'Failed' || paymentStatus === 'Aborted') {
          setStatus('failed');
          setMessage('Payment was not completed');
        } else {
          setStatus('pending');
          setMessage('Your payment is being processed.');
        }
      } else if (gateway === 'ajkerpay') {
        // Handle AjkerPay payment verification
        const internalTxId = searchParams.get('txId') || transactionId;
        const ajkerpayTxId = searchParams.get('transactionId') || '';

        if (!internalTxId || !session?.access_token) {
          setStatus('failed');
          setMessage('Invalid payment session');
          return;
        }

        if (paymentStatus === 'failed' || paymentStatus === 'cancelled') {
          setStatus('failed');
          setMessage('Payment was not completed');
          return;
        }

        try {
          const response = await supabase.functions.invoke('ajkerpay-verify-payment', {
            body: {
              transactionId: internalTxId,
              ajkerpayTransactionId: ajkerpayTxId,
            },
          });

          if (response.error) {
            throw new Error(response.error.message);
          }

          const data = response.data;

          if (data.status === 'approved') {
            setStatus('success');
            setAmount(data.amount);
            setMessage(`$${data.amount?.toFixed(2) || 0} has been added to your balance!`);
            await refreshWallet();
            toast.success('Payment successful!', {
              description: `$${data.amount?.toFixed(2) || 0} has been added to your balance.`,
              duration: 5000,
              style: {
                background: 'hsl(var(--card))',
                border: '1px solid hsl(var(--success) / 0.3)',
                color: 'hsl(var(--foreground))',
              },
            });
          } else if (data.status === 'pending') {
            setStatus('pending');
            setMessage('Your payment is being processed. This may take a few minutes.');
          } else {
            setStatus('failed');
            setMessage(data.message || 'Payment verification failed');
          }
        } catch (error: unknown) {
          console.error('AjkerPay verification error:', error);
          const errorMessage = error instanceof Error ? error.message : 'Failed to verify payment';
          setStatus('failed');
          setMessage(errorMessage);
        }
      } else {
        // Handle NowPayBD payment verification (default)
        if (!transactionId || !session?.access_token) {
          setStatus('failed');
          setMessage('Invalid payment session');
          return;
        }

        if (paymentStatus === 'failed') {
          setStatus('failed');
          setMessage('Payment was not completed');
          return;
        }

        try {
          const response = await supabase.functions.invoke('nowpaybd-verify-payment', {
            body: {
              transactionId,
              nowpaybdTransactionId: searchParams.get('transactionId') || transactionId,
            },
          });

          if (response.error) {
            throw new Error(response.error.message);
          }

          const data = response.data;

          if (data.status === 'approved') {
            setStatus('success');
            setAmount(data.amount);
            setMessage(`$${data.amount.toFixed(2)} has been added to your balance!`);
            await refreshWallet();
            toast.success('Payment successful!', {
              description: `$${data.amount?.toFixed(2) || 0} has been added to your balance.`,
              duration: 5000,
              style: {
                background: 'hsl(var(--card))',
                border: '1px solid hsl(var(--success) / 0.3)',
                color: 'hsl(var(--foreground))',
              },
            });
          } else if (data.status === 'pending') {
            setStatus('pending');
            setMessage('Your payment is being processed. This may take a few minutes.');
          } else {
            setStatus('failed');
            setMessage(data.message || 'Payment verification failed');
          }
        } catch (error: unknown) {
          console.error('Payment verification error:', error);
          const errorMessage = error instanceof Error ? error.message : 'Failed to verify payment';
          setStatus('failed');
          setMessage(errorMessage);
        }
      }
    };

    if (!authLoading && isAuthenticated && session && !hasVerified.current) {
      hasVerified.current = true;
      verifyPayment();
    }
  }, [searchParams, authLoading, isAuthenticated, session, refreshWallet]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <PageSEO title="Payment Status" noIndex />
      <div className="glass-card p-8 max-w-md w-full text-center">
        {/* Status Icon */}
        <div className="mb-6">
          {status === 'verifying' && (
            <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <Loader2 className="w-10 h-10 text-primary animate-spin" />
            </div>
          )}
          {status === 'success' && (
            <div className="w-20 h-20 mx-auto rounded-full bg-success/10 flex items-center justify-center animate-in zoom-in duration-300">
              <CheckCircle className="w-10 h-10 text-success" />
            </div>
          )}
          {status === 'pending' && (
            <div className="w-20 h-20 mx-auto rounded-full bg-warning/10 flex items-center justify-center">
              <Loader2 className="w-10 h-10 text-warning animate-spin" />
            </div>
          )}
          {status === 'failed' && (
            <div className="w-20 h-20 mx-auto rounded-full bg-destructive/10 flex items-center justify-center animate-in zoom-in duration-300">
              <XCircle className="w-10 h-10 text-destructive" />
            </div>
          )}
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-foreground mb-2">
          {status === 'verifying' && 'Processing Payment'}
          {status === 'success' && 'Payment Successful!'}
          {status === 'pending' && 'Payment Processing'}
          {status === 'failed' && 'Payment Failed'}
        </h1>

        {/* Message */}
        <p className="text-muted-foreground mb-6">{message}</p>

        {/* Amount Badge */}
        {status === 'success' && amount && (
          <div className="inline-block px-4 py-2 rounded-full bg-success/10 text-success font-mono font-bold text-xl mb-6">
            +${amount.toFixed(2)}
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          {status === 'success' && (
            <>
              <Button 
                variant="hero" 
                className="w-full gap-2"
                onClick={() => navigate('/trading')}
              >
                Start Trading
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => navigate('/wallet')}
              >
                View Wallet
              </Button>
            </>
          )}
          
          {status === 'pending' && (
            <>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => navigate('/wallet')}
              >
                Check Transaction Status
              </Button>
              <p className="text-xs text-muted-foreground">
                You will be notified once the payment is confirmed.
              </p>
            </>
          )}
          
          {status === 'failed' && (
            <>
              <Button 
                variant="hero" 
                className="w-full"
                onClick={() => navigate('/wallet')}
              >
                Try Again
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => navigate('/dashboard')}
              >
                Go to Dashboard
              </Button>
            </>
          )}
          
          {status === 'verifying' && (
            <p className="text-xs text-muted-foreground">
              Please wait while we verify your payment...
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
