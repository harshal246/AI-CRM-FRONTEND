import React, { useState } from 'react'
import { Menu, Search, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const {
    activeNav,
    setActiveNav,
    connection,
    theme,
    toggleTheme,
    can,
    sendQuestion,
  } = useApp()

  const [quickQuery, setQuickQuery] = useState('')

  const handleQuickAsk = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickQuery.trim() || !can('use_ai_chat')) return
    const q = quickQuery
    setQuickQuery('')
    setActiveNav('assistant')
    await sendQuestion(q)
  }

  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onMenu}
          aria-label="Open menu"
        >
          <Menu size={16} />
        </button>

        <form onSubmit={handleQuickAsk} className="topbar-search">
          <Search
            size={15}
            style={{ position: 'absolute', left: 6, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
          />
          <input
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Search customer or ask AI…"
            aria-label="Search or ask AI"
          />
        </form>
      </div>

      <div className="topbar-right">
        <span className={`chip ${connection.connected ? 'ok' : 'err'}`}>
          <span className={connection.connected ? 'pulse-dot' : ''} />
          {!connection.connected && '● '}
          {connection.mode === 'database' ? connection.databaseName : connection.apiProvider}
        </span>

        <button
          type="button"
          className="icon-btn"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? '☀' : '◐'}
        </button>

        {activeNav !== 'assistant' && can('use_ai_chat') && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setActiveNav('assistant')}
          >
            <Sparkles size={14} />
            Ask AI
          </button>
        )}
      </div>
    </header>
  )
}
