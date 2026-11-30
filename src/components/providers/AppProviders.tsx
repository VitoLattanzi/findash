'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { PersonalizationProvider } from '@/context/PersonalizationContext';

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <AuthProvider>
      <ThemeProvider>
        <PersonalizationProvider>{children}</PersonalizationProvider>
      </ThemeProvider>
    </AuthProvider>
  );
};
