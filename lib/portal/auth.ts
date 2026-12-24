/**
 * Portal auth helpers — customers, photographers, retouchers.
 * Node.js runtime only (uses node:crypto).
 */
import { randomBytes, createHash, scryptSync, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { createSupabaseServerClient } from "@/lib/database/supabase"

export const PORTAL_SESSION_COOKIE = "kolabo_portal_session"
export const SESSION_TTL_DAYS = 30

export type PortalRole = "customer" | "photographer" | "retoucher"
export type UserStatus = "pending" | "approved" | "suspended"

export interface PortalUser {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  role: PortalRole
  status: UserStatus
  portfolio_url: string | null
  application_note: string | null
  created_at: string
  last_login_at: string | null
}

export interface PortalSession {
  userId: string
  email: string
  role: PortalRole
  status: UserStatus
}

// ─── Password ────────────────────────────────────────────────────────────────

const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1
const KEY_LENGTH = 64

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, KEY_LENGTH, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
  return ["scrypt", "v1", String(SCRYPT_N), String(SCRYPT_R), String(SCRYPT_P),
    salt.toString("base64"), hash.toString("base64")].join("$")
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const parts = stored.split("$")
    if (parts.length !== 7 || parts[0] !== "scrypt" || parts[1] !== "v1") return false
    const N = Number(parts[2]), r = Number(parts[3]), p = Number(parts[4])
    const salt = Buffer.from(parts[5], "base64")
    const expected = Buffer.from(parts[6], "base64")
    const hash = scryptSync(password, salt, expected.length, { N, r, p })
    return timingSafeEqual(hash, expected)
  } catch { return false }
}

// ─── Setup / Invite Tokens ───────────────────────────────────────────────────

export function makeToken(): string {
  return randomBytes(32).toString("hex")
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex")
}

// ─── Session ─────────────────────────────────────────────────────────────────

export function makeSessionToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString("hex")
  return { raw, hash: hashToken(raw) }
}

export async function createSession(userId: string): Promise<string> {
  const supabase = createSupabaseServerClient()
  const { raw, hash } = makeSessionToken()
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1000).toISOString()
  await supabase.from("portal_sessions").insert({
    user_id: userId,
    token_hash: hash,
    expires_at: expiresAt,
  })
  return raw
}

export async function getSessionFromCookie(): Promise<PortalSession | null> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(PORTAL_SESSION_COOKIE)?.value
  if (!raw) return null
  return verifySession(raw)
}

export async function verifySession(raw: string): Promise<PortalSession | null> {
  const supabase = createSupabaseServerClient()
  const hash = hashToken(raw)
  const { data: session } = await supabase
    .from("portal_sessions")
    .select("user_id, expires_at")
    .eq("token_hash", hash)
    .single()
  if (!session || new Date(session.expires_at) < new Date()) return null

  const { data: user } = await supabase
    .from("users")
    .select("id, email, role, status")
    .eq("id", session.user_id)
    .single()
  if (!user) return null

  return {
    userId: user.id,
    email: user.email,
    role: user.role as PortalRole,
    status: user.status as UserStatus,
  }
}

export async function deleteSession(raw: string): Promise<void> {
  const supabase = createSupabaseServerClient()
  await supabase.from("portal_sessions").delete().eq("token_hash", hashToken(raw))
}

// ─── User helpers ─────────────────────────────────────────────────────────────

export async function getUserById(id: string): Promise<PortalUser | null> {
  const supabase = createSupabaseServerClient()
  const { data } = await supabase.from("users").select("*").eq("id", id).single()
  return data as PortalUser | null
}

export async function getUserByEmail(email: string): Promise<(PortalUser & { password_hash: string | null }) | null> {
  const supabase = createSupabaseServerClient()
  const { data } = await supabase
    .from("users")
    .select("*, password_hash")
    .eq("email", email.toLowerCase().trim())
    .single()
  return data as (PortalUser & { password_hash: string | null }) | null
}
