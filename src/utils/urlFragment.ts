export function parseFragmentParams(url: string): Record<string, string> {
  const hashIdx = url.indexOf('#');
  if (hashIdx === -1) return {};

  const params: Record<string, string> = {};
  const fragment = url.slice(hashIdx + 1);
  for (const pair of fragment.split('&')) {
    if (pair.length === 0) continue;
    const eqIdx = pair.indexOf('=');
    const rawKey = eqIdx === -1 ? pair : pair.slice(0, eqIdx);
    const rawValue = eqIdx === -1 ? '' : pair.slice(eqIdx + 1);
    const key = decodeFragmentPart(rawKey);
    if (key.length > 0) {
      params[key] = decodeFragmentPart(rawValue);
    }
  }
  return params;
}

function decodeFragmentPart(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
}
