import { NextRequest, NextResponse } from 'next/server'
import {
  ADMIN_COOKIE,
  verifyAdminToken,
} from '@/lib/admin-auth'
import { exchangeCode, getOAuthRedirectUri } from '@/lib/drive'

function originFrom(req: NextRequest) {
  const proto = req.headers.get('x-forwarded-proto') || 'http'
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
  if (host) return `${proto}://${host}`
  return undefined
}

export async function GET(req: NextRequest) {
  const adminOk = await verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value)
  if (!adminOk) {
    return NextResponse.redirect(new URL('/?admin=1', req.url))
  }

  const code = req.nextUrl.searchParams.get('code')
  const state = req.nextUrl.searchParams.get('state')
  const err = req.nextUrl.searchParams.get('error')

  if (err) {
    return NextResponse.redirect(
      new URL(`/admin?drive=error&msg=${encodeURIComponent(err)}`, req.url),
    )
  }

  if (!code || !state || !(await verifyAdminToken(state))) {
    return NextResponse.redirect(new URL('/admin?drive=error', req.url))
  }

  try {
    const redirectUri = getOAuthRedirectUri(originFrom(req))
    await exchangeCode(code, redirectUri)
    return NextResponse.redirect(new URL('/admin?drive=connected', req.url))
  } catch (e) {
    console.error('[drive/callback]', e)
    return NextResponse.redirect(new URL('/admin?drive=error', req.url))
  }
}
