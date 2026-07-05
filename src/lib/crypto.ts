import CryptoJS from 'crypto-js';

// Securely grab the encryption key from Vite or Next.js environment variables.
const ENCRYPTION_KEY = (import.meta.env.VITE_ENCRYPTION_KEY || 
                        import.meta.env.NEXT_PUBLIC_ENCRYPTION_KEY || 
                        "developer-vault-super-secret-key-12345") as string;

/**
 * Encrypts a plain text string using AES-256.
 * Returns an encrypted ciphertext string.
 */
export function encryptData(text: string): string {
  if (!text) return '';
  try {
    return CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
  } catch (error) {
    console.error("Encryption failed:", error);
    return '';
  }
}

/**
 * Decrypts an AES-256 encrypted ciphertext string back into plain text.
 */
export function decryptData(cipherText: string): string {
  if (!cipherText) return '';
  try {
    const bytes = CryptoJS.AES.decrypt(cipherText, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error("Decryption failed:", error);
    return '[Decryption Failed]';
  }
}
