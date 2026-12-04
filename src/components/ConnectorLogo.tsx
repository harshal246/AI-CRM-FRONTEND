import { motion } from 'motion/react'
import type { CrmIntegrationProvider } from '../types/crm'

interface ConnectorLogoProps {
  provider: CrmIntegrationProvider
  size?: number
}

const PROVIDER_STYLE: Record<
  CrmIntegrationProvider,
  { bg: string; border: string; glow: string }
> = {
  zoho_mcp: {
    bg: 'linear-gradient(135deg, rgba(139,92,246,0.18), rgba(228,37,39,0.12))',
    border: 'rgba(139, 92, 246, 0.3)',
    glow: '0 6px 16px rgba(139, 92, 246, 0.2)',
  },
  zoho_people: {
    bg: 'linear-gradient(135deg, rgba(228,37,39,0.14), rgba(249,178,29,0.12))',
    border: 'rgba(228, 37, 39, 0.25)',
    glow: '0 6px 16px rgba(228, 37, 39, 0.16)',
  },
  zoho_crm: {
    bg: 'linear-gradient(135deg, rgba(34,109,180,0.14), rgba(8,153,73,0.12))',
    border: 'rgba(34, 109, 180, 0.25)',
    glow: '0 6px 16px rgba(34, 109, 180, 0.16)',
  },
  salesforce: {
    bg: 'linear-gradient(135deg, rgba(0,161,224,0.18), rgba(0,112,210,0.1))',
    border: 'rgba(0, 161, 224, 0.28)',
    glow: '0 6px 16px rgba(0, 161, 224, 0.18)',
  },
  hubspot: {
    bg: 'linear-gradient(135deg, rgba(255,122,89,0.18), rgba(255,92,53,0.1))',
    border: 'rgba(255, 122, 89, 0.28)',
    glow: '0 6px 16px rgba(255, 122, 89, 0.18)',
  },
  pipedrive: {
    bg: 'linear-gradient(135deg, rgba(22,163,74,0.16), rgba(34,197,94,0.1))',
    border: 'rgba(22, 163, 74, 0.28)',
    glow: '0 6px 16px rgba(22, 163, 74, 0.18)',
  },
  dynamics365: {
    bg: 'linear-gradient(135deg, rgba(0,120,212,0.18), rgba(40,168,234,0.12))',
    border: 'rgba(0, 120, 212, 0.28)',
    glow: '0 6px 16px rgba(0, 120, 212, 0.18)',
  },
  freshsales: {
    bg: 'linear-gradient(135deg, rgba(20,184,166,0.18), rgba(13,148,136,0.1))',
    border: 'rgba(20, 184, 166, 0.28)',
    glow: '0 6px 16px rgba(20, 184, 166, 0.18)',
  },
  database: {
    bg: 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(79,70,229,0.1))',
    border: 'rgba(99, 102, 241, 0.28)',
    glow: '0 6px 16px rgba(99, 102, 241, 0.18)',
  },
}

export function ConnectorLogo({ provider, size = 48 }: ConnectorLogoProps) {
  const iconSize = Math.round(size * 0.6)
  const palette = PROVIDER_STYLE[provider]

  return (
    <motion.div
      aria-hidden="true"
      whileHover={{ scale: 1.09, rotate: -4 }}
      transition={{ type: 'spring', stiffness: 380, damping: 18 }}
      style={{
        width: size,
        height: size,
        borderRadius: 14,
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        boxShadow: palette.glow,
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      {provider === 'zoho_mcp' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <rect x="2.5" y="3.5" width="8" height="6" rx="1.6" fill="#E42527" />
          <rect x="13.5" y="3.5" width="8" height="6" rx="1.6" fill="#089949" />
          <rect x="2.5" y="14.5" width="8" height="6" rx="1.6" fill="#226DB4" />
          <rect x="13.5" y="14.5" width="8" height="6" rx="1.6" fill="#8B5CF6" />
          <path d="M10.5 6.5h3M10.5 17.5h3M6.5 9.5v5M17.5 9.5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        </svg>
      )}

      {provider === 'zoho_people' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <rect x="2" y="4" width="9" height="7" rx="1.8" fill="#E42527" />
          <rect x="13" y="4" width="9" height="7" rx="1.8" fill="#089949" />
          <rect x="2" y="13" width="9" height="7" rx="1.8" fill="#226DB4" />
          <rect x="13" y="13" width="9" height="7" rx="1.8" fill="#F9B21D" />
        </svg>
      )}

      {provider === 'zoho_crm' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <rect x="2.5" y="6" width="6.5" height="6.5" rx="1.4" transform="rotate(-8 2.5 6)" fill="#E42527" />
          <rect x="8.8" y="4.5" width="6.5" height="6.5" rx="1.4" transform="rotate(6 8.8 4.5)" fill="#089949" />
          <rect x="15" y="6" width="6.5" height="6.5" rx="1.4" transform="rotate(-5 15 6)" fill="#226DB4" />
          <path d="M5 17.5h14" stroke="#F9B21D" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      )}

      {provider === 'salesforce' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <path
            d="M9.8 6.5a4.2 4.2 0 0 1 7.6 1.5 3.6 3.6 0 0 1 4.1 3.5A3.7 3.7 0 0 1 17.8 15.2H6.5a3.5 3.5 0 0 1-.4-6.98 4.1 4.1 0 0 1 3.7-1.72Z"
            fill="#00A1E0"
          />
          <circle cx="9.2" cy="11.6" r="1.1" fill="#fff" opacity="0.95" />
          <circle cx="13" cy="10.8" r="1.3" fill="#fff" opacity="0.95" />
          <circle cx="16.5" cy="12" r="1" fill="#fff" opacity="0.95" />
        </svg>
      )}

      {provider === 'hubspot' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="3.4" stroke="#FF7A59" strokeWidth="2.4" />
          <path d="M12 4.5v4.1M12 15.4v4.1M18.4 8.2l-3.4 2M9 13.8l-3.4 2M18.4 15.8L15 13.8" stroke="#FF7A59" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="3.8" r="1.8" fill="#FF7A59" />
          <circle cx="19" cy="7.8" r="1.6" fill="#FF7A59" />
          <circle cx="19" cy="16.2" r="1.6" fill="#FF7A59" />
          <circle cx="5" cy="16.2" r="1.6" fill="#FF7A59" />
          <circle cx="12" cy="20.2" r="1.6" fill="#FF7A59" />
        </svg>
      )}

      {provider === 'pipedrive' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9.5" fill="#16A34A" />
          <path
            d="M9.5 17V7.5h3.4a3.1 3.1 0 0 1 0 6.2H9.5"
            stroke="#fff"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {provider === 'dynamics365' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <path d="M5 4.5l10.5 4.2v4.6L5 9.1V4.5Z" fill="#0078D4" />
          <path d="M15.5 8.7L19 10.1v4.4l-9.5 5v-4.2l6-3.2V8.7Z" fill="#28A8EA" />
          <path d="M5 11.2l4.5 2v6.3L5 17.3v-6.1Z" fill="#005A9E" />
        </svg>
      )}

      {provider === 'freshsales' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3.5c4.7 0 8.5 3.8 8.5 8.5v5.5a3 3 0 0 1-3 3H12a8.5 8.5 0 0 1 0-17Z"
            fill="#14B8A6"
          />
          <path
            d="M9 12.5l2.1 2.1L15.5 10"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {provider === 'database' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
          <ellipse cx="12" cy="6.2" rx="7" ry="2.7" stroke="#6366F1" strokeWidth="2" fill="rgba(99,102,241,0.18)" />
          <path d="M5 6.2v5.4c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V6.2" stroke="#6366F1" strokeWidth="2" />
          <path d="M5 11.6V17c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7v-5.4" stroke="#6366F1" strokeWidth="2" />
        </svg>
      )}
    </motion.div>
  )
}
