import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User } from '@/types/trading';
import { mockUser } from '@/data/mockData';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  adminLogin: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => void;
  updateBalance: (amount: number, isDemo: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const login = async (email: string, password: string): Promise<boolean> => {
    // Demo login - accept any credentials
    await new Promise(resolve => setTimeout(resolve, 500));
    setUser({ ...mockUser, email });
    setIsAdmin(false);
    return true;
  };

  const adminLogin = async (email: string, password: string): Promise<boolean> => {
    // Demo admin login
    await new Promise(resolve => setTimeout(resolve, 500));
    if (email === 'admin@binarytrader.com' && password === 'admin123') {
      setUser({ ...mockUser, email, name: 'Admin User' });
      setIsAdmin(true);
      return true;
    }
    return false;
  };

  const signup = async (email: string, password: string, name: string): Promise<boolean> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    setUser({
      ...mockUser,
      id: Date.now().toString(),
      email,
      name,
      demoBalance: 10000,
      realBalance: 0,
      createdAt: new Date(),
    });
    setIsAdmin(false);
    return true;
  };

  const logout = () => {
    setUser(null);
    setIsAdmin(false);
  };

  const updateBalance = (amount: number, isDemo: boolean) => {
    if (user) {
      setUser({
        ...user,
        demoBalance: isDemo ? user.demoBalance + amount : user.demoBalance,
        realBalance: !isDemo ? user.realBalance + amount : user.realBalance,
      });
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated: !!user, 
      isAdmin,
      login, 
      adminLogin,
      signup, 
      logout,
      updateBalance 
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
