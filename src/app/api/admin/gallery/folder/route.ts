import { NextRequest, NextResponse } from 'next/server'
import { requireAdminFromRequest } from '@/lib/admin-auth'
import { ensureCategoryFolder, isDriveConnected } from '@/lib/drive'
import { slugify } from '@/lib/slug'

export async function POST(req: NextRequest) {
  if (!(await requireAdminFromRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!(await isDriveConnected())) {
    return NextResponse.json(
      {
        error:
          'Google Drive not connected. Click “Connect Google Drive” in admin first.',
      },
      { status: 503 },
    )
  }

  try {
    const body = (await req.json().catch(() => null)) as {
      slug?: string
      title?: string
    } | null
    const slug = slugify(body?.slug || body?.title || '')
    if (!slug) {
      return NextResponse.json({ error: 'slug required' }, { status: 400 })
    }
    const { folderId, rootId } = await ensureCategoryFolder(slug, body?.title)
    return NextResponse.json({
      ok: true,
      slug,
      driveFolderId: folderId,
      rootFolderId: rootId,
    })
  } catch (err) {
    console.error('[admin/gallery/folder]', err)
    const message =
      err instanceof Error ? err.message : 'Could not create Drive folder'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
