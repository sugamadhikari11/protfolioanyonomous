'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import PowerLockButton from '@/components/PowerLockButton'
import type { GalleryCategory, SiteContent } from '@/lib/content'
import { DEFAULT_CONTENT } from '@/lib/content-defaults'

export default function GalleryIndex() {
  const [categories, setCategories] = useState<GalleryCategory[] | null>(null)
  const [content, setContent] = useState<SiteContent | null>(null)

  useEffect(() => {
    fetch('/api/content')
      .then((r) => r.json())
      .then((data: SiteContent) => {
        setContent(data)
        if (!data.visibility.showGallery) {
          setCategories([])
          return
        }
        setCategories(data.gallery.categories)
      })
      .catch(() => setCategories([]))
  }, [])

  if (!categories || !content) {
    return <div className="boot-screen">Loading folders…</div>
  }

  if (!content.visibility.showGallery) {
    return (
      <div className="gallery-page">
        <header className="gallery-page-nav">
          <Link href="/" className="gallery-back">
            {content.gallery.backToDesk}
          </Link>
          <PowerLockButton />
        </header>
        <main className="gallery-page-main">
          <h1>Gallery hidden</h1>
          <p className="lede">This section is turned off in admin.</p>
        </main>
      </div>
    )
  }

  const g = content.gallery
  const heading = `${g.heading} ${g.headingAccent}`

  return (
    <div className="gallery-page">
      <div className="grain" aria-hidden />
      <header className="gallery-page-nav">
        <Link href="/#gallery" className="gallery-back">
          {g.backToDesk}
        </Link>
        <PowerLockButton />
      </header>

      <main className="gallery-page-main">
        <p className="eyebrow">{g.indexEyebrow}</p>
        <h1>{heading}</h1>
        <p className="lede">{g.indexLede}</p>

        <div className="gallery-folder-grid">
          {categories.map((cat) => {
            const cover = cat.coverUrl || cat.images[0]?.url || ''
            return (
              <Link
                key={cat.slug}
                href={`/gallery/${cat.slug}`}
                className="gallery-folder-card"
              >
                <div
                  className={`gallery-folder-cover gallery-card-face--${cat.face}${
                    cover ? ' has-image' : ''
                  }`}
                >
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" />
                  ) : (
                    <span>{cat.id}</span>
                  )}
                </div>
                <div className="gallery-folder-meta">
                  <h2>{cat.title}</h2>
                  <p>{cat.tag}</p>
                  <span>
                    {cat.images.length}{' '}
                    {cat.images.length === 1 ? 'image' : 'images'}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>

        {!categories.length ? (
          <p className="gallery-empty">{DEFAULT_CONTENT.gallery.emptyFolder}</p>
        ) : null}
      </main>
    </div>
  )
}
