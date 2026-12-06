/* ==========================================================================
   markdownParser.ts — parseur de blocs Markdown (sans React, testable).
   --------------------------------------------------------------------------
   Transforme un texte Markdown en une liste de blocs structurés :
   titres, paragraphes, listes (imbriquées), citations, code, tableaux, hr.
   Aucun HTML : le rendu est assuré côté React (MarkdownLite.jsx).
   ========================================================================== */

export interface ListItem {
  text: string
  children: ListItem[] | null
}

export type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: ListItem[] }
  | { type: 'blockquote'; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'table'; headerCells: string[]; rows: string[][] }
  | { type: 'hr' }

function isBlockStart(line: string): boolean {
  const t = line.trim()
  if (!t) return true
  if (/^(`{3,}|~{3,})/.test(t)) return true
  if (/^#{1,4}\s+/.test(t)) return true
  if (/^[-*+]\s+/.test(t) || /^\d+[.)]\s+/.test(t)) return true
  if (/^>/.test(t)) return true
  if (/^([-*_])\s*\1\s*\1[\s\-*_]*$/.test(t) && t.replace(/[-*_\s]/g, '').length === 0) return true
  return false
}

function listItemMatch(line: string, ordered: boolean): RegExpMatchArray | null {
  const t = line.trim()
  if (ordered) return t.match(/^\d+[.)]\s+(.*)$/)
  return t.match(/^[-*+]\s+(.*)$/)
}

function indentOf(line: string): number {
  const m = line.match(/^[ \t]*/)
  return m ? m[0].replace(/\t/g, '  ').length : 0
}

function parseList(lines: string[], start: number): { ordered: boolean; items: ListItem[]; nextIndex: number } {
  const baseIndent = indentOf(lines[start])
  const ordered = /^\d+[.)]\s+/.test(lines[start].trim())
  const items: ListItem[] = []
  let i = start
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) break
    const indent = indentOf(line)
    if (indent < baseIndent) break // fin de liste (désindentation)

    if (indent === baseIndent) {
      const m = listItemMatch(line, ordered)
      if (!m) break
      items.push({ text: m[1], children: null })
      i += 1
      continue
    }

    // indent > baseIndent : sous-liste sous le dernier élément.
    if (items.length > 0) {
      const nested = parseList(lines, i)
      items[items.length - 1].children = nested.items
      i = nested.nextIndex
      continue
    }
    // Ligne indentée orpheline : on avance pour éviter une boucle.
    i += 1
  }
  return { ordered, items, nextIndex: i }
}

export function splitRow(rowLine: string): string[] {
  return String(rowLine || '')
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

function parseTable(lines: string[], start: number): { headerCells: string[]; rows: string[][]; nextIndex: number } {
  const headerCells = splitRow(lines[start].trim())
  const rows: string[][] = []
  let i = start + 2 // on saute l'en-tête et la ligne séparatrice
  while (i < lines.length && lines[i].trim().startsWith('|')) {
    rows.push(splitRow(lines[i].trim()))
    i += 1
  }
  return { headerCells, rows, nextIndex: i }
}

export function parseBlocks(text: string): Block[] {
  const lines = String(text || '').split(/\r?\n/)
  const blocks: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()
    if (!trimmed) {
      i += 1
      continue
    }

    // Bloc de code (fence ``` ou ~~~)
    const fence = trimmed.match(/^(`{3,}|~{3,})/)
    if (fence) {
      const marker = fence[1][0]
      const lang = trimmed.slice(fence[1].length).trim()
      const code: string[] = []
      i += 1
      while (i < lines.length && !lines[i].trim().startsWith(marker.repeat(3))) {
        code.push(lines[i])
        i += 1
      }
      i += 1 // saute la ligne de fermeture
      blocks.push({ type: 'code', lang, code: code.join('\n') })
      continue
    }

    // Titre
    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/)
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].replace(/[*_`]/g, '').trim() })
      i += 1
      continue
    }

    // Séparateur
    if (/^([-*_])\s*\1\s*\1[\s\-*_]*$/.test(trimmed) && trimmed.replace(/[-*_\s]/g, '').length === 0) {
      blocks.push({ type: 'hr' })
      i += 1
      continue
    }

    // Tableau (détection : ligne | et ligne suivante séparatrice)
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      lines[i + 1].trim().includes('-') &&
      lines[i + 1].trim().includes('|')
    ) {
      const table = parseTable(lines, i)
      blocks.push({ type: 'table', headerCells: table.headerCells, rows: table.rows })
      i = table.nextIndex
      continue
    }

    // Citation
    if (trimmed.startsWith('>')) {
      const quote: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quote.push(lines[i].trim().replace(/^>\s?/, ''))
        i += 1
      }
      blocks.push({ type: 'blockquote', text: quote.join(' ') })
      continue
    }

    // Liste
    if (/^[-*+]\s+/.test(trimmed) || /^\d+[.)]\s+/.test(trimmed)) {
      const list = parseList(lines, i)
      blocks.push({ type: 'list', ordered: list.ordered, items: list.items })
      i = list.nextIndex
      continue
    }

    // Paragraphe
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      para.push(lines[i].trim())
      i += 1
    }
    if (para.length > 0) blocks.push({ type: 'paragraph', text: para.join(' ') })
  }
  return blocks
}
