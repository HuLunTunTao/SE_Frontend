import { request } from '@/services/request';
import { altchaApi } from '@/services/api';
import type { Challenge } from '@hltt/altcha-pow-client/core';
import type { AltchaClient } from '@hltt/altcha-pow-client/uni-vue/types';
import type { AltchaVerifyResponse } from '@/services/real/altcha';
import { parseFragmentParams } from '@/utils/urlFragment';

export function parseAltchaSessionFragment(url: string): { sessionId: string; ticket: string } {
  const hashIdx = url.indexOf('#');
  if (hashIdx === -1) throw new Error('altcha_invalid_session_url');
  const params = parseFragmentParams(url);
  const sessionId = params['session_id'];
  const ticket = params['ticket'];
  if (!sessionId || !ticket) throw new Error('altcha_invalid_session_url');
  return { sessionId, ticket };
}

type SweAltchaClient = {
  createChallenge: AltchaClient['createChallenge'];
  verify(sessionId: string, payload: string): Promise<AltchaVerifyResponse>;
};

export const altchaClient: SweAltchaClient = {
  async createChallenge(purpose: string) {
    const sessionResp = await altchaApi.createSession(purpose);
    const { sessionId, ticket } = parseAltchaSessionFragment(sessionResp.data.webview_url);
    const challengeResp = await request<Challenge>({
      url: '/altcha/challenges',
      method: 'POST',
      data: { session_id: sessionId, ticket },
    });
    return {
      sessionId,
      challenge: challengeResp.data,
    };
  },

  async verify(sessionId: string, payload: string) {
    const verifyResp = await altchaApi.verify(sessionId, payload);
    return verifyResp.data;
  },
} satisfies AltchaClient;
