import { randomBytes, randomInt } from "node:crypto";

// No 0/O, 1/I/L: the number gets read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Order reference like DX-7K3F9Q (31^6 ≈ 887M combinations). */
export function generateOrderNumber(): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return `DX-${out}`;
}

/** Secret for the guest's private order link. */
export function generateAccessToken(): string {
  return randomBytes(24).toString("base64url");
}
