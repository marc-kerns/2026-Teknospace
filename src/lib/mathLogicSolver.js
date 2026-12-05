/**
 * Moteur déterministe et sécurisé de calcul mathématique, algèbre, suites et logique.
 * Partagé entre TS-Agent 01 (Node/TypeScript) et l'assistant simplifié (navigateur).
 * Aucun usage d'eval() ni de new Function() : analyse syntaxique stricte par descente récursive.
 */

function stripAccents(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function normLower(value) {
  return stripAccents(value)
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

export function formatNumber(n) {
  if (!Number.isFinite(n)) return String(n)
  const rounded = Math.abs(n) < 1e-12 ? 0 : Number(n.toFixed(10))
  return String(rounded)
}

function gcd(a, b) {
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  while (y !== 0) {
    const t = y
    y = x % y
    x = t
  }
  return x || 1
}

function lcm(a, b) {
  const x = Math.abs(Math.round(a))
  const y = Math.abs(Math.round(b))
  if (x === 0 || y === 0) return 0
  return (x / gcd(x, y)) * y
}

function formatFractionIfClean(num, den) {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null
  if (!Number.isInteger(num) || !Number.isInteger(den)) return null
  const sign = (num < 0) !== (den < 0) ? -1 : 1
  const n = Math.abs(num)
  const d = Math.abs(den)
  const g = gcd(n, d)
  const rn = (sign * n) / g
  const rd = d / g
  if (rd === 1) return `${rn}`
  return `${rn}/${rd}`
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('La factorielle est définie uniquement pour les entiers positifs ou nuls.')
  }
  if (n > 170) {
    throw new Error('Le nombre est trop grand pour calculer la factorielle en précision standard (max 170).')
  }
  let acc = 1
  for (let i = 2; i <= n; i += 1) acc *= i
  return acc
}

function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return { prime: false, smallestFactor: null }
  if (n === 2) return { prime: true, smallestFactor: null }
  if (n % 2 === 0) return { prime: false, smallestFactor: 2 }
  const limit = Math.floor(Math.sqrt(n))
  for (let d = 3; d <= limit; d += 2) {
    if (n % d === 0) return { prime: false, smallestFactor: d }
  }
  return { prime: true, smallestFactor: null }
}

function getDivisors(n) {
  const absN = Math.abs(Math.round(n))
  if (absN < 1 || absN > 1_000_000) return null
  const small = []
  const large = []
  const limit = Math.floor(Math.sqrt(absN))
  for (let i = 1; i <= limit; i += 1) {
    if (absN % i === 0) {
      small.push(i)
      if (i !== absN / i) large.push(absN / i)
    }
  }
  return [...small, ...large.reverse()]
}

/* ==========================================================================
   1. Analyseur arithmétique sûr par descente récursive
   ========================================================================== */

const FRENCH_NUMBER_WORDS = {
  zero: 0,
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  onze: 11,
  douze: 12,
  treize: 13,
  quatorze: 14,
  quinze: 15,
  seize: 16,
  vingt: 20,
  trente: 30,
  quarante: 40,
  cinquante: 50,
  soixante: 60,
  cent: 100,
  mille: 1000,
}

function preprocessMathExpression(raw) {
  let s = String(raw || '')
    .replace(/×/g, '*')
    .replace(/⋅/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/√\s*\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√\s*(\d+(?:[.,]\d+)?)/g, 'sqrt($1)')
    .replace(/(\d+),(\d+)/g, '$1.$2')

  s = stripAccents(s)
    .toLowerCase()
    .replace(/\*\*+/g, '^')
    .replace(/\bpi\b|π/g, 'pi')
    .replace(/\bracine\s+carree\s+de\s+(\d+(?:\.\d+)?|\([^)]+\))/g, 'sqrt($1)')
    .replace(/\bracine\s+de\s+(\d+(?:\.\d+)?|\([^)]+\))/g, 'sqrt($1)')
    .replace(/\brasin\s+kare\s+(\d+(?:\.\d+)?|\([^)]+\))/g, 'sqrt($1)')
    .replace(/\bfactorielle?\s+(?:de\s+)?(\d+)/g, '$1!')
    .replace(/\ble\s+double\s+de\s+(\d+(?:\.\d+)?)/g, '(2*$1)')
    .replace(/\ble\s+triple\s+de\s+(\d+(?:\.\d+)?)/g, '(3*$1)')
    .replace(/\bla\s+moitie\s+de\s+(\d+(?:\.\d+)?)/g, '($1/2)')
    .replace(/\ble\s+tiers\s+de\s+(\d+(?:\.\d+)?)/g, '($1/3)')
    .replace(/\ble\s+quart\s+de\s+(\d+(?:\.\d+)?)/g, '($1/4)')
    .replace(/\bau\s+carre\b|\bokare\b/g, '^2')
    .replace(/\bau\s+cube\b|\bokib\b/g, '^3')
    .replace(/\bmultiplie(?:r)?\s+par\b|\bfois\b|\bfwa\b/g, '*')
    .replace(/\bdivise(?:r)?\s+par\b|\bdivize\s+pa\b/g, '/')
    .replace(/\bmodulo\b/g, ' mod ')
    .replace(/\bplus\b|\bplis\b/g, '+')
    .replace(/\bmoins\b|\bmwens\b/g, '-')

  // Remplacer les petits noms de nombres uniquement s'ils voisinent un opérateur arithmétique.
  if (/[+\-*/^]/.test(s)) {
    s = s.replace(/\b([a-z]+)\b/g, (word) => {
      if (Object.prototype.hasOwnProperty.call(FRENCH_NUMBER_WORDS, word)) {
        return String(FRENCH_NUMBER_WORDS[word])
      }
      return word
    })
  }

  return s.replace(/\s+/g, ' ').trim()
}

function tokenizeArithmetic(expr) {
  const tokens = []
  let i = 0
  while (i < expr.length) {
    const ch = expr[i]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (/\d|\./.test(ch)) {
      let numStr = ''
      let dots = 0
      while (i < expr.length && /[\d.]/.test(expr[i])) {
        if (expr[i] === '.') dots += 1
        numStr += expr[i]
        i += 1
      }
      if (dots > 1 || numStr === '.') return null
      const val = Number(numStr)
      if (!Number.isFinite(val)) return null
      tokens.push({ type: 'num', value: val })
      continue
    }
    if (/[a-z]/i.test(ch)) {
      let id = ''
      while (i < expr.length && /[a-z]/i.test(expr[i])) {
        id += expr[i].toLowerCase()
        i += 1
      }
      if (id === 'mod') {
        tokens.push({ type: 'op', value: 'mod' })
      } else {
        tokens.push({ type: 'ident', value: id })
      }
      continue
    }
    if ('+-*/^%!()'.includes(ch)) {
      if (ch === '(' || ch === ')') {
        tokens.push({ type: 'paren', value: ch })
      } else {
        tokens.push({ type: 'op', value: ch })
      }
      i += 1
      continue
    }
    if (ch === '[' || ch === ']') {
      tokens.push({ type: 'paren', value: ch === '[' ? '(' : ')' })
      i += 1
      continue
    }
    return null
  }
  return tokens
}

function evaluateArithmeticTokens(tokens) {
  if (!tokens || tokens.length === 0) return null
  let pos = 0

  const peek = () => tokens[pos] || null
  const consume = () => {
    const t = tokens[pos]
    pos += 1
    return t
  }

  function parseExpression() {
    let left = parseTerm()
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const rightInfo = parseTermWithPercentFlag()
      if (rightInfo.isPercent) {
        left = op === '+' ? left * (1 + rightInfo.rawPercent / 100) : left * (1 - rightInfo.rawPercent / 100)
      } else {
        left = op === '+' ? left + rightInfo.value : left - rightInfo.value
      }
    }
    return left
  }

  function parseTermWithPercentFlag() {
    if (
      tokens[pos]?.type === 'num' &&
      tokens[pos + 1]?.type === 'op' &&
      tokens[pos + 1]?.value === '%' &&
      (!tokens[pos + 2] || tokens[pos + 2].value === ')' || tokens[pos + 2].value === '+' || tokens[pos + 2].value === '-')
    ) {
      const rawPercent = consume().value
      consume() // %
      return { value: rawPercent / 100, isPercent: true, rawPercent }
    }
    return { value: parseTerm(), isPercent: false, rawPercent: 0 }
  }

  function parseTerm() {
    let left = parsePower()
    while (
      peek()?.type === 'op' &&
      (peek().value === '*' || peek().value === '/' || peek().value === 'mod' || peek().value === '%')
    ) {
      const op = consume().value
      const right = parsePower()
      if (op === '*') left *= right
      else if (op === '/') {
        if (right === 0) throw new Error('ZERO_DIV')
        left /= right
      } else {
        if (right === 0) throw new Error('ZERO_DIV')
        left %= right
      }
    }
    return left
  }

  function parsePower() {
    let base = parseUnary()
    if (peek()?.type === 'op' && peek().value === '^') {
      consume()
      const exp = parsePower()
      const result = Math.pow(base, exp)
      if (!Number.isFinite(result)) throw new Error('OVERFLOW')
      base = result
    }
    return base
  }

  function parseUnary() {
    if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const val = parseUnary()
      return op === '-' ? -val : val
    }
    return parsePostfix()
  }

  function parsePostfix() {
    let val = parsePrimary()
    while (true) {
      if (peek()?.type === 'op' && peek().value === '!') {
        consume()
        val = factorial(val)
        continue
      }
      if (
        peek()?.type === 'op' &&
        peek().value === '%' &&
        (!tokens[pos + 1] || tokens[pos + 1].type !== 'num')
      ) {
        consume()
        val /= 100
        continue
      }
      // Multiplication implicite : 2(3+4) ou (2+1)(3+4)
      if (peek()?.type === 'paren' && peek().value === '(') {
        const right = parsePrimary()
        val *= right
        continue
      }
      break
    }
    return val
  }

  function parsePrimary() {
    const t = peek()
    if (!t) throw new Error('SYNTAX')
    if (t.type === 'num') {
      consume()
      return t.value
    }
    if (t.type === 'paren' && t.value === '(') {
      consume()
      const val = parseExpression()
      if (peek()?.type !== 'paren' || peek().value !== ')') throw new Error('SYNTAX')
      consume()
      return val
    }
    if (t.type === 'ident') {
      consume()
      if (t.value === 'pi') return Math.PI
      if (t.value === 'e') return Math.E
      if (peek()?.type === 'paren' && peek().value === '(') {
        consume()
        const arg = parseExpression()
        if (peek()?.type !== 'paren' || peek().value !== ')') throw new Error('SYNTAX')
        consume()
        switch (t.value) {
          case 'sqrt':
            if (arg < 0) throw new Error('NEGATIVE_SQRT')
            return Math.sqrt(arg)
          case 'abs':
            return Math.abs(arg)
          case 'sin':
            return Math.sin(arg)
          case 'cos':
            return Math.cos(arg)
          case 'tan':
            return Math.tan(arg)
          case 'ln':
            if (arg <= 0) throw new Error('LOG_DOMAIN')
            return Math.log(arg)
          case 'log':
            if (arg <= 0) throw new Error('LOG_DOMAIN')
            return Math.log10(arg)
          case 'round':
            return Math.round(arg)
          case 'floor':
            return Math.floor(arg)
          case 'ceil':
            return Math.ceil(arg)
          default:
            throw new Error('UNKNOWN_FN')
        }
      }
      throw new Error('SYNTAX')
    }
    throw new Error('SYNTAX')
  }

  const value = parseExpression()
  if (pos !== tokens.length) throw new Error('SYNTAX')
  return value
}

function safeEvaluateArithmetic(expr) {
  const preprocessed = preprocessMathExpression(expr)
  const tokens = tokenizeArithmetic(preprocessed)
  if (!tokens || tokens.length === 0) return { ok: false }

  const hasOperatorOrFn = tokens.some(
    (t) =>
      (t.type === 'op' && t.value !== '%') ||
      (t.type === 'ident' && !['pi', 'e'].includes(t.value)),
  )
  const hasPercentToken = tokens.some((t) => t.type === 'op' && t.value === '%')
  if (!hasOperatorOrFn && !hasPercentToken) return { ok: false }

  try {
    const value = evaluateArithmeticTokens(tokens)
    if (value === null || !Number.isFinite(value)) return { ok: false }
    return { ok: true, value, normalizedExpr: preprocessed }
  } catch (err) {
    const code = err instanceof Error ? err.message : ''
    if (code === 'ZERO_DIV') {
      return { ok: false, domainError: 'ZERO_DIV' }
    }
    if (code === 'NEGATIVE_SQRT') {
      return { ok: false, domainError: 'NEGATIVE_SQRT' }
    }
    if (code === 'LOG_DOMAIN') {
      return { ok: false, domainError: 'LOG_DOMAIN' }
    }
    if (err instanceof Error && err.message.includes('factorielle')) {
      return { ok: false, domainError: 'FACTORIAL', message: err.message }
    }
    return { ok: false }
  }
}

/* ==========================================================================
   2. Solveur algébrique (équations du 1er et du 2nd degré à 1 inconnue)
   ========================================================================== */

function parsePolynomialSide(sideRaw, variable) {
  const s = preprocessMathExpression(sideRaw).replace(/\s+/g, '')
  if (!s) return null
  const varChar = variable.toLowerCase()

  // Tokenizer dédié polynômes quadratiques : (a, b, c) représente a*v^2 + b*v + c
  const tokens = []
  let i = 0
  while (i < s.length) {
    const ch = s[i]
    if (/\d|\./.test(ch)) {
      let numStr = ''
      let dots = 0
      while (i < s.length && /[\d.]/.test(s[i])) {
        if (s[i] === '.') dots += 1
        numStr += s[i]
        i += 1
      }
      if (dots > 1 || numStr === '.') return null
      tokens.push({ type: 'num', value: Number(numStr) })
      continue
    }
    if (ch.toLowerCase() === varChar) {
      tokens.push({ type: 'var' })
      i += 1
      continue
    }
    if ('+-*/^()'.includes(ch)) {
      tokens.push({ type: ch === '(' || ch === ')' ? 'paren' : 'op', value: ch })
      i += 1
      continue
    }
    return null
  }

  let pos = 0
  const peek = () => tokens[pos] || null
  const consume = () => {
    const t = tokens[pos]
    pos += 1
    return t
  }

  const addPoly = (p, q) => ({ a: p.a + q.a, b: p.b + q.b, c: p.c + q.c })
  const subPoly = (p, q) => ({ a: p.a - q.a, b: p.b - q.b, c: p.c - q.c })
  const mulPoly = (p, q) => {
    // Refuse degré > 2
    if (p.a !== 0 && (q.a !== 0 || q.b !== 0)) return null
    if (q.a !== 0 && (p.a !== 0 || p.b !== 0)) return null
    return {
      a: p.a * q.c + p.b * q.b + p.c * q.a,
      b: p.b * q.c + p.c * q.b,
      c: p.c * q.c,
    }
  }

  function parseExpr() {
    let left = parseTerm()
    if (!left) return null
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const right = parseTerm()
      if (!right) return null
      left = op === '+' ? addPoly(left, right) : subPoly(left, right)
    }
    return left
  }

  function parseTerm() {
    let left = parsePower()
    if (!left) return null
    while (
      (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/')) ||
      peek()?.type === 'var' ||
      (peek()?.type === 'paren' && peek().value === '(')
    ) {
      if (peek()?.type === 'op') {
        const op = consume().value
        const right = parsePower()
        if (!right) return null
        if (op === '*') {
          left = mulPoly(left, right)
          if (!left) return null
        } else {
          if (right.a !== 0 || right.b !== 0 || right.c === 0) return null
          left = { a: left.a / right.c, b: left.b / right.c, c: left.c / right.c }
        }
      } else {
        // Multiplication implicite : 2x, 3(x-1), (x+1)(x-2), x(x+1)
        const right = parsePower()
        if (!right) return null
        left = mulPoly(left, right)
        if (!left) return null
      }
    }
    return left
  }

  function parsePower() {
    const base = parseUnary()
    if (!base) return null
    if (peek()?.type === 'op' && peek().value === '^') {
      consume()
      const exp = parseUnary()
      if (!exp || exp.a !== 0 || exp.b !== 0) return null
      if (exp.c === 0) return { a: 0, b: 0, c: 1 }
      if (exp.c === 1) return base
      if (exp.c === 2) return mulPoly(base, base)
      return null
    }
    return base
  }

  function parseUnary() {
    if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const inner = parseUnary()
      if (!inner) return null
      return op === '-' ? { a: -inner.a, b: -inner.b, c: -inner.c } : inner
    }
    return parsePrimary()
  }

  function parsePrimary() {
    const t = peek()
    if (!t) return null
    if (t.type === 'num') {
      consume()
      return { a: 0, b: 0, c: t.value }
    }
    if (t.type === 'var') {
      consume()
      return { a: 0, b: 1, c: 0 }
    }
    if (t.type === 'paren' && t.value === '(') {
      consume()
      const inner = parseExpr()
      if (!inner || peek()?.type !== 'paren' || peek().value !== ')') return null
      consume()
      return inner
    }
    return null
  }

  const res = parseExpr()
  if (!res || pos !== tokens.length) return null
  return res
}

function extractEquationParts(cleanText) {
  const eqIdx = cleanText.indexOf('=')
  if (eqIdx === -1) return null
  // Si plusieurs '=', on prend celui entouré d'expressions mathématiques valides
  const leftRaw = cleanText.slice(0, eqIdx)
  const rightRaw = cleanText.slice(eqIdx + 1)

  const trimLeftMath = (str) => {
    // Remonte depuis le '=' tant qu'on reste dans une syntaxe algébrique (chiffres, opérateurs, parenthèses, variable 1 lettre)
    let start = str.length
    let i = str.length - 1
    while (i >= 0) {
      const ch = str[i]
      if (/[\d.,+\-*/^()\s]/.test(ch)) {
        start = i
        i -= 1
        continue
      }
      if (/[a-zA-Z]/.test(ch)) {
        let j = i
        while (j >= 0 && /[a-zA-Z]/.test(str[j])) j -= 1
        const wordLen = i - j
        if (wordLen === 1) {
          start = j + 1
          i = j
          continue
        }
        break
      }
      break
    }
    return str.slice(start).trim()
  }

  const trimRightMath = (str) => {
    let end = 0
    let i = 0
    while (i < str.length) {
      const ch = str[i]
      if (/[\d.,+\-*/^()\s]/.test(ch)) {
        i += 1
        end = i
        continue
      }
      if (/[a-zA-Z]/.test(ch)) {
        let j = i
        while (j < str.length && /[a-zA-Z]/.test(str[j])) j += 1
        const wordLen = j - i
        if (wordLen === 1) {
          i = j
          end = i
          continue
        }
        break
      }
      break
    }
    return str.slice(0, end).trim()
  }

  const lhs = trimLeftMath(leftRaw)
  const rhs = trimRightMath(rightRaw)
  if (!lhs || !rhs) return null
  return { lhs, rhs }
}

function trySolveEquation(question, isKr) {
  const clean = stripAccents(question)
    .replace(/²/g, '^2')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')

  if (!clean.includes('=')) return null

  const parts = extractEquationParts(clean)
  if (!parts) return null
  const { lhs, rhs } = parts
  const rawEq = `${lhs} = ${rhs}`

  // Identifier les lettres isolées (ou variables dans des termes comme 2x)
  const varsFound = new Set()
  const varMatches = rawEq.match(/[a-zA-Z]+/g) || []
  for (const token of varMatches) {
    if (token.length === 1) {
      varsFound.add(token.toLowerCase())
    } else {
      return null // contient un mot texte, pas une équation pure
    }
  }
  if (varsFound.size !== 1) return null
  const variable = [...varsFound][0]

  const leftPoly = parsePolynomialSide(lhs, variable)
  const rightPoly = parsePolynomialSide(rhs, variable)
  if (!leftPoly || !rightPoly) return null

  const a = Number((leftPoly.a - rightPoly.a).toFixed(10))
  const b = Number((leftPoly.b - rightPoly.b).toFixed(10))
  const c = Number((leftPoly.c - rightPoly.c).toFixed(10))

  // Équation constante (0 = 0 ou c = 0)
  if (a === 0 && b === 0) {
    const answer =
      c === 0
        ? isKr
          ? `Egalite a toujou vre : tout nonb reyèl ${variable} se solisyon.`
          : `Identité toujours vraie : tout nombre réel ${variable} est solution.`
        : isKr
          ? `Pa gen okenn solisyon (${formatNumber(c)} ≠ 0).`
          : `Aucune solution dans ℝ (${formatNumber(c)} ≠ 0).`
    return {
      kind: 'equation',
      title: isKr ? 'Rezolisyon ekwasyon' : 'Résolution d’équation',
      questionSummary: rawEq,
      steps: [
        isKr ? `Nou pase tout tèm yo sou yon sèl bò : ${formatNumber(c)} = 0.` : `En regroupant tous les termes d’un même côté, on obtient : ${formatNumber(c)} = 0.`,
      ],
      hints: [
        isKr
          ? `Endis 1 : Regwoupe tout tèm yo sou bò gòch la pou wè si ${variable} disparèt.`
          : `Indice 1 : Passe tous les termes du même côté pour observer ce qui reste.`,
      ],
      answer,
    }
  }

  // Équation du 1er degré : bx + c = 0
  if (a === 0) {
    const sol = -c / b
    const frac = formatFractionIfClean(-c, b)
    const solText = frac && frac.includes('/') ? `${frac} (soit ${formatNumber(sol)})` : formatNumber(sol)
    return {
      kind: 'equation_linear',
      title: isKr ? 'Ekwasyon premye degre' : 'Équation du 1er degré',
      questionSummary: rawEq,
      steps: [
        isKr
          ? `Nou pase tout tèm ki gen ${variable} sou bò gòch la ak konstan yo sou bò dwat la : ${formatNumber(b)}${variable} = ${formatNumber(-c)}.`
          : `On regroupe les termes en ${variable} d’un côté et les constantes de l’autre : ${formatNumber(b)}${variable} = ${formatNumber(-c)}.`,
        isKr
          ? `Nou divize pa ${formatNumber(b)} : ${variable} = ${formatNumber(-c)} / ${formatNumber(b)} = ${solText}.`
          : `On divise par ${formatNumber(b)} : ${variable} = ${formatNumber(-c)} / ${formatNumber(b)} = ${solText}.`,
      ],
      hints: [
        isKr
          ? `Endis 1 : Mete tout tèm ki gen ${variable} sou yon bò epi tout nimewo yo sou lòt bò a.`
          : `Indice 1 : Regroupe tous les termes en ${variable} à gauche et les nombres seuls à droite (en changeant de signe).`,
        isKr
          ? `Endis 2 : Lè w jwenn ${formatNumber(b)}${variable} = ${formatNumber(-c)}, divize toulede bò yo pa ${formatNumber(b)}.`
          : `Indice 2 : Une fois sous la forme ${formatNumber(b)}${variable} = ${formatNumber(-c)}, divise simplement par ${formatNumber(b)}.`,
      ],
      answer: `${variable} = ${solText}`,
    }
  }

  // Équation du 2nd degré : ax² + bx + c = 0
  const delta = Number((b * b - 4 * a * c).toFixed(10))
  const eqStd = `${formatNumber(a)}${variable}² ${b >= 0 ? '+' : '-'} ${formatNumber(Math.abs(b))}${variable} ${c >= 0 ? '+' : '-'} ${formatNumber(Math.abs(c))} = 0`
  const steps = [
    isKr ? `Fòm nòmal : ${eqStd} (a = ${formatNumber(a)}, b = ${formatNumber(b)}, c = ${formatNumber(c)}).` : `Forme réduite : ${eqStd} (a = ${formatNumber(a)}, b = ${formatNumber(b)}, c = ${formatNumber(c)}).`,
    isKr
      ? `Nou kalkile diskriminan an : Δ = b² - 4ac = (${formatNumber(b)})² - 4×(${formatNumber(a)})×(${formatNumber(c)}) = ${formatNumber(delta)}.`
      : `On calcule le discriminant : Δ = b² - 4ac = (${formatNumber(b)})² - 4×(${formatNumber(a)})×(${formatNumber(c)}) = ${formatNumber(delta)}.`,
  ]
  const hints = [
    isKr
      ? `Endis 1 : Mete ekwasyon an sou fòm a${variable}² + b${variable} + c = 0 epi idantifye a = ${formatNumber(a)}, b = ${formatNumber(b)}, c = ${formatNumber(c)}.`
      : `Indice 1 : Écris d’abord l’équation sous la forme a${variable}² + b${variable} + c = 0 (ici a = ${formatNumber(a)}, b = ${formatNumber(b)}, c = ${formatNumber(c)}).`,
    isKr
      ? `Endis 2 : Kalkile diskriminan Δ = b² - 4ac epi gade siy li (Δ > 0, Δ = 0 oswa Δ < 0).`
      : `Indice 2 : Calcule le discriminant Δ = b² - 4ac pour savoir combien de solutions réelles existent.`,
  ]

  let answer
  if (delta > 0) {
    const sqrtDelta = Math.sqrt(delta)
    const x1 = (-b - sqrtDelta) / (2 * a)
    const x2 = (-b + sqrtDelta) / (2 * a)
    steps.push(
      isKr
        ? `Δ > 0, gen 2 solisyon reyèl : ${variable}₁ = (-b - √Δ)/(2a) = ${formatNumber(x1)} ak ${variable}₂ = (-b + √Δ)/(2a) = ${formatNumber(x2)}.`
        : `Comme Δ > 0, il y a deux solutions réelles : ${variable}₁ = (-b - √Δ)/(2a) = ${formatNumber(x1)} et ${variable}₂ = (-b + √Δ)/(2a) = ${formatNumber(x2)}.`,
    )
    answer = `${variable}₁ = ${formatNumber(x1)} et ${variable}₂ = ${formatNumber(x2)}`
  } else if (delta === 0) {
    const x0 = -b / (2 * a)
    steps.push(
      isKr
        ? `Δ = 0, gen yon sèl solisyon doub : ${variable}₀ = -b/(2a) = ${formatNumber(x0)}.`
        : `Comme Δ = 0, il y a une solution double : ${variable}₀ = -b/(2a) = ${formatNumber(x0)}.`,
    )
    answer = `${variable} = ${formatNumber(x0)} (solution double)`
  } else {
    const realPart = -b / (2 * a)
    const imagPart = Math.sqrt(-delta) / Math.abs(2 * a)
    steps.push(
      isKr
        ? `Δ < 0, pa gen okenn solisyon reyèl nan ℝ. Nan ℂ : ${formatNumber(realPart)} ± ${formatNumber(imagPart)}i.`
        : `Comme Δ < 0, l’équation n’admet aucune solution réelle (dans ℝ). Dans ℂ : ${formatNumber(realPart)} ± ${formatNumber(imagPart)}i.`,
    )
    answer = isKr ? `Pa gen solisyon nan ℝ (Δ = ${formatNumber(delta)} < 0)` : `Aucune solution réelle dans ℝ (Δ = ${formatNumber(delta)} < 0)`
  }

  return {
    kind: 'equation_quadratic',
    title: isKr ? 'Ekwasyon dezyèm degre' : 'Équation du 2nd degré',
    questionSummary: rawEq,
    steps,
    hints,
    answer,
  }
}

/* ==========================================================================
   3. Pourcentages, règle de trois, moyennes, Pythagore chiffré, arithmétique
   ========================================================================== */

function parseNumberList(raw) {
  return (String(raw || '').match(/-?\d+(?:[.,]\d+)?/g) || [])
    .map((s) => Number(s.replace(',', '.')))
    .filter((n) => Number.isFinite(n))
}

function trySolvePercentagesAndStats(question, isKr) {
  const norm = normLower(question)

  // A. Moyenne pondérée (notes avec coefficients)
  if (/\b(moyenne|mwayen)\b/.test(norm) && /\b(coeff?|koef|coefficient|coefficients|koyefisyan)\b/.test(norm)) {
    const pairRegex = /(\d+(?:[.,]\d+)?)\s*(?:\(\s*)?(?:coeff?|koef|coefficient|koyefisyan)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*\)?/gi
    const pairs = []
    let match
    while ((match = pairRegex.exec(norm)) !== null) {
      const val = Number(match[1].replace(',', '.'))
      const coeff = Number(match[2].replace(',', '.'))
      if (Number.isFinite(val) && Number.isFinite(coeff) && coeff > 0) {
        pairs.push({ val, coeff })
      }
    }
    if (pairs.length >= 2) {
      const weightedSum = pairs.reduce((acc, p) => acc + p.val * p.coeff, 0)
      const totalCoeff = pairs.reduce((acc, p) => acc + p.coeff, 0)
      const avg = weightedSum / totalCoeff
      const breakdown = pairs.map((p) => `${formatNumber(p.val)}×${formatNumber(p.coeff)}`).join(' + ')
      return {
        kind: 'weighted_average',
        title: isKr ? 'Mwayèn pondere (ak koyefisyan)' : 'Moyenne pondérée (avec coefficients)',
        questionSummary: pairs.map((p) => `${formatNumber(p.val)} (coeff ${formatNumber(p.coeff)})`).join(', '),
        steps: [
          isKr
            ? `Som pwodui yo : ${breakdown} = ${formatNumber(weightedSum)}.`
            : `Somme des notes pondérées : ${breakdown} = ${formatNumber(weightedSum)}.`,
          isKr
            ? `Som koyefisyan yo : ${pairs.map((p) => formatNumber(p.coeff)).join(' + ')} = ${formatNumber(totalCoeff)}.`
            : `Somme des coefficients : ${pairs.map((p) => formatNumber(p.coeff)).join(' + ')} = ${formatNumber(totalCoeff)}.`,
          isKr
            ? `Mwayèn = ${formatNumber(weightedSum)} / ${formatNumber(totalCoeff)} = ${formatNumber(avg)}.`
            : `Moyenne = ${formatNumber(weightedSum)} / ${formatNumber(totalCoeff)} = ${formatNumber(avg)}.`,
        ],
        hints: [
          isKr
            ? 'Endis 1 : Miltipliye chak nòt ak koyefisyan li epi adisyone tout rezilta yo.'
            : 'Indice 1 : Multiplie chaque note par son coefficient, puis additionne tous les produits obtenus.',
          isKr
            ? 'Endis 2 : Divize total sa a pa sòm tout koyefisyan yo.'
            : 'Indice 2 : Divise ensuite ce total par la somme de tous les coefficients.',
        ],
        answer: formatNumber(avg),
      }
    }
  }

  // B. Moyenne arithmétique simple
  const avgMatch = norm.match(/\b(?:moyenne|mwayen)\b(?:\s+(?:arithmetique|des\s+notes|de|nan))?\s*[:=]?\s*(.+)$/i)
  if (avgMatch && !/\b(coeff?|koef|koyefisyan)\b/.test(norm)) {
    const nums = parseNumberList(avgMatch[1])
    if (nums.length >= 2) {
      const sum = nums.reduce((a, b) => a + b, 0)
      const avg = sum / nums.length
      return {
        kind: 'average',
        title: isKr ? 'Kalkil mwayèn' : 'Calcul de moyenne',
        questionSummary: nums.map(formatNumber).join(', '),
        steps: [
          isKr
            ? `Nou adisyone tout ${nums.length} valè yo : ${nums.map(formatNumber).join(' + ')} = ${formatNumber(sum)}.`
            : `On additionne les ${nums.length} valeurs : ${nums.map(formatNumber).join(' + ')} = ${formatNumber(sum)}.`,
          isKr
            ? `Nou divize pa ${nums.length} : ${formatNumber(sum)} / ${nums.length} = ${formatNumber(avg)}.`
            : `On divise par le nombre de valeurs (${nums.length}) : ${formatNumber(sum)} / ${nums.length} = ${formatNumber(avg)}.`,
        ],
        hints: [
          isKr ? `Endis 1 : Adisyone tout ${nums.length} nimewo yo ansanm.` : `Indice 1 : Additionne d’abord les ${nums.length} nombres.`,
          isKr ? `Endis 2 : Divize sòm nan pa ${nums.length}.` : `Indice 2 : Divise la somme obtenue par ${nums.length}.`,
        ],
        answer: formatNumber(avg),
      }
    }
  }

  // C. Augmentation / Réduction en % : ex "2000 augmenté de 15%", "prix 1500 avec une réduction de 20%"
  const pctChangeMatch = norm.match(
    /(\d+(?:[.,]\d+)?)\s*(?:htg|gourdes|usd|\$|€)?\s*(?:(?:avec|et|subit|a)\s+(?:une?\s+)?)?(?:augmente|hausse|majore|plus|diminue|reduit|baisse|rabais|reduction|remise|moins)\s*(?:de\s+|par\s+)?(\d+(?:[.,]\d+)?)\s*(?:%|pour\s*cent)/i,
  ) || norm.match(
    /(?:augmentation|hausse|reduction|remise|rabais|baisse)\s*(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(?:%|pour\s*cent)\s*(?:sur|de)\s*(\d+(?:[.,]\d+)?)/i,
  )
  if (pctChangeMatch) {
    const isReduction = /\b(diminue|reduit|baisse|rabais|reduction|remise|moins)\b/.test(norm)
    const firstPctPattern = /^(?:augmentation|hausse|reduction|remise|rabais|baisse)/.test(pctChangeMatch[0])
    const base = Number((firstPctPattern ? pctChangeMatch[2] : pctChangeMatch[1]).replace(',', '.'))
    const pct = Number((firstPctPattern ? pctChangeMatch[1] : pctChangeMatch[2]).replace(',', '.'))
    const delta = (base * pct) / 100
    const finalVal = isReduction ? base - delta : base + delta
    const signLabel = isReduction ? (isKr ? 'mwens' : 'réduction') : (isKr ? 'plis' : 'augmentation')
    return {
      kind: 'percentage_change',
      title: isKr ? 'Varyasyon pousantaj' : 'Variation en pourcentage',
      questionSummary: `${formatNumber(base)} (${isReduction ? '-' : '+'}${formatNumber(pct)}%)`,
      steps: [
        isKr
          ? `Kantite ${signLabel} la : ${formatNumber(base)} × (${formatNumber(pct)} / 100) = ${formatNumber(delta)}.`
          : `Montant de la ${signLabel} : ${formatNumber(base)} × (${formatNumber(pct)} / 100) = ${formatNumber(delta)}.`,
        isKr
          ? `Valè final : ${formatNumber(base)} ${isReduction ? '-' : '+'} ${formatNumber(delta)} = ${formatNumber(finalVal)}.`
          : `Valeur finale : ${formatNumber(base)} ${isReduction ? '-' : '+'} ${formatNumber(delta)} = ${formatNumber(finalVal)}.`,
      ],
      hints: [
        isKr
          ? `Endis 1 : Kalkile ${formatNumber(pct)}% de ${formatNumber(base)} (${formatNumber(base)} × ${formatNumber(pct)} / 100).`
          : `Indice 1 : Calcule d’abord ${formatNumber(pct)}% de ${formatNumber(base)} en multipliant par ${formatNumber(pct)}/100.`,
        isKr
          ? `Endis 2 : ${isReduction ? 'Retire' : 'Ajoute'} rezilta sa a nan ${formatNumber(base)}.`
          : `Indice 2 : ${isReduction ? 'Soustrais' : 'Ajoute'} ce montant à la valeur initiale ${formatNumber(base)}.`,
      ],
      answer: formatNumber(finalVal),
    }
  }

  // D. X% de Y
  const pctOfMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(?:%|pour\s*cent|pousan)\s+(?:de|d'|nan|sou)\s+(\d+(?:[.,]\d+)?)/i)
  if (pctOfMatch) {
    const pct = Number(pctOfMatch[1].replace(',', '.'))
    const total = Number(pctOfMatch[2].replace(',', '.'))
    const res = (pct / 100) * total
    return {
      kind: 'percentage_of',
      title: isKr ? 'Kalkil pousantaj' : 'Calcul de pourcentage',
      questionSummary: `${formatNumber(pct)}% de ${formatNumber(total)}`,
      steps: [
        `${formatNumber(pct)}% = ${formatNumber(pct)} / 100 = ${formatNumber(pct / 100)}.`,
        `${formatNumber(pct / 100)} × ${formatNumber(total)} = ${formatNumber(res)}.`,
      ],
      hints: [
        isKr
          ? `Endis 1 : Ekri ${formatNumber(pct)}% sou fòm fraksyon : ${formatNumber(pct)}/100.`
          : `Indice 1 : Transforme ${formatNumber(pct)}% en fraction (${formatNumber(pct)}/100).`,
        isKr
          ? `Endis 2 : Miltipliye fraksyon sa a ak ${formatNumber(total)}.`
          : `Indice 2 : Multiplie ce résultat par ${formatNumber(total)}.`,
      ],
      answer: formatNumber(res),
    }
  }

  // E. Quel pourcentage représente A sur B ?
  const ratioPctMatch =
    norm.match(/quel\s+pourcentage[^0-9]*(\d+(?:[.,]\d+)?)\s*(?:sur|\/|par\s+rapport\s+a)\s*(\d+(?:[.,]\d+)?)/i) ||
    norm.match(/(\d+(?:[.,]\d+)?)\s*(?:sur|\/)\s*(\d+(?:[.,]\d+)?)\s+en\s+pourcentage/i)
  if (ratioPctMatch) {
    const part = Number(ratioPctMatch[1].replace(',', '.'))
    const whole = Number(ratioPctMatch[2].replace(',', '.'))
    if (whole === 0) return null
    const pct = (part / whole) * 100
    return {
      kind: 'percentage_ratio',
      title: isKr ? 'Pousantaj yon pwopòsyon' : 'Pourcentage d’une proportion',
      questionSummary: `${formatNumber(part)} / ${formatNumber(whole)}`,
      steps: [
        `${formatNumber(part)} / ${formatNumber(whole)} = ${formatNumber(part / whole)}.`,
        `× 100 = ${formatNumber(pct)}%.`,
      ],
      hints: [
        isKr
          ? `Endis 1 : Divize pati a (${formatNumber(part)}) pa total la (${formatNumber(whole)}).`
          : `Indice 1 : Divise ${formatNumber(part)} par ${formatNumber(whole)}.`,
        isKr ? 'Endis 2 : Miltipliye pa 100 pou jwenn pousantaj la.' : 'Indice 2 : Multiplie le quotient par 100 pour l’exprimer en %. ',
      ],
      answer: `${formatNumber(pct)}%`,
    }
  }

  // F. Règle de trois : "si 3 cahiers coûtent 450, combien coûtent 7 cahiers ?"
  const rule3Match = norm.match(
    /\bsi\s+(\d+(?:[.,]\d+)?)\s+[^0-9=]{1,40}?\b(?:coutent?|valent?|font|correspondent\s+a|donnent?|prennent?|pesent?|mesurent?)\s+(\d+(?:[.,]\d+)?)[^0-9]{1,50}?\b(?:combien|konbyen|pour|pout|avec)\b[^0-9]{0,30}?(\d+(?:[.,]\d+)?)/i,
  )
  if (rule3Match) {
    const a = Number(rule3Match[1].replace(',', '.'))
    const b = Number(rule3Match[2].replace(',', '.'))
    const c = Number(rule3Match[3].replace(',', '.'))
    if (a !== 0) {
      const unit = b / a
      const res = unit * c
      return {
        kind: 'rule_of_three',
        title: isKr ? 'Règ de twa (pwopòsyonalite)' : 'Règle de trois (proportionnalité)',
        questionSummary: `${formatNumber(a)} → ${formatNumber(b)} ; ${formatNumber(c)} → ?`,
        steps: [
          isKr
            ? `Valè pou 1 inite : ${formatNumber(b)} / ${formatNumber(a)} = ${formatNumber(unit)}.`
            : `Passage à l’unité : ${formatNumber(b)} / ${formatNumber(a)} = ${formatNumber(unit)}.`,
          isKr
            ? `Pou ${formatNumber(c)} : ${formatNumber(unit)} × ${formatNumber(c)} = ${formatNumber(res)}.`
            : `Pour ${formatNumber(c)} : ${formatNumber(unit)} × ${formatNumber(c)} = ${formatNumber(res)}.`,
        ],
        hints: [
          isKr
            ? `Endis 1 : Jwenn valè pou 1 sèl inite lè w divize ${formatNumber(b)} pa ${formatNumber(a)}.`
            : `Indice 1 : Trouve d’abord la valeur pour 1 unité en divisant ${formatNumber(b)} par ${formatNumber(a)}.`,
          isKr
            ? `Endis 2 : Miltipliye valè inite sa a ak ${formatNumber(c)}.`
            : `Indice 2 : Multiplie ce résultat par ${formatNumber(c)}.`,
        ],
        answer: formatNumber(res),
      }
    }
  }

  return null
}

function trySolveNumberTheoryAndUnits(question, isKr) {
  const norm = normLower(question)

  // Nombre premier
  const primeMatch = norm.match(/\b(?:est[\s-]?ce\s+que\s+)?(\d+)\s+est(?:[\s-]+il)?\s+(?:un\s+nombre\s+)?premier\b/i)
    || norm.match(/\bnombre\s+premier\s*[:=]?\s*(\d+)\b/i)
  if (primeMatch) {
    const n = Number(primeMatch[1])
    if (n <= 10_000_000) {
      const check = isPrime(n)
      const answer = check.prime
        ? isKr
          ? `Wi, ${n} se yon nonb premye (li divizib sèlman pa 1 ak tèt li).`
          : `Oui, ${n} est un nombre premier (il n’est divisible que par 1 et par lui-même).`
        : n < 2
          ? isKr
            ? `Non, ${n} pa yon nonb premye (yon nonb premye dwe ≥ 2).`
            : `Non, ${n} n’est pas un nombre premier (par définition, un nombre premier est ≥ 2).`
          : isKr
            ? `Non, ${n} pa yon nonb premye paske li divizib pa ${check.smallestFactor} (${n} = ${check.smallestFactor} × ${n / check.smallestFactor}).`
            : `Non, ${n} n’est pas premier car il est divisible par ${check.smallestFactor} (${n} = ${check.smallestFactor} × ${n / check.smallestFactor}).`
      return {
        kind: 'primality',
        title: isKr ? 'Tès nonb premye' : 'Test de primalité',
        questionSummary: `${n}`,
        steps: [
          isKr
            ? `Nou verifye si ${n} gen lòt divizè ant 2 ak √${n} (≈ ${formatNumber(Math.sqrt(Math.max(0, n)))}).`
            : `On vérifie si ${n} possède un diviseur entier entre 2 et √${n} (≈ ${formatNumber(Math.sqrt(Math.max(0, n)))}).`,
        ],
        hints: [
          isKr
            ? `Endis 1 : Teste si ${n} divizib pa ti nonb premye yo (2, 3, 5, 7...) jiska √${n}.`
            : `Indice 1 : Teste la divisibilité de ${n} par les nombres premiers (2, 3, 5, 7…) jusqu’à √${n}.`,
        ],
        answer,
      }
    }
  }

  // Diviseurs d'un entier
  const divMatch = norm.match(/\bdiviseurs?\s+(?:de|du|nan)\s+(\d+)\b/i)
  if (divMatch) {
    const n = Number(divMatch[1])
    const divs = getDivisors(n)
    if (divs) {
      return {
        kind: 'divisors',
        title: isKr ? 'Divizè yon nonb' : 'Diviseurs d’un entier',
        questionSummary: `Diviseurs de ${n}`,
        steps: [
          isKr
            ? `Nou chèche tout pè (d, ${n}/d) kote rès divizyon an se 0.`
            : `On cherche toutes les paires d’entiers d tels que ${n} ÷ d soit entier.`,
        ],
        hints: [
          isKr
            ? `Endis 1 : Kòmanse soti 1 rive nan √${n} (≈ ${Math.floor(Math.sqrt(n))}) epi note chak pè (d, ${n}/d).`
            : `Indice 1 : Teste les entiers de 1 jusqu’à √${n} (≈ ${Math.floor(Math.sqrt(n))}) et note à chaque fois d et ${n}/d.`,
        ],
        answer: `${divs.join(', ')} (${divs.length} diviseurs)`,
      }
    }
  }

  // PGCD / PPCM
  const gcdMatch = norm.match(/\b(pgcd|ppcm)\b[^0-9]*(\d+)\s*(?:et|ak|,|;)\s*(\d+)/i)
  if (gcdMatch) {
    const mode = gcdMatch[1].toLowerCase()
    const a = Number(gcdMatch[2])
    const b = Number(gcdMatch[3])
    const g = gcd(a, b)
    const l = lcm(a, b)
    const val = mode === 'pgcd' ? g : l
    return {
      kind: mode,
      title: mode.toUpperCase(),
      questionSummary: `${mode.toUpperCase()}(${a}, ${b})`,
      steps:
        mode === 'pgcd'
          ? [
              isKr
                ? `Algoritm Eklid ant ${a} ak ${b} bay pi gwo divizè komen an : ${g}.`
                : `Par l’algorithme d’Euclide (divisions successives de ${a} et ${b}), le plus grand diviseur commun est ${g}.`,
            ]
          : [
              `PGCD(${a}, ${b}) = ${g}.`,
              `PPCM(${a}, ${b}) = (${a} × ${b}) / ${g} = ${l}.`,
            ],
      hints: [
        mode === 'pgcd'
          ? isKr
            ? `Endis 1 : Fè divizyon Eklid youn apre lòt ant ${a} ak ${b} jiskaske rès la bay 0.`
            : `Indice 1 : Applique l’algorithme d’Euclide (divisions euclidiennes successives) entre ${a} et ${b}.`
          : isKr
            ? `Endis 1 : Jwenn PGCD(${a}, ${b}) dabò, epi aplike (${a} × ${b}) / PGCD.`
            : `Indice 1 : Calcule d’abord PGCD(${a}, ${b}), puis utilise la formule PPCM = (${a} × ${b}) / PGCD.`,
      ],
      answer: String(val),
    }
  }

  // Combinaisons C(n, k)
  const combMatch =
    norm.match(/\b(?:combinaisons?|choisir)\s+(\d+)\s+(?:elements?|objets?|personnes?|pami)?\s*parmi\s+(\d+)\b/i) ||
    norm.match(/\bc\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/i)
  if (combMatch) {
    const isCnk = /^c\s*\(/i.test(combMatch[0])
    const n = Number(isCnk ? combMatch[1] : combMatch[2])
    const k = Number(isCnk ? combMatch[2] : combMatch[1])
    if (Number.isInteger(n) && Number.isInteger(k) && k >= 0 && n >= k && n <= 170) {
      const val = Math.round(factorial(n) / (factorial(k) * factorial(n - k)))
      return {
        kind: 'combinatorics',
        title: isKr ? 'Konbinezon C(n, k)' : 'Combinaison C(n, k)',
        questionSummary: `C(${n}, ${k})`,
        steps: [`C(${n}, ${k}) = ${n}! / (${k}! × (${n} - ${k})!) = ${val}.`],
        hints: [`Indice 1 : Utilise la formule C(n, k) = n! / (k! × (n - k)!) avec n = ${n} et k = ${k}.`],
        answer: String(val),
      }
    }
  }

  // Conversions d'unités courantes
  const convMatch = norm.match(
    /(-?\d+(?:[.,]\d+)?)\s*(km|m|cm|mm|kg|g|h|heures?|min|minutes?|s|sec|secondes?|°?c|celsius|°?f|fahrenheit)\s+(?:en|nan|vers|->|=)\s+(km|m|cm|mm|kg|g|h|heures?|min|minutes?|s|sec|secondes?|°?c|celsius|°?f|fahrenheit)\b/i,
  )
  if (convMatch) {
    const val = Number(convMatch[1].replace(',', '.'))
    const normalizeUnit = (u) => {
      const clean = u.replace(/^°/, '').toLowerCase()
      if (clean.startsWith('heure') || clean === 'h') return 'h'
      if (clean.startsWith('min')) return 'min'
      if (clean.startsWith('sec') || clean === 's') return 's'
      if (clean === 'celsius' || clean === 'c') return 'C'
      if (clean === 'fahrenheit' || clean === 'f') return 'F'
      return clean
    }
    const from = normalizeUnit(convMatch[2])
    const to = normalizeUnit(convMatch[3])

    const lengthToM = { km: 1000, m: 1, cm: 0.01, mm: 0.001 }
    const massToG = { kg: 1000, g: 1 }
    const timeToS = { h: 3600, min: 60, s: 1 }

    let out = null
    let formula = ''
    if (lengthToM[from] && lengthToM[to]) {
      out = (val * lengthToM[from]) / lengthToM[to]
      formula = `${formatNumber(val)} ${from} × (${lengthToM[from]} / ${lengthToM[to]}) = ${formatNumber(out)} ${to}`
    } else if (massToG[from] && massToG[to]) {
      out = (val * massToG[from]) / massToG[to]
      formula = `${formatNumber(val)} ${from} × (${massToG[from]} / ${massToG[to]}) = ${formatNumber(out)} ${to}`
    } else if (timeToS[from] && timeToS[to]) {
      out = (val * timeToS[from]) / timeToS[to]
      formula = `${formatNumber(val)} ${from} × (${timeToS[from]} / ${timeToS[to]}) = ${formatNumber(out)} ${to}`
    } else if (from === 'C' && to === 'F') {
      out = (val * 9) / 5 + 32
      formula = `(${formatNumber(val)} × 9/5) + 32 = ${formatNumber(out)} °F`
    } else if (from === 'F' && to === 'C') {
      out = ((val - 32) * 5) / 9
      formula = `(${formatNumber(val)} - 32) × 5/9 = ${formatNumber(out)} °C`
    }

    if (out !== null) {
      return {
        kind: 'unit_conversion',
        title: isKr ? 'Konvèsyon inite' : 'Conversion d’unité',
        questionSummary: `${formatNumber(val)} ${from} → ${to}`,
        steps: [formula],
        hints: [`Indice 1 : Utilise le facteur de conversion entre ${from} et ${to}.`],
        answer: `${formatNumber(out)} ${to === 'C' || to === 'F' ? `°${to}` : to}`,
      }
    }
  }

  return null
}

/* ==========================================================================
   4. Solveur de suites logiques numériques
   ========================================================================== */

function trySolveSequence(question, isKr) {
  const norm = normLower(question)
  const hasSeqCue = /\b(suite|sequence|logique|terme\s+suivant|nombre\s+suivant|quel\s+nombre\s+suit|complete|completer|swiv|apre)\b|\?\s*$/.test(
    norm,
  )
  // Extraire uniquement la liste de nombres séparés par virgules / espaces / flèches
  const seqMatch = question.match(/((?:-?\d+(?:[.,]\d+)?\s*(?:,|;|->|→|\s)\s*){2,}-?\d+(?:[.,]\d+)?)(?:\s*(?:,|;|->|→)?\s*(?:\?|\.\.\.|…))?/)
  if (!seqMatch) return null
  if (!hasSeqCue && !/,|->|→|\.\.\.|\?/.test(seqMatch[0])) return null

  const nums = parseNumberList(seqMatch[1])
  if (nums.length < 3 || nums.length > 15) return null
  // Garde-fou pour éviter les faux positifs (ex: "12, 14, 16" dans moyenne déjà traité avant)
  if (/\b(moyenne|mwayen|coeff|coefficient)\b/.test(norm)) return null

  const diffs = []
  for (let i = 1; i < nums.length; i += 1) {
    diffs.push(Number((nums[i] - nums[i - 1]).toFixed(10)))
  }

  // 1. Suite arithmétique (différence constante)
  if (diffs.every((d) => Math.abs(d - diffs[0]) < 1e-8)) {
    const r = diffs[0]
    const next1 = nums[nums.length - 1] + r
    const next2 = next1 + r
    return {
      kind: 'sequence_arithmetic',
      title: isKr ? 'Swit lojik aritmetik' : 'Suite logique arithmétique',
      questionSummary: `${nums.map(formatNumber).join(', ')}, ?`,
      steps: [
        isKr
          ? `Diferans ant chak tèm konsekitif la toujou menm : ${r >= 0 ? `+${formatNumber(r)}` : formatNumber(r)}.`
          : `L’écart entre deux termes consécutifs est constant : ${r >= 0 ? `+${formatNumber(r)}` : formatNumber(r)}.`,
        `${formatNumber(nums[nums.length - 1])} ${r >= 0 ? '+' : '-'} ${formatNumber(Math.abs(r))} = ${formatNumber(next1)} (puis ${formatNumber(next2)}).`,
      ],
      hints: [
        isKr
          ? 'Endis 1 : Kalkile diferans ant chak de nimewo ki kole youn ak lòt yo.'
          : 'Indice 1 : Calcule la différence entre chaque terme et le précédent.',
      ],
      answer: `${formatNumber(next1)} (terme suivant ; puis ${formatNumber(next2)})`,
    }
  }

  // 2. Suite géométrique (rapport constant)
  if (nums.every((n) => n !== 0)) {
    const ratios = []
    for (let i = 1; i < nums.length; i += 1) {
      ratios.push(Number((nums[i] / nums[i - 1]).toFixed(10)))
    }
    if (ratios.every((q) => Math.abs(q - ratios[0]) < 1e-8)) {
      const q = ratios[0]
      const next1 = nums[nums.length - 1] * q
      const next2 = next1 * q
      return {
        kind: 'sequence_geometric',
        title: isKr ? 'Swit lojik jeyometrik' : 'Suite logique géométrique',
        questionSummary: `${nums.map(formatNumber).join(', ')}, ?`,
        steps: [
          isKr
            ? `Chak tèm miltipliye pa menm rapò a : ×${formatNumber(q)}.`
            : `Chaque terme est multiplié par un rapport constant : ×${formatNumber(q)}.`,
          `${formatNumber(nums[nums.length - 1])} × ${formatNumber(q)} = ${formatNumber(next1)} (puis ${formatNumber(next2)}).`,
        ],
        hints: [
          isKr
            ? 'Endis 1 : Gade rapò (divizyon) ant chak tèm ak tèm ki te anvan l lan.'
            : 'Indice 1 : Divise chaque terme par le précédent pour repérer un multiplicateur constant.',
        ],
        answer: `${formatNumber(next1)} (terme suivant ; puis ${formatNumber(next2)})`,
      }
    }
  }

  // 3. Fibonacci (u_n = u_{n-1} + u_{n-2})
  if (
    nums.length >= 4 &&
    nums.slice(2).every((v, idx) => Math.abs(v - (nums[idx] + nums[idx + 1])) < 1e-8)
  ) {
    const next1 = nums[nums.length - 1] + nums[nums.length - 2]
    const next2 = next1 + nums[nums.length - 1]
    return {
      kind: 'sequence_fibonacci',
      title: isKr ? 'Swit tip Fibonacci' : 'Suite de type Fibonacci',
      questionSummary: `${nums.map(formatNumber).join(', ')}, ?`,
      steps: [
        isKr
          ? 'Chak tèm soti nan adisyon de tèm ki te vin anvan l yo (uₙ = uₙ₋₁ + uₙ₋₂).'
          : 'Chaque terme est égal à la somme des deux termes précédents (uₙ = uₙ₋₁ + uₙ₋₂).',
        `${formatNumber(nums[nums.length - 2])} + ${formatNumber(nums[nums.length - 1])} = ${formatNumber(next1)} (puis ${formatNumber(next2)}).`,
      ],
      hints: [
        isKr
          ? 'Endis 1 : Eseye adisyone de tèm youn apre lòt pou wè si yo bay twazyèm nan.'
          : 'Indice 1 : Additionne deux termes consécutifs et compare avec le terme suivant.',
      ],
      answer: `${formatNumber(next1)} (terme suivant ; puis ${formatNumber(next2)})`,
    }
  }

  // 4. Différences secondes constantes (ex: carrés, n(n+1), etc.)
  if (diffs.length >= 3) {
    const secondDiffs = []
    for (let i = 1; i < diffs.length; i += 1) {
      secondDiffs.push(Number((diffs[i] - diffs[i - 1]).toFixed(10)))
    }
    if (secondDiffs.every((d) => Math.abs(d - secondDiffs[0]) < 1e-8)) {
      const d2 = secondDiffs[0]
      const nextDiff1 = diffs[diffs.length - 1] + d2
      const next1 = nums[nums.length - 1] + nextDiff1
      const nextDiff2 = nextDiff1 + d2
      const next2 = next1 + nextDiff2
      return {
        kind: 'sequence_quadratic',
        title: isKr ? 'Swit lojik dezyèm lòd' : 'Suite logique à progression des écarts',
        questionSummary: `${nums.map(formatNumber).join(', ')}, ?`,
        steps: [
          isKr
            ? `Premye diferans yo se : ${diffs.map((d) => (d >= 0 ? `+${formatNumber(d)}` : formatNumber(d))).join(', ')}.`
            : `Les écarts successifs sont : ${diffs.map((d) => (d >= 0 ? `+${formatNumber(d)}` : formatNumber(d))).join(', ')}.`,
          isKr
            ? `Chak fwa, eka a ogmante de ${d2 >= 0 ? `+${formatNumber(d2)}` : formatNumber(d2)}, donk pwochen eka a se ${formatNumber(nextDiff1)}.`
            : `L’écart progresse régulièrement de ${d2 >= 0 ? `+${formatNumber(d2)}` : formatNumber(d2)} à chaque pas ; le prochain écart est donc ${formatNumber(nextDiff1)}.`,
          `${formatNumber(nums[nums.length - 1])} + ${formatNumber(nextDiff1)} = ${formatNumber(next1)} (puis ${formatNumber(next2)}).`,
        ],
        hints: [
          isKr
            ? 'Endis 1 : Ekri diferans ki genyen ant chak de tèm youn apre lòt, epi gade kijan diferans sa yo ap evolye.'
            : 'Indice 1 : Note les écarts entre termes consécutifs, puis observe la règle qui relie ces écarts entre eux.',
        ],
        answer: `${formatNumber(next1)} (terme suivant ; puis ${formatNumber(next2)})`,
      }
    }
  }

  // 5. Récurrence affine : u_{n+1} = a * u_n + b
  if (nums.length >= 4 && nums[1] !== nums[0]) {
    const a = (nums[2] - nums[1]) / (nums[1] - nums[0])
    const b = nums[1] - a * nums[0]
    if (
      Number.isFinite(a) &&
      Number.isFinite(b) &&
      nums.slice(1).every((val, idx) => Math.abs(val - (a * nums[idx] + b)) < 1e-8)
    ) {
      const next1 = a * nums[nums.length - 1] + b
      const next2 = a * next1 + b
      return {
        kind: 'sequence_affine',
        title: isKr ? 'Swit lojik afin' : 'Suite logique (multiplication + ajout)',
        questionSummary: `${nums.map(formatNumber).join(', ')}, ?`,
        steps: [
          `Règle détectée : uₙ₊₁ = ${formatNumber(a)} × uₙ ${b >= 0 ? '+' : '-'} ${formatNumber(Math.abs(b))}.`,
          `${formatNumber(a)} × ${formatNumber(nums[nums.length - 1])} ${b >= 0 ? '+' : '-'} ${formatNumber(Math.abs(b))} = ${formatNumber(next1)} (puis ${formatNumber(next2)}).`,
        ],
        hints: [
          'Indice 1 : Cherche une combinaison « multiplier par un nombre, puis ajouter/soustraire une constante » entre chaque terme.',
        ],
        answer: `${formatNumber(next1)} (terme suivant ; puis ${formatNumber(next2)})`,
      }
    }
  }

  // 6. Alternance d'écarts (+a, +b, +a, +b)
  if (diffs.length >= 3) {
    const altMatches = diffs.every((d, idx) => Math.abs(d - diffs[idx % 2]) < 1e-8)
    if (altMatches) {
      const nextDiff1 = diffs[diffs.length % 2]
      const next1 = nums[nums.length - 1] + nextDiff1
      const nextDiff2 = diffs[(diffs.length + 1) % 2]
      const next2 = next1 + nextDiff2
      return {
        kind: 'sequence_alternating',
        title: isKr ? 'Swit lojik altène' : 'Suite logique alternée',
        questionSummary: `${nums.map(formatNumber).join(', ')}, ?`,
        steps: [
          `Les écarts alternent entre ${formatNumber(diffs[0])} et ${formatNumber(diffs[1])}.`,
          `Prochain écart : ${nextDiff1 >= 0 ? `+${formatNumber(nextDiff1)}` : formatNumber(nextDiff1)} → ${formatNumber(nums[nums.length - 1])} + (${formatNumber(nextDiff1)}) = ${formatNumber(next1)}.`,
        ],
        hints: ['Indice 1 : Observe les écarts un pas sur deux : il y a une alternance régulière.'],
        answer: `${formatNumber(next1)} (terme suivant ; puis ${formatNumber(next2)})`,
      }
    }
  }

  return null
}

/* ==========================================================================
   5. Moteur de logique : booléenne, comparaison/ordre, syllogismes & énigmes
   ========================================================================== */

function trySolveBooleanLogic(question, isKr) {
  const norm = normLower(question)
  const hasLogicTrigger = /\b(vrai|faux|true|false|et|ou|non|and|or|not|xor|implique|equivaut)\b|&&|\|\||=>|<=>/.test(
    norm,
  )
  if (!hasLogicTrigger) return null
  const explicitlyBoolean =
    (/\b(vrai|faux|true|false)\b/.test(norm) && /\b(et|ou|non|and|or|not|xor|implique|equivaut)\b|&&|\|\||=>|<=>/.test(norm)) ||
    /&&|\|\||<=>|=>/.test(norm)
  if (!explicitlyBoolean) return null

  // Extraire affectations éventuelles de variables : "si P est vrai et Q est faux" / "P=vrai, Q=faux"
  const env = {}
  const assignRegex = /\b([a-z])\s*(?:est|=|vaut)\s*(vrai|faux|true|false|1|0)\b/gi
  let m
  let stripped = norm
  while ((m = assignRegex.exec(norm)) !== null) {
    const v = m[1].toUpperCase()
    const b = ['vrai', 'true', '1'].includes(m[2].toLowerCase())
    env[v] = b
    stripped = stripped.replace(m[0], ' ')
  }

  // Isoler l'expression logique après "que vaut", "calcule", "evalue", ":" ou "?"
  let exprRaw = stripped
  const afterPrompt = stripped.match(/(?:que\s+vaut|vaut|calcule|evalue|resultat\s+de|:)\s*([^?]+)/i)
  if (afterPrompt) exprRaw = afterPrompt[1]

  // Traduire "si A alors B" -> "(A) => (B)" uniquement si l'expression elle-même est booléenne
  exprRaw = exprRaw
    .replace(/\?/g, ' ')
    .replace(/\bsi\s+(.+?)\s+alors\s+(.+)$/i, '($1) => ($2)')
    .replace(/<=>|\bequivaut\s+a\b/g, '<=>')
    .replace(/=>|\bimplique\b/g, '=>')
    .replace(/&&|\bet\b|\band\b/g, '&')
    .replace(/\|\||\bou\s+exclusif\b|\bxor\b/g, (full) => (full === '||' ? '|' : '^'))
    .replace(/\bou\b|\bor\b/g, '|')
    .replace(/!|\bnon\b|\bnot\b/g, '~')
    .replace(/\bvrai\b|\btrue\b/g, 'T')
    .replace(/\bfaux\b|\bfalse\b/g, 'F')

  // Remplacer variables connues
  for (const [varName, boolVal] of Object.entries(env)) {
    exprRaw = exprRaw.replace(new RegExp(`\\b${varName.toLowerCase()}\\b`, 'g'), boolVal ? 'T' : 'F')
  }

  // Nettoyer tokens purement logiques
  const cleanTokens = []
  let i = 0
  while (i < exprRaw.length) {
    const ch = exprRaw[i]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (exprRaw.slice(i, i + 3) === '<=>') {
      cleanTokens.push('<=>')
      i += 3
      continue
    }
    if (exprRaw.slice(i, i + 2) === '=>') {
      cleanTokens.push('=>')
      i += 2
      continue
    }
    if ('TF&|^~()'.includes(ch)) {
      cleanTokens.push(ch)
      i += 1
      continue
    }
    if (ch === '1' || ch === '0') {
      cleanTokens.push(ch === '1' ? 'T' : 'F')
      i += 1
      continue
    }
    return null
  }
  if (!cleanTokens.some((t) => t === 'T' || t === 'F') || !cleanTokens.some((t) => ['&', '|', '^', '~', '=>', '<=>'].includes(t))) {
    return null
  }

  let pos = 0
  const peek = () => cleanTokens[pos] || null
  const consume = () => {
    const t = cleanTokens[pos]
    pos += 1
    return t
  }

  function parseEquiv() {
    let left = parseImp()
    while (peek() === '<=>') {
      consume()
      const right = parseImp()
      left = left === right
    }
    return left
  }
  function parseImp() {
    const left = parseXor()
    if (peek() === '=>') {
      consume()
      const right = parseImp()
      return !left || right
    }
    return left
  }
  function parseXor() {
    let left = parseOr()
    while (peek() === '^') {
      consume()
      const right = parseOr()
      left = left !== right
    }
    return left
  }
  function parseOr() {
    let left = parseAnd()
    while (peek() === '|') {
      consume()
      const right = parseAnd()
      left = left || right
    }
    return left
  }
  function parseAnd() {
    let left = parseNot()
    while (peek() === '&') {
      consume()
      const right = parseNot()
      left = left && right
    }
    return left
  }
  function parseNot() {
    if (peek() === '~') {
      consume()
      return !parseNot()
    }
    if (peek() === '(') {
      consume()
      const inner = parseEquiv()
      if (peek() !== ')') throw new Error('PAREN')
      consume()
      return inner
    }
    const t = consume()
    if (t === 'T') return true
    if (t === 'F') return false
    throw new Error('ATOM')
  }

  try {
    const result = parseEquiv()
    if (pos !== cleanTokens.length) return null
    const valLabel = result ? (isKr ? 'VRE (VRAI)' : 'VRAI') : isKr ? 'FO (FAUX)' : 'FAUX'
    return {
      kind: 'boolean_logic',
      title: isKr ? 'Lojik pwopozisyonèl' : 'Logique propositionnelle',
      questionSummary: cleanTokens.join(' '),
      steps: [
        Object.keys(env).length > 0
          ? `Substitutions : ${Object.entries(env)
              .map(([k, v]) => `${k} = ${v ? 'VRAI' : 'FAUX'}`)
              .join(', ')}.`
          : isKr
            ? 'Nou aplike priyorite operatè lojik yo : NON (~), apre sa ET (&), apre sa OU (|), apre sa ⇒ et ⇔.'
            : 'On applique la priorité logique : NON (~) d’abord, puis ET (&), OU (|), puis ⇒ et ⇔.',
      ],
      hints: [
        isKr
          ? 'Endis 1 : Evalye premye NON yo ak parantèz yo, apre sa ET epi OU / enplikasyon.'
          : 'Indice 1 : Évalue d’abord les parenthèses et les négations (NON), puis ET, puis OU / implication (si P alors Q n’est faux que si P est vrai et Q faux).',
      ],
      answer: valLabel,
    }
  } catch {
    return null
  }
}

const HIGHER_ADJECTIVES = new Set([
  'grand', 'grande', 'age', 'agee', 'vieux', 'vieille', 'rapide', 'vite', 'lourd', 'lourde',
  'fort', 'forte', 'cher', 'chere', 'haut', 'haute', 'long', 'longue', 'riche', 'meilleur', 'meilleure',
  'superieur', 'superieure', 'grand(e)', 'pi gran', 'pi wo',
])
const LOWER_ADJECTIVES = new Set([
  'petit', 'petite', 'jeune', 'lent', 'lente', 'leger', 'legere', 'faible', 'bas', 'basse',
  'court', 'courte', 'pauvre', 'inferieur', 'inferieure', 'moins bon', 'pire', 'pi piti',
])

function cleanEntity(raw) {
  return raw
    .trim()
    .replace(/^(?:le|la|l'|les|un|une|que)\s+/i, '')
    .replace(/[.,;!?]+$/, '')
    .trim()
}

function trySolveOrderingPuzzle(question, isKr) {
  const norm = normLower(question)
  // Détecter les phrases de comparaison : "X est plus grand que Y", "X est moins âgé que Y", "X est plus jeune que Y"
  const clauses = norm
    .split(/(?:[.!?;]|\bet\b|\bmais\b|\balors\b|,)/)
    .map((c) => c.trim())
    .filter(Boolean)

  const edges = [] // { higher: string, lower: string, raw: string }
  const entities = new Map() // normName -> displayName

  const registerEntity = (raw) => {
    const cleaned = cleanEntity(raw)
    if (!cleaned || cleaned.length > 35 || /\b(qui|quel|quelle|combien|plus|moins)\b/.test(cleaned)) return null
    const key = cleaned.toLowerCase()
    if (!entities.has(key)) {
      const display = cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
      entities.set(key, display)
    }
    return key
  }

  for (const rawClause of clauses) {
    const clause = rawClause.replace(/^(?:sachant\s+que|comme|or|car|puisque|si)\s+/i, '').trim()
    if (!clause || /\b(qui\s+est|quel|quelle|classe|ordonne|ordre)\b/.test(clause)) continue

    const cmpMatch = clause.match(
      /^([a-z0-9'\s-]{1,30}?)\s+(?:est|a|sont)\s+(plus|moins)\s+([a-z]+)\s+que\s+([a-z0-9'\s-]{1,30})$/i,
    )
    if (cmpMatch) {
      const left = registerEntity(cmpMatch[1])
      const dir = cmpMatch[2].toLowerCase()
      const adj = cmpMatch[3].toLowerCase()
      const right = registerEntity(cmpMatch[4])
      if (!left || !right || left === right) continue

      let isHigher
      if (HIGHER_ADJECTIVES.has(adj)) isHigher = dir === 'plus'
      else if (LOWER_ADJECTIVES.has(adj)) isHigher = dir === 'moins'
      else isHigher = dir === 'plus'

      edges.push({
        higher: isHigher ? left : right,
        lower: isHigher ? right : left,
        raw: clause,
      })
      continue
    }

    const symMatch = clause.match(/^([a-z0-9'\s-]{1,20})\s*([><])\s*([a-z0-9'\s-]{1,20})$/)
    if (symMatch) {
      const left = registerEntity(symMatch[1])
      const op = symMatch[2]
      const right = registerEntity(symMatch[3])
      if (!left || !right || left === right) continue
      edges.push({
        higher: op === '>' ? left : right,
        lower: op === '>' ? right : left,
        raw: clause,
      })
    }
  }

  if (edges.length < 2 || entities.size < 3) return null

  // Tri topologique + détection de cycle
  const nodes = [...entities.keys()]
  const adj = new Map(nodes.map((n) => [n, new Set()]))
  const inDegree = new Map(nodes.map((n) => [n, 0]))

  for (const e of edges) {
    if (!adj.get(e.higher).has(e.lower)) {
      adj.get(e.higher).add(e.lower)
      inDegree.set(e.lower, (inDegree.get(e.lower) || 0) + 1)
    }
  }

  const queue = nodes.filter((n) => inDegree.get(n) === 0)
  const topo = []
  const tempIn = new Map(inDegree)
  while (queue.length > 0) {
    const u = queue.shift()
    topo.push(u)
    for (const v of adj.get(u)) {
      tempIn.set(v, tempIn.get(v) - 1)
      if (tempIn.get(v) === 0) queue.push(v)
    }
  }

  if (topo.length !== nodes.length) {
    return {
      kind: 'logic_contradiction',
      title: isKr ? 'Kontradiksyon lojik' : 'Contradiction logique détectée',
      questionSummary: edges.map((e) => `${entities.get(e.higher)} > ${entities.get(e.lower)}`).join(' ; '),
      steps: [
        isKr
          ? 'Konparezon yo fè yon bouk (yon sik), kidonk yo kontredi youn lòt.'
          : 'Les relations forment un cycle (ex. A > B > C > A), ce qui est logiquement contradictoire.',
      ],
      hints: ['Indice 1 : Trace les relations sous forme de flèches A → B et vérifie si elles forment une boucle impossible.'],
      answer: isKr ? 'Enposib pou klase : done yo kontredi youn lòt.' : 'Classement impossible : les prémisses contiennent une contradiction.',
    }
  }

  const topCandidates = nodes.filter((n) => inDegree.get(n) === 0).map((n) => entities.get(n))
  const outDegree = new Map(nodes.map((n) => [n, adj.get(n).size]))
  const bottomCandidates = nodes.filter((n) => outDegree.get(n) === 0).map((n) => entities.get(n))

  const questionPart = clauses
    .filter((c) => /\b(qui\s+est|quel|quelle|classe|ordonne|ordre|rang)\b/.test(c))
    .join(' ') || clauses[clauses.length - 1] || norm
  const wantsLowest = /\b(plus\s+(?:petit|petite|jeune|lent|lente|leger|legere|faible|bas|basse|court|courte|pauvre|moins)|pi\s+piti)\b/.test(questionPart)
  const wantsHighest = /\b(plus\s+(?:grand|grande|age|agee|vieux|vieille|rapide|lourd|lourde|fort|forte|cher|chere|haut|haute|long|longue|riche|meilleur|meilleure)|pi\s+gran)\b/.test(questionPart)
  const wantsOrder = /\b(ordre|classe|du\s+plus|ranger|rang)\b/.test(questionPart)

  const chainLabels = topo.map((n) => entities.get(n))
  const isTotalOrder =
    topCandidates.length === 1 &&
    bottomCandidates.length === 1 &&
    topo.every((n, idx) => idx === topo.length - 1 || adj.get(n).has(topo[idx + 1]))

  let answer
  if (wantsLowest && !wantsOrder) {
    answer =
      bottomCandidates.length === 1
        ? bottomCandidates[0]
        : isKr
          ? `Nou pa ka deside yon sèl : ${bottomCandidates.join(' oswa ')} (pa gen konparezon dirèk ant yo).`
          : `Impossible de trancher entre ${bottomCandidates.join(' et ')} avec les seules informations données.`
  } else if (wantsHighest && !wantsOrder) {
    answer =
      topCandidates.length === 1
        ? topCandidates[0]
        : isKr
          ? `Nou pa ka deside yon sèl : ${topCandidates.join(' oswa ')} (pa gen konparezon dirèk ant yo).`
          : `Impossible de trancher entre ${topCandidates.join(' et ')} avec les seules informations données.`
  } else {
    answer = isTotalOrder
      ? `${chainLabels.join(' > ')} (du plus élevé au moins élevé)`
      : `Ordre partiel compatible : ${chainLabels.join(' ≥ ')} (sommets : ${topCandidates.join(', ')} ; bas : ${bottomCandidates.join(', ')})`
  }

  return {
    kind: 'logic_ordering',
    title: isKr ? 'Rezònman lojik (konparezon)' : 'Raisonnement logique par transitivité',
    questionSummary: edges.map((e) => `${entities.get(e.higher)} > ${entities.get(e.lower)}`).join(', '),
    steps: [
      isKr
        ? `Relasyon tradui yo : ${edges.map((e) => `${entities.get(e.higher)} > ${entities.get(e.lower)}`).join(' ; ')}.`
        : `Relations traduites : ${edges.map((e) => `${entities.get(e.higher)} > ${entities.get(e.lower)}`).join(' ; ')}.`,
      isTotalOrder
        ? isKr
          ? `Pa tranzitivite, lòd konplè a se : ${chainLabels.join(' > ')}.`
          : `Par transitivité, on obtient l’ordre complet : ${chainLabels.join(' > ')}.`
        : isKr
          ? `Tout relasyon yo pa kouvri chak pè dirèkteman, men yo bay klasman sa a : ${chainLabels.join(' ≥ ')}.`
          : `Les prémisses donnent cet ordre partiel : ${chainLabels.join(' ≥ ')}.`,
    ],
    hints: [
      isKr
        ? 'Endis 1 : Tradui chak fraz an senbòl « > » (pi wo/pi gran) epi kole yo ansanm pa tranzitivite.'
        : 'Indice 1 : Traduis chaque phrase avec le signe « > » (par exemple A > B), puis enchaîne-les par transitivité.',
    ],
    answer,
  }
}

function singularizeToken(word) {
  const w = normLower(word)
    .replace(/^(?:les|des|un|une|le|la|l')\s+/i, '')
    .trim()
  if (w.endsWith('aux') && w.length > 4) return `${w.slice(0, -3)}al`
  if (w.endsWith('s') && w.length > 3) return w.slice(0, -1)
  return w
}

function trySolveSyllogism(question, isKr) {
  const norm = normLower(question)
  if (!/\b(tous|toutes|tout|aucun|aucune|chaque|nul)\b/.test(norm)) return null

  const sentences = norm
    .split(/[.!?;]+/)
    .map((s) => s.trim())
    .filter(Boolean)

  const inclusions = [] // { sub, sup }
  const exclusions = [] // [A, B]
  const memberOf = [] // { item, cls }
  const notMemberOf = [] // { item, cls }
  let questionTarget = null

  for (const s of sentences) {
    // Question finale : "X est-il (un) C ?" ou "Que peut-on conclure ?"
    if (/\b(est[\s-]+il|est[\s-]+elle|sont[\s-]+ils|conclure|vrai|faux|peut[\s-]+on)\b/.test(s) || /\?$/.test(s)) {
      const qm = s.match(/^(?:donc|alors|est[\s-]?ce\s+que)?\s*([a-z0-9'\s-]+?)\s+est(?:[\s-]+(?:il|elle))?\s+(?:un|une|des|le|la)?\s*([a-z0-9'\s-]+)\??$/i)
      if (qm) {
        questionTarget = { item: singularizeToken(qm[1]), cls: singularizeToken(qm[2]), raw: s }
      }
      continue
    }

    const univPos = s.match(/^(?:or\s+)?(?:tous|toutes|tout|chaque)\s+(?:les\s+)?([a-z0-9'\s-]+?)\s+(?:sont|est)\s+(?:des|un|une|les)?\s*([a-z0-9'\s-]+)$/i)
    if (univPos) {
      inclusions.push({ sub: singularizeToken(univPos[1]), sup: singularizeToken(univPos[2]) })
      continue
    }

    const univNeg = s.match(/^(?:or\s+)?(?:aucun|aucune|nul|nulle)\s+([a-z0-9'\s-]+?)\s+n['’\s]?(?:est|sont)\s+(?:un|une|des)?\s*([a-z0-9'\s-]+)$/i)
    if (univNeg) {
      exclusions.push([singularizeToken(univNeg[1]), singularizeToken(univNeg[2])])
      continue
    }

    const instNeg = s.match(/^(?:or\s+)?([a-z0-9'\s-]+?)\s+n['’\s]?est\s+pas\s+(?:un|une|des|le|la)?\s*([a-z0-9'\s-]+)$/i)
    if (instNeg) {
      notMemberOf.push({ item: singularizeToken(instNeg[1]), cls: singularizeToken(instNeg[2]) })
      continue
    }

    const instPos = s.match(/^(?:or\s+)?([a-z0-9'\s-]+?)\s+est\s+(?:un|une|des|le|la)?\s*([a-z0-9'\s-]+)$/i)
    if (instPos) {
      memberOf.push({ item: singularizeToken(instPos[1]), cls: singularizeToken(instPos[2]) })
    }
  }

  if (inclusions.length === 0 && exclusions.length === 0) return null

  // Fermeture transitive des inclusions (A ⊆ B ⊆ C => A ⊆ C)
  const reachSuper = (startCls) => {
    const visited = new Set([startCls])
    const queue = [startCls]
    while (queue.length > 0) {
      const curr = queue.shift()
      for (const inc of inclusions) {
        if (inc.sub === curr && !visited.has(inc.sup)) {
          visited.add(inc.sup)
          queue.push(inc.sup)
        }
      }
    }
    return visited
  }

  // Déductions pour chaque individu connu
  const conclusions = []
  for (const m of memberOf) {
    const supers = reachSuper(m.cls)
    supers.delete(m.cls)
    for (const sup of supers) {
      conclusions.push(`${m.item} est ${sup}`)
    }
    const allMemberClasses = new Set([m.cls, ...supers])
    for (const [a, b] of exclusions) {
      if (allMemberClasses.has(a)) conclusions.push(`${m.item} n’est pas ${b}`)
      if (allMemberClasses.has(b)) conclusions.push(`${m.item} n’est pas ${a}`)
    }
  }

  // Déductions universelles A ⊆ B et aucun B n'est C => aucun A n'est C
  for (const inc of inclusions) {
    const supers = reachSuper(inc.sub)
    for (const s of supers) {
      if (s !== inc.sub && s !== inc.sup) {
        conclusions.push(`Tous les ${inc.sub} sont ${s}`)
      }
    }
    for (const [a, b] of exclusions) {
      if (supers.has(a)) conclusions.push(`Aucun ${inc.sub} n’est ${b}`)
      if (supers.has(b)) conclusions.push(`Aucun ${inc.sub} n’est ${a}`)
    }
  }

  let answer
  const steps = []

  if (questionTarget) {
    const targetItemMatches = memberOf.filter((m) => m.item === questionTarget.item)
    const derivedClasses = new Set()
    const excludedClasses = new Set()
    for (const m of targetItemMatches) {
      for (const c of reachSuper(m.cls)) derivedClasses.add(c)
    }
    for (const c of derivedClasses) {
      for (const [a, b] of exclusions) {
        if (c === a) excludedClasses.add(b)
        if (c === b) excludedClasses.add(a)
      }
    }
    if (derivedClasses.has(questionTarget.cls)) {
      steps.push(`Comme ${questionTarget.item} appartient à l’ensemble inclus dans « ${questionTarget.cls} », la propriété se transmet nécessairement.`)
      answer = isKr
        ? `Wi, nou ka dedui ak sètitid ke ${questionTarget.item} se ${questionTarget.cls}.`
        : `Oui, on peut conclure avec certitude que ${questionTarget.item} est ${questionTarget.cls}.`
    } else if (excludedClasses.has(questionTarget.cls)) {
      steps.push(`Les deux ensembles sont disjoints d’après les prémisses.`)
      answer = isKr
        ? `Non, daprè enfòmasyon yo, ${questionTarget.item} pa ${questionTarget.cls}.`
        : `Non, d’après les prémisses, ${questionTarget.item} n’est pas ${questionTarget.cls}.`
    } else {
      steps.push(
        `Attention au piège logique : être dans un ensemble plus large n’implique pas d’appartenir au sous-ensemble (ex. tous les A sont B ne signifie pas que tous les B sont A).`,
      )
      answer = isKr
        ? `Nou pa ka konkli ak sètitid si ${questionTarget.item} se ${questionTarget.cls} oswa non (enfòmasyon yo pa sifi).`
        : `On ne peut pas conclure avec certitude que ${questionTarget.item} est ${questionTarget.cls} : les prémisses ne permettent pas d’inverser l’inclusion.`
    }
  } else if (conclusions.length > 0) {
    const uniq = [...new Set(conclusions)]
    steps.push(`En combinant les inclusions et exclusions des prémisses :`)
    answer = uniq.join(' ; ')
  } else {
    return null
  }

  return {
    kind: 'syllogism',
    title: isKr ? 'Silojism ak dediksyon lojik' : 'Syllogisme & déduction logique',
    questionSummary: sentences[0],
    steps,
    hints: [
      isKr
        ? 'Endis 1 : Desine sèk ki rantre youn nan lòt (si tout A nan B, sèk A a andan sèk B a) epi gade ki kote eleman an ye.'
        : 'Indice 1 : Représente chaque catégorie par un cercle (si tout A est B, le cercle A est entièrement dans B) et vérifie si la conclusion est obligatoire.',
    ],
    answer,
  }
}

function trySolveClassicWordProblems(question, isKr) {
  const norm = normLower(question)

  // A. Somme et différence : "somme de deux nombres est 30 et leur différence est 6"
  const sumDiffMatch =
    norm.match(/somme[^0-9]*(\d+(?:[.,]\d+)?)[^0-9]*difference[^0-9]*(\d+(?:[.,]\d+)?)/i) ||
    norm.match(/difference[^0-9]*(\d+(?:[.,]\d+)?)[^0-9]*somme[^0-9]*(\d+(?:[.,]\d+)?)/i)
  if (sumDiffMatch) {
    const sumFirst = /^somme/.test(sumDiffMatch[0])
    const s = Number((sumFirst ? sumDiffMatch[1] : sumDiffMatch[2]).replace(',', '.'))
    const d = Number((sumFirst ? sumDiffMatch[2] : sumDiffMatch[1]).replace(',', '.'))
    const x = (s + d) / 2
    const y = (s - d) / 2
    return {
      kind: 'sum_difference',
      title: isKr ? 'Pwoblèm sòm ak diferans' : 'Problème somme et différence',
      questionSummary: `x + y = ${formatNumber(s)} et x - y = ${formatNumber(d)}`,
      steps: [
        `On pose x + y = ${formatNumber(s)} et x - y = ${formatNumber(d)}.`,
        `En additionnant les deux équations : 2x = ${formatNumber(s)} + ${formatNumber(d)} = ${formatNumber(s + d)} ⇒ x = ${formatNumber(x)}.`,
        `Puis y = ${formatNumber(s)} - ${formatNumber(x)} = ${formatNumber(y)}.`,
      ],
      hints: [
        `Indice 1 : Pose deux équations : x + y = ${formatNumber(s)} et x - y = ${formatNumber(d)}.`,
        'Indice 2 : Additionne les deux équations membre à membre pour éliminer y.',
      ],
      answer: `${formatNumber(x)} et ${formatNumber(y)}`,
    }
  }

  // B. Problème classique type "total S, l'un coûte/a D de plus que l'autre"
  const moreThanSumMatch = norm.match(
    /\b(?:coutent?|valent?|total|somme\s+de\s+leurs\s+ages?|ensemble)\b[^0-9]{0,25}\b(\d+(?:[.,]\d+)?)\b[^?!]{1,100}?\b(\d+(?:[.,]\d+)?)\s*(?:ans?|htg|\$|€|gourdes?)?\s+de\s+plus\s+que\b/i,
  )
  if (moreThanSumMatch) {
    const total = Number(moreThanSumMatch[1].replace(',', '.'))
    const diff = Number(moreThanSumMatch[2].replace(',', '.'))
    if (total >= diff) {
      const small = (total - diff) / 2
      const big = small + diff
      return {
        kind: 'relative_difference_sum',
        title: isKr ? 'Pwoblèm aljèb ak eka' : 'Problème logique (total et écart)',
        questionSummary: `p + (p + ${formatNumber(diff)}) = ${formatNumber(total)}`,
        steps: [
          `Attention au piège intuitif : si le plus petit vaut p, le plus grand vaut p + ${formatNumber(diff)}.`,
          `Donc p + (p + ${formatNumber(diff)}) = ${formatNumber(total)} ⇒ 2p = ${formatNumber(total - diff)} ⇒ p = ${formatNumber(small)}.`,
          `Le plus grand vaut alors ${formatNumber(small)} + ${formatNumber(diff)} = ${formatNumber(big)}.`,
        ],
        hints: [
          `Indice 1 : Appelle p la plus petite valeur ; l’autre vaut p + ${formatNumber(diff)} (et non pas ${formatNumber(total - diff)} directement).`,
          `Indice 2 : Résous 2p + ${formatNumber(diff)} = ${formatNumber(total)}.`,
        ],
        answer: `${formatNumber(small)} et ${formatNumber(big)}`,
      }
    }
  }

  // C. Pythagore chiffré explicite (ex: "Pythagore : a = 3 et b = 4, calcule l'hypoténuse" ou "côtés 6 et 8")
  if (/\b(pythagore|triangle\s+rectangle|hypotenuse)\b/.test(norm)) {
    const nums = parseNumberList(norm)
    if (nums.length === 2 && nums[0] > 0 && nums[1] > 0) {
      const wantsLeg = /\b(autre\s+cote|cote\s+manquant)\b/.test(norm) || /\bhypotenuse\s*(?:vaut|=|est|de)\s*\d/i.test(norm)
      if (wantsLeg) {
        const hyp = Math.max(nums[0], nums[1])
        const leg = Math.min(nums[0], nums[1])
        if (hyp > leg) {
          const otherSq = hyp * hyp - leg * leg
          const other = Math.sqrt(otherSq)
          return {
            kind: 'pythagoras_leg',
            title: 'Théorème de Pythagore',
            questionSummary: `hypoténuse = ${formatNumber(hyp)}, côté = ${formatNumber(leg)}`,
            steps: [
              `c² = a² + b² ⇒ ${formatNumber(hyp)}² = ${formatNumber(leg)}² + b².`,
              `b² = ${formatNumber(hyp * hyp)} - ${formatNumber(leg * leg)} = ${formatNumber(otherSq)}.`,
              `b = √${formatNumber(otherSq)} = ${formatNumber(other)}.`,
            ],
            hints: [
              `Indice 1 : Écris c² = a² + b² avec l’hypoténuse c = ${formatNumber(hyp)}.`,
              `Indice 2 : Soustrais ${formatNumber(leg)}² à ${formatNumber(hyp)}² puis prends la racine carrée.`,
            ],
            answer: formatNumber(other),
          }
        }
      } else {
        const a = nums[0]
        const b = nums[1]
        const cSq = a * a + b * b
        const c = Math.sqrt(cSq)
        return {
          kind: 'pythagoras_hyp',
          title: 'Théorème de Pythagore',
          questionSummary: `a = ${formatNumber(a)}, b = ${formatNumber(b)}`,
          steps: [
            `Dans le triangle rectangle : c² = a² + b² = ${formatNumber(a)}² + ${formatNumber(b)}² = ${formatNumber(a * a)} + ${formatNumber(b * b)} = ${formatNumber(cSq)}.`,
            `c = √${formatNumber(cSq)} = ${formatNumber(c)}.`,
          ],
          hints: [
            `Indice 1 : Pose le théorème de Pythagore : c² = ${formatNumber(a)}² + ${formatNumber(b)}².`,
            `Indice 2 : Calcule la somme des carrés puis prends la racine carrée.`,
          ],
          answer: formatNumber(c),
        }
      }
    }
  }

  return null
}

/* ==========================================================================
   6. Extraction d'expression arithmétique depuis une phrase en français/kreyòl
   ========================================================================== */

function extractCandidateExpression(question) {
  let s = String(question || '').trim()
  // Rejeter d'emblée les questions d'orientation / dates / codes scolaires évidents sans calcul réel
  if (/\b(20\d{2}|19\d{2})\b/.test(s) && !/[+\-*/×÷^=!]/.test(s)) return null
  if (/\b(ns[1-4]|9e\s*af|res-\d+|http:\/\/|https:\/\/)\b/i.test(s)) return null

  const promptMatch = stripAccents(s)
    .toLowerCase()
    .match(
      /(?:combien\s+(?:font|fait|vaut)|calcule(?:r)?|quel\s+est\s+le\s+resultat\s+de|resultat\s+de|evaluer?|konbyen|kalkile)\s*[:=]?\s*(.+)$/i,
    )

  if (promptMatch) {
    s = promptMatch[1]
      .replace(/\s+(?:ye|fe)\s*[?!.]*$/i, '')
      .replace(/[?!.]+$/, '')
      .trim()
  } else {
    s = s.replace(/[?!.]+$/, '').trim()
  }

  // Enlever un "= ?" final éventuel
  s = s.replace(/=\s*\??\s*$/, '').trim()
  return s
}

/* ==========================================================================
   7. Formatage final & point d'entrée public
   ========================================================================== */

function formatSolvedResult(result, options = {}) {
  const isKr = options.language === 'kr'
  const tutorMode = Boolean(options.tutorMode)
  const nbHints = typeof options.nbHints === 'number' ? options.nbHints : 0

  if (tutorMode && nbHints > 0 && Array.isArray(result.hints) && result.hints.length > 0) {
    const shownHints = result.hints.slice(0, nbHints)
    const opener = isKr
      ? `Ann rezoud sa etap pa etap ansanm (${result.title}) san m pa ba w repons lan touswit :`
      : `On va résoudre ça ensemble étape par étape (**${result.title}**) pour que tu trouves par toi-même :`
    const closing = isKr
      ? 'Eseye kalkile oswa dedui ak endis sa yo epi voye sa w jwenn nan pou mwen !'
      : 'Avec ces pistes, quelle valeur ou conclusion proposes-tu ? Écris-moi ta démarche et on vérifie ensemble !'
    return [opener, ...shownHints, closing].join('\n\n')
  }

  const lines = []
  lines.push(`**${result.title}** — *${result.questionSummary}*`)
  if (result.steps.length > 0) {
    lines.push(result.steps.map((step, idx) => `${idx + 1}. ${step}`).join('\n'))
  }
  lines.push(isKr ? `**Rezilta :** ${result.answer}` : `**Résultat :** ${result.answer}`)
  return lines.join('\n\n')
}

/**
 * @param {string} question
 * @returns {boolean}
 */
export function isMathOrLogicQuery(question) {
  if (solveMathLogic(question) !== null) return true
  const norm = normLower(question)
  const hasMathLogicKeywords =
    /\b(calcule|calculer|combien\s+font|combien\s+vaut|pourcentage|moyenne|equation|resoudre|resous|suite\s+logique|syllogisme|deduction|logique|probabilite|factorielle|racine\s+carree|pgcd|ppcm|nombre\s+premier|diviseurs?|convertis|conversion|konbyen|kalkile)\b/.test(
      norm,
    )
  const hasExternalEntityCue =
    /\b(universite|inivesite|ecole|lekol|lycee|edumaps|menfp|infp|ueh|concours|tarif|bourse|bourses|frais\s+d|inscription|departement|commune|jacmel|delmas|petion[\s-]?ville|port[\s-]?au[\s-]?prince|cap[\s-]?haitien)\b/.test(
      norm,
    )
  return hasMathLogicKeywords && !hasExternalEntityCue
}

/**
 * @param {string} question
 * @param {{ language?: 'fr' | 'kr', tutorMode?: boolean, nbHints?: number }} [options]
 * @returns {{ kind: string, title: string, questionSummary: string, steps: string[], hints: string[], answer: string, formatted: string } | null}
 */
export function solveMathLogic(question, options = {}) {
  const raw = String(question || '').trim()
  if (!raw || raw.length > 900) return null

  const isKr = options.language === 'kr'
  const norm = normLower(raw)

  // Ne jamais court-circuiter une question d'établissement/tarif/concours imaginaire ou d'orientation pure
  const hasInstitutionGuard =
    /\b(tarif\s+exact|concours\s+de\s+l|universite\s+imaginaire|inivesite\s+imajine|imajine|atlantis)\b/.test(norm) ||
    (/\b(universites?|inivesite|ecoles?|lekol|lycees?|etablissements?|edumaps)\b/.test(norm) && !/\b(moyenne|mwayen|pourcentage|pousan|suite|equation)\b/.test(norm))
  if (hasInstitutionGuard) return null

  const candidates = [
    () => trySolveBooleanLogic(raw, isKr),
    () => trySolveSyllogism(raw, isKr),
    () => trySolveOrderingPuzzle(raw, isKr),
    () => trySolvePercentagesAndStats(raw, isKr),
    () => trySolveNumberTheoryAndUnits(raw, isKr),
    () => trySolveClassicWordProblems(raw, isKr),
    () => trySolveSequence(raw, isKr),
    () => trySolveEquation(raw, isKr),
  ]

  for (const resolver of candidates) {
    const solved = resolver()
    if (solved) {
      return {
        ...solved,
        formatted: formatSolvedResult(solved, options),
      }
    }
  }

  // En dernier recours : expression arithmétique directe ou en phrase ("combien font 12 * 8 ?")
  const candidateExpr = extractCandidateExpression(raw)
  if (candidateExpr) {
    const evalRes = safeEvaluateArithmetic(candidateExpr)
    if (evalRes.ok) {
      const formattedVal = formatNumber(evalRes.value)
      const result = {
        kind: 'arithmetic',
        title: isKr ? 'Kalkil matematik' : 'Calcul mathématique',
        questionSummary: candidateExpr,
        steps: [
          isKr
            ? `Nou aplike lòd operasyon yo sou \`${evalRes.normalizedExpr}\` :`
            : `En respectant la priorité des opérations (parenthèses, puissances, ×/÷, puis +/−) sur \`${evalRes.normalizedExpr}\` :`,
          `${candidateExpr} = ${formattedVal}.`,
        ],
        hints: [
          isKr
            ? `Endis 1 : Kòmanse pa parantèz yo ak miltiplikasyon/divizyon yo anvan adisyon/soustraksyon nan \`${candidateExpr}\`.`
            : `Indice 1 : Respecte les priorités opératoires sur \`${candidateExpr}\` (parenthèses → puissances → × et ÷ → + et −).`,
        ],
        answer: formattedVal,
      }
      return {
        ...result,
        formatted: formatSolvedResult(result, options),
      }
    }

    if (evalRes.domainError) {
      const errorMessages = {
        ZERO_DIV: isKr ? 'Divizyon pa zewo enposib nan matematik.' : 'Division par zéro impossible en mathématiques.',
        NEGATIVE_SQRT: isKr
          ? 'Rasin kare yon nonb negatif pa egziste nan nonb reyèl yo (ℝ).'
          : 'La racine carrée d’un nombre négatif n’existe pas dans les nombres réels (ℝ).',
        LOG_DOMAIN: isKr
          ? 'Logaritm lan defini sèlman pou nonb ki pi gwo pase zewo (> 0).'
          : 'Le logarithme est défini uniquement pour des valeurs strictement positives (> 0).',
        FACTORIAL: evalRes.message || 'Domaine invalide pour la factorielle.',
      }
      const msg = errorMessages[evalRes.domainError] || 'Opération mathématique hors domaine.'
      const result = {
        kind: 'arithmetic_domain_error',
        title: isKr ? 'Règ domèn matematik' : 'Vérification mathématique',
        questionSummary: candidateExpr,
        steps: [msg],
        hints: [msg],
        answer: msg,
      }
      return {
        ...result,
        formatted: formatSolvedResult(result, options),
      }
    }
  }

  return null
}
