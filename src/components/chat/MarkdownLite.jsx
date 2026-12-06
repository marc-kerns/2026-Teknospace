/* ==========================================================================
   MarkdownLite — rendu Markdown éditorial (React), sans dépendance externe.
   --------------------------------------------------------------------------
   Le découpage en blocs est assuré par markdownParser.ts (testable) ; ce
   fichier ne fait que transformer ces blocs en éléments React, sûrs par
   construction (pas de dangerouslySetInnerHTML).
   • Titres libres (pas de cartes repliables), tableaux avec défilement,
     listes imbriquées, blocs de code, citations, liens http(s) uniquement.
   ========================================================================== */
import { Fragment } from 'react'
import { parseBlocks } from './markdownParser'

const SAFE_LINK = /^https?:\/\//i

/* --- INLINE : liens, gras, italique, code --- */
const INLINE_PATTERN = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g

function renderInline(text, keyPrefix, onOpenUrl = null) {
  const parts = String(text || '').split(INLINE_PATTERN)
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`
    if (!part) return null
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={key} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] text-text [overflow-wrap:anywhere]">
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key} className="font-semibold text-text">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) {
      const [, label, href] = link
      if (!SAFE_LINK.test(href)) return <Fragment key={key}>{label}</Fragment>
      if (onOpenUrl) {
        return (
          <button
            key={key}
            type="button"
            onClick={() => onOpenUrl(href, label)}
            className="inline text-left font-medium text-primary underline decoration-primary/40 underline-offset-2 [overflow-wrap:anywhere] hover:decoration-primary"
          >
            {label}
          </button>
        )
      }
      return (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary underline decoration-primary/40 underline-offset-2 [overflow-wrap:anywhere] hover:decoration-primary"
        >
          {label}
        </a>
      )
    }
    return <Fragment key={key}>{part}</Fragment>
  })
}

const HEADING_STYLES = {
  1: 'mt-5 mb-2 font-title text-lg md:text-xl font-bold tracking-tight text-text',
  2: 'mt-5 mb-2 font-title text-base md:text-[17px] font-bold tracking-tight text-text',
  3: 'mt-4 mb-1.5 font-title text-[15px] font-semibold text-text',
  4: 'mt-3 mb-1 font-title text-sm font-semibold text-text',
}

function ListItems({ items, ordered, keyPrefix, onOpenUrl }) {
  const Tag = ordered ? 'ol' : 'ul'
  return (
    <Tag className={`${ordered ? 'list-decimal' : 'list-disc'} space-y-1.5 pl-5 marker:text-muted`}>
      {items.map((item, index) => (
        <li key={`${keyPrefix}-${index}`} className="leading-relaxed text-text-soft">
          {renderInline(item.text, `${keyPrefix}-${index}`, onOpenUrl)}
          {item.children && (
            <ListItems items={item.children} ordered keyPrefix={`${keyPrefix}-${index}-n`} onOpenUrl={onOpenUrl} />
          )}
        </li>
      ))}
    </Tag>
  )
}

function renderBlocks(blocks, keyPrefix, textSizeClass, onOpenUrl) {
  return blocks.map((block, index) => {
    const key = `${keyPrefix}-${index}`
    switch (block.type) {
      case 'heading':
        return (
          <h3 key={key} className={HEADING_STYLES[block.level] || HEADING_STYLES[2]}>
            {renderInline(block.text, key, onOpenUrl)}
          </h3>
        )
      case 'paragraph':
        return (
          <p key={key} className={`${textSizeClass} leading-relaxed text-text-soft [overflow-wrap:anywhere]`}>
            {renderInline(block.text, key, onOpenUrl)}
          </p>
        )
      case 'list':
        return (
          <div key={key} className="my-2">
            <ListItems items={block.items} ordered={block.ordered} keyPrefix={key} onOpenUrl={onOpenUrl} />
          </div>
        )
      case 'blockquote':
        return (
          <blockquote
            key={key}
            className="my-2 rounded-r-lg border-l-2 border-primary bg-primary-soft px-3 py-2 leading-relaxed text-text-soft"
          >
            {renderInline(block.text, key, onOpenUrl)}
          </blockquote>
        )
      case 'code':
        return (
          <pre key={key} className="my-2 overflow-x-auto rounded-lg border border-line bg-surface-2 p-3">
            <code className="font-mono text-[13px] leading-relaxed text-text">{block.code}</code>
          </pre>
        )
      case 'table':
        return (
          <div key={key} className="my-3 overflow-x-auto rounded-lg border border-line">
            <table className="w-full border-collapse text-[13px] leading-relaxed">
              <thead>
                <tr className="border-b border-line bg-surface-2">
                  {block.headerCells.map((cell, ci) => (
                    <th key={ci} className="whitespace-nowrap px-3 py-2 text-left font-title font-semibold text-text">
                      {renderInline(cell, `${key}-th-${ci}`, onOpenUrl)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, ri) => (
                  <tr key={ri} className="border-b border-line last:border-b-0">
                    {block.headerCells.map((_, ci) => (
                      <td key={ci} className="px-3 py-2 align-top text-text-soft">
                        {renderInline(row[ci] || '', `${key}-td-${ri}-${ci}`, onOpenUrl)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      case 'hr':
        return <hr key={key} className="my-3 border-line" />
      default:
        return null
    }
  })
}

export default function MarkdownLite({ text, className = '', size = 'base', onOpenUrl = null }) {
  const textSizeClass = size === 'sm' ? 'text-[14px]' : 'text-base'
  const blocks = parseBlocks(text)
  return <div className={`space-y-2.5 ${className}`}>{renderBlocks(blocks, 'md', textSizeClass, onOpenUrl)}</div>
}

/* Rétro-compatibilité : certains appelants utilisaient `collapsible` / `splitSections`. */
export function splitSections(text) {
  const blocks = parseBlocks(text)
  const sections = []
  let current = { title: null, blocks: [] }
  for (const block of blocks) {
    if (block.type === 'heading' && block.level === 2) {
      if (current.title || current.blocks.length > 0) sections.push(current)
      current = { title: block.text, blocks: [] }
    } else {
      current.blocks.push(block)
    }
  }
  if (current.title || current.blocks.length > 0) sections.push(current)
  return sections
}
