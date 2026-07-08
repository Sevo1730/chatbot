import * as SecureStore from 'expo-secure-store';

import { DEFAULT_ENDPOINT, DEFAULT_MODEL } from '@/constants/config';

// API key нь SecureStore-д л хадгална (trust boundary — plain storage-д ХЭЗЭЭ Ч биш).
// endpoint/model secret биш ч нэг механизмаар хадгалахад л амар.
export type Settings = { endpoint: string; model: string; apiKey: string };

const K = { endpoint: 'chat_endpoint', model: 'chat_model', apiKey: 'chat_api_key' } as const;

export async function getSettings(): Promise<Settings> {
  const [endpoint, model, apiKey] = await Promise.all([
    SecureStore.getItemAsync(K.endpoint),
    SecureStore.getItemAsync(K.model),
    SecureStore.getItemAsync(K.apiKey),
  ]);
  return {
    endpoint: endpoint || DEFAULT_ENDPOINT,
    model: model || DEFAULT_MODEL,
    apiKey: apiKey || '',
  };
}

export async function saveSettings(s: Settings): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(K.endpoint, s.endpoint.trim()),
    SecureStore.setItemAsync(K.model, s.model.trim()),
    SecureStore.setItemAsync(K.apiKey, s.apiKey.trim()),
  ]);
}
