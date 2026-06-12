export type AltchaWebviewResult =
  | {
      type: 'altcha_verified';
      session_id: string;
      payload: string;
      solve_time_ms: number | null;
    }
  | {
      type: 'altcha_failed';
      session_id: string;
      error: string;
    };

let pendingResult: AltchaWebviewResult | null = null;
const listeners = new Set<() => void>();

export function setPendingAltchaResult(value: AltchaWebviewResult): void {
  pendingResult = value;
  for (const listener of listeners) listener();
}

export function consumePendingAltchaResult(): AltchaWebviewResult | null {
  const value = pendingResult;
  pendingResult = null;
  return value;
}

export function subscribeToAltchaResult(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
