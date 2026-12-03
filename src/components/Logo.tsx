import { motion } from 'motion/react'

interface LogoProps {
  size?: 'md' | 'lg'
  subtitle?: string
}

export function Logo({ size = 'md', subtitle }: LogoProps) {
  const box = size === 'lg' ? 48 : 40
  const titleSize = size === 'lg' ? 23 : 19

  return (
    <div className="brand-row" style={{ padding: size === 'lg' ? 0 : '2px 6px 18px', gap: 12 }}>
      <motion.div
        whileHover={{ scale: 1.05, rotate: -3 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        style={{
          width: box,
          height: box,
          borderRadius: size === 'lg' ? 14 : 12,
          background: 'var(--obsidian)',
          color: 'var(--obsidian-ink)',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <svg
          width={size === 'lg' ? 28 : 24}
          height={size === 'lg' ? 28 : 24}
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
        >
          {/* Interconnected CRM data ring */}
          <path
            d="M16 5.5C10.201 5.5 5.5 10.201 5.5 16C5.5 21.799 10.201 26.5 16 26.5C19.86 26.5 23.234 24.416 25.05 21.31"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M25.5 12.2C24.1 8.3 20.38 5.5 16 5.5"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeOpacity="0.4"
          />
          {/* Central AI spark */}
          <path
            d="M16 10.2L17.45 14.55L21.8 16L17.45 17.45L16 21.8L14.55 17.45L10.2 16L14.55 14.55L16 10.2Z"
            fill="currentColor"
          />
          {/* Live node dot */}
          <circle cx="25.5" cy="16" r="2.2" fill="#4ade80" />
        </svg>
      </motion.div>

      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontWeight: 800,
            fontSize: titleSize,
            letterSpacing: '-0.03em',
            lineHeight: 1.05,
          }}
        >
          AI CRM
        </div>
        {subtitle && (
          <div
            style={{
              fontSize: 11.5,
              color: 'var(--muted)',
              marginTop: 2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  )
}
