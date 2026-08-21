'use client'

import { useEffect, useMemo, useState } from 'react'
import type { GalleryCategory, GalleryImage, SiteContent } from '@/lib/content'
import { slugify } from '@/lib/slug'
import { formatUploadDate, sortImagesByDate } from '@/lib/dates'

const FACES = [
  'journal',
  'macro',
  'desk',
  'liquidity',
  'playbook',
  'drawdown',
  'firm',
  'quiet',
]

type Props = {
  content: SiteContent
  setContent: (c: SiteContent) => void
  setStatus: (s: string) => void
  focusSlug?: string | null
  hideFolderList?: boolean
}

export default function AdminGalleryManager({
  content,
  setContent,
  setStatus,
  focusSlug = null,
  hideFolderList = false,
}: Props) {
  const [activeSlug, setActiveSlug] = useState(
    focusSlug || content.gallery.categories[0]?.slug || '',
  )
  const [pickedLocal, setPickedLocal] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    kind: 'idle' | 'loading' | 'success' | 'error'
    text: string
  }>({ kind: 'idle', text: '' })
  const [syncing, setSyncing] = useState(false)
  const [imageTitle, setImageTitle] = useState('')
  const [driveConfigured, setDriveConfigured] = useState(false)
  const [driveConnected, setDriveConnected] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [imagePage, setImagePage] = useState(1)
  const PAGE_SIZE = 12

  useEffect(() => {
    if (focusSlug) {
      setActiveSlug(focusSlug)
      setPickedLocal(false)
    } else {
      setPickedLocal(false)
    }
    setImagePage(1)
  }, [focusSlug])

  useEffect(() => {
    setImagePage(1)
  }, [activeSlug])

  const categories = content.gallery.categories
  const showOverview = hideFolderList && !focusSlug && !pickedLocal
  const active = showOverview
    ? null
    : categories.find((c) => c.slug === activeSlug) ||
      categories.find((c) => c.slug === focusSlug) ||
      categories[0] ||
      null

  const sortedImages = useMemo(
    () => (active ? sortImagesByDate(active.images) : []),
    [active],
  )
  const imageTotalPages = Math.max(1, Math.ceil(sortedImages.length / PAGE_SIZE))
  const safeImagePage = Math.min(imagePage, imageTotalPages)
  const pagedImages = sortedImages.slice(
    (safeImagePage - 1) * PAGE_SIZE,
    safeImagePage * PAGE_SIZE,
  )

  const openFolder = (slug: string) => {
    setActiveSlug(slug)
    setPickedLocal(true)
    setImagePage(1)
  }

  const refreshDriveStatus = async () => {
    try {
      const res = await fetch('/api/admin/drive/auth')
      const data = (await res.json()) as {
        configured?: boolean
        connected?: boolean
      }
      setDriveConfigured(Boolean(data.configured))
      setDriveConnected(Boolean(data.connected))
    } catch {
      setDriveConfigured(false)
      setDriveConnected(false)
    }
  }

  useEffect(() => {
    void refreshDriveStatus()
    const params = new URLSearchParams(window.location.search)
    const drive = params.get('drive')
    if (drive === 'connected') {
      setStatus('Google Drive connected. Uploads go to your Drive.')
      void refreshDriveStatus()
      window.history.replaceState({}, '', '/admin')
    } else if (drive === 'error') {
      setStatus('Google Drive connect failed. Check OAuth setup.')
      window.history.replaceState({}, '', '/admin')
    }
  }, [setStatus])

  const connectDrive = async () => {
    setConnecting(true)
    setStatus('')
    try {
      const res = await fetch('/api/admin/drive/auth?start=1')
      const data = (await res.json()) as { url?: string; error?: string }
      if (!res.ok || !data.url) {
        setStatus(data.error || 'Could not start Drive connect.')
        return
      }
      window.location.href = data.url
    } catch {
      setStatus('Could not start Drive connect.')
    } finally {
      setConnecting(false)
    }
  }

  const disconnectDrive = async () => {
    if (!confirm('Disconnect Google Drive from this admin?')) return
    await fetch('/api/admin/drive/auth', { method: 'DELETE' })
    setDriveConnected(false)
    setStatus('Drive disconnected.')
  }

  const patchGallery = (categoriesNext: GalleryCategory[]) => {
    setContent({
      ...content,
      gallery: { ...content.gallery, categories: categoriesNext },
    })
  }

  const patchCategory = (slug: string, patch: Partial<GalleryCategory>) => {
    patchGallery(
      categories.map((c) => (c.slug === slug ? { ...c, ...patch } : c)),
    )
  }

  const addCategory = () => {
    const n = categories.length + 1
    const title = `Folder ${n}`
    const slug = slugify(`${title}-${n}`)
    const next: GalleryCategory = {
      id: String(n).padStart(2, '0'),
      slug,
      title,
      tag: 'Category',
      tools: 'Focus',
      blurb: 'Describe this folder.',
      face: FACES[(n - 1) % FACES.length],
      coverUrl: '',
      images: [],
    }
    patchGallery([...categories, next])
    setActiveSlug(slug)
    setStatus('Folder added — create it on Drive, then Save all.')
  }

  const removeCategory = (slug: string) => {
    if (!confirm('Remove this folder from the site? (Drive files stay.)')) return
    const next = categories.filter((c) => c.slug !== slug)
    patchGallery(next)
    setActiveSlug(next[0]?.slug ?? '')
  }

  const showFeedback = (
    kind: 'loading' | 'success' | 'error',
    text: string,
  ) => {
    setFeedback({ kind, text })
    setStatus(text)
    if (kind !== 'loading') {
      window.setTimeout(() => {
        setFeedback((prev) => (prev.text === text ? { kind: 'idle', text: '' } : prev))
      }, 3200)
    }
  }

  const persistContent = async (next: SiteContent, okMessage: string) => {
    setContent(next)
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      })
      if (!res.ok) {
        showFeedback('error', `${okMessage} — save failed. Hit Save all.`)
        return false
      }
      showFeedback('success', okMessage)
      return true
    } catch {
      showFeedback('error', `${okMessage} — save failed. Hit Save all.`)
      return false
    }
  }

  const syncDriveFolder = async () => {
    if (!active) return
    setSyncing(true)
    showFeedback('loading', 'Linking Drive folder…')
    try {
      const res = await fetch('/api/admin/gallery/folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: active.slug, title: active.title }),
      })
      const data = (await res.json()) as {
        driveFolderId?: string
        error?: string
      }
      if (!res.ok || !data.driveFolderId) {
        showFeedback('error', data.error || 'Drive folder sync failed.')
        return
      }
      const categoriesNext = categories.map((c) =>
        c.slug === active.slug
          ? { ...c, driveFolderId: data.driveFolderId }
          : c,
      )
      await persistContent(
        {
          ...content,
          gallery: { ...content.gallery, categories: categoriesNext },
        },
        `Linked Drive folder: saroj_image/${active.slug}`,
      )
    } catch {
      showFeedback('error', 'Drive folder sync failed.')
    } finally {
      setSyncing(false)
    }
  }

  const uploadImage = async (file: File) => {
    if (!active) return
    if (!driveConnected) {
      showFeedback('error', 'Connect Google Drive first.')
      return
    }
    setUploading(true)
    showFeedback('loading', `Uploading “${file.name}” to Drive…`)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('categorySlug', active.slug)
      if (imageTitle.trim()) form.append('title', imageTitle.trim())

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: form,
      })
      const data = (await res.json()) as {
        driveFileId?: string
        driveFolderId?: string
        url?: string
        title?: string
        uploadedAt?: string
        id?: string
        error?: string
      }
      if (!res.ok || !data.url || !data.driveFileId) {
        showFeedback('error', data.error || 'Upload failed.')
        return
      }

      const image: GalleryImage = {
        id: data.id || data.driveFileId,
        title: data.title || imageTitle || file.name,
        driveFileId: data.driveFileId,
        url: data.url,
        uploadedAt: data.uploadedAt || new Date().toISOString(),
      }

      const images = [...active.images, image]
      const categoriesNext = categories.map((c) =>
        c.slug === active.slug
          ? {
              ...c,
              images,
              driveFolderId: data.driveFolderId || c.driveFolderId,
              coverUrl: c.coverUrl || data.url,
            }
          : c,
      )
      setImageTitle('')
      await persistContent(
        {
          ...content,
          gallery: { ...content.gallery, categories: categoriesNext },
        },
        `Uploaded “${image.title}” successfully.`,
      )
    } catch {
      showFeedback('error', 'Upload failed. Check Drive connection and try again.')
    } finally {
      setUploading(false)
    }
  }

  const removeImage = async (img: GalleryImage) => {
    if (!active) return
    if (
      !confirm(
        `Remove “${img.title || 'this image'}” from the site and Google Drive?`,
      )
    ) {
      return
    }
    setRemovingId(img.id)
    showFeedback('loading', `Removing “${img.title || 'image'}”…`)
    try {
      if (img.driveFileId) {
        const res = await fetch('/api/admin/upload', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ driveFileId: img.driveFileId }),
        })
        if (!res.ok) {
          showFeedback(
            'error',
            'Could not delete from Drive. Image kept on site.',
          )
          return
        }
      }
      const images = active.images.filter((i) => i.id !== img.id)
      const coverUrl =
        active.coverUrl === img.url ? images[0]?.url || '' : active.coverUrl
      const categoriesNext = categories.map((c) =>
        c.slug === active.slug ? { ...c, images, coverUrl } : c,
      )
      await persistContent(
        {
          ...content,
          gallery: { ...content.gallery, categories: categoriesNext },
        },
        `Removed “${img.title || 'image'}” successfully.`,
      )
    } catch {
      showFeedback('error', 'Remove failed. Try again.')
    } finally {
      setRemovingId(null)
    }
  }

  const setAsCover = async (url: string) => {
    if (!active) return
    showFeedback('loading', 'Setting cover…')
    const categoriesNext = categories.map((c) =>
      c.slug === active.slug ? { ...c, coverUrl: url } : c,
    )
    await persistContent(
      {
        ...content,
        gallery: { ...content.gallery, categories: categoriesNext },
      },
      'Cover image updated.',
    )
  }

  return (
    <section className="admin-panel admin-gallery-desk">
      <div className="admin-panel-head">
        <div>
          <h2>Gallery manager</h2>
          <p className="admin-muted">
            Images upload to your Google Drive under <code>saroj_image</code> /
            category folders. Click <strong>Link / create Drive folder</strong>{' '}
            once per category so the site stores the folder id.
          </p>
        </div>
        <button type="button" className="ghost" onClick={addCategory}>
          + New folder
        </button>
      </div>

      <div className="admin-drive-banner">
        {!driveConfigured ? (
          <p className="admin-muted">
            Add <code>GOOGLE_CLIENT_ID</code> and{' '}
            <code>GOOGLE_CLIENT_SECRET</code> to <code>.env.local</code>, then
            restart the server.
          </p>
        ) : driveConnected ? (
          <>
            <span className="admin-drive-ok">Drive connected</span>
            <button type="button" className="ghost" onClick={() => void disconnectDrive()}>
              Disconnect
            </button>
          </>
        ) : (
          <>
            <span className="admin-muted">Drive not connected</span>
            <button
              type="button"
              onClick={() => void connectDrive()}
              disabled={connecting}
            >
              {connecting ? 'Opening Google…' : 'Connect Google Drive'}
            </button>
          </>
        )}
      </div>

      <div className="admin-grid">
        <label>
          Section heading
          <input
            value={content.gallery.heading}
            onChange={(e) =>
              setContent({
                ...content,
                gallery: { ...content.gallery, heading: e.target.value },
              })
            }
          />
        </label>
        <label>
          Accent
          <input
            value={content.gallery.headingAccent}
            onChange={(e) =>
              setContent({
                ...content,
                gallery: {
                  ...content.gallery,
                  headingAccent: e.target.value,
                },
              })
            }
          />
        </label>
      </div>

      <div
        className={
          hideFolderList
            ? 'admin-gallery-layout admin-gallery-layout--solo'
            : 'admin-gallery-layout'
        }
      >
        {!hideFolderList ? (
          <aside className="admin-folder-list">
            {categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                className={
                  active?.slug === c.slug
                    ? 'admin-folder-item is-active'
                    : 'admin-folder-item'
                }
                onClick={() => setActiveSlug(c.slug)}
              >
                <strong>
                  {c.id} · {c.title}
                </strong>
                <span>
                  {c.images.length} img
                  {c.driveFolderId ? ' · Drive ✓' : ''}
                </span>
              </button>
            ))}
            {!categories.length ? (
              <p className="admin-muted">No folders yet.</p>
            ) : null}
          </aside>
        ) : null}

        {showOverview ? (
          <div className="admin-folder-overview">
            <p className="admin-muted">
              Pick a folder from the sidebar dropdown, or open one below.
            </p>
            <div className="admin-image-grid">
              {categories.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  className="admin-folder-item"
                  onClick={() => openFolder(c.slug)}
                >
                  <strong>
                    {c.id} · {c.title}
                  </strong>
                  <span>
                    {c.images.length} images · {c.tag}
                  </span>
                </button>
              ))}
            </div>
            {!categories.length ? (
              <p className="admin-muted">No folders yet — add one above.</p>
            ) : null}
          </div>
        ) : null}

        {active && !showOverview ? (
          <div className="admin-folder-editor">
            <div className="admin-card-top">
              <strong>Edit folder</strong>
              <button
                type="button"
                className="ghost danger"
                onClick={() => removeCategory(active.slug)}
              >
                Delete folder
              </button>
            </div>

            <div className="admin-grid">
              <label>
                ID
                <input
                  value={active.id}
                  onChange={(e) =>
                    patchCategory(active.slug, { id: e.target.value })
                  }
                />
              </label>
              <label>
                Title
                <input
                  value={active.title}
                  onChange={(e) =>
                    patchCategory(active.slug, { title: e.target.value })
                  }
                />
              </label>
              <label>
                Slug (Drive folder name)
                <input
                  value={active.slug}
                  onChange={(e) => {
                    const nextSlug = slugify(e.target.value)
                    const updated = categories.map((c) =>
                      c.slug === active.slug ? { ...c, slug: nextSlug } : c,
                    )
                    patchGallery(updated)
                    setActiveSlug(nextSlug)
                  }}
                />
              </label>
              <label>
                Tag
                <input
                  value={active.tag}
                  onChange={(e) =>
                    patchCategory(active.slug, { tag: e.target.value })
                  }
                />
              </label>
              <label>
                Face style
                <select
                  value={active.face}
                  onChange={(e) =>
                    patchCategory(active.slug, { face: e.target.value })
                  }
                >
                  {FACES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Focus / tools
              <input
                value={active.tools}
                onChange={(e) =>
                  patchCategory(active.slug, { tools: e.target.value })
                }
              />
            </label>
            <label>
              Blurb
              <textarea
                rows={2}
                value={active.blurb}
                onChange={(e) =>
                  patchCategory(active.slug, { blurb: e.target.value })
                }
              />
            </label>

            <div className="admin-drive-row">
              <button
                type="button"
                onClick={() => void syncDriveFolder()}
                disabled={syncing || !driveConnected}
              >
                {syncing
                  ? 'Linking…'
                  : active.driveFolderId
                    ? 'Re-link Drive folder'
                    : 'Link / create Drive folder'}
              </button>
              <span className="admin-muted">
                {active.driveFolderId
                  ? `Linked · ${active.driveFolderId}`
                  : 'Not linked in site data yet — click the button (even if the folder already exists in Drive)'}
              </span>
            </div>

              <div className="admin-upload-block">
              <div className="admin-panel-head">
                <h3>
                  Images in this folder
                  <span className="admin-muted">
                    {' '}
                    · {sortedImages.length} total
                  </span>
                </h3>
              </div>
              <div className="admin-grid">
                <label title="Optional label shown under the image">
                  Image title (optional)
                  <input
                    value={imageTitle}
                    onChange={(e) => setImageTitle(e.target.value)}
                    placeholder="Session note…"
                    disabled={uploading}
                  />
                </label>
                <label
                  title={
                    driveConnected
                      ? 'Select an image to upload to Google Drive'
                      : 'Connect Google Drive before uploading'
                  }
                >
                  Upload to Google Drive
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={uploading || !driveConnected || Boolean(removingId)}
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (file) {
                        setImagePage(1)
                        void uploadImage(file)
                      }
                    }}
                  />
                </label>
              </div>

              {feedback.kind !== 'idle' ? (
                <div
                  className={`admin-toast admin-toast--${feedback.kind}`}
                  role="status"
                  aria-live="polite"
                >
                  {feedback.kind === 'loading' ? (
                    <span className="admin-spinner" aria-hidden />
                  ) : null}
                  <span>{feedback.text}</span>
                </div>
              ) : null}

              {uploading ? (
                <div className="admin-upload-progress" aria-busy="true">
                  <span className="admin-spinner" aria-hidden />
                  <span>Uploading to Drive — please wait…</span>
                </div>
              ) : null}

              <div className="admin-image-grid">
                {pagedImages.map((img) => {
                  const busy = removingId === img.id
                  return (
                    <div
                      key={img.id}
                      className={`admin-image-card${busy ? ' is-busy' : ''}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt={img.title} loading="lazy" />
                      {busy ? (
                        <div className="admin-image-busy">
                          <span className="admin-spinner" aria-hidden />
                          Removing…
                        </div>
                      ) : null}
                      <p>{img.title || 'Untitled'}</p>
                      <time
                        className="admin-image-date"
                        dateTime={img.uploadedAt}
                        title={img.uploadedAt}
                      >
                        {formatUploadDate(img.uploadedAt)}
                      </time>
                      <div className="admin-image-actions">
                        <button
                          type="button"
                          className="ghost"
                          title="Use this image as the folder cover on the landing gallery"
                          disabled={uploading || Boolean(removingId)}
                          onClick={() => void setAsCover(img.url)}
                        >
                          Cover
                        </button>
                        <button
                          type="button"
                          className="ghost danger"
                          title="Delete this image from the site and Google Drive"
                          disabled={uploading || Boolean(removingId)}
                          onClick={() => void removeImage(img)}
                        >
                          {busy ? 'Removing…' : 'Remove'}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {sortedImages.length > PAGE_SIZE ? (
                <div className="admin-pager">
                  <button
                    type="button"
                    className="ghost"
                    disabled={safeImagePage <= 1}
                    onClick={() => setImagePage((p) => Math.max(1, p - 1))}
                  >
                    ← Prev
                  </button>
                  <span className="admin-muted">
                    Page {safeImagePage} / {imageTotalPages}
                  </span>
                  <button
                    type="button"
                    className="ghost"
                    disabled={safeImagePage >= imageTotalPages}
                    onClick={() =>
                      setImagePage((p) => Math.min(imageTotalPages, p + 1))
                    }
                  >
                    Next →
                  </button>
                </div>
              ) : null}

              {!sortedImages.length ? (
                <p className="admin-muted">No images yet.</p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
