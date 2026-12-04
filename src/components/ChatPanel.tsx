import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Send, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { QueryResultView } from './QueryResultView'

const LIVE_SUGGESTED_PROMPTS = [
  'Show all accounts from Zoho CRM',
  'List all the employees',
  'Show deals by stage',
  'Count records by status',
  'Delete all customers',
]

const SANDBOX_SUGGESTED_PROMPTS = [
  'Total revenue this month',
  'Top 5 customers by purchase value',
  'Customers from Ahmedabad',
  'Compare this month revenue with last month',
  'Deals needing attention',
  'Delete all customers',
]

export function ChatPanel() {
  const {
    threads,
    activeThreadId,
    isAskingAi,
    sendQuestion,
    company,
    backendHealth,
    backendDataSources,
    activeDataSourceId,
    setActiveDataSourceId,
  } = useApp()

  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0]

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeThread?.messages.length, isAskingAi])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isAskingAi) return
    const q = input
    setInput('')
    await sendQuestion(q, activeThread.id)
  }

  return (
    <div className="card chat-box">
      <div className="card-head" style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 14 }}>
          <Sparkles size={15} color="var(--accent)" />
          {activeThread.title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {!company.demoMode && backendDataSources.length > 0 && (
            <select
              className="select"
              style={{ fontSize: 12, padding: '4px 8px' }}
              value={activeDataSourceId ?? ''}
              onChange={(e) => setActiveDataSourceId(e.target.value ? Number(e.target.value) : null)}
              aria-label="Active Backend Data Source"
            >
              {backendDataSources.map((ds) => (
                <option key={ds.id} value={ds.id}>
                  #{ds.id} {ds.name} ({ds.database_type})
                </option>
              ))}
            </select>
          )}
          <span className="chip">
            {backendHealth?.ollama?.configured_model || company.ollamaModel} ·{' '}
            {company.demoMode ? 'Sandbox' : 'Live'}
          </span>
        </div>
      </div>

      <div className="chat-messages" aria-live="polite">
        <AnimatePresence initial={false}>
          {activeThread.messages.map((msg) => (
            <motion.div
              key={msg.id}
              className={`msg-bubble ${msg.role}`}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            >
              <div>{msg.content}</div>
              {msg.queryResult && <QueryResultView result={msg.queryResult} />}
            </motion.div>
          ))}
        </AnimatePresence>
        {isAskingAi && (
          <motion.div
            className="msg-bubble assistant"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <div className="typing-dots">
              <span />
              <span />
              <span />
            </div>
            <span>Querying…</span>
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="prompt-chips">
        {(company.demoMode ? SANDBOX_SUGGESTED_PROMPTS : LIVE_SUGGESTED_PROMPTS).map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="prompt-chip"
            disabled={isAskingAi}
            onClick={() => sendQuestion(prompt, activeThread.id)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <input
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your CRM…"
          aria-label="Ask the CRM AI assistant"
          disabled={isAskingAi}
        />
        <button type="submit" className="btn btn-primary" disabled={isAskingAi || !input.trim()}>
          <Send size={14} />
          Send
        </button>
      </form>
    </div>
  )
}
