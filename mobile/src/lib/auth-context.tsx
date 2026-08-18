import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getItem, setItem, deleteItem } from './storage';
import api from './api';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
  onboardingCompleted?: boolean;
}

interface ClubAuth {
  id: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  club: ClubAuth | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    fullName: string,
    extras?: { interests?: string[]; interestsDetail?: string },
  ) => Promise<void>;
  clubLogin: (adminEmail: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [club, setClub] = useState<ClubAuth | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStored();
  }, []);

  const loadStored = async () => {
    try {
      const saved = await getItem('token');
      const savedUser = await getItem('user');
      const savedClub = await getItem('club');
      if (saved) {
        const parsedUser = savedUser ? JSON.parse(savedUser) : null;
        if (parsedUser?.role === 'SUPER_ADMIN') {
          await deleteItem('token');
          await deleteItem('user');
          await deleteItem('club');
        } else {
          setToken(saved);
          if (parsedUser) setUser(parsedUser);
          if (savedClub) setClub(JSON.parse(savedClub));
        }
      }
    } catch {}
    setIsLoading(false);
  };

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.user?.role === 'SUPER_ADMIN') {
      const err = new Error('Süper admin girişi mobilde desteklenmiyor. Lütfen web panelini kullanın.') as Error & {
        response?: { data?: { message?: string } };
      };
      err.response = { data: { message: err.message } };
      throw err;
    }
    await setItem('token', data.access_token);
    await setItem('user', JSON.stringify(data.user));
    await deleteItem('club');
    setToken(data.access_token);
    setUser(data.user);
    setClub(null);
  };

  const register = async (
    email: string,
    password: string,
    fullName: string,
    extras?: { interests?: string[]; interestsDetail?: string },
  ) => {
    const { data } = await api.post('/auth/register', {
      email,
      password,
      fullName,
      ...(extras?.interests ? { interests: extras.interests } : {}),
      ...(extras?.interestsDetail ? { interestsDetail: extras.interestsDetail } : {}),
    });
    await setItem('token', data.access_token);
    await setItem('user', JSON.stringify(data.user));
    await deleteItem('club');
    setToken(data.access_token);
    setUser(data.user);
    setClub(null);
  };

  const clubLogin = async (adminEmail: string, password: string) => {
    const { data } = await api.post('/auth/club-login', { adminEmail, password });
    const clubUser: User = {
      id: data.club.id,
      email: adminEmail,
      fullName: data.club.name,
      role: 'CLUB_ADMIN',
    };
    await setItem('token', data.access_token);
    await setItem('club', JSON.stringify(data.club));
    await setItem('user', JSON.stringify(clubUser));
    setToken(data.access_token);
    setClub(data.club);
    setUser(clubUser);
  };

  const logout = async () => {
    await deleteItem('token');
    await deleteItem('user');
    await deleteItem('club');
    setToken(null);
    setUser(null);
    setClub(null);
  };

  const refreshUser = async () => {
    try {
      const { data } = await api.get('/users/me');
      const next: User = {
        id: data.id,
        email: data.email,
        fullName: data.fullName,
        role: data.role,
        onboardingCompleted: data.onboardingCompleted ?? false,
      };
      await setItem('user', JSON.stringify(next));
      setUser(next);
    } catch {}
  };

  return (
    <AuthContext.Provider value={{ user, club, token, login, register, clubLogin, logout, refreshUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
