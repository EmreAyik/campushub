import axios from 'axios';
import { Platform, NativeModules } from 'react-native';
import { getItem } from './storage';

function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv;

  // Try to infer Metro/Expo dev server host (LAN IP of the dev machine)
  const scriptURL: string | undefined =
    NativeModules?.SourceCode?.scriptURL;
  const match = scriptURL?.match(/https?:\/\/([^/:]+)(?::\d+)?\//);
  const host = match?.[1];

  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    return `http://${host}:3000/api`;
  }
  if (Platform.OS === 'android') return 'http://10.0.2.2:3000/api';
  return 'http://localhost:3000/api';
}

export const API_BASE_URL = resolveBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

api.interceptors.request.use(async (config) => {
  const token = await getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
