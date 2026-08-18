import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// SecureStore doesn't work on web, use fallback
const isWeb = Platform.OS === 'web';
const memoryStore: Record<string, string> = {};

export async function getItem(key: string): Promise<string | null> {
  if (isWeb) return memoryStore[key] || null;
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return memoryStore[key] || null;
  }
}

export async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) { memoryStore[key] = value; return; }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    memoryStore[key] = value;
  }
}

export async function deleteItem(key: string): Promise<void> {
  if (isWeb) { delete memoryStore[key]; return; }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    delete memoryStore[key];
  }
}
