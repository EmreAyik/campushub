'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import Cookies from 'js-cookie';
import api from './api';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
  onboardingCompleted?: boolean;
  profilePhoto?: string | null;
}

interface ClubAuth {
  id: string;
  name: string;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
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
  logout: () => void;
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
    const saved = Cookies.get('token');
    const savedUser = Cookies.get('user');
    const savedClub = Cookies.get('club');
    if (saved) {
      setToken(saved);
      if (savedUser) setUser(JSON.parse(savedUser));
      if (savedClub) setClub(JSON.parse(savedClub));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    Cookies.set('token', data.access_token, { expires: 7 });
    Cookies.set('user', JSON.stringify(data.user), { expires: 7 });
    setToken(data.access_token);
    setUser(data.user);
    setClub(null);
    Cookies.remove('club');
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
    Cookies.set('token', data.access_token, { expires: 7 });
    Cookies.set('user', JSON.stringify(data.user), { expires: 7 });
    setToken(data.access_token);
    setUser(data.user);
    setClub(null);
    Cookies.remove('club');
  };

  const clubLogin = async (adminEmail: string, password: string) => {
    const { data } = await api.post('/auth/club-login', { adminEmail, password });
    Cookies.set('token', data.access_token, { expires: 7 });
    Cookies.set('club', JSON.stringify(data.club), { expires: 7 });
    setToken(data.access_token);
    setClub(data.club);
    setUser({ id: data.club.id, email: adminEmail, fullName: data.club.name, role: 'CLUB_ADMIN' });
  };

  const logout = () => {
    Cookies.remove('token');
    Cookies.remove('user');
    Cookies.remove('club');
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
      Cookies.set('user', JSON.stringify(next), { expires: 7 });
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
