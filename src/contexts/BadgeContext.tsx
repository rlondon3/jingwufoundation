import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { AI_SIFU_ENABLED } from '../constants/features';

interface BadgeContextType {
  sifuNotesUnreadCount: number;
  refreshSifuNotesBadge: () => Promise<void>;
}

const BadgeContext = createContext<BadgeContextType | undefined>(undefined);

export const BadgeProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [sifuNotesUnreadCount, setSifuNotesUnreadCount] = useState(0);

  const refreshSifuNotesBadge = async () => {
    if (!AI_SIFU_ENABLED || !user?.id) return;
    
    try {
      const token = localStorage.getItem('authToken');
      if (!token) return;

      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/users/${user.id}/sifu-notes/unread-count`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setSifuNotesUnreadCount(data.total_unread || 0);
      }
    } catch (error) {
      console.error('Failed to refresh Sifu notes badge:', error);
    }
  };

  useEffect(() => {
    if (user?.id) {
      refreshSifuNotesBadge();
    }
  }, [user?.id]);

  return (
    <BadgeContext.Provider value={{ sifuNotesUnreadCount, refreshSifuNotesBadge }}>
      {children}
    </BadgeContext.Provider>
  );
};

export const useBadge = () => {
  const context = useContext(BadgeContext);
  if (!context) {
    throw new Error('useBadge must be used within a BadgeProvider');
  }
  return context;
};