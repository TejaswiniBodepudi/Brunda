import { apiRequest, clearStoredTokens, getStoredTokens, setStoredTokens } from './client';

export type BackendUserRole = 'customer' | 'tailor' | 'boutique' | 'delivery_agent' | 'admin';

export interface BackendUser {
  id: string;
  phone: string;
  email: string | null;
  full_name: string;
  role: BackendUserRole;
  preferred_language: 'en' | 'te' | 'hi';
  city: string;
  state: string;
  avatar_url: string;
  is_phone_verified: boolean;
  is_email_verified: boolean;
  created_at: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: BackendUser;
}

export interface RegisterPayload {
  phone: string;
  email?: string;
  full_name: string;
  password: string;
  role: 'customer' | 'tailor' | 'boutique' | 'delivery_agent';
  preferred_language: 'en' | 'te';
  city: string;
  business_name?: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface HealthResponse {
  service: string;
  status: string;
  launch_market: string;
  supported_languages: string[];
  database: { connected: boolean; engine: string };
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>('/auth/login/', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
    retries: 0,
  });
  setStoredTokens(data.access, data.refresh);
  return data;
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>('/auth/register/', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
    retries: 0,
  });
  setStoredTokens(data.access, data.refresh);
  return data;
}

export async function fetchCurrentUser(): Promise<BackendUser> {
  return apiRequest<BackendUser>('/auth/me/', { method: 'GET' });
}

export async function logoutUser(): Promise<void> {
  const { refresh } = getStoredTokens();
  try {
    if (refresh) {
      await apiRequest('/auth/logout/', {
        method: 'POST',
        body: JSON.stringify({ refresh }),
        retries: 0,
      });
    }
  } finally {
    clearStoredTokens();
  }
}

export async function fetchHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/health/', { method: 'GET', skipAuth: true, retries: 0 });
}
