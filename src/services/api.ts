import AsyncStorage from '@react-native-async-storage/async-storage';
import { AccessMode, DailyConsumptionHistory, GuardedApp, Hobby, HobbyIconKey } from '../types';

const TOKEN_KEY = 'nirvana_auth_token';
const SERVER_URL_KEY = 'nirvana_server_url';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

export interface BackendStateResponse {
  user: AuthUser;
  settings: {
    accessMode: AccessMode;
    acquiredBankMins: number;
    conversionRatio: number;
    breathPauseEnabled: boolean;
    breathDurationSecs: number;
  };
  hobbies: Hobby[];
  guardedApps: GuardedApp[];
  pastConsumption: DailyConsumptionHistory[];
}

export function getDefaultServerUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  }
  return 'http://localhost:4000';
}

let cachedServerUrl: string | null = null;

export async function getServerUrl(): Promise<string> {
  if (cachedServerUrl) return cachedServerUrl;
  const saved = await AsyncStorage.getItem(SERVER_URL_KEY);
  cachedServerUrl = saved || getDefaultServerUrl();
  return cachedServerUrl;
}

export async function setServerUrl(url: string): Promise<string> {
  const clean = url.trim().replace(/\/+$/, '');
  cachedServerUrl = clean || getDefaultServerUrl();
  await AsyncStorage.setItem(SERVER_URL_KEY, cachedServerUrl);
  return cachedServerUrl;
}

export async function getStoredToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setStoredToken(token: string | null): Promise<void> {
  if (token) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const baseUrl = await getServerUrl();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  async login(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async signup(
    name: string,
    email: string,
    password: string
  ): Promise<{ token: string; user: AuthUser }> {
    return request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },

  async fetchState(token: string): Promise<BackendStateResponse> {
    return request('/api/state', { method: 'GET' }, token);
  },

  async updateSettings(
    token: string,
    payload: Partial<BackendStateResponse['settings']>
  ): Promise<BackendStateResponse['settings']> {
    return request(
      '/api/settings',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  async createHobby(
    token: string,
    payload: {
      name: string;
      icon: HobbyIconKey;
      color?: string;
      dailyGoalMins: number;
      weeklyGoalMins: number;
      tagline: string;
    }
  ): Promise<Hobby> {
    return request(
      '/api/hobbies',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  async deleteHobby(token: string, hobbyId: string, keepData: boolean): Promise<void> {
    await request(`/api/hobbies/${encodeURIComponent(hobbyId)}`, {
      method: 'DELETE',
      body: JSON.stringify({ keepData }),
    }, token);
  },

  async logHobby(
    token: string,
    hobbyId: string,
    dateKey: string,
    minutes: number,
    mode: 'add' | 'set' = 'add'
  ): Promise<{
    hobbyId: string;
    dateKey: string;
    totalMinutesForDay: number;
    earnedBankMins: number;
    acquiredBankMins: number;
  }> {
    return request(
      `/api/hobbies/${encodeURIComponent(hobbyId)}/log`,
      {
        method: 'POST',
        body: JSON.stringify({ dateKey, minutes, mode }),
      },
      token
    );
  },

  async updateGuardedApp(
    token: string,
    appKey: string,
    payload: { isGuarded?: boolean; dailyCapMins?: number; instagramBlockScope?: 'whole_app' | 'reels_only' }
  ): Promise<void> {
    await request(
      `/api/apps/${encodeURIComponent(appKey)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  async createGuardedApp(
    token: string,
    payload: { name: string; packageName: string }
  ): Promise<GuardedApp> {
    return request('/api/apps', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  async consumeGuardedApp(
    token: string,
    appKey: string,
    dateKey: string,
    minutes: number
  ): Promise<{ acquiredBankMins: number }> {
    return request(
      `/api/apps/${encodeURIComponent(appKey)}/consume`,
      {
        method: 'POST',
        body: JSON.stringify({ dateKey, minutes }),
      },
      token
    );
  },
};
