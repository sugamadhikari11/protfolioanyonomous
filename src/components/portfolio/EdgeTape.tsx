'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const TICKS = [
  { label: '+0.42R', tone: 'up' as const, x: '12%', y: '28%' },
  { label: '−0.18R', tone: 'down' as const, x: '38%', y: '52%' },
  { label: '+1.06R', tone: 'up' as const, x: '58%', y: '22%' },
  { label: '−0.31R', tone: 'down' as const, x: '74%', y: '60%' },
]

const CHECKS = [
  { cx: 80, cy: 118, tag: 'A' },
  { cx: 200, cy: 72, tag: 'B' },
  { cx: 320, cy: 96, tag: 'C' },
  { cx: 430, cy: 48, tag: 'D' },
]

/**
 * Quiet tape overlay for the Edge section — chart line, checkpoints, R-multiples.
 * Decorative only; sits behind copy, around the desk.
 */
export default function EdgeTape() {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return

    const ctx = gsap.context(() => {
      const line = root.querySelector('.edge-tape-line') as SVGPathElement | null
      if (line) {
        const len = line.getTotalLength()
        gsap.set(line, { strokeDasharray: len, strokeDashoffset: len })
        gsap.to(line, {
          strokeDashoffset: 0,
          duration: 2.4,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.edge-stage',
            start: 'top 70%',
            once: true,
          },
        })
      }

      gsap.from('.edge-tape-check', {
        scale: 0,
        opacity: 0,
        stagger: 0.12,
        duration: 0.45,
        ease: 'back.out(1.6)',
        scrollTrigger: {
          trigger: '.edge-stage',
          start: 'top 65%',
          once: true,
        },
      })

      gsap.from('.edge-tape-tick', {
        y: 10,
        opacity: 0,
        stagger: 0.1,
        duration: 0.5,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.edge-stage',
          start: 'top 60%',
          once: true,
        },
      })

      // Gentle live R flicker on two ticks
      root.querySelectorAll<HTMLElement>('.edge-tape-tick[data-live]').forEach((el, i) => {
        const up = i % 2 === 0
        const state = { v: up ? 0.42 : -0.18 }
        gsap.to(state, {
          v: up ? 0.58 : -0.31,
          duration: 2.2 + i * 0.3,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          onUpdate: () => {
            const sign = state.v >= 0 ? '+' : '−'
            el.textContent = `${sign}${Math.abs(state.v).toFixed(2)}R`
            el.dataset.tone = state.v >= 0 ? 'up' : 'down'
          },
        })
      })
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <div className="edge-tape" ref={rootRef} aria-hidden>
      <svg
        className="edge-tape-svg"
        viewBox="0 0 520 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* faint grid */}
        {[40, 80, 120, 160].map((y) => (
          <line
            key={y}
            x1="20"
            x2="500"
            y1={y}
            y2={y}
            className="edge-tape-grid"
          />
        ))}

        {/* secondary dashed path */}
        <path
          className="edge-tape-line-dim"
          d="M40 130 C 90 130, 110 90, 150 95 S 210 140, 250 110 S 310 50, 360 70 S 420 120, 480 55"
        />

        {/* primary price path */}
        <path
          className="edge-tape-line"
          d="M40 140 C 85 140, 105 100, 145 105 S 200 150, 245 115 S 305 40, 355 65 S 415 125, 480 42"
        />

        {CHECKS.map((c) => (
          <g key={c.tag} className="edge-tape-check" transform={`translate(${c.cx}, ${c.cy})`}>
            <circle r="5" className="edge-tape-check-dot" />
            <circle r="10" className="edge-tape-check-ring" />
            <text y="-14" textAnchor="middle" className="edge-tape-check-label">
              {c.tag}
            </text>
          </g>
        ))}
      </svg>

      {TICKS.map((t, i) => (
        <span
          key={t.label}
          className="edge-tape-tick"
          data-tone={t.tone}
          data-live={i < 2 ? '1' : undefined}
          style={{ left: t.x, top: t.y }}
        >
          {t.label}
        </span>
      ))}

      <div className="edge-tape-hud">
        <span className="edge-tape-hud-label">SESSION</span>
        <span className="edge-tape-hud-val" data-tone="up">
          +2.14R
        </span>
      </div>
    </div>
  )
}
