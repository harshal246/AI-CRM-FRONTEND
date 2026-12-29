import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ChevronUp,
  Cpu,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  FileText,
  FolderUp,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  Table,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import type { UploadedChatFile } from '../types/crm'
import { MarkdownText } from './MarkdownText'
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

const SUPPORTED_UPLOAD_TYPES = [
  { id: 'pdf', label: 'PDF Document', ext: '.pdf', accept: '.pdf', Icon: FileText, color: '#e5484d' },
  { id: 'csv', label: 'CSV / TSV Data', ext: '.csv, .tsv', accept: '.csv,.tsv', Icon: FileSpreadsheet, color: '#14934a' },
  { id: 'xlsx', label: 'Excel Workbook', ext: '.xlsx', accept: '.xlsx', Icon: Table, color: '#1d6f42' },
  { id: 'json', label: 'JSON Data', ext: '.json', accept: '.json', Icon: FileJson, color: '#d97706' },
  { id: 'text', label: 'Text / Markdown', ext: '.txt, .md, .log', accept: '.txt,.md,.log', Icon: FileCode2, color: '#6366f1' },
] as const

function stripMarkdownTables(text: string): string {
  const lines = text.split(/\r?\n/)
  const kept: string[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const next = lines[i + 1] ?? ''
    const isTableHeader =
      line.includes('|') && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(next)
    if (isTableHeader) {
      i += 2
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        i++
      }
      continue
    }
    kept.push(line)
    i++
  }
  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

export function ChatPanel() {
  const {
    threads,
    activeThreadId,
    isAskingAi,
    sendQuestion,
    uploadChatFile,
    company,
    backendHealth,
    activeLlmConfig,
    backendDataSources,
    activeDataSourceId,
    setActiveDataSourceId,
    showToast,
  } = useApp()

  const [input, setInput] = useState('')
  const [attachedByThread, setAttachedByThread] = useState<Record<string, UploadedChatFile[]>>({})
  const [isUploading, setIsUploading] = useState(false)
  const [uploadingNames, setUploadingNames] = useState<string[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const [attachMenuOpen, setAttachMenuOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const attachMenuRef = useRef<HTMLDivElement | null>(null)

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0]
  const currentAttachments = attachedByThread[activeThread.id] ?? []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeThread?.messages.length, isAskingAi])

  useEffect(() => {
    if (!attachMenuOpen) return
    const onDown = (e: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setAttachMenuOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAttachMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [attachMenuOpen])

  const openPickerForAccept = (accept: string) => {
    setAttachMenuOpen(false)
    if (!fileInputRef.current) return
    fileInputRef.current.accept = accept
    fileInputRef.current.click()
  }

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const files = Array.from(fileList)
    setUploadingNames(files.map((f) => f.name))
    setIsUploading(true)
    showToast(`Uploading ${files.map((f) => f.name).join(', ')}…`, { loading: true })
    try {
      const uploaded: UploadedChatFile[] = []
      for (const file of files) {
        const res = await uploadChatFile(file)
        uploaded.push(res)
      }
      setAttachedByThread((prev) => ({
        ...prev,
        [activeThread.id]: [...(prev[activeThread.id] ?? []), ...uploaded],
      }))
      showToast(`Uploaded ${uploaded.map((f) => f.filename).join(', ')}`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'File upload failed')
    } finally {
      setIsUploading(false)
      setUploadingNames([])
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const removeAttachment = (fileId: number) => {
    setAttachedByThread((prev) => ({
      ...prev,
      [activeThread.id]: (prev[activeThread.id] ?? []).filter((f) => f.id !== fileId),
    }))
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (isAskingAi || isUploading) return
    const attachmentsToSend = currentAttachments
    const q = input.trim() || (attachmentsToSend.length > 0 ? 'Summarize and analyze the uploaded file(s).' : '')
    if (!q) return
    setInput('')
    if (attachmentsToSend.length > 0) {
      setAttachedByThread((prev) => ({ ...prev, [activeThread.id]: [] }))
    }
    await sendQuestion(q, activeThread.id, attachmentsToSend)
  }

  return (
    <div
      className="card chat-box"
      style={isDragOver ? { outline: '2px dashed var(--accent)', outlineOffset: -4 } : undefined}
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragOver(true)
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setIsDragOver(false)
        void handleFilesSelected(e.dataTransfer.files)
      }}
    >
      <div className="card-head" style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 14, minWidth: 0 }}>
          <Sparkles size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {activeThread.title}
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
              {msg.attachments && msg.attachments.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                  {msg.attachments.map((att) => (
                    <span
                      key={att.id}
                      className="chip"
                      style={{ fontSize: 11, background: 'rgba(127,127,127,0.16)' }}
                    >
                      {att.mode === 'tabular' ? <FileSpreadsheet size={11} /> : <FileText size={11} />}
                      {att.filename}
                      {att.mode === 'tabular' && att.row_count != null ? ` (${att.row_count} rows)` : ''}
                    </span>
                  ))}
                </div>
              )}
              {msg.role === 'assistant' ? (
                <MarkdownText
                  content={
                    msg.queryResult && msg.queryResult.rows.length > 0
                      ? stripMarkdownTables(msg.content)
                      : msg.content
                  }
                />
              ) : (
                <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
              )}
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

      <form className="chat-composer-box" onSubmit={handleSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".csv,.tsv,.xlsx,.pdf,.txt,.md,.log,.json"
          style={{ display: 'none' }}
          onChange={(e) => void handleFilesSelected(e.target.files)}
        />
        {isUploading && (
          <div className="upload-loader-box" role="status" aria-live="polite">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 500 }}>
              <Loader2 size={14} className="crm-spin" color="var(--accent)" />
              <span>
                Uploading &amp; indexing{' '}
                {uploadingNames.length > 0 ? uploadingNames.join(', ') : 'file'}…
              </span>
            </div>
            <div className="upload-loader-track">
              <div className="upload-loader-bar" />
            </div>
          </div>
        )}
        {currentAttachments.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            {currentAttachments.map((att) => (
              <span
                key={att.id}
                className="chip"
                style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                {att.mode === 'tabular' ? <FileSpreadsheet size={12} /> : <FileText size={12} />}
                <span>{att.filename}</span>
                {att.mode === 'tabular' && att.row_count != null && (
                  <span style={{ opacity: 0.7 }}>({att.row_count} rows)</span>
                )}
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  aria-label={`Remove ${att.filename}`}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    color: 'inherit',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
        <textarea
          className="chat-composer-input"
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void handleSubmit()
            }
          }}
          placeholder={
            currentAttachments.length > 0
              ? 'Ask a question about your uploaded file(s)…'
              : 'Ask about your CRM or attach a CSV/PDF/Excel file… (Enter to send)'
          }
          aria-label="Ask the CRM AI assistant"
          disabled={isAskingAi}
        />
        <div className="chat-composer-footer">
          <div className="chat-composer-meta">
            <div className="attach-menu-wrap" ref={attachMenuRef}>
              {attachMenuOpen && (
                <div className="attach-dropup" role="menu" aria-label="Supported file formats">
                  <div className="attach-dropup-head">
                    <span>Supported formats</span>
                    <span className="attach-dropup-count">{SUPPORTED_UPLOAD_TYPES.length} types</span>
                  </div>
                  {SUPPORTED_UPLOAD_TYPES.map((item) => {
                    const Icon = item.Icon
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        className="attach-dropup-item"
                        onClick={() => openPickerForAccept(item.accept)}
                      >
                        <span className="attach-dropup-ico" style={{ color: item.color }}>
                          <Icon size={15} />
                        </span>
                        <span className="attach-dropup-label">{item.label}</span>
                        <span className="attach-dropup-ext">{item.ext}</span>
                      </button>
                    )
                  })}
                  <div className="attach-dropup-sep" />
                  <button
                    type="button"
                    role="menuitem"
                    className="attach-dropup-item"
                    onClick={() => openPickerForAccept('.csv,.tsv,.xlsx,.pdf,.txt,.md,.log,.json')}
                  >
                    <span className="attach-dropup-ico">
                      <FolderUp size={15} />
                    </span>
                    <span className="attach-dropup-label">Browse any supported file</span>
                    <span className="attach-dropup-ext">All</span>
                  </button>
                </div>
              )}
              <button
                type="button"
                className="btn btn-sm"
                style={{ borderRadius: 999, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                onClick={() => setAttachMenuOpen((v) => !v)}
                disabled={isAskingAi || isUploading}
                aria-expanded={attachMenuOpen}
                aria-haspopup="menu"
                title="Attach CSV, Excel (.xlsx), PDF, JSON, or text files"
              >
                {isUploading ? <Loader2 size={13} className="crm-spin" /> : <Paperclip size={13} />}
                <span>{isUploading ? 'Uploading…' : 'Attach File'}</span>
                {!isUploading && (
                  <ChevronUp
                    size={12}
                    style={{
                      transform: attachMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.18s ease',
                    }}
                  />
                )}
              </button>
            </div>
            <span className="chip" title="Active LLM Model">
              <Cpu size={12} />
              {activeLlmConfig?.active_model || backendHealth?.ollama?.configured_model || company.ollamaModel} ·{' '}
              {company.demoMode ? 'Sandbox' : 'Live'}
            </span>
            {!company.demoMode && backendDataSources.length > 0 && (
              <select
                className="select"
                style={{ fontSize: 12, padding: '4px 8px', borderRadius: 999 }}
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
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            style={{ borderRadius: 999 }}
            disabled={isAskingAi || isUploading || (!input.trim() && currentAttachments.length === 0)}
          >
            <Send size={13} />
            Send
          </button>
        </div>
      </form>
    </div>
  )
}
