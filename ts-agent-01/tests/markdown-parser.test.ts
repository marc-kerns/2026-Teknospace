/**
 * [TSA:FICHIER] markdown-parser.test.ts
 * RÔLE      : Valide le parseur de blocs Markdown du chat (titres, listes
 *             imbriquées, tableaux, code, citations, séparateurs).
 */
import assert from 'node:assert/strict'
import { parseBlocks, splitRow } from '../../src/components/chat/markdownParser.ts'

// Titres (## niveau 2)
{
  const blocks = parseBlocks('## Mon titre\nDu contenu.')
  assert.equal(blocks[0].type, 'heading')
  assert.equal(blocks[0].level, 2)
  assert.equal(blocks[0].text, 'Mon titre')
  assert.equal(blocks[1].type, 'paragraph')
}

// Paragraphe avec gras / italique / lien (texte conservé tel quel)
{
  const blocks = parseBlocks('Texte **gras** et *italique* et [lien](https://exemple.com).')
  assert.equal(blocks[0].type, 'paragraph')
  assert.ok(blocks[0].text.includes('**gras**'))
}

// Liste non ordonnée simple
{
  const blocks = parseBlocks('- A\n- B\n- C')
  assert.equal(blocks[0].type, 'list')
  assert.equal(blocks[0].ordered, false)
  assert.equal(blocks[0].items.length, 3)
  assert.equal(blocks[0].items[0].text, 'A')
}

// Liste ordonnée
{
  const blocks = parseBlocks('1. Premier\n2. Second')
  assert.equal(blocks[0].type, 'list')
  assert.equal(blocks[0].ordered, true)
  assert.equal(blocks[0].items.length, 2)
}

// Liste imbriquée (2 niveaux)
{
  const blocks = parseBlocks('- Parent\n  - Enfant\n  - Enfant 2')
  assert.equal(blocks[0].type, 'list')
  const parent = blocks[0].items[0]
  assert.equal(parent.text, 'Parent')
  assert.ok(parent.children, 'la sous-liste doit être détectée')
  assert.equal(parent.children.length, 2)
  assert.equal(parent.children[0].text, 'Enfant')
}

// Bloc de code
{
  const blocks = parseBlocks('```js\nconst x = 1;\nconsole.log(x)\n```')
  assert.equal(blocks[0].type, 'code')
  assert.equal(blocks[0].lang, 'js')
  assert.ok(blocks[0].code.includes('const x = 1'))
}

// Tableau
{
  const blocks = parseBlocks('| Nom | Ville |\n|---|---|\n| UEH | Port-au-Prince |')
  assert.equal(blocks[0].type, 'table')
  assert.deepEqual(blocks[0].headerCells, ['Nom', 'Ville'])
  assert.equal(blocks[0].rows.length, 1)
  assert.deepEqual(blocks[0].rows[0], ['UEH', 'Port-au-Prince'])
}

// splitRow gère les bordures |
{
  assert.deepEqual(splitRow('| A | B |'), ['A', 'B'])
}

// Citation
{
  const blocks = parseBlocks('> Une citation importante')
  assert.equal(blocks[0].type, 'blockquote')
  assert.equal(blocks[0].text, 'Une citation importante')
}

// Séparateur
{
  const blocks = parseBlocks('Avant\n---\nAprès')
  assert.equal(blocks[0].type, 'paragraph')
  assert.equal(blocks[1].type, 'hr')
  assert.equal(blocks[2].type, 'paragraph')
}

// Texte vide → aucun bloc
assert.equal(parseBlocks('').length, 0)

console.log('Tests markdown-parser OK : titres, listes imbriquées, tableaux, code et citations validés.')
