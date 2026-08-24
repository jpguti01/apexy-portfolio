import { memo } from 'react'
import { TutorialLinkPreviewClient } from '@/components/academy/tutorial-link-preview-client'

// Minimal markdown: **bold**, *italic*, `code`, [text](url), bullets (- / *), line breaks.
// Intencionalmente simples — sem deps extras.

function renderInline(text: string, keyBase: string) {
  const parts: React.ReactNode[] = []
  // Order matters: links first (greedier), then bold/italic/code.
  const regex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let i = 0
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index))
    const token = match[0]
    if (token.startsWith('[')) {
      // [text](href)
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (m) {
        const [, label, href] = m
        if (href.startsWith('/ajuda/v/')) {
          parts.push(<TutorialLinkPreviewClient key={`${keyBase}-${i++}`} href={href} />)
        } else {
          const isInternal = href.startsWith('/')
          parts.push(
            <a
              key={`${keyBase}-${i++}`}
              href={href}
              target={isInternal ? undefined : '_blank'}
              rel={isInternal ? undefined : 'noopener noreferrer'}
              className="text-brand-primary underline hover:no-underline"
            >
              {label}
            </a>,
          )
        }
      } else {
        parts.push(token)
      }
    } else if (token.startsWith('**')) {
      parts.push(<strong key={`${keyBase}-${i++}`} className="font-semibold text-text-primary">{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('`')) {
      parts.push(
        <code key={`${keyBase}-${i++}`} className="px-1 py-0.5 rounded bg-[var(--material-active)] text-[0.85em] font-mono">
          {token.slice(1, -1)}
        </code>,
      )
    } else {
      parts.push(<em key={`${keyBase}-${i++}`} className="italic">{token.slice(1, -1)}</em>)
    }
    lastIndex = match.index + token.length
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex))
  return parts
}

export const MessageContent = memo(function MessageContent({ text }: { text: string }) {
  const lines = text.split('\n')
  const blocks: React.ReactNode[] = []
  let bulletBuffer: string[] = []

  const flushBullets = () => {
    if (bulletBuffer.length === 0) return
    const items = [...bulletBuffer]
    bulletBuffer = []
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="list-disc ml-4 space-y-0.5 my-1">
        {items.map((li, idx) => (
          <li key={idx}>{renderInline(li, `li-${blocks.length}-${idx}`)}</li>
        ))}
      </ul>,
    )
  }

  lines.forEach((line, idx) => {
    const trimmed = line.trim()
    const bulletMatch = trimmed.match(/^[-*]\s+(.+)/)
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1])
      return
    }
    flushBullets()
    if (trimmed === '') {
      blocks.push(<div key={`br-${idx}`} className="h-1.5" />)
    } else {
      blocks.push(<p key={`p-${idx}`}>{renderInline(trimmed, `p-${idx}`)}</p>)
    }
  })
  flushBullets()

  return <div className="space-y-1 leading-relaxed">{blocks}</div>
})
