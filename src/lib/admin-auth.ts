import { NextRequest, NextResponse } from 'next/server'

export const ADMIN_COOKIE = 'sk-admin'

function secret() {
  return (
    process.env.ADMIN_SECRET ||
    process.env.ADMIN_PASSWORD ||
    'sk-admin-dev-secret'
  )
}

function toHex(bytes: ArrayBuffer) {
  return [...new Uint8Array(bytes)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** Web Crypto HMAC — safe for Edge middleware + Node route handlers */
async function sign(payload: string) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload))
  return toHex(sig)
}

function timingSafeEqualHex(a: string, b: string) {
  if (a.length !== b.length) return false
  let out = 0
  for (let i = 0; i < a.length; i++) {
    out |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return out === 0
}

export async function createAdminToken(ttlMs = 1000 * 60 * 60 * 12) {
  const exp = Date.now() + ttlMs
  const payload = `admin:${exp}`
  const sig = await sign(payload)
  return `${payload}.${sig}`
}

export async function verifyAdminToken(
  token: string | undefined | null,
): Promise<boolean> {
  if (!token) return false
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return false
  const expected = await sign(payload)
  if (!timingSafeEqualHex(sig, expected)) return false
  const exp = Number(payload.split(':')[1])
  return Number.isFinite(exp) && exp > Date.now()
}

export function setAdminCookie(res: NextResponse, token: string) {
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  })
}

export function clearAdminCookie(res: NextResponse) {
  res.cookies.set(ADMIN_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
}

export async function requireAdminFromRequest(req: NextRequest) {
  return verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value)
}
