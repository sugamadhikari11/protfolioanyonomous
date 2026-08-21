'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { GalleryCategory } from '@/lib/content'

gsap.registerPlugin(ScrollTrigger)

const SUITS = ['◆', '▲', '●', '■', '◇', '○', '△', '▣']

type Props = {
  heading: string
  headingAccent: string
  subheading: string
  toolsLabel: string
  viewAllLabel: string
  categories: GalleryCategory[]
}

/**
 * Horizontal pin-scroll of gallery categories.
 * Each card opens /gallery/[slug]; View all → /gallery.
 */
export default function Gallery({
  heading,
  headingAccent,
  subheading,
  toolsLabel,
  viewAllLabel,
  categories,
}: Props) {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    if (window.innerWidth <= 768) return

    const flex = section.querySelector('.gallery-flex') as HTMLElement | null
    if (!flex) return

    let built = false

    const getDistance = () => {
      const boxes = flex.querySelectorAll('.gallery-box')
      if (!boxes.length) return 0
      const first = boxes[0] as HTMLElement
      const last = boxes[boxes.length - 1] as HTMLElement
      const contentWidth =
        last.offsetLeft + last.offsetWidth - first.offsetLeft
      const padLeft = parseFloat(getComputedStyle(flex).paddingLeft) || 0
      const padRight = parseFloat(getComputedStyle(flex).paddingRight) || 0
      const total = contentWidth + padLeft + padRight
      const view = section.clientWidth
      return Math.max(Math.ceil(total - view), 0)
    }

    const build = () => {
      ScrollTrigger.getById('gallery')?.kill()
      const distance = getDistance()
      if (distance < 8) return
      gsap.set(flex, { x: 0 })
      gsap.to(flex, {
        x: () => -getDistance(),
        ease: 'none',
        scrollTrigger: {
          id: 'gallery',
          trigger: section,
          start: 'top top',
          end: () => `+=${getDistance()}`,
          scrub: 1,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 1,
        },
      })
      built = true
      ScrollTrigger.refresh()
    }

    const ctx = gsap.context(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(build)
      })
    }, section)

    const onResize = () => {
      if (window.innerWidth <= 768) {
        ScrollTrigger.getById('gallery')?.kill()
        gsap.set(flex, { clearProps: 'transform' })
        return
      }
      build()
    }
    window.addEventListener('resize', onResize)
    const late = window.setTimeout(() => {
      if (!built || getDistance() > 0) build()
    }, 600)

    return () => {
      window.clearTimeout(late)
      window.removeEventListener('resize', onResize)
      ctx.revert()
      ScrollTrigger.getById('gallery')?.kill()
    }
  }, [categories])

  return (
    <section className="gallery-section" id="gallery" ref={sectionRef}>
      <div className="gallery-container">
        <h2 className="gallery-heading">
          {heading} <span>{headingAccent}</span>
        </h2>
        <p className="gallery-sub">{subheading}</p>
        <div className="gallery-track">
          <div className="gallery-flex">
            {categories.map((cat, index) => {
              const cover =
                cat.coverUrl ||
                cat.images[0]?.url ||
                ''
              return (
                <Link
                  href={`/gallery/${cat.slug}`}
                  className="gallery-box gallery-box-link"
                  key={cat.slug}
                >
                  <div className="gallery-info">
                    <div className="gallery-title">
                      <h3>{cat.id}</h3>
                      <div>
                        <h4>{cat.title}</h4>
                        <p>{cat.tag}</p>
                      </div>
                    </div>
                    <h4 className="gallery-tools-label">{toolsLabel}</h4>
                    <p className="gallery-tools">{cat.tools}</p>
                    <p className="gallery-blurb">{cat.blurb}</p>
                    <p className="gallery-count">
                      {cat.images.length}{' '}
                      {cat.images.length === 1 ? 'image' : 'images'}
                    </p>
                  </div>
                  <div
                    className={`gallery-card-face gallery-card-face--${cat.face}${
                      cover ? ' has-image' : ''
                    }`}
                    aria-hidden
                  >
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        className="gallery-card-photo"
                        src={cover}
                        alt=""
                      />
                    ) : null}
                    <div className="gallery-card-inner">
                      <span className="gallery-card-suit">
                        {SUITS[index % SUITS.length]}
                      </span>
                      <span className="gallery-card-rank">{cat.id}</span>
                      <span className="gallery-card-name">{cat.title}</span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
        <div className="gallery-footer-cta">
          <Link href="/gallery" className="gallery-view-all">
            {viewAllLabel}
          </Link>
        </div>
      </div>
    </section>
  )
}
