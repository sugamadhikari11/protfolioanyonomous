import { NextRequest, NextResponse } from 'next/server'
import { requireAdminFromRequest } from '@/lib/admin-auth'
import {
  deleteDriveFile,
  isDriveConnected,
  uploadDriveImage,
} from '@/lib/drive'

const ALLOWED = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
])

function safeSlug(slug: string) {
  return slug.replace(/[^a-z0-9-_]/gi, '').slice(0, 64) || 'category'
}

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
    const form = await req.formData()
    const file = form.get('file')
    const categorySlug = safeSlug(String(form.get('categorySlug') || '').trim())
    const title = String(form.get('title') || '').trim()

    if (!categorySlug) {
      return NextResponse.json(
        { error: 'categorySlug required' },
        { status: 400 },
      )
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file' }, { status: 400 })
    }
    if (!ALLOWED.has(file.type)) {
      return NextResponse.json(
        { error: 'Use jpg, png, webp, or gif' },
        { status: 400 },
      )
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: 'Max 8MB' }, { status: 400 })
    }

    const ext =
      file.type === 'image/jpeg'
        ? 'jpg'
        : file.type === 'image/png'
          ? 'png'
          : file.type === 'image/webp'
            ? 'webp'
            : 'gif'

    const safeBase = (title || file.name || 'image')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9-_]+/g, '-')
      .slice(0, 48)
    const fileName = `${safeBase || 'image'}-${Date.now()}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const uploaded = await uploadDriveImage({
      categorySlug,
      fileName,
      mimeType: file.type,
      buffer,
    })

    return NextResponse.json({
      ok: true,
      id: uploaded.fileId,
      driveFileId: uploaded.fileId,
      driveFolderId: uploaded.folderId,
      url: uploaded.url,
      title: title || uploaded.name,
      uploadedAt: new Date().toISOString(),
    })
  } catch (err) {
    console.error('[admin/upload]', err)
    const message =
      err instanceof Error ? err.message : 'Upload to Drive failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdminFromRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const body = (await req.json().catch(() => null)) as {
      driveFileId?: string
    } | null
    const id = body?.driveFileId?.trim()
    if (!id) {
      return NextResponse.json({ error: 'driveFileId required' }, { status: 400 })
    }
    await deleteDriveFile(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/upload DELETE]', err)
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 })
  }
}
