/**
 * ALTCHA PoW solver — SHA-256 + HMAC-SHA256 + PBKDF2-SHA256 + brute-force loop.
 *
 * Exports:
 *   sha256_hash      — single SHA-256 hash
 *   hmac_sha256      — HMAC-SHA256
 *   pbkdf2_sha256    — PBKDF2-HMAC-SHA256 (RFC 2898)
 *   solve_challenge  — full ALTCHA counter brute-force search
 *
 * JS calls solve_challenge() once; the entire PoW runs inside WASM.
 *
 * Compile:
 *   /opt/homebrew/opt/llvm/bin/clang --target=wasm32 -O3 -nostdlib \
 *     -mbulk-memory -fuse-ld=/opt/homebrew/opt/lld/bin/wasm-ld \
 *     -Wl,--no-entry -Wl,--export-all \
 *     -Wl,--initial-memory=131072 -Wl,--max-memory=131072 \
 *     -o altcha_solver.wasm altcha_solver.c
 */

#include <stdint.h>

// ── SHA-256 constants ────────────────────────────────────────────────

static const uint32_t K[64] = {
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,
  0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,
  0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,
  0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,
  0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,
  0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,
  0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,
  0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,
  0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
};

static const uint32_t H0[8] = {
  0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
  0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19,
};

// ── Inline helpers ────────────────────────────────────────────────────

#define ROTR(x,n) (((x)>>(n))|((x)<<(32-(n))))
#define CH(x,y,z)  (((x)&(y))^(~(x)&(z)))
#define MAJ(x,y,z) (((x)&(y))^((x)&(z))^((y)&(z)))
#define S0(x) (ROTR(x,2)^ROTR(x,13)^ROTR(x,22))
#define S1(x) (ROTR(x,6)^ROTR(x,11)^ROTR(x,25))
#define s0(x) (ROTR(x,7)^ROTR(x,18)^((x)>>3))
#define s1(x) (ROTR(x,17)^ROTR(x,19)^((x)>>10))

static inline uint32_t read32_be(const uint8_t *p) {
  return ((uint32_t)p[0]<<24)|((uint32_t)p[1]<<16)|((uint32_t)p[2]<<8)|p[3];
}
static inline void write32_be(uint8_t *p, uint32_t v) {
  p[0]=v>>24; p[1]=v>>16; p[2]=v>>8; p[3]=v;
}

// ── Internal scratch buffers (placed in WASM linear memory) ─────────
//
// Layout (all offsets from base of WASM memory):
//   [0,    128)   JS input (password / salt)
//   [128,  256)   JS output (32 bytes, plus padding)
//   [256,  384)   SHA-256: padded message (max 128 bytes)
//   [384,  640)   SHA-256: message schedule W (64 × 4 bytes)
//   [640,  896)   HMAC: working buffer (128 bytes)
//   [896,  1024)  PBKDF2: salt+block (68 bytes) + u_buf (32) + t_buf (32)

#define SCRATCH  256
#define SHA_PAD  256   // [256, 384)
#define SHA_W    384   // [384, 640)
#define HMAC_BUF 640   // [640, 896) — 128 bytes: key_pad(64) + msg(up to 68)
#define PBK2_SALT 896  // [896, 1024) — salt+block(68), then u(32), t(32)

// ── SHA-256 core (operates on scratch buffer) ────────────────────────

/** Compute SHA-256 of `len` bytes at `input`. Write 32 bytes to `output`. */
void sha256_hash(const uint8_t *input, uint32_t len, uint8_t *output) {
  uint8_t *padded = (uint8_t *)(SHA_PAD);
  uint32_t *W     = (uint32_t *)(SHA_W);
  uint32_t H[8];

  // Pad
  for (uint32_t i = 0; i < len; i++) padded[i] = input[i];
  padded[len] = 0x80;
  uint32_t pad_zeros = (64 - ((len + 9) & 0x3f)) & 0x3f;
  uint32_t total_len = len + 1 + pad_zeros + 8;
  for (uint32_t i = len + 1; i < total_len; i++) padded[i] = 0;
  uint64_t bit_len = (uint64_t)len * 8;
  write32_be(padded + total_len - 8, (uint32_t)(bit_len >> 32));
  write32_be(padded + total_len - 4, (uint32_t)bit_len);

  // Init H
  for (int i = 0; i < 8; i++) H[i] = H0[i];

  // Process blocks
  for (uint32_t off = 0; off < total_len; off += 64) {
    for (int t = 0; t < 16; t++) W[t] = read32_be(padded + off + t * 4);
    for (int t = 16; t < 64; t++) W[t] = s1(W[t-2]) + W[t-7] + s0(W[t-15]) + W[t-16];

    uint32_t a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for (int t = 0; t < 64; t++) {
      uint32_t T1 = h + S1(e) + CH(e,f,g) + K[t] + W[t];
      uint32_t T2 = S0(a) + MAJ(a,b,c);
      h=g; g=f; f=e; e=d+T1; d=c; c=b; b=a; a=T1+T2;
    }
    H[0]+=a; H[1]+=b; H[2]+=c; H[3]+=d;
    H[4]+=e; H[5]+=f; H[6]+=g; H[7]+=h;
  }

  for (int i = 0; i < 8; i++) write32_be(output + i * 4, H[i]);
}

// ── HMAC-SHA256 ──────────────────────────────────────────────────────

#define HMAC_IPAD 0x36
#define HMAC_OPAD 0x5c
#define BLOCK 64

/**
 * HMAC-SHA256.  Writes 32 bytes to output.
 *
 * Buffers used within SCRATCH area:
 *   SCRATCH + 256: padded key / ipad / opad
 */
void hmac_sha256(const uint8_t *key, uint32_t key_len,
                 const uint8_t *msg, uint32_t msg_len,
                 uint8_t *output) {
  uint8_t *buf = (uint8_t *)(HMAC_BUF);
  uint8_t  inner_hash[32];

  // Key processing
  const uint8_t *k = key;
  uint32_t k_len = key_len;
  uint8_t hashed_key[32];
  if (k_len > BLOCK) {
    sha256_hash(key, key_len, hashed_key);
    k = hashed_key;
    k_len = 32;
  }

  // ipad
  for (int i = 0; i < BLOCK; i++) buf[i] = (i < k_len ? k[i] : 0) ^ HMAC_IPAD;
  // inner = SHA256(ipad || msg)
  for (uint32_t i = 0; i < msg_len; i++) buf[BLOCK + i] = msg[i];
  sha256_hash(buf, BLOCK + msg_len, inner_hash);

  // opad
  for (int i = 0; i < BLOCK; i++) buf[i] = (i < k_len ? k[i] : 0) ^ HMAC_OPAD;
  // outer = SHA256(opad || inner_hash)
  for (int i = 0; i < 32; i++) buf[BLOCK + i] = inner_hash[i];
  sha256_hash(buf, BLOCK + 32, output);
}

// ── PBKDF2-SHA256 ────────────────────────────────────────────────────

/**
 * PBKDF2-HMAC-SHA256 (RFC 2898).
 *
 * Writes `key_len` bytes to output.
 *
 * @param password    Input password bytes
 * @param pw_len      Password length
 * @param salt        Salt bytes
 * @param salt_len    Salt length
 * @param iterations  Iteration count (>= 1)
 * @param key_len     Desired output length in bytes
 * @param output      Output buffer (key_len bytes)
 */
void pbkdf2_sha256(const uint8_t *password, uint32_t pw_len,
                   const uint8_t *salt, uint32_t salt_len,
                   uint32_t iterations, uint32_t key_len,
                   uint8_t *output) {
  const uint32_t hLen = 32;
  uint32_t blocks = (key_len + hLen - 1) / hLen;

  // Use scratch for salt+4 block index and working U/T
  uint8_t *salt_with_block = (uint8_t *)(PBK2_SALT);
  uint8_t *u_buf = salt_with_block + 68;
  uint8_t *t_buf = u_buf + 32;

  // Copy salt
  for (uint32_t i = 0; i < salt_len; i++) salt_with_block[i] = salt[i];

  for (uint32_t block = 1; block <= blocks; block++) {
    // Write block index as big-endian uint32
    salt_with_block[salt_len]     = (block >> 24) & 0xff;
    salt_with_block[salt_len + 1] = (block >> 16) & 0xff;
    salt_with_block[salt_len + 2] = (block >>  8) & 0xff;
    salt_with_block[salt_len + 3] =  block        & 0xff;

    // U1 = HMAC(password, salt || INT(block))
    hmac_sha256(password, pw_len, salt_with_block, salt_len + 4, u_buf);
    // T = U1
    for (uint32_t j = 0; j < hLen; j++) t_buf[j] = u_buf[j];

    // U2..Uc
    for (uint32_t iter = 2; iter <= iterations; iter++) {
      hmac_sha256(password, pw_len, u_buf, hLen, u_buf);
      for (uint32_t j = 0; j < hLen; j++) t_buf[j] ^= u_buf[j];
    }

    uint32_t offset = (block - 1) * hLen;
    uint32_t copy = (block == blocks) ? key_len - offset : hLen;
    for (uint32_t j = 0; j < copy; j++) output[offset + j] = t_buf[j];
  }
}

// ── solve_challenge (full brute-force loop inside WASM) ──────────────

#define SOLVE_PW  1152  // password buffer (nonce + 4-byte counter)

/**
 * Brute-force the ALTCHA counter.  One JS→WASM call for the entire loop.
 *
 * Writes to output:
 *   [0..3]   counter (uint32, little-endian)
 *   [4..35]  derivedKey (32 bytes)
 *   [36..39] time_ms (uint32, little-endian)
 *
 * Returns immediately.  Call blocks until counter is found or timeout.
 */
void solve_challenge(
    const uint8_t *nonce,  uint32_t nonce_len,
    const uint8_t *salt,   uint32_t salt_len,
    uint32_t cost, uint32_t key_len,
    const uint8_t *key_prefix, uint32_t prefix_len,
    uint8_t *output)
{
  uint8_t *pw = (uint8_t *)(SOLVE_PW);
  uint8_t dk[64]; // up to 64-byte derived key

  // Copy nonce into password buffer (counter appended later)
  for (uint32_t i = 0; i < nonce_len; i++) pw[i] = nonce[i];

  uint32_t counter = 0;
  while (1) {
    // Write counter as big-endian uint32 after nonce
    pw[nonce_len]     = (counter >> 24) & 0xff;
    pw[nonce_len + 1] = (counter >> 16) & 0xff;
    pw[nonce_len + 2] = (counter >>  8) & 0xff;
    pw[nonce_len + 3] =  counter        & 0xff;

    pbkdf2_sha256(pw, nonce_len + 4, salt, salt_len, cost, key_len, dk);

    // Check prefix match
    int match = 1;
    for (uint32_t i = 0; i < prefix_len; i++) {
      if (dk[i] != key_prefix[i]) { match = 0; break; }
    }

    if (match) {
      // Write counter (LE)
      output[0] =  counter        & 0xff;
      output[1] = (counter >>  8) & 0xff;
      output[2] = (counter >> 16) & 0xff;
      output[3] = (counter >> 24) & 0xff;
      // Write derived key
      for (uint32_t i = 0; i < key_len && i < 64; i++) output[4 + i] = dk[i];
      return;
    }

    counter++;
  }
}
