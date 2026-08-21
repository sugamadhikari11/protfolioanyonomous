import { NextRequest, NextResponse } from 'next/server'
import { readContent } from '@/lib/content'
import { sortImagesByDate } from '@/lib/dates'

type Params = { params: Promise<{ slug: string }> }

export async function GET(req: NextRequest, { params }: Params) {
  const { slug } = await params
  const page = Math.max(1, Number(req.nextUrl.searchParams.get('page') || 1))
  const limit = Math.min(
    48,
    Math.max(1, Number(req.nextUrl.searchParams.get('limit') || 24)),
  )

  try {
    const content = await readContent()
    const category = content.gallery.categories.find((c) => c.slug === slug)
    if (!category) {
      return NextResponse.json({ error: 'Folder not found' }, { status: 404 })
    }

    const sorted = sortImagesByDate(category.images)
    const total = sorted.length
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * limit
    const images = sorted.slice(start, start + limit)

    return NextResponse.json({
      slug: category.slug,
      title: category.title,
      tag: category.tag,
      blurb: category.blurb,
      face: category.face,
      coverUrl: category.coverUrl || '',
      page: safePage,
      limit,
      total,
      totalPages,
      hasMore: safePage < totalPages,
      images,
    })
  } catch (err) {
    console.error('[api/gallery/slug]', err)
    return NextResponse.json({ error: 'Failed to load' }, { status: 500 })
  }
}
