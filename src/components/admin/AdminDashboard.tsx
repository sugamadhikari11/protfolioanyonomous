'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { SiteContent, SocialLink } from '@/lib/content'
import AdminGalleryManager from './AdminGalleryManager'
import AdminSiteControls from './AdminSiteControls'

type TabId =
  | 'visibility'
  | 'landing'
  | 'about'
  | 'edge'
  | 'path'
  | 'gallery'
  | 'contact'
  | 'footer'

const TAB_LABELS: Record<TabId, string> = {
  visibility: 'Visibility & site',
  landing: 'Landing',
  about: 'About',
  edge: 'Edge',
  path: 'Path',
  gallery: 'Gallery',
  contact: 'Contact',
  footer: 'Footer',
}

export default function AdminDashboard() {
  const [content, setContent] = useState<SiteContent | null>(null)
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<TabId>('landing')
  const [galleryOpen, setGalleryOpen] = useState(true)
  const [gallerySlug, setGallerySlug] = useState<string | null>(null)
  const [navOpen, setNavOpen] = useState(false)

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/content')
    if (!res.ok) {
      window.location.href = '/?admin=1'
      return
    }
    setContent(await res.json())
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const save = async () => {
    if (!content) return
    setSaving(true)
    setStatus('')
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(content),
      })
      setStatus(res.ok ? 'Saved.' : 'Save failed.')
    } catch {
      setStatus('Save failed.')
    } finally {
      setSaving(false)
    }
  }

  const logout = async () => {
    sessionStorage.removeItem('sk-unlocked')
    await fetch('/api/admin/logout', { method: 'POST' })
    window.location.href = '/'
  }

  const goTab = (id: TabId) => {
    setTab(id)
    if (id !== 'gallery') setGallerySlug(null)
    setNavOpen(false)
  }

  const toggleGalleryMenu = () => {
    setGalleryOpen((open) => {
      const next = !open
      if (next) {
        setTab('gallery')
        setGallerySlug(null)
      }
      return next
    })
  }

  const goGallery = (slug: string | null) => {
    setTab('gallery')
    setGallerySlug(slug)
    setGalleryOpen(true)
    setNavOpen(false)
  }

  const title = useMemo(() => {
    if (tab === 'gallery' && gallerySlug && content) {
      const cat = content.gallery.categories.find((c) => c.slug === gallerySlug)
      return cat ? `Gallery · ${cat.title}` : 'Gallery'
    }
    return TAB_LABELS[tab]
  }, [tab, gallerySlug, content])

  if (!content) {
    return <div className="admin-boot">Loading desk…</div>
  }

  const setSocial = (i: number, patch: Partial<SocialLink>) => {
    const socials = content.contact.socials.map((s, idx) =>
      idx === i ? { ...s, ...patch } : s,
    )
    setContent({
      ...content,
      contact: { ...content.contact, socials },
    })
  }

  return (
    <div className={`admin-app${navOpen ? ' nav-open' : ''}`}>
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <p className="admin-kicker">Restricted</p>
          <h1>Desk admin</h1>
        </div>

        <nav className="admin-side-nav" aria-label="Admin sections">
          <button
            type="button"
            className={
              tab === 'visibility' ? 'admin-nav-item is-active' : 'admin-nav-item'
            }
            onClick={() => goTab('visibility')}
          >
            {TAB_LABELS.visibility}
          </button>
          {(
            [
              'landing',
              'about',
              'edge',
              'path',
            ] as const
          ).map((id) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'admin-nav-item is-active' : 'admin-nav-item'}
              onClick={() => goTab(id)}
            >
              {TAB_LABELS[id]}
            </button>
          ))}

          <div className="admin-nav-group">
            <button
              type="button"
              className={
                tab === 'gallery'
                  ? 'admin-nav-item admin-nav-parent is-active'
                  : 'admin-nav-item admin-nav-parent'
              }
              onClick={toggleGalleryMenu}
              aria-expanded={galleryOpen}
            >
              <span>Gallery</span>
              <span className="admin-nav-caret" aria-hidden>
                {galleryOpen ? '▾' : '▸'}
              </span>
            </button>
            <div
              className={
                galleryOpen
                  ? 'admin-nav-dropdown is-open'
                  : 'admin-nav-dropdown'
              }
              hidden={!galleryOpen}
            >
              {content.gallery.categories.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  className={
                    tab === 'gallery' && gallerySlug === c.slug
                      ? 'admin-nav-sub is-active'
                      : 'admin-nav-sub'
                  }
                  onClick={() => goGallery(c.slug)}
                >
                  {c.id} · {c.title}
                </button>
              ))}
            </div>
          </div>

          {(
            [
              'contact',
              'footer',
            ] as const
          ).map((id) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'admin-nav-item is-active' : 'admin-nav-item'}
              onClick={() => goTab(id)}
            >
              {TAB_LABELS[id]}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-foot">
          <a className="admin-link" href="/" target="_blank" rel="noreferrer">
            View site
          </a>
          <a
            className="admin-link"
            href="/gallery"
            target="_blank"
            rel="noreferrer"
          >
            Gallery page
          </a>
          <button
            type="button"
            className="admin-power ghost"
            onClick={() => void logout()}
            aria-label="Lock admin"
            title="Lock admin"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M12 3v9" />
              <path d="M7.5 6.2a7 7 0 1 0 9 0" />
            </svg>
            Lock
          </button>
        </div>
      </aside>

      {navOpen ? (
        <button
          type="button"
          className="admin-nav-backdrop"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <div className="admin-main">
        <header className="admin-main-top">
          <div className="admin-main-title">
            <button
              type="button"
              className="admin-menu-btn ghost"
              onClick={() => setNavOpen((v) => !v)}
              aria-label="Toggle sidebar"
            >
              Menu
            </button>
            <div>
              <p className="admin-kicker">Editing</p>
              <h2>{title}</h2>
            </div>
          </div>
          <div className="admin-actions">
            {status ? <span className="admin-status-inline">{status}</span> : null}
            <button type="button" onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save all'}
            </button>
          </div>
        </header>

        <div className="admin-pane">
          {tab === 'visibility' ? (
            <AdminSiteControls content={content} setContent={setContent} />
          ) : null}

          {tab === 'landing' ? (
            <section className="admin-panel">
              <h2>Landing</h2>
              <div className="admin-grid">
                {(
                  [
                    ['kicker', 'Kicker'],
                    ['nameLine1', 'Name line 1'],
                    ['nameLine2', 'Name line 2'],
                    ['role', 'Role'],
                    ['subtitle', 'Subtitle'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      value={content.landing[key]}
                      onChange={(e) =>
                        setContent({
                          ...content,
                          landing: {
                            ...content.landing,
                            [key]: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            </section>
          ) : null}

          {tab === 'about' ? (
            <section className="admin-panel">
              <h2>About</h2>
              <label>
                Heading
                <input
                  value={content.about.heading}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      about: { ...content.about, heading: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Body
                <textarea
                  rows={6}
                  value={content.about.body}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      about: { ...content.about, body: e.target.value },
                    })
                  }
                />
              </label>
            </section>
          ) : null}

          {tab === 'edge' ? (
            <section className="admin-panel">
              <h2>Edge</h2>
              <div className="admin-grid">
                <label>
                  Title left
                  <input
                    value={content.edge.titleLeft}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        edge: { ...content.edge, titleLeft: e.target.value },
                      })
                    }
                  />
                </label>
                <label>
                  Title accent
                  <input
                    value={content.edge.titleAccent}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        edge: { ...content.edge, titleAccent: e.target.value },
                      })
                    }
                  />
                </label>
              </div>
              {content.edge.cards.map((card, i) => (
                <div className="admin-card" key={i}>
                  <label>
                    Card {i + 1} title
                    <input
                      value={card.title}
                      onChange={(e) => {
                        const cards = [...content.edge.cards]
                        cards[i] = { ...cards[i], title: e.target.value }
                        setContent({
                          ...content,
                          edge: { ...content.edge, cards },
                        })
                      }}
                    />
                  </label>
                  <label>
                    Body
                    <textarea
                      rows={2}
                      value={card.body}
                      onChange={(e) => {
                        const cards = [...content.edge.cards]
                        cards[i] = { ...cards[i], body: e.target.value }
                        setContent({
                          ...content,
                          edge: { ...content.edge, cards },
                        })
                      }}
                    />
                  </label>
                </div>
              ))}
            </section>
          ) : null}

          {tab === 'path' ? (
            <section className="admin-panel">
              <h2>Path & discipline</h2>
              <div className="admin-grid">
                <label>
                  Title
                  <input
                    value={content.career.title}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        career: { ...content.career, title: e.target.value },
                      })
                    }
                  />
                </label>
                <label>
                  Accent
                  <input
                    value={content.career.titleAccent}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        career: {
                          ...content.career,
                          titleAccent: e.target.value,
                        },
                      })
                    }
                  />
                </label>
              </div>
              <label>
                Years (comma separated)
                <input
                  value={content.career.years.join(', ')}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      career: {
                        ...content.career,
                        years: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                />
              </label>
              <h3 className="admin-subhead">Left column</h3>
              {content.career.left.map((item, i) => (
                <div className="admin-grid" key={i}>
                  <label>
                    Title
                    <input
                      value={item.title}
                      onChange={(e) => {
                        const left = [...content.career.left]
                        left[i] = { ...left[i], title: e.target.value }
                        setContent({
                          ...content,
                          career: { ...content.career, left },
                        })
                      }}
                    />
                  </label>
                  <label>
                    Subtitle
                    <input
                      value={item.sub}
                      onChange={(e) => {
                        const left = [...content.career.left]
                        left[i] = { ...left[i], sub: e.target.value }
                        setContent({
                          ...content,
                          career: { ...content.career, left },
                        })
                      }}
                    />
                  </label>
                </div>
              ))}
              <button
                type="button"
                className="ghost"
                onClick={() =>
                  setContent({
                    ...content,
                    career: {
                      ...content.career,
                      left: [
                        ...content.career.left,
                        { title: 'New', sub: 'Role' },
                      ],
                    },
                  })
                }
              >
                + Add left item
              </button>
              <h3 className="admin-subhead">Right column</h3>
              {content.career.right.map((text, i) => (
                <label key={i}>
                  Right column {i + 1}
                  <textarea
                    rows={2}
                    value={text}
                    onChange={(e) => {
                      const right = [...content.career.right]
                      right[i] = e.target.value
                      setContent({
                        ...content,
                        career: { ...content.career, right },
                      })
                    }}
                  />
                </label>
              ))}
              <button
                type="button"
                className="ghost"
                onClick={() =>
                  setContent({
                    ...content,
                    career: {
                      ...content.career,
                      right: [...content.career.right, 'New path note'],
                    },
                  })
                }
              >
                + Add right item
              </button>
            </section>
          ) : null}

          {tab === 'gallery' ? (
            <AdminGalleryManager
              content={content}
              setContent={setContent}
              setStatus={setStatus}
              focusSlug={gallerySlug}
              hideFolderList
            />
          ) : null}

          {tab === 'contact' ? (
            <section className="admin-panel">
              <h2>Contact & socials</h2>
              <div className="admin-grid">
                <label>
                  Eyebrow
                  <input
                    value={content.contact.eyebrow}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        contact: {
                          ...content.contact,
                          eyebrow: e.target.value,
                        },
                      })
                    }
                  />
                </label>
                <label>
                  Heading
                  <input
                    value={content.contact.heading}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        contact: {
                          ...content.contact,
                          heading: e.target.value,
                        },
                      })
                    }
                  />
                </label>
              </div>
              <label>
                Lede
                <textarea
                  rows={3}
                  value={content.contact.lede}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      contact: { ...content.contact, lede: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Email
                <input
                  value={content.contact.email}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      contact: { ...content.contact, email: e.target.value },
                    })
                  }
                />
              </label>
              {content.contact.socials.map((s, i) => (
                <div className="admin-grid" key={i}>
                  <label>
                    Social label
                    <input
                      value={s.label}
                      onChange={(e) => setSocial(i, { label: e.target.value })}
                    />
                  </label>
                  <label>
                    Social URL
                    <input
                      value={s.href}
                      onChange={(e) => setSocial(i, { href: e.target.value })}
                    />
                  </label>
                  <button
                    type="button"
                    className="ghost danger"
                    onClick={() =>
                      setContent({
                        ...content,
                        contact: {
                          ...content.contact,
                          socials: content.contact.socials.filter(
                            (_, idx) => idx !== i,
                          ),
                        },
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="ghost"
                onClick={() =>
                  setContent({
                    ...content,
                    contact: {
                      ...content.contact,
                      socials: [
                        ...content.contact.socials,
                        { label: 'New link', href: 'https://' },
                      ],
                    },
                  })
                }
              >
                + Add social
              </button>
            </section>
          ) : null}

          {tab === 'footer' ? (
            <section className="admin-panel">
              <h2>Footer</h2>
              <div className="admin-grid">
                <label>
                  Name
                  <input
                    value={content.footer.name}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        footer: { ...content.footer, name: e.target.value },
                      })
                    }
                  />
                </label>
                <label>
                  Tagline
                  <input
                    value={content.footer.tag}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        footer: { ...content.footer, tag: e.target.value },
                      })
                    }
                  />
                </label>
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  )
}
