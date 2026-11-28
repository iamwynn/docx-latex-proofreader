export interface MathMatch {
  start: number
  end: number
  raw: string
  content: string
  displayMode: boolean
}

const displayMathPattern = /\$\$([\s\S]+?)\$\$/g
const inlineMathPattern = /\$(?!\$)(?:\\[\s\S]|[^$\\])+\$/g

function isEscaped(value: string, index: number): boolean {
  let backslashes = 0
  for (let cursor = index - 1; cursor >= 0 && value[cursor] === '\\'; cursor -= 1) {
    backslashes += 1
  }
  return backslashes % 2 === 1
}

export function findMathMatches(value: string): MathMatch[] {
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
