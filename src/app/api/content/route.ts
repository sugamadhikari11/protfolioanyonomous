import { NextResponse } from 'next/server'
import { readContent } from '@/lib/content'

export async function GET() {
  try {
    const content = await readContent()
    return NextResponse.json(content)
  } catch (err) {
    console.error('[content]', err)
    return NextResponse.json({ error: 'Failed to load content' }, { status: 500 })
  }
}
