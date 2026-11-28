import type { MathErrorItem, ProcessedDocument } from '../types/docx'

interface MathMatch {
  start: number
  end: number
  raw: string
  content: string
  displayMode: boolean
}

const displayMathPattern = /\$\$([\s\S]+?)\$\$/g
const inlineMathPattern = /\$(?!\$)(?:\\.|[^$\\])+\$/g
const excludedTags = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE'])

function isEscaped(value: string, index: number): boolean {
  let backslashes = 0
  for (let cursor = index - 1; cursor >= 0 && value[cursor] === '\\'; cursor -= 1) {
    backslashes += 1
  }
  return backslashes % 2 === 1
}

function findMathMatches(value: string): MathMatch[] {
  const matches: MathMatch[] = []
  const displayRanges: Array<[number, number]> = []
  let match: RegExpExecArray | null

  displayMathPattern.lastIndex = 0
  while ((match = displayMathPattern.exec(value)) !== null) {
    if (isEscaped(value, match.index)) continue
    const start = match.index
    const end = start + match[0].length
    matches.push({
      start,
      end,
      raw: match[0],
      content: match[1],
      displayMode: true,
    })
    displayRanges.push([start, end])
  }

  inlineMathPattern.lastIndex = 0
  while ((match = inlineMathPattern.exec(value)) !== null) {
    if (isEscaped(value, match.index)) continue
    const start = match.index
    const end = start + match[0].length
    if (displayRanges.some(([rangeStart, rangeEnd]) => start >= rangeStart && end <= rangeEnd)) continue
    matches.push({
      start,
      end,
      raw: match[0],
      content: match[0].slice(1, -1),
      displayMode: false,
    })
  }

  return matches.sort((left, right) => left.start - right.start)
}

function sanitizeDocument(document: Document): void {
  document.querySelectorAll('script, iframe, object, embed, form').forEach((element) => element.remove())

  document.querySelectorAll('*').forEach((element) => {
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase()
      const value = attribute.value.trim().toLowerCase()
      if (name.startsWith('on') || (['href', 'src', 'xlink:href'].includes(name) && value.startsWith('javascript:'))) {
        element.removeAttribute(attribute.name)
      }
    }
  })
}

export async function processDocx(arrayBuffer: ArrayBuffer): Promise<ProcessedDocument> {
  const [{ default: katex }, { default: mammoth }] = await Promise.all([
    import('katex'),
    import('mammoth'),
  ])
  const { value } = await mammoth.convertToHtml({ arrayBuffer })
  const parsed = new DOMParser().parseFromString(value, 'text/html')
  const container = parsed.body
  container.normalize()
  sanitizeDocument(parsed)

  const walker = parsed.createTreeWalker(container, NodeFilter.SHOW_TEXT)
  const textNodes: Text[] = []
  let currentNode: Node | null

  while ((currentNode = walker.nextNode())) {
    if (currentNode.parentElement?.closest(Array.from(excludedTags, (tag) => tag.toLowerCase()).join(','))) continue
    if (currentNode.nodeValue?.includes('$')) textNodes.push(currentNode as Text)
  }

  let totalMathCount = 0
  for (const textNode of textNodes) {
    const source = textNode.nodeValue ?? ''
    const matches = findMathMatches(source)
    if (matches.length === 0 || !textNode.parentNode) continue

    const fragment = parsed.createDocumentFragment()
    let cursor = 0
    for (const math of matches) {
      if (math.start > cursor) fragment.append(parsed.createTextNode(source.slice(cursor, math.start)))
      const interactive = parsed.createElement('span')
      interactive.className = 'math-interactive'
      interactive.setAttribute('data-raw-latex', math.raw)
      interactive.setAttribute('data-math-index', String(totalMathCount))
      interactive.setAttribute('role', 'button')
      interactive.setAttribute('tabindex', '0')
      interactive.setAttribute('aria-label', `Copy LaTeX ${math.raw}`)
      interactive.innerHTML = katex.renderToString(math.content, {
        displayMode: math.displayMode,
        throwOnError: false,
        errorColor: '#ef4444',
        strict: 'ignore',
      })
      fragment.append(interactive)
      totalMathCount += 1
      cursor = math.end
    }
    if (cursor < source.length) fragment.append(parsed.createTextNode(source.slice(cursor)))
    textNode.parentNode.replaceChild(fragment, textNode)
  }

  const errors: MathErrorItem[] = []
  parsed.querySelectorAll('.math-interactive .katex-error').forEach((errorNode) => {
    const interactive = errorNode.closest<HTMLElement>('.math-interactive')
    if (!interactive) return
    const index = errors.length
    const id = `math-error-${index}`
    interactive.id = id
    errors.push({
      id,
      index: index + 1,
      rawLatex: interactive.dataset.rawLatex ?? '',
      message: errorNode.getAttribute('title') || errorNode.textContent?.trim() || 'Unable to render this expression.',
    })
  })

  return { html: container.innerHTML, errors, totalMathCount }
}
