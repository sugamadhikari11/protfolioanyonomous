'use client'

/** Locks the public desk and clears admin cookie — used on landing + gallery. */
export default function PowerLockButton({ className = '' }: { className?: string }) {
  const lock = async () => {
    try {
      sessionStorage.removeItem('sk-unlocked')
      await fetch('/api/admin/logout', { method: 'POST' })
    } catch {
      /* still redirect */
    }
    window.location.href = '/'
  }

  return (
    <button
      type="button"
      className={`power-lock ${className}`.trim()}
      onClick={() => void lock()}
      aria-label="Lock desk and end session"
      title="Lock desk"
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
    </button>
  )
}
