import { randomBytes } from "crypto";

const alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function base62(bytes: Uint8Array) {
  const digits: number[] = [0];
  for (const byte of bytes) {
    let carry = byte;
    for (let i = 0; i < digits.length; i++) {
      const val = digits[i] * 256 + carry;
      digits[i] = val % 62;
      carry = Math.floor(val / 62);
    }
    while (carry > 0) {
      digits.push(carry % 62);
      carry = Math.floor(carry / 62);
    }
  }

  return digits
    .slice()
    .reverse()
    .map((d) => alphabet[d])
    .join("");
}

export function generateShortCode(length = 7) {
  const bytes = randomBytes(8);
  const encoded = base62(bytes);
  return encoded.slice(0, length).padEnd(length, "0");
}

