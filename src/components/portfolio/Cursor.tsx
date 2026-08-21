'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

/**
 * Soft glowing ball cursor — adapted from red1-for-hek Cursor (MIT),
 * restyled to the site signal color.
 */
export default function Cursor() {
  const cursorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cursor = cursorRef.current
    if (!cursor) return

    const fine = window.matchMedia('(pointer: fine)').matches
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduce) {
      cursor.style.display = 'none'
      return
    }

    document.documentElement.classList.add('has-ball-cursor')

    let hover = false
    const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    const pos = { x: mouse.x, y: mouse.y }
    let frame = 0

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
    }
    document.addEventListener('mousemove', onMove)

    const loop = () => {
      frame = requestAnimationFrame(loop)
      if (hover) return
      const delay = 5.5
      pos.x += (mouse.x - pos.x) / delay
      pos.y += (mouse.y - pos.y) / delay
      gsap.set(cursor, { x: pos.x, y: pos.y })
    }
    loop()

    const enter = (e: Event) => {
      const el = e.currentTarget as HTMLElement
      const mode = el.dataset.cursor
      if (mode === 'disable') {
        cursor.classList.add('cursor-hide')
        return
      }
      cursor.classList.add('cursor-grow')
      if (mode === 'link') cursor.classList.add('cursor-link')
    }
    const leave = () => {
      cursor.classList.remove('cursor-hide', 'cursor-grow', 'cursor-link')
      hover = false
    }

    const nodes = document.querySelectorAll(
      'a, button, [data-cursor], .what-card, .career-info-box, .gallery-box, .gallery-card-face',
    )
    nodes.forEach((n) => {
      n.addEventListener('mouseenter', enter)
      n.addEventListener('mouseleave', leave)
    })

    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('mousemove', onMove)
      document.documentElement.classList.remove('has-ball-cursor')
      nodes.forEach((n) => {
        n.removeEventListener('mouseenter', enter)
        n.removeEventListener('mouseleave', leave)
      })
    }
  }, [])

  return <div className="cursor-ball" ref={cursorRef} aria-hidden />
}
