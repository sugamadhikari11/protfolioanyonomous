'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import PowerLockButton from '@/components/PowerLockButton'
import type { GalleryImage, SiteContent } from '@/lib/content'
import { DEFAULT_CONTENT } from '@/lib/content-defaults'
import { formatUploadDate } from '@/lib/dates'

type Props = { slug: string }

type FolderPage = {
  title: string
  tag: string
  blurb: string
  page: number
  total: number
  totalPages: number
  hasMore: boolean
  images: GalleryImage[]
}

const PAGE_SIZE = 24

export default function GalleryCategoryView({ slug }: Props) {
  const [site, setSite] = useState<SiteContent | null>(null)
  const [meta, setMeta] = useState<Omit<FolderPage, 'images'> | null>(null)
  const [images, setImages] = useState<GalleryImage[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(false)
  const [lightbox, setLightbox] = useState<GalleryImage | null>(null)

  useEffect(() => {
    fetch('/api/content')
      .then((r) => r.json())
      .then((data: SiteContent) => setSite(data))
      .catch(() => setSite(DEFAULT_CONTENT))
  }, [])

  const fetchPage = useCallback(
    async (nextPage: number, append: boolean) => {
      if (append) setLoadingMore(true)
      else setLoading(true)
      try {
        const res = await fetch(
          `/api/gallery/${encodeURIComponent(slug)}?page=${nextPage}&limit=${PAGE_SIZE}`,
        )
        if (!res.ok) {
          setError(true)
          setMeta(null)
          setImages([])
          return
        }
        const data = (await res.json()) as FolderPage
        setMeta({
          title: data.title,
          tag: data.tag,
          blurb: data.blurb,
          page: data.page,
          total: data.total,
          totalPages: data.totalPages,
          hasMore: data.hasMore,
        })
        setImages((prev) => (append ? [...prev, ...data.images] : data.images))
        setPage(data.page)
        setError(false)
      } catch {
        setError(true)
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [slug],
  )

  useEffect(() => {
    setImages([])
    setMeta(null)
    void fetchPage(1, false)
  }, [fetchPage])

  const backFolders =
    site?.gallery.backToFolders || DEFAULT_CONTENT.gallery.backToFolders
  const emptyFolder =
    site?.gallery.emptyFolder || DEFAULT_CONTENT.gallery.emptyFolder

  if (site && !site.visibility.showGallery) {
    return (
      <div className="gallery-page">
        <header className="gallery-page-nav">
          <Link href="/" className="gallery-back">
            {site.gallery.backToDesk}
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

  if (loading && !meta) {
    return <div className="boot-screen">Opening folder…</div>
  }

  if (error || !meta) {
    return (
      <div className="gallery-page">
        <header className="gallery-page-nav">
          <Link href="/gallery" className="gallery-back">
            {backFolders}
          </Link>
          <PowerLockButton />
        </header>
        <main className="gallery-page-main">
          <h1>Folder not found</h1>
          <p className="lede">That category doesn’t exist.</p>
        </main>
      </div>
    )
  }

  return (
    <div className="gallery-page">
      <div className="grain" aria-hidden />
      <header className="gallery-page-nav">
        <Link href="/gallery" className="gallery-back">
          {backFolders}
        </Link>
        <PowerLockButton />
      </header>

      <main className="gallery-page-main">
        <p className="eyebrow">{meta.tag}</p>
        <h1>{meta.title}</h1>
        <p className="lede">{meta.blurb}</p>
        <p className="gallery-count-line">
          {meta.total} {meta.total === 1 ? 'image' : 'images'} · newest first
        </p>

        <div className="gallery-image-grid">
          {images.map((img) => (
            <button
              key={img.id}
              type="button"
              className="gallery-image-tile"
              onClick={() => setLightbox(img)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={img.title || meta.title}
                loading="lazy"
              />
              <span className="gallery-image-meta">
                <strong>{img.title || 'Untitled'}</strong>
                <time dateTime={img.uploadedAt}>
                  {formatUploadDate(img.uploadedAt)}
                </time>
              </span>
            </button>
          ))}
        </div>

        {meta.hasMore ? (
          <div className="gallery-load-more">
            <button
              type="button"
              className="gallery-view-all"
              disabled={loadingMore}
              onClick={() => void fetchPage(page + 1, true)}
            >
              {loadingMore
                ? 'Loading…'
                : `Load more (${images.length} of ${meta.total})`}
            </button>
          </div>
        ) : null}

        {!meta.total ? <p className="gallery-empty">{emptyFolder}</p> : null}
      </main>

      {lightbox ? (
        <button
          type="button"
          className="gallery-lightbox"
          onClick={() => setLightbox(null)}
          aria-label="Close image"
        >
          <div className="gallery-lightbox-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightbox.url} alt={lightbox.title || ''} />
            <p>
              {lightbox.title || 'Untitled'} ·{' '}
              {formatUploadDate(lightbox.uploadedAt)}
            </p>
          </div>
        </button>
      ) : null}
    </div>
  )
}
