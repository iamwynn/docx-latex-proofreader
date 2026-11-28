import type { MathErrorItem, ProcessedDocument } from '../types/docx'
import { findMathMatches } from './mathUtils'

const excludedTags = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE'])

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
