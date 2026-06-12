/**
 * WASM-accelerated SHA-256 + PBKDF2 for WeChat Mini-Program (uni-app).
 *
 * Uses WXWebAssembly in mini-program or standard WebAssembly in web.
 * Falls back to null if WASM is unavailable.
 *
 * ## WASM file
 *
 *   src/static/altcha_solver.wasm — compiled from altcha_solver.c via clang --target=wasm32
 */

export interface WasmSha256 {
  (input: Uint8Array): Uint8Array;
}

export interface WasmPbkdf2 {
  (password: Uint8Array, salt: Uint8Array, iterations: number, keyLen: number): Uint8Array;
}

interface WasmExports {
  sha256_hash: (inPtr: number, inLen: number, outPtr: number) => void;
  pbkdf2_sha256: (pwPtr: number, pwLen: number, saltPtr: number, saltLen: number, iterations: number, keyLen: number, outPtr: number) => void;
  memory: WebAssembly.Memory;
}

let cachedSha256: WasmSha256 | null | undefined;
let cachedPbkdf2: WasmPbkdf2 | null | undefined;
let wasmPromise: Promise<WasmExports | null> | undefined;

async function getExports(): Promise<WasmExports | null> {
  if (wasmPromise) return wasmPromise;
  wasmPromise = loadWasm().catch(() => null);
  return wasmPromise;
}

async function loadWasm(): Promise<WasmExports> {
  const g = globalThis as Record<string, unknown>;
  const WX = g.WXWebAssembly as { instantiate(p: string, i?: Record<string, unknown>): Promise<WebAssembly.WebAssemblyInstantiatedSource> } | undefined;
  if (WX?.instantiate) {
    try { return (await WX.instantiate('/static/altcha_solver.wasm', {})).instance.exports as unknown as WasmExports; } catch { /* noop */ }
    try { return (await WX.instantiate('static/altcha_solver.wasm', {})).instance.exports as unknown as WasmExports; } catch { /* noop */ }
  }

  if (typeof WebAssembly !== 'undefined' && typeof fetch === 'function') {
    const resp = await fetch('/static/altcha_solver.wasm');
    if (resp.ok) return (await WebAssembly.instantiate(await resp.arrayBuffer(), {})).instance.exports as unknown as WasmExports;
  }

  throw new Error('No WASM runtime');
}

export async function getWasmSha256(): Promise<WasmSha256 | null> {
  if (cachedSha256 !== undefined) return cachedSha256;
  const exports = await getExports();
  if (!exports) { cachedSha256 = null; return null; }

  const OUT = 128;
  const outView = new Uint8Array(exports.memory.buffer, OUT, 32);
  cachedSha256 = (input: Uint8Array): Uint8Array => {
    new Uint8Array(exports.memory.buffer, 0, input.length).set(input);
    exports.sha256_hash(0, input.length, OUT);
    return new Uint8Array(outView);
  };
  return cachedSha256;
}

export async function getWasmPbkdf2(): Promise<WasmPbkdf2 | null> {
  if (cachedPbkdf2 !== undefined) return cachedPbkdf2;
  const exports = await getExports();
  if (!exports) { cachedPbkdf2 = null; return null; }

  const PW = 0;
  const SALT = 128;
  const OUT = 256;
  cachedPbkdf2 = (password: Uint8Array, salt: Uint8Array, iterations: number, keyLen: number): Uint8Array => {
    new Uint8Array(exports.memory.buffer, PW, password.length).set(password);
    new Uint8Array(exports.memory.buffer, SALT, salt.length).set(salt);
    exports.pbkdf2_sha256(PW, password.length, SALT, salt.length, iterations, keyLen, OUT);
    return new Uint8Array(exports.memory.buffer, OUT, keyLen).slice();
  };
  return cachedPbkdf2;
}

// ── Full solveChallenge in WASM ──────────────────────────────────────

export interface WasmSolver {
  (nonce: Uint8Array, salt: Uint8Array, cost: number, keyLen: number, keyPrefix: Uint8Array): { counter: number; derivedKey: Uint8Array } | null;
}

let cachedSolver: WasmSolver | null | undefined;

export async function getWasmSolver(): Promise<WasmSolver | null> {
  if (cachedSolver !== undefined) return cachedSolver;
  const exports = await getExports();
  if (!exports) { cachedSolver = null; return null; }

  // Safe memory layout: 0=nonce, 128=salt, 1408=prefix, 2048=output
  const NONCE = 0;
  const SALT = 128;
  const PFX = 1408;
  const OUT = 2048;

  const solve = exports as unknown as {
    solve_challenge: (nPtr: number, nLen: number, sPtr: number, sLen: number, cost: number, keyLen: number, pfxPtr: number, pfxLen: number, outPtr: number) => void;
    memory: WebAssembly.Memory;
  };

  cachedSolver = (nonce, salt, cost, keyLen, keyPrefix) => {
    new Uint8Array(solve.memory.buffer, NONCE, nonce.length).set(nonce);
    new Uint8Array(solve.memory.buffer, SALT, salt.length).set(salt);
    new Uint8Array(solve.memory.buffer, PFX, keyPrefix.length).set(keyPrefix);

    solve.solve_challenge(NONCE, nonce.length, SALT, salt.length, cost, keyLen, PFX, keyPrefix.length, OUT);

    const view = new DataView(solve.memory.buffer, OUT, 4);
    const counter = view.getUint32(0, true);
    if (counter === 0) {
      // Check if it was actually found at counter 0 vs not-found
      // solve_challenge only returns for found counter, so this is the answer
    }

    const dk = new Uint8Array(solve.memory.buffer, OUT + 4, keyLen).slice();
    return { counter, derivedKey: dk };
  };
  return cachedSolver;
}
