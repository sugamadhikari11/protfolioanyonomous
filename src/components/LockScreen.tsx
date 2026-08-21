'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import gsap from 'gsap'
import type { SiteContent } from '@/lib/content'
import { DEFAULT_CONTENT } from '@/lib/content-defaults'

type Props = {
  onUnlocked: () => void
}

export default function LockScreen({ onUnlocked }: Props) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [breaking, setBreaking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [lock, setLock] = useState(DEFAULT_CONTENT.lock)
  const lockRef = useRef<HTMLDivElement>(null)
  const shardsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/content')
      .then((r) => r.json())
      .then((data: SiteContent) => {
        if (data?.lock) setLock(data.lock)
      })
      .catch(() => undefined)
  }, [])

  const shatter = () =>
    new Promise<void>((resolve) => {
      setBreaking(true)
      const shards = shardsRef.current?.querySelectorAll('.shard')
      const lockEl = lockRef.current
      if (!shards || !lockEl) {
        resolve()
        return
      }

      const tl = gsap.timeline({
        onComplete: () => resolve(),
      })

      tl.to(lockEl, {
        scale: 1.08,
        duration: 0.18,
        ease: 'power2.out',
      })
        .to(lockEl, {
          scale: 0.2,
          opacity: 0,
          rotate: 18,
          duration: 0.45,
          ease: 'power3.in',
        })
        .to(shards, { opacity: 1, duration: 0.01 }, '<')
        .to(
          shards,
          {
            x: (i) => (i % 2 === 0 ? -1 : 1) * (80 + Math.random() * 160),
            y: () => -40 - Math.random() * 180,
            rotation: () => (Math.random() - 0.5) * 540,
            scale: 0,
            opacity: 0,
            duration: 0.9,
            stagger: 0.02,
            ease: 'power3.out',
          },
          '<0.05',
        )
        .to(
          '.lock-veil',
          { opacity: 0, duration: 0.7, ease: 'power2.inOut' },
          '-=0.45',
        )
    })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')

    try {
      const res = await fetch('/api/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (!res.ok) {
        setError('Wrong cipher.')
        setBusy(false)
        gsap.fromTo(
          '.lock-body',
          { x: -8 },
          { x: 0, duration: 0.4, ease: 'elastic.out(1,0.4)' },
        )
        return
      }

      const data = (await res.json()) as { role?: 'public' | 'admin' }

      if (data.role === 'admin') {
        await shatter()
        window.location.href = '/admin'
        return
      }

      sessionStorage.setItem('sk-unlocked', '1')
      await shatter()
      onUnlocked()
    } catch {
      setError('Signal lost. Try again.')
      setBusy(false)
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        className="lock-veil"
        initial={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="lock-noise" />
        <div className="lock-grid" />

        <motion.div
          className="lock-panel"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="lock-kicker">{lock.kicker}</p>
          <h1 className="lock-title">{lock.title}</h1>
          <p className="lock-copy">{lock.copy}</p>

          <div className="lock-stage">
            <div className="lock-body" ref={lockRef} aria-hidden>
              <div className={`padlock ${breaking ? 'is-breaking' : ''}`}>
                <span className="shackle" />
                <span className="body">
                  <span className="keyhole" />
                </span>
              </div>
            </div>
            <div className="shards" ref={shardsRef} aria-hidden>
              {Array.from({ length: 12 }).map((_, i) => (
                <span key={i} className="shard" />
              ))}
            </div>
          </div>

          <form className="lock-form" onSubmit={submit}>
            <label className="sr-only" htmlFor="cipher">
              Password
            </label>
            <input
              id="cipher"
              type="password"
              autoComplete="current-password"
              placeholder={lock.placeholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
            />
            <button type="submit" disabled={busy || !password}>
              {busy ? 'Breaking…' : lock.unlockLabel}
            </button>
          </form>
          {error ? <p className="lock-error">{error}</p> : null}
          <p className="lock-hint">{lock.hint}</p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
