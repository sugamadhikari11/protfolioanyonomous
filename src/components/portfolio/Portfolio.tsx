'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import EdgeTape from './EdgeTape'
import Cursor from './Cursor'
import Gallery from './Gallery'
import PowerLockButton from '@/components/PowerLockButton'
import type { SiteContent } from '@/lib/content'

const CharacterScene = dynamic(() => import('../character/CharacterScene'), {
  ssr: false,
})

gsap.registerPlugin(ScrollTrigger)

export default function Portfolio() {
  const [rootEl, setRootEl] = useState<HTMLDivElement | null>(null)
  const [content, setContent] = useState<SiteContent | null>(null)

  useEffect(() => {
    fetch('/api/content')
      .then((r) => r.json())
      .then((data: SiteContent) => setContent(data))
      .catch(() => setContent(null))
  }, [])

  useEffect(() => {
    if (!rootEl || !content) return

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    let lenis: Lenis | null = null
    let ticker: ((t: number) => void) | null = null

    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      })
      lenis.on('scroll', ScrollTrigger.update)
      ticker = (time: number) => lenis?.raf(time * 1000)
      gsap.ticker.add(ticker)
      gsap.ticker.lagSmoothing(0)
    }

    const ctx = gsap.context(() => {
      if (prefersReduced) return
      gsap.from('.landing-intro, .landing-info', {
        y: 24,
        opacity: 0,
        duration: 1,
        stagger: 0.15,
        ease: 'power3.out',
        delay: 0.2,
      })
    }, rootEl)

    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href^="#"]')
      if (!a || !lenis) return
      const href = a.getAttribute('href')
      if (!href) return
      const targetSel = href === '#edge' ? '.edge-stage' : href
      const el = document.querySelector(targetSel)
      if (!el) return
      e.preventDefault()
      lenis.scrollTo(el as HTMLElement, {
        offset: href === '#edge' ? 0 : href === '#career' ? -48 : -16,
      })
    }
    document.addEventListener('click', onClick)

    return () => {
      document.removeEventListener('click', onClick)
      ctx.revert()
      if (ticker) gsap.ticker.remove(ticker)
      lenis?.destroy()
    }
  }, [rootEl, content])

  if (!content) {
    return <div className="boot-screen">Opening desk…</div>
  }

  const {
    landing,
    about,
    edge,
    career,
    contact,
    footer,
    visibility: v,
    nav,
  } = content

  const navLinks = [
    v.showAbout && { href: '#about', label: nav.about },
    v.showEdge && { href: '#edge', label: nav.edge },
    v.showCareer && { href: '#career', label: nav.career },
    v.showGallery && { href: '#gallery', label: nav.gallery },
    v.showContact && { href: '#contact', label: nav.contact },
  ].filter(Boolean) as { href: string; label: string }[]

  return (
    <div className="site" ref={setRootEl} id="landingDiv">
      <Cursor />
      <div className="grain" aria-hidden />
      <div className="glow" aria-hidden />

      {v.showNav ? (
        <header className="nav">
          <a className="nav-brand" href="#top">
            {nav.brand}
          </a>
          <nav className="nav-links" aria-label="Primary">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
          <PowerLockButton className="nav-power" />
        </header>
      ) : (
        <div className="nav nav-minimal">
          <PowerLockButton className="nav-power" />
        </div>
      )}

      {v.showCharacter ? <CharacterScene /> : null}

      <main>
        {v.showLanding ? (
          <section className="landing-section" id="top">
            <div className="landing-container">
              <div className="landing-intro">
                <h2>{landing.kicker}</h2>
                <h1>
                  {landing.nameLine1}
                  <br />
                  <span>{landing.nameLine2}</span>
                </h1>
              </div>
              <div className="landing-info">
                <h2 className="landing-info-h2">
                  <div className="landing-h2-1">{landing.role}</div>
                </h2>
                <h2>
                  <div className="landing-h2-info">{landing.subtitle}</div>
                </h2>
              </div>
            </div>
          </section>
        ) : null}

        {v.showAbout ? (
          <section className="about-section" id="about">
            <div className="about-me">
              <h3>{about.heading}</h3>
              <p>{about.body}</p>
            </div>
          </section>
        ) : null}

        {v.showEdge ? (
          <section className="whatIDO" id="edge">
            <div className="edge-stage">
              <div className="what-box edge-title-wrap">
                <h2 className="title">
                  {edge.titleLeft}
                  <div>
                    &nbsp;<span className="do-h2">{edge.titleAccent}</span>
                  </div>
                </h2>
              </div>

              <EdgeTape />

              <div className="what-box edge-cards-wrap">
                <div className="what-box-in">
                  {edge.cards.map((card) => (
                    <article className="what-card" key={card.title}>
                      <h3>{card.title}</h3>
                      <p>{card.body}</p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
            <div className="edge-runway" aria-hidden />
          </section>
        ) : null}

        {v.showCareer ? (
          <section className="career-section" id="career">
            <h2 className="career-title">
              {career.title} <span>{career.titleAccent}</span>
            </h2>
            <div className="career-layout">
              <div className="career-col left">
                {career.left.map((item) => (
                  <div className="career-info-box" key={item.title}>
                    <h3>{item.title}</h3>
                    <p className="sub">{item.sub}</p>
                  </div>
                ))}
              </div>
              <div className="career-mid">
                <div className="career-timeline">
                  <span className="career-dot" />
                </div>
                <div className="career-years">
                  {career.years.map((y) => (
                    <span key={y}>{y}</span>
                  ))}
                </div>
              </div>
              <div className="career-col right">
                {career.right.map((text) => (
                  <div className="career-info-box" key={text.slice(0, 24)}>
                    <p>{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {v.showGallery ? (
          <Gallery
            heading={content.gallery.heading}
            headingAccent={content.gallery.headingAccent}
            subheading={content.gallery.subheading}
            toolsLabel={content.gallery.toolsLabel}
            viewAllLabel={content.gallery.viewAllLabel}
            categories={content.gallery.categories}
          />
        ) : null}

        {v.showContact ? (
          <section className="section contact" id="contact">
            <div className="section-inner">
              <p className="eyebrow">{contact.eyebrow}</p>
              <h2>{contact.heading}</h2>
              <p className="lede">{contact.lede}</p>
              <div className="contact-row">
                <a className="contact-link" href={`mailto:${contact.email}`}>
                  {contact.email}
                </a>
                <div className="socials">
                  {contact.socials.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </main>

      {v.showFooter ? (
        <footer className="footer">
          <span>
            © {new Date().getFullYear()} {footer.name}
          </span>
          <span className="footer-tag">{footer.tag}</span>
        </footer>
      ) : null}
    </div>
  )
}
