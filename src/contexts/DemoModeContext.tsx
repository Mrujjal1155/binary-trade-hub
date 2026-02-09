import React, { createContext, useContext, useState, ReactNode, useMemo } from 'react';

interface DemoModeContextType {
  isDemo: boolean;
  setIsDemo: (isDemo: boolean) => void;
}

const DemoModeContext = createContext<DemoModeContextType | undefined>(undefined);

export const DemoModeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isDemo, setIsDemo] = useState(true);

  const value = useMemo(() => ({ isDemo, setIsDemo }), [isDemo]);

  return (
    <DemoModeContext.Provider value={value}>
      {children}
    </DemoModeContext.Provider>
  );
};

export const useDemoMode = () => {
  const context = useContext(DemoModeContext);
  if (!context) {
    throw new Error('useDemoMode must be used within a DemoModeProvider');
  }
  return context;
};
