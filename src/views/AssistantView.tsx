import { MessageSquarePlus, Trash2 } from 'lucide-react'
import { ChatPanel } from '../components/ChatPanel'
import { useApp } from '../context/AppContext'

export function AssistantView() {
  const { threads, activeThreadId, setActiveThreadId, createNewThread, deleteThread } = useApp()

  return (
    <div className="ai-layout">
      <aside className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h2 className="card-title">History</h2>
          <button type="button" className="btn btn-primary btn-sm" onClick={createNewThread}>
            <MessageSquarePlus size={13} />
            New
          </button>
        </div>

        <div className="thread-list">
          {threads.map((t) => (
            <div
              key={t.id}
              className={`thread-item ${t.id === activeThreadId ? 'active' : ''}`}
              onClick={() => setActiveThreadId(t.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setActiveThreadId(t.id)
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
