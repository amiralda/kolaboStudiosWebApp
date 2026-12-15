// lib/membership/signing.ts — SERVER ONLY.
//
// Signs a server-computed quote so checkout can reject stale, expired or
// tampered quotes. The token carries the inputs + config version + totals;
// checkout must re-run buildQuote with the same config version and compare.

import crypto from "crypto"
import type { Quote, QuoteInput } from "./quote"

export type SignedQuotePayload = {
  v: 1
  quoteId: string
  input: QuoteInput
  configVersion: string
  contractTotalCents: number
  depositCents: number
  issuedAt: string
  expiresAt: string
}

function b64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromB64url(s: string): Buffer {
  return Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64")
}

function hmac(secret: string, data: string): string {
  return b64url(crypto.createHmac("sha256", secret).update(data).digest())
}

export function signQuote(
  input: QuoteInput,
  quote: Quote,
  secret: string,
  ttlHours: number,
  now = new Date(),
): { token: string; payload: SignedQuotePayload } {
  if (!secret || secret.length < 32) throw new Error("MEMBERSHIP_QUOTE_SECRET must be at least 32 characters")
  const payload: SignedQuotePayload = {
    v: 1,
    quoteId: `KFM-${crypto.randomUUID()}`,
    input,
    configVersion: quote.configVersion,
    contractTotalCents: quote.contractTotalCents,
    depositCents: quote.depositCents,
    issuedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ttlHours * 3600_000).toISOString(),
  }
  const body = b64url(Buffer.from(JSON.stringify(payload)))
  return { token: `${body}.${hmac(secret, body)}`, payload }
}

export type VerifyResult =
  | { ok: true; payload: SignedQuotePayload }
  | { ok: false; reason: "malformed" | "bad_signature" | "expired" }

export function verifyQuoteToken(token: string, secret: string, now = new Date()): VerifyResult {
  const parts = token.split(".")
  if (parts.length !== 2) return { ok: false, reason: "malformed" }
  const [body, sig] = parts
  const expected = hmac(secret, body)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, reason: "bad_signature" }
  let payload: SignedQuotePayload
  try {
    payload = JSON.parse(fromB64url(body).toString("utf8"))
  } catch {
    return { ok: false, reason: "malformed" }
  }
  if (payload.v !== 1 || typeof payload.expiresAt !== "string") return { ok: false, reason: "malformed" }
  if (new Date(payload.expiresAt).getTime() <= now.getTime()) return { ok: false, reason: "expired" }
  return { ok: true, payload }
}
