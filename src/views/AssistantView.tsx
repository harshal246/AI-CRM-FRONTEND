import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, MessageSquarePlus, Trash2 } from 'lucide-react'
import { ChatPanel } from '../components/ChatPanel'
import { useApp } from '../context/AppContext'

const HISTORY_PAGE_SIZE = 10

export function AssistantView() {
  const {
    threads,
    activeThreadId,
    setActiveThreadId,
    createNewThread,
    deleteThread,
    loadBackendConversationMessages,
  } = useApp()

  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(threads.length / HISTORY_PAGE_SIZE))

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const paginatedThreads = threads.slice(
    (page - 1) * HISTORY_PAGE_SIZE,
    page * HISTORY_PAGE_SIZE
  )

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
      <aside className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h2 className="card-title">History ({threads.length})</h2>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              createNewThread()
              setPage(1)
            }}
          >
            <MessageSquarePlus size={13} />
            New
          </button>
        </div>

        <div className="thread-list" style={{ flex: 1 }}>
          {paginatedThreads.map((t) => (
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

        {totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              paddingTop: 10,
              marginTop: 8,
              borderTop: '1px solid var(--line)',
            }}
          >
            <button
              type="button"
              className="btn btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={12} />
              Prev
            </button>
            <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight size={12} />
            </button>
          </div>
        )}
      </aside>

      <ChatPanel />
    </div>
  )
}
