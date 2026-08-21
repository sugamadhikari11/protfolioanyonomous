import { NextRequest, NextResponse } from 'next/server'
import {
  clearAdminCookie,
  createAdminToken,
  setAdminCookie,
} from '@/lib/admin-auth'

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    password?: string
  } | null
  const password = body?.password?.trim() ?? ''
  if (!password) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }

  const site = process.env.SITE_PASSWORD || 'cipher'
  const admin = process.env.ADMIN_PASSWORD || 'admincipher'

  if (password === admin) {
    const res = NextResponse.json({ ok: true, role: 'admin' as const })
    setAdminCookie(res, await createAdminToken())
    return res
  }

  if (password === site) {
    const res = NextResponse.json({ ok: true, role: 'public' as const })
    clearAdminCookie(res)
    return res
  }

  return NextResponse.json({ ok: false }, { status: 401 })
}
