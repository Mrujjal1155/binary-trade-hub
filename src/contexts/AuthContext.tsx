import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User, Session } from '@supabase/supabase-js';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  nickname: string | null;
  avatar_url: string | null;
  kyc_status: 'none' | 'pending' | 'verified' | 'rejected';
  is_blocked: boolean;
  country_code: string | null;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  real_balance: number;
  demo_balance: number;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  wallet: Wallet | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (email: string, password: string, name: string, referralCode?: string, countryCode?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshWallet: () => Promise<void>;
  updateBalance: (amount: number, isDemo: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const isTelegramMiniApp = typeof window !== 'undefined' && !!window.Telegram?.WebApp?.initData;

  // Fetch user profile
  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  // Fetch user wallet
  const fetchWallet = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setWallet({
          ...data,
          real_balance: Number(data.real_balance),
          demo_balance: Number(data.demo_balance),
        });
      }
    } catch (error) {
      console.error('Error fetching wallet:', error);
    }
  };

  // Check if user is admin
  const checkAdminRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();
      
      if (error) throw error;
      setIsAdmin(!!data);
    } catch (error) {
      console.error('Error checking admin role:', error);
      setIsAdmin(false);
    }
  };

  // Set up auth state listener
  useEffect(() => {
    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // Clear welcome flag on fresh login so dashboard shows it again
        if (event === 'SIGNED_IN') {
          sessionStorage.removeItem('dashboard_welcome_shown');
        }
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // Use setTimeout to avoid blocking the auth state change
          setTimeout(async () => {
            await Promise.all([
              fetchProfile(session.user.id),
              fetchWallet(session.user.id),
              checkAdminRole(session.user.id),
            ]);
          }, 0);
        } else {
          setProfile(null);
          setWallet(null);
          setIsAdmin(false);
        }
        
        setIsLoading(false);
      }
    );

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        const profileLoad = Promise.all([
          fetchProfile(session.user.id),
          fetchWallet(session.user.id),
          checkAdminRole(session.user.id),
        ]);

        if (isTelegramMiniApp) {
          setIsLoading(false);
          profileLoad.catch((error) => console.error('Error loading account data:', error));
        } else {
          profileLoad.finally(() => setIsLoading(false));
        }
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const signup = async (email: string, password: string, name: string, referralCode?: string, countryCode?: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const metadata: Record<string, string> = { full_name: name };
      if (referralCode) {
        metadata.referral_code = referralCode.toUpperCase();
      }
      if (countryCode) {
        metadata.country_code = countryCode;
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata,
        },
      });

      if (error) {
        // Ignore email rate limit errors since auto_confirm is enabled
        // and account is still created successfully
        if (error.message?.toLowerCase().includes('email rate limit exceeded')) {
          // Account was created, just email sending failed - that's fine
          return { success: true };
        }
        throw error;
      }
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    try { localStorage.removeItem('tg_auth_initdata_fp'); } catch { /* ignore */ }
    setUser(null);
    setSession(null);
    setProfile(null);
    setWallet(null);
    setIsAdmin(false);
  };


  const refreshWallet = async () => {
    if (user) {
      await fetchWallet(user.id);
    }
  };

  // Local balance update for trading (optimistic update)
  const updateBalance = (amount: number, isDemo: boolean) => {
    if (wallet) {
      setWallet({
        ...wallet,
        demo_balance: isDemo ? wallet.demo_balance + amount : wallet.demo_balance,
        real_balance: !isDemo ? wallet.real_balance + amount : wallet.real_balance,
      });
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      wallet,
      isAuthenticated: !!user,
      isAdmin,
      isLoading,
      login,
      signup,
      logout,
      refreshWallet,
      updateBalance,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
