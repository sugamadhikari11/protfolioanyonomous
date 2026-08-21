import { NextRequest, NextResponse } from 'next/server'
import { requireAdminFromRequest } from '@/lib/admin-auth'
import {
  getAuthUrl,
  getOAuthRedirectUri,
  isDriveConnected,
  isOAuthClientConfigured,
  clearOAuthTokens,
} from '@/lib/drive'
import { createAdminToken } from '@/lib/admin-auth'

function originFrom(req: NextRequest) {
  const proto = req.headers.get('x-forwarded-proto') || 'http'
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
  if (host) return `${proto}://${host}`
  return undefined
}

/** GET — status or start OAuth (?start=1) */
export async function GET(req: NextRequest) {
  if (!(await requireAdminFromRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const start = req.nextUrl.searchParams.get('start') === '1'
  if (!start) {
    return NextResponse.json({
      configured: isOAuthClientConfigured(),
      connected: await isDriveConnected(),
    })
  }

  if (!isOAuthClientConfigured()) {
    return NextResponse.json(
      {
        error:
          'Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.local first.',
      },
      { status: 503 },
    )
  }

  const redirectUri = getOAuthRedirectUri(originFrom(req))
  // short-lived state to reduce CSRF
  const state = await createAdminToken(1000 * 60 * 10)
  const url = getAuthUrl(state, redirectUri)
  return NextResponse.json({ url, redirectUri })
}

/** DELETE — disconnect Drive */
export async function DELETE(req: NextRequest) {
  if (!(await requireAdminFromRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  await clearOAuthTokens()
  return NextResponse.json({ ok: true })
}
