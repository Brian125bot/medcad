/** Adapter-boundary tests for the Google OAuth PKCE flow (GitHub #34, COR-79). */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  promptAsync: vi.fn(),
  exchangeCodeAsync: vi.fn(),
  setItemAsync: vi.fn(),
}));

vi.mock('expo-auth-session', () => ({
  // Like the real AuthRequest, the verifier only exists once the prompt has run.
  AuthRequest: class {
    codeVerifier?: string;
    async promptAsync() {
      this.codeVerifier = 'verifier-from-this-request';
      return mocks.promptAsync();
    }
  },
  exchangeCodeAsync: mocks.exchangeCodeAsync,
  refreshAsync: vi.fn(),
  revokeAsync: vi.fn(),
  TokenError: class extends Error {},
  TokenTypeHint: { RefreshToken: 'refresh_token' },
}));
vi.mock('expo-secure-store', () => ({
  getItemAsync: async () => null,
  setItemAsync: mocks.setItemAsync,
  deleteItemAsync: async () => {},
}));
vi.mock('expo-constants', () => ({ default: { expoConfig: null } }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

import { GoogleCalendarAuth } from '../lib/calendar/expo-auth';

const config = { clientId: 'client-id', redirectUri: 'app:/oauthredirect' };

describe('GoogleCalendarAuth.connect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.promptAsync.mockResolvedValue({ type: 'success', params: { code: 'auth-code' } });
    mocks.exchangeCodeAsync.mockResolvedValue({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 3600 });
  });

  it('sends the code_verifier of the request that started the flow', async () => {
    await expect(new GoogleCalendarAuth(() => config).connect()).resolves.toBe('connected');
    expect(mocks.exchangeCodeAsync).toHaveBeenCalledWith(
      { ...config, code: 'auth-code', extraParams: { code_verifier: 'verifier-from-this-request' } },
      expect.anything(),
    );
  });

  it('reports not-configured without opening the consent screen', async () => {
    await expect(new GoogleCalendarAuth(() => null).connect()).resolves.toBe('not-configured');
    expect(mocks.promptAsync).not.toHaveBeenCalled();
    expect(mocks.exchangeCodeAsync).not.toHaveBeenCalled();
  });
});
