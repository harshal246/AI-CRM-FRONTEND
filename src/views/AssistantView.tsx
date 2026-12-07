import { useState } from 'react'
import { MessageSquarePlus, Trash2 } from 'lucide-react'
import { ChatPanel } from '../components/ChatPanel'
import { useApp } from '../context/AppContext'

const HISTORY_BATCH_SIZE = 15

export function AssistantView() {
  const {
    threads,
    activeThreadId,
    setActiveThreadId,
    createNewThread,
    deleteThread,
    loadBackendConversationMessages,
  } = useApp()

  const [visibleCount, setVisibleCount] = useState(HISTORY_BATCH_SIZE)
  const visibleThreads = threads.slice(0, visibleCount)

  const handleHistoryScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    if (visibleCount < threads.length && el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
      setVisibleCount((c) => Math.min(threads.length, c + HISTORY_BATCH_SIZE))
    }
  }

  const handleSelectThread = (threadId: string, hasMessages: boolean) => {
    if (threadId.startsWith('backend-conv-') && !hasMessages) {
      const convId = Number(threadId.replace('backend-conv-', ''))
      if (Number.isFinite(convId)) {
        void loadBackendConversationMessages(convId)
        return
      }
    }
    setActiveThreadId(threadId)
  }

  return (
    <div className="ai-layout">
      <aside className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h2 className="card-title">History ({threads.length})</h2>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={createNewThread}
          >
            <MessageSquarePlus size={13} />
            New
          </button>
        </div>

        <div className="thread-list" style={{ flex: 1 }} onScroll={handleHistoryScroll}>
          {visibleThreads.map((t) => (
            <div
              key={t.id}
              className={`thread-item ${t.id === activeThreadId ? 'active' : ''}`}
              onClick={() => handleSelectThread(t.id, t.messages.length > 0)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleSelectThread(t.id, t.messages.length > 0)
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 12.5,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {t.title}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{t.updatedAt}</div>
              </div>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 26, height: 26, flexShrink: 0 }}
                title="Delete thread"
                onClick={(e) => {
                  e.stopPropagation()
                  deleteThread(t.id)
                }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </aside>

      <ChatPanel />
    </div>
  )
}
