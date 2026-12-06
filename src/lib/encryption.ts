/**
 * Encrypt/decrypt utilities using the Web Crypto API (SubtleCrypto).
 * Used to protect AWS credentials stored in chrome.storage.local.
 */

const ALGORITHM = "AES-GCM";
const KEY_LENGTH = 256;

/** Generate a new AES-GCM encryption key and store it. */
async function getOrCreateKey(): Promise<CryptoKey> {
  const stored = await chrome.storage.local.get(["_encKey"]);

  if (stored._encKey) {
    const keyData = new Uint8Array(stored._encKey);
    return crypto.subtle.importKey("raw", keyData, ALGORITHM, false, [
      "encrypt",
      "decrypt",
    ]);
  }

  const key = await crypto.subtle.generateKey(
    { name: ALGORITHM, length: KEY_LENGTH },
    true,
    ["encrypt", "decrypt"]
  );

  const exported = await crypto.subtle.exportKey("raw", key);
  await chrome.storage.local.set({
    _encKey: Array.from(new Uint8Array(exported)),
  });

  return key;
}

/** Encrypt a plaintext string. Returns a base64 string containing IV + ciphertext. */
export async function encrypt(plaintext: string): Promise<string> {
  const key = await getOrCreateKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const ciphertext = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv },
    key,
    encoded
  );

  // Combine IV + ciphertext into a single array
  const combined = new Uint8Array(iv.length + new Uint8Array(ciphertext).length);
  combined.set(iv);
  combined.set(new Uint8Array(ciphertext), iv.length);

  return btoa(String.fromCharCode(...combined));
}

/** Decrypt a base64 string containing IV + ciphertext. Returns the plaintext. */
export async function decrypt(encrypted: string): Promise<string> {
  const key = await getOrCreateKey();
  const combined = new Uint8Array(
    atob(encrypted)
      .split("")
      .map((c) => c.charCodeAt(0))
  );

  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);

  const decrypted = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv },
    key,
    ciphertext
  );

  return new TextDecoder().decode(decrypted);
}
