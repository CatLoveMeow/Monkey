const enc = new TextEncoder();
const MASTER_CACHE = new Map();

export async function validateMasterKey(b64Key) {
  const cached = MASTER_CACHE.get(b64Key);
  if (cached) return cached;
  const raw = Uint8Array.from(atob(b64Key), c => c.charCodeAt(0));
  if (raw.byteLength !== 32) {
    throw new Error("ENCRYPTION_KEY must decode to 32 bytes");
  }
  const key = await crypto.subtle.importKey("raw", raw, "HKDF", false, ["deriveKey"]);
  if (MASTER_CACHE.size >= 4) MASTER_CACHE.clear();
  MASTER_CACHE.set(b64Key, key);
  return key;
}

async function deriveUserKey(b64Key, username, purpose) {
  const master = await validateMasterKey(b64Key);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: enc.encode(username),
      info: enc.encode(`slcm-${purpose}-v2`)
    },
    master,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptBlob(plain, b64Key, username, purpose) {
  const key = await deriveUserKey(b64Key, username, purpose);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = enc.encode(`${purpose}|v2|${username}`);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad },
    key,
    enc.encode(plain)
  );
  const ivB64 = btoa(String.fromCharCode(...iv));
  const cipherB64 = btoa(String.fromCharCode(...new Uint8Array(cipher)));
  return { ivB64, blob: `v2:${ivB64}:${cipherB64}` };
}

export async function decryptBlob(blob, b64Key, username, purpose) {
  if (!blob || !blob.startsWith("v2:")) {
    throw new Error("Unsupported ciphertext version");
  }
  const [, ivB64, cipherB64] = blob.split(":");
  const key = await deriveUserKey(b64Key, username, purpose);
  const aad = enc.encode(`${purpose}|v2|${username}`);
  const iv = Uint8Array.from(atob(ivB64), c => c.charCodeAt(0));
  const cipher = Uint8Array.from(atob(cipherB64), c => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: aad },
    key,
    cipher
  );
  return new TextDecoder().decode(plain);
}

export async function decryptBlobWithFallback(blob, primaryKeyB64, fallbackKeyB64, username, purpose) {
  try {
    return await decryptBlob(blob, primaryKeyB64, username, purpose);
  } catch (err) {
    if (!fallbackKeyB64 || fallbackKeyB64 === primaryKeyB64) throw err;
    return decryptBlob(blob, fallbackKeyB64, username, purpose);
  }
}

export function generateToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
}

// Compares fixed-length SHA-256 hex digests (preimage-resistant; timing leak not exploitable)
export function hashesMatch(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
