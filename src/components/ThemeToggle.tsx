import { motion } from 'motion/react'
import { Moon, Sun } from 'lucide-react'
import { useApp } from '../context/AppContext'

interface ThemeToggleProps {
  className?: string
  /** Optional compact size for tight navbars */
  size?: 'sm' | 'md'
}

/**
 * Animated sliding pill dark-mode toggle inspired by Conor Bailey's
 * animated Sun/Moon switch, enhanced with a circular View Transition
 * wave reveal originating from the toggle button.
 */
export function ThemeToggle({ className, size = 'md' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useApp()
  const isDark = theme === 'dark'

  const trackW = size === 'sm' ? 54 : 62
  const trackH = size === 'sm' ? 28 : 32
  const knobSize = size === 'sm' ? 22 : 26
  const pad = (trackH - knobSize) / 2
  const travelX = trackW - knobSize - pad * 2

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> }
    }

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (!doc.startViewTransition || reduceMotion) {
      toggleTheme()
      return
    }

    const rect = e.currentTarget.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const endRadius = Math.hypot(
      Math.max(cx, window.innerWidth - cx),
      Math.max(cy, window.innerHeight - cy)
    )

    const transition = doc.startViewTransition(() => {
      toggleTheme()
    })

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${cx}px ${cy}px)`,
              `circle(${endRadius}px at ${cx}px ${cy}px)`,
            ],
          },
          {
            duration: 520,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        )
      })
      .catch(() => {
        // Fallback already applied
      })
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className={className}
      style={{
        position: 'relative',
        width: trackW,
        height: trackH,
        borderRadius: 999,
        padding: pad,
        border: `1px solid ${isDark ? 'rgba(148,163,184,0.28)' : 'rgba(59,130,246,0.25)'}`,
        background: isDark
          ? 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)'
          : 'linear-gradient(135deg, #bae6fd 0%, #60a5fa 100%)',
        boxShadow: isDark
          ? 'inset 0 2px 6px rgba(0,0,0,0.55), 0 2px 10px rgba(99,102,241,0.22)'
          : 'inset 0 2px 6px rgba(14,116,144,0.18), 0 2px 10px rgba(56,189,248,0.22)',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        overflow: 'hidden',
        transition: 'background 0.45s ease, border-color 0.35s ease, box-shadow 0.45s ease',
      }}
    >
      {/* Twinkling stars (visible in dark mode) */}
      <motion.span
        aria-hidden="true"
        animate={{ opacity: isDark ? 1 : 0, y: isDark ? 0 : -6 }}
        transition={{ duration: 0.35 }}
        style={{
          position: 'absolute',
          left: 9,
          top: 7,
          width: 3,
          height: 3,
          borderRadius: '50%',
          background: '#f8fafc',
          boxShadow: '7px 8px 0 -0.5px rgba(248,250,252,0.85), 11px -1px 0 -0.8px rgba(248,250,252,0.7)',
        }}
      />

      {/* Soft cloud puff (visible in light mode) */}
      <motion.span
        aria-hidden="true"
        animate={{ opacity: isDark ? 0 : 0.9, x: isDark ? 8 : 0 }}
        transition={{ duration: 0.35 }}
        style={{
          position: 'absolute',
          right: 7,
          bottom: 5,
          width: 12,
          height: 5,
          borderRadius: 999,
          background: 'rgba(255,255,255,0.85)',
          boxShadow: '-4px -2px 0 -1px rgba(255,255,255,0.75)',
        }}
      />

      {/* Sliding rotating Sun/Moon knob */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          x: isDark ? travelX : 0,
          rotate: isDark ? 360 : 0,
          backgroundColor: isDark ? '#e2e8f0' : '#fef08a',
        }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        style={{
          position: 'relative',
          zIndex: 1,
          width: knobSize,
          height: knobSize,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          color: isDark ? '#312e81' : '#d97706',
          boxShadow: isDark
            ? '0 0 10px rgba(199,210,254,0.65), inset -2px -2px 0 rgba(99,102,241,0.22)'
            : '0 0 12px rgba(250,204,21,0.75), 0 2px 4px rgba(0,0,0,0.12)',
        }}
      >
        <motion.span
          key={isDark ? 'moon' : 'sun'}
          initial={{ scale: 0.4, rotate: -90, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ duration: 0.25 }}
          style={{ display: 'grid', placeItems: 'center' }}
        >
          {isDark ? (
            <Moon size={size === 'sm' ? 13 : 15} strokeWidth={2.4} />
          ) : (
            <Sun size={size === 'sm' ? 13 : 15} strokeWidth={2.4} />
          )}
        </motion.span>
      </motion.span>
    </button>
  )
}
