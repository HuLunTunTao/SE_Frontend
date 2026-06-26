import { describe, expect, test, vi } from 'vitest';
import type { Challenge } from '@hltt/altcha-pow-client/core';

vi.mock('@/services/request', () => ({
  request: vi.fn(),
}));

vi.mock('@/services/api', () => ({
  altchaApi: {
    createSession: vi.fn(),
    verify: vi.fn(),
  },
}));

const { request } = await import('@/services/request');
const { altchaApi } = await import('@/services/api');
const { altchaClient, parseAltchaSessionFragment } = await import('./altchaClient');

describe('parseAltchaSessionFragment', () => {
  test('extracts session id and ticket from current SWE webview_url format', () => {
    expect(
      parseAltchaSessionFragment('https://example.test/altcha#session_id=s1&ticket=t1'),
    ).toEqual({ sessionId: 's1', ticket: 't1' });
  });

  test('does not depend on URLSearchParams in mini-program runtime', () => {
    const original = globalThis.URLSearchParams;
    // @ts-expect-error simulate WeChat Mini Program missing web API
    delete globalThis.URLSearchParams;
    try {
      expect(
        parseAltchaSessionFragment('https://example.test/altcha#session_id=s%201&ticket=t%2B1'),
      ).toEqual({ sessionId: 's 1', ticket: 't+1' });
    } finally {
      globalThis.URLSearchParams = original;
    }
  });

  test('rejects malformed webview_url', () => {
    expect(() => parseAltchaSessionFragment('https://example.test/altcha')).toThrow(
      'altcha_invalid_session_url',
    );
  });
});

describe('altchaClient', () => {
  test('creates challenge through SWE session and challenge endpoints', async () => {
    const challenge = {
      parameters: {
        algorithm: 'PBKDF2/SHA-256',
        nonce: 'aa',
        salt: 'bb',
        cost: 10,
        keyLength: 32,
        keyPrefix: 'cc',
      },
    } satisfies Challenge;

    vi.mocked(altchaApi.createSession).mockResolvedValueOnce({
      code: 200,
      message: 'ok',
      request_id: 'req-1',
      data: {
        session_id: 's1',
        webview_url: 'https://example.test/altcha#session_id=s1&ticket=t1',
        expires_in: 300,
      },
    });
    vi.mocked(request).mockResolvedValueOnce({
      code: 200,
      message: 'ok',
      request_id: 'req-2',
      data: challenge,
    });

    await expect(altchaClient.createChallenge('image_search')).resolves.toEqual({
      sessionId: 's1',
      challenge,
    });
    expect(altchaApi.createSession).toHaveBeenCalledWith('image_search');
    expect(request).toHaveBeenCalledWith({
      url: '/altcha/challenges',
      method: 'POST',
      data: { session_id: 's1', ticket: 't1' },
    });
  });

  test('verifies payload through SWE verify endpoint', async () => {
    vi.mocked(altchaApi.verify).mockResolvedValueOnce({
      code: 200,
      message: 'ok',
      request_id: 'req-3',
      data: {
        verified: true,
        purpose: 'email_verification',
        proof_token: 'proof-1',
        proof_expires_in: 300,
        client_solve_time_ms: 1,
        server_verify_time_ms: 2,
      },
    });

    await expect(altchaClient.verify('s1', 'payload')).resolves.toMatchObject({
      proof_token: 'proof-1',
    });
    expect(altchaApi.verify).toHaveBeenCalledWith('s1', 'payload');
  });
});
