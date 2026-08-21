'use client'

import type { SiteContent } from '@/lib/content'

type Props = {
  content: SiteContent
  setContent: (c: SiteContent) => void
}

const VISIBILITY_FIELDS: Array<{
  key: keyof SiteContent['visibility']
  label: string
  hint: string
}> = [
  { key: 'showNav', label: 'Navigation bar', hint: 'Top links' },
  { key: 'showCharacter', label: '3D character', hint: 'Landing model' },
  { key: 'showLanding', label: 'Landing', hint: 'Hero name block' },
  { key: 'showAbout', label: 'About', hint: 'About section' },
  { key: 'showEdge', label: 'Edge', hint: 'Edge cards' },
  { key: 'showCareer', label: 'Path', hint: 'Career path' },
  { key: 'showGallery', label: 'Gallery', hint: 'Folders + pages' },
  { key: 'showContact', label: 'Contact', hint: 'Email + socials' },
  { key: 'showFooter', label: 'Footer', hint: 'Bottom bar' },
]

export default function AdminSiteControls({ content, setContent }: Props) {
  const toggle = (key: keyof SiteContent['visibility']) => {
    setContent({
      ...content,
      visibility: {
        ...content.visibility,
        [key]: !content.visibility[key],
      },
    })
  }

  return (
    <>
      <section className="admin-panel">
        <h2>Show / hide sections</h2>
        <p className="admin-muted">
          Turn sections off to hide them on the public site. Defaults are all
          on.
        </p>
        <div className="admin-toggle-grid">
          {VISIBILITY_FIELDS.map((f) => (
            <label key={f.key} className="admin-toggle">
              <input
                type="checkbox"
                checked={content.visibility[f.key]}
                onChange={() => toggle(f.key)}
              />
              <span>
                <strong>{f.label}</strong>
                <em>{f.hint}</em>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <h2>Site meta</h2>
        <div className="admin-grid">
          <label>
            Browser title
            <input
              value={content.meta.title}
              onChange={(e) =>
                setContent({
                  ...content,
                  meta: { ...content.meta, title: e.target.value },
                })
              }
            />
          </label>
          <label>
            Meta description
            <input
              value={content.meta.description}
              onChange={(e) =>
                setContent({
                  ...content,
                  meta: { ...content.meta, description: e.target.value },
                })
              }
            />
          </label>
        </div>
      </section>

      <section className="admin-panel">
        <h2>Navigation labels</h2>
        <div className="admin-grid">
          {(
            [
              ['brand', 'Brand'],
              ['about', 'About link'],
              ['edge', 'Edge link'],
              ['career', 'Path link'],
              ['gallery', 'Gallery link'],
              ['contact', 'Contact link'],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                value={content.nav[key]}
                onChange={(e) =>
                  setContent({
                    ...content,
                    nav: { ...content.nav, [key]: e.target.value },
                  })
                }
              />
            </label>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <h2>Lock screen</h2>
        <div className="admin-grid">
          <label>
            Kicker
            <input
              value={content.lock.kicker}
              onChange={(e) =>
                setContent({
                  ...content,
                  lock: { ...content.lock, kicker: e.target.value },
                })
              }
            />
          </label>
          <label>
            Title
            <input
              value={content.lock.title}
              onChange={(e) =>
                setContent({
                  ...content,
                  lock: { ...content.lock, title: e.target.value },
                })
              }
            />
          </label>
          <label>
            Placeholder
            <input
              value={content.lock.placeholder}
              onChange={(e) =>
                setContent({
                  ...content,
                  lock: { ...content.lock, placeholder: e.target.value },
                })
              }
            />
          </label>
          <label>
            Unlock button
            <input
              value={content.lock.unlockLabel}
              onChange={(e) =>
                setContent({
                  ...content,
                  lock: { ...content.lock, unlockLabel: e.target.value },
                })
              }
            />
          </label>
        </div>
        <label>
          Copy
          <textarea
            rows={3}
            value={content.lock.copy}
            onChange={(e) =>
              setContent({
                ...content,
                lock: { ...content.lock, copy: e.target.value },
              })
            }
          />
        </label>
        <label>
          Hint
          <input
            value={content.lock.hint}
            onChange={(e) =>
              setContent({
                ...content,
                lock: { ...content.lock, hint: e.target.value },
              })
            }
          />
        </label>
      </section>

      <section className="admin-panel">
        <h2>Gallery page copy</h2>
        <div className="admin-grid">
          {(
            [
              ['subheading', 'Landing gallery subheading'],
              ['toolsLabel', 'Category tools label'],
              ['viewAllLabel', 'View all button'],
              ['indexEyebrow', 'Gallery index eyebrow'],
              ['indexLede', 'Gallery index lede'],
              ['backToDesk', 'Back to desk label'],
              ['backToFolders', 'Back to folders label'],
              ['emptyFolder', 'Empty folder message'],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                value={content.gallery[key]}
                onChange={(e) =>
                  setContent({
                    ...content,
                    gallery: { ...content.gallery, [key]: e.target.value },
                  })
                }
              />
            </label>
          ))}
        </div>
      </section>
    </>
  )
}
