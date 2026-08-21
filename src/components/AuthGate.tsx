'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import LockScreen from './LockScreen'

type Props = {
  children: React.ReactNode
}

/** Password gate using sessionStorage — clears when the browser tab/window closes. */
export default function AuthGate({ children }: Props) {
  const [ready, setReady] = useState(false)
  const [unlocked, setUnlocked] = useState(false)

  useEffect(() => {
    setUnlocked(sessionStorage.getItem('sk-unlocked') === '1')
    setReady(true)
  }, [])

  if (!ready) {
    return <div className="boot-screen">Sealing desk…</div>
  }

  return (
    <AnimatePresence mode="wait">
      {!unlocked ? (
        <LockScreen
          key="lock"
          onUnlocked={() => {
            sessionStorage.setItem('sk-unlocked', '1')
            setUnlocked(true)
          }}
        />
      ) : (
        <motion.div
          key="site"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
