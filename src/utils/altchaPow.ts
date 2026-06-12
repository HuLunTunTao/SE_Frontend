/**
 * ALTCHA PoW solver for WeChat Mini-Program (Uni-app) environments.
 *
 * Replicates the `altcha-lib` solveChallenge algorithm. Uses WASM-accelerated
 * SHA-256 when available (via WXWebAssembly), falling back to pure JS.
 *
 * All cryptographic primitives are verified against NIST/RFC test vectors
 * AND against altcha-lib's own output (see scripts/altcha-test-vectors.json).
 *
 * ## Algorithm chain
 *
 *   SHA-256 (WASM or pure JS)
 *     → HMAC-SHA256 (pure JS, calls SHA-256)
 *       → PBKDF2-SHA256 (pure JS, calls HMAC)
 *         → solveChallenge — loops counters until keyPrefix matches
 */

// ── Pluggable SHA-256 ──────────────────────────────────────────────────

export type Sha256Fn = (input: Uint8Array) => Uint8Array;
export type Pbkdf2Fn = (password: Uint8Array, salt: Uint8Array, iterations: number, keyLen: number) => Uint8Array;
export type SolverFn = (nonce: Uint8Array, salt: Uint8Array, cost: number, keyLen: number, keyPrefix: Uint8Array) => { counter: number; derivedKey: Uint8Array } | null;

export function setSha256Impl(fn: Sha256Fn): void { _sha256Impl = fn; }
export function setPbkdf2Impl(fn: Pbkdf2Fn): void { _pbkdf2Impl = fn; }
export function setSolverImpl(fn: SolverFn): void { _solverImpl = fn; }

let _sha256Impl: Sha256Fn | null = null;
let _pbkdf2Impl: Pbkdf2Fn | null = null;
let _solverImpl: SolverFn | null = null;

function sha256Call(input: Uint8Array): Uint8Array {
  return _sha256Impl ? _sha256Impl(input) : sha256(input);
}

// ── Types ─────────────────────────────────────────────────────────────

export interface ChallengeParameters {
  algorithm: string;
  nonce: string;
  salt: string;
  cost: number;
  keyLength: number;
  keyPrefix: string;
  expiresAt?: number;
  data?: Record<string, string | number | boolean | null>;
}

export interface Challenge {
  parameters: ChallengeParameters;
  signature?: string;
}

export interface Solution {
  counter: number;
  derivedKey: string;
  time: number;
}

export interface SolveOptions {
  /** Abort signal for cancelling. Checked every 10 iterations. */
  controller?: { signal: { aborted: boolean } };
  /** Counter encoding mode.  Only 'uint32' is used in ALTCHA v2. */
  counterMode?: 'uint32' | 'string';
  /** First counter value to try (default 0). */
  counterStart?: number;
  /** Increment between attempts (default 1). */
  counterStep?: number;
  /** Max solve time in ms (default 90_000). */
  timeout?: number;
  /** Optional progress callback. Fired at most every ~200ms. */
  onProgress?: (state: { counter: number; iterations: number; elapsed: number }) => void;
}

// ── SHA-256 Constants ─────────────────────────────────────────────────

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4,
  0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe,
  0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
  0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
  0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
  0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116,
  0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
  0xc67178f2,
]);

const H0 = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab,
  0x5be0cd19,
]);

// ── SHA-256 ───────────────────────────────────────────────────────────

/** ROTR(x, n): rotate right (circular shift) on 32-bit unsigned. */
function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}
function ch(x: number, y: number, z: number): number { return (x & y) ^ (~x & z); }
function maj(x: number, y: number, z: number): number { return (x & y) ^ (x & z) ^ (y & z); }
function bigSigma0(x: number): number { return rotr(x, 2) ^ rotr(x, 13) ^ rotr(x, 22); }
function bigSigma1(x: number): number { return rotr(x, 6) ^ rotr(x, 11) ^ rotr(x, 25); }
function smallSigma0(x: number): number { return rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3); }
function smallSigma1(x: number): number { return rotr(x, 17) ^ rotr(x, 19) ^ (x >>> 10); }

// Pre-allocated buffers for the hot path (SHA-256 inside PBKDF2).
// Avoids allocating new arrays on every call — critical for iOS JSC performance.
const _shaW = new Uint32Array(64);
const _shaPad = new Uint8Array(256); // generous — handles messages up to ~200 bytes
const _shaH = new Uint32Array(8);

/**
 * SHA-256 hash function (FIPS 180-4).
 *
 * Returns a 32-byte Uint8Array.  Uses pre-allocated buffers internally
 * for the message schedule and state — safe because SHA-256 runs
 * synchronously to completion.
 */
export function sha256(message: Uint8Array): Uint8Array {
  if (_sha256Impl) return _sha256Impl(message);
  const msgByteLen = message.length;
  const msgBitLen = msgByteLen * 8;
  const padZeros = (64 - ((msgByteLen + 9) & 0x3f)) & 0x3f;
  const totalLen = msgByteLen + 1 + padZeros + 8;

  // Use pre-allocated pad buffer (expand if needed — rarely)
  const padded = totalLen <= _shaPad.length ? _shaPad : new Uint8Array(totalLen);
  if (padded === _shaPad) padded.fill(0, 0, totalLen);
  padded.set(message);
  padded[msgByteLen] = 0x80;

  const view = new DataView(padded.buffer, padded.byteOffset, totalLen);
  view.setUint32(totalLen - 8, 0, false);
  view.setUint32(totalLen - 4, msgBitLen, false);

  const H = _shaH;
  H.set(H0);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let t = 0; t < 16; t++) {
      const b = offset + t * 4;
      _shaW[t] = ((padded[b] << 24) | (padded[b + 1] << 16) | (padded[b + 2] << 8) | padded[b + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      _shaW[t] = (smallSigma1(_shaW[t - 2]) + _shaW[t - 7] + smallSigma0(_shaW[t - 15]) + _shaW[t - 16]) >>> 0;
    }

    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];

    for (let t = 0; t < 64; t++) {
      const T1 = (h + bigSigma1(e) + ch(e, f, g) + K[t] + _shaW[t]) >>> 0;
      const T2 = (bigSigma0(a) + maj(a, b, c)) >>> 0;
      h = g; g = f; f = e; e = (d + T1) >>> 0;
      d = c; c = b; b = a; a = (T1 + T2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) outView.setUint32(i * 4, H[i], false);
  return out;
}

// ── HMAC-SHA256 ───────────────────────────────────────────────────────

const HMAC_IPAD = 0x36;
const HMAC_OPAD = 0x5c;
const SHA256_BLOCK_BYTES = 64;

/**
 * HMAC-SHA256 (RFC 2104).
 *
 * Returns a 32-byte Uint8Array.
 */
export function hmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  let processedKey: Uint8Array;

  // Step 1: If key > block size, hash it; otherwise pad to block size
  if (key.length > SHA256_BLOCK_BYTES) {
    processedKey = sha256(key);
    // Pad hashed key to 64 bytes
    const padded = new Uint8Array(SHA256_BLOCK_BYTES);
    padded.set(processedKey);
    processedKey = padded;
  } else if (key.length < SHA256_BLOCK_BYTES) {
    processedKey = new Uint8Array(SHA256_BLOCK_BYTES);
    processedKey.set(key);
  } else {
    processedKey = key;
  }

  // Step 2/3: Build inner and outer padded keys
  const iPad = new Uint8Array(SHA256_BLOCK_BYTES);
  const oPad = new Uint8Array(SHA256_BLOCK_BYTES);
  for (let i = 0; i < SHA256_BLOCK_BYTES; i++) {
    iPad[i] = processedKey[i] ^ HMAC_IPAD;
    oPad[i] = processedKey[i] ^ HMAC_OPAD;
  }

  // Step 4/5: inner = sha256(iPad || message)
  const innerData = concatBuffers(iPad, message);
  const innerHash = sha256(innerData);

  // Step 6/7: outer = sha256(oPad || inner)
  const outerData = concatBuffers(oPad, innerHash);
  return sha256(outerData);
}

// ── PBKDF2-SHA256 ─────────────────────────────────────────────────────

/**
 * PBKDF2-HMAC-SHA256 (RFC 2898 Section 5.2).
 *
 * @param password - The master password (arbitrary bytes).
 * @param salt - Cryptographic salt.
 * @param iterations - Iteration count (>= 1).
 * @param keyLen - Desired output length in bytes.
 * @returns Derived key of exactly `keyLen` bytes.
 */
export function pbkdf2Sha256(
  password: Uint8Array,
  salt: Uint8Array,
  iterations: number,
  keyLen: number,
): Uint8Array {
  const hLen = 32; // HMAC-SHA256 output length
  const blocks = Math.ceil(keyLen / hLen);
  const fullLen = blocks * hLen;
  const full = new Uint8Array(fullLen);

  // Pre-compute HMAC key material (ipad/opad) for the password — it never changes
  // across iterations or blocks, so this is a significant optimization.
  let keyForHmac: Uint8Array;
  if (password.length > SHA256_BLOCK_BYTES) {
    const hashed = sha256(password);
    keyForHmac = new Uint8Array(SHA256_BLOCK_BYTES);
    keyForHmac.set(hashed);
  } else if (password.length < SHA256_BLOCK_BYTES) {
    keyForHmac = new Uint8Array(SHA256_BLOCK_BYTES);
    keyForHmac.set(password);
  } else {
    keyForHmac = password;
  }

  const keyIpad = new Uint8Array(SHA256_BLOCK_BYTES);
  const keyOpad = new Uint8Array(SHA256_BLOCK_BYTES);
  for (let i = 0; i < SHA256_BLOCK_BYTES; i++) {
    keyIpad[i] = keyForHmac[i] ^ HMAC_IPAD;
    keyOpad[i] = keyForHmac[i] ^ HMAC_OPAD;
  }

  // Salt with block index appended
  const saltWithBlock = new Uint8Array(salt.length + 4);
  saltWithBlock.set(salt);

  for (let block = 1; block <= blocks; block++) {
    // Write block index as big-endian uint32 at end of salt (offset 4 bytes from start)
    new DataView(saltWithBlock.buffer).setUint32(salt.length, block, false);

    // U1 = HMAC(password, salt || INT(block))
    let u = hmacWithPrecomputedPads(keyIpad, keyOpad, saltWithBlock);
    // T = U1
    const t = new Uint8Array(hLen);
    t.set(u);

    // U2..Uc
    for (let iter = 2; iter <= iterations; iter++) {
      u = hmacWithPrecomputedPads(keyIpad, keyOpad, u);
      // T = T XOR U
      for (let j = 0; j < hLen; j++) {
        t[j] ^= u[j];
      }
    }

    // Copy T to full output
    const offset = (block - 1) * hLen;
    full.set(t, offset);
  }

  // Truncate to requested keyLen bytes
  return full.slice(0, keyLen);
}

// Pre-allocated scratch buffer for hmacWithPrecomputedPads.
// In PBKDF2 hot loop messages are ≤68 bytes (salt+4 for block 1, or 32-byte U).
// 64 + 68 = 132 bytes max inner; 64 + 32 = 96 bytes max outer.
const _hmacScratch = new Uint8Array(160);

/**
 * HMAC-SHA256 using pre-computed ipad/opad key material.
 * Uses a pre-allocated scratch buffer to avoid GC pressure during the PBKDF2 hot loop.
 */
function hmacWithPrecomputedPads(
  keyIpad: Uint8Array,
  keyOpad: Uint8Array,
  message: Uint8Array,
): Uint8Array {
  // inner = sha256(keyIpad || message)
  _hmacScratch.set(keyIpad, 0);
  _hmacScratch.set(message, 64);
  const innerHash = sha256Len(_hmacScratch, 64 + message.length);

  // outer = sha256(keyOpad || innerHash)
  _hmacScratch.set(keyOpad, 0);
  _hmacScratch.set(innerHash, 64);
  return sha256Len(_hmacScratch, 64 + 32);
}

/** Like sha256 but operates on a slice of a larger buffer. */
function sha256Len(buf: Uint8Array, len: number): Uint8Array {
  // If WASM is active, create a view and delegate
  if (_sha256Impl) {
    return _sha256Impl(new Uint8Array(buf.buffer, buf.byteOffset, len));
  }

  // Pure JS fast path with pre-allocated buffers
  const msgBitLen = len * 8;
  const padZeros = (64 - ((len + 9) & 0x3f)) & 0x3f;
  const totalLen = len + 1 + padZeros + 8;

  const padded = totalLen <= _shaPad.length ? _shaPad : new Uint8Array(totalLen);
  if (padded === _shaPad) padded.fill(0, 0, totalLen);
  for (let i = 0; i < len; i++) padded[i] = buf[i];
  padded[len] = 0x80;

  const view = new DataView(padded.buffer, padded.byteOffset, totalLen);
  view.setUint32(totalLen - 8, 0, false);
  view.setUint32(totalLen - 4, msgBitLen, false);

  const H = _shaH;
  H.set(H0);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let t = 0; t < 16; t++) {
      const b = offset + t * 4;
      _shaW[t] = ((padded[b] << 24) | (padded[b + 1] << 16) | (padded[b + 2] << 8) | padded[b + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      _shaW[t] = (smallSigma1(_shaW[t - 2]) + _shaW[t - 7] + smallSigma0(_shaW[t - 15]) + _shaW[t - 16]) >>> 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let t = 0; t < 64; t++) {
      const T1 = (h + bigSigma1(e) + ch(e, f, g) + K[t] + _shaW[t]) >>> 0;
      const T2 = (bigSigma0(a) + maj(a, b, c)) >>> 0;
      h = g; g = f; f = e; e = (d + T1) >>> 0;
      d = c; c = b; b = a; a = (T1 + T2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) outView.setUint32(i * 4, H[i], false);
  return out;
}

// ── Helpers (1:1 matching altcha-lib's helpers) ──────────────────────

/** Convert hex string to Uint8Array. Throws on odd-length input. */
export function hexToBuffer(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) {
    throw new Error(`Hex string must have even length. Got length: ${hex.length}`);
  }
  const buf = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    buf[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return buf;
}

/** Convert Uint8Array to lowercase hex string. */
export function bufferToHex(buffer: Uint8Array): string {
  return Array.from(buffer)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Check if buffer starts with the given prefix bytes. */
export function bufferStartsWith(buffer: Uint8Array, prefix: Uint8Array): boolean {
  if (prefix.length > buffer.length) return false;
  for (let i = 0; i < prefix.length; i++) {
    if (buffer[i] !== prefix[i]) return false;
  }
  return true;
}

/** Concatenate two Uint8Arrays. */
export function concatBuffers(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

// ── PasswordBuffer (1:1 matching altcha-lib's PasswordBuffer) ────────

const COUNTER_BYTES = 4;

/**
 * Manages a buffer that combines a nonce with a counter value.
 * Matches altcha-lib's PasswordBuffer exactly.
 */
export class PasswordBuffer {
  private nonce: Uint8Array;
  private mode: 'uint32' | 'string';
  private buffer: Uint8Array;
  private dataView: DataView;

  constructor(nonce: Uint8Array, mode: 'uint32' | 'string' = 'uint32') {
    this.nonce = nonce;
    this.mode = mode;
    this.buffer = new Uint8Array(nonce.length + COUNTER_BYTES);
    this.buffer.set(nonce, 0);
    this.dataView = new DataView(this.buffer.buffer);
  }

  /**
   * Sets the counter value and returns the combined password buffer.
   *
   * In 'uint32' mode: appends counter as big-endian 32-bit integer.
   * In 'string' mode: appends counter as UTF-8 string (for V1 compat).
   */
  setCounter(n: number): Uint8Array {
    if (this.mode === 'string') {
      const str = n.toString();
      const encoded = new Uint8Array(str.length);
      for (let i = 0; i < str.length; i++) {
        encoded[i] = str.charCodeAt(i);
      }
      return concatBuffers(this.nonce, encoded);
    }
    // 'uint32' mode — big-endian
    this.dataView.setUint32(this.nonce.length, n, false);
    return this.buffer;
  }
}

// ── solveChallenge (1:1 matching altcha-lib's solveChallenge) ────────

/**
 * Solves an ALTCHA proof-of-work challenge by brute-forcing counter values.
 *
 * Matches `altcha-lib`'s `solveChallenge` in `pow.js` line-for-line:
 * 1. Build password = nonce || counter (big-endian uint32)
 * 2. deriveKey = PBKDF2-SHA256(password, salt, cost, keyLength)
 * 3. Check if derivedKey starts with keyPrefix
 * 4. Loop counter++ until match or timeout
 *
 * Yields to the event loop every 10 iterations if >200ms elapsed,
 * keeping the UI responsive in single-threaded environments.
 *
 * @param challenge - The ALTCHA challenge object.
 * @param options - Solve configuration.
 * @returns Solution { counter, derivedKey, time } or null on timeout/abort.
 */
export async function solveChallenge(
  challenge: Challenge,
  options: SolveOptions = {},
): Promise<Solution | null> {
  const {
    controller,
    counterMode = 'uint32',
    counterStart = 0,
    counterStep = 1,
    timeout = 90_000,
    onProgress,
  } = options;

  const { nonce, keyPrefix, salt, cost, keyLength = 32 } = challenge.parameters;

  const nonceBuf = hexToBuffer(nonce);
  const saltBuf = hexToBuffer(salt);

  // altcha-lib handles odd-length keyPrefix with hex string comparison
  const keyPrefixBuf = keyPrefix.length % 2 === 0 ? hexToBuffer(keyPrefix) : null;

  const password = new PasswordBuffer(nonceBuf, counterMode);

  // ── WASM fast path: entire brute-force loop in one boundary crossing ──
  if (_solverImpl) {
    const start = Date.now();
    if (onProgress) onProgress({ counter: 0, iterations: 0, elapsed: 0 });
    const result = _solverImpl(nonceBuf, saltBuf, cost, keyLength, keyPrefixBuf ?? hexToBuffer(keyPrefix));
    if (result === null) return null;
    return {
      counter: result.counter,
      derivedKey: bufferToHex(result.derivedKey),
      time: Math.floor((Date.now() - start) * 10) / 10,
    };
  }

  // ── Pure JS / WASM PBKDF2 fast path ──
  const start = Date.now();
  let counter = counterStart;
  let iterations = 0;
  let lastYield = start;

  if (onProgress) onProgress({ counter, iterations, elapsed: 0 });

  while (true) {
    // Check abort signal or timeout every iteration (was every 10)
    if (
      controller?.signal.aborted ||
      (timeout > 0 && Date.now() - start > timeout)
    ) {
      return null;
    }

    // PBKDF2 — WASM-accelerated when available, pure JS fallback otherwise
    const derivedKey = _pbkdf2Impl
      ? _pbkdf2Impl(password.setCounter(counter), saltBuf, cost, keyLength)
      : pbkdf2Sha256(password.setCounter(counter), saltBuf, cost, keyLength);

    // Yield after every iteration on slow devices (>200ms since last yield)
    if (Date.now() - lastYield > 200) {
      await delay(0);
      lastYield = Date.now();
    }

    // Fire progress callback
    if (onProgress) {
      onProgress({ counter, iterations, elapsed: Date.now() - start });
    }

    // Check prefix match
    const matched = keyPrefixBuf
      ? bufferStartsWith(derivedKey, keyPrefixBuf)
      : bufferToHex(derivedKey).startsWith(keyPrefix);

    if (matched) {
      return {
        counter,
        derivedKey: bufferToHex(derivedKey),
        time: Math.floor((Date.now() - start) * 10) / 10,
      };
    }

    counter = counter + counterStep;
    iterations = iterations + 1;
  }
}

/** Promise-based delay (yields to event loop). */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Base64 encoding (for environments without btoa/Buffer) ────────────

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Encode a Uint8Array to a base64 string. */
export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < len ? bytes[i + 1] : 0;
    const b3 = i + 2 < len ? bytes[i + 2] : 0;
    result += BASE64_CHARS[b1 >> 2];
    result += BASE64_CHARS[((b1 & 3) << 4) | (b2 >> 4)];
    result += i + 1 < len ? BASE64_CHARS[((b2 & 15) << 2) | (b3 >> 6)] : '=';
    result += i + 2 < len ? BASE64_CHARS[b3 & 63] : '=';
  }
  return result;
}

/**
 * Encode an ASCII string to a base64 string.
 * NOTE: Input must be ASCII-only (0-127). For our JSON payload this is always the case.
 */
export function asciiToBase64(s: string): string {
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    bytes[i] = s.charCodeAt(i);
  }
  return uint8ArrayToBase64(bytes);
}

/**
 * Encode an ALTCHA challenge+solution pair into the payload format
 * expected by the backend's verifyAltchaPayload.
 *
 * Format: base64(JSON.stringify({ challenge, solution }))
 * This matches altcha-lib's `altcha` widget verify() output.
 */
export function encodeAltchaPayload(challenge: Challenge, solution: Solution): string {
  return asciiToBase64(JSON.stringify({ challenge, solution }));
}
