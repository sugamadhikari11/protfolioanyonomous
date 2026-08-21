import { NextRequest, NextResponse } from 'next/server'
import { requireAdminFromRequest } from '@/lib/admin-auth'
import { readContent, writeContent, type SiteContent } from '@/lib/content'

export async function GET(req: NextRequest) {
  if (!(await requireAdminFromRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const content = await readContent()
  return NextResponse.json(content)
}

export async function PUT(req: NextRequest) {
  if (!(await requireAdminFromRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const body = (await req.json()) as SiteContent
    if (
      !body?.landing ||
      !body?.gallery?.categories ||
      !body?.contact ||
      !body?.visibility
    ) {
      return NextResponse.json({ error: 'Invalid content' }, { status: 400 })
    }
    await writeContent(body)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/content]', err)
    return NextResponse.json({ error: 'Save failed' }, { status: 500 })
  }
}
