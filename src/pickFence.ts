type Fence = {
  closer: () => string
  isSafe: (input: string, language?: string) => boolean
  opener: (payload?: {language?: string}) => string
}

const makeBlock = (character: '`' | '~', length: number): Fence => {
  const delimiter = character.repeat(length)
  const collision = new RegExp(`^ {0,3}${delimiter}`, 'mu')
  return {
    opener: payload => `${delimiter}${payload?.language ?? ''}\n`,
    closer: () => `\n${delimiter}`,
    isSafe: input => !collision.test(input),
  }
}
const makeInline = (length: number): Fence => {
  const delimiter = '`'.repeat(length)
  const padding = length === 1 ? '' : ' '
  return {
    opener: () => `${delimiter}${padding}`,
    closer: () => `${padding}${delimiter}`,
    isSafe: (input, language) => !language && !input.includes(delimiter),
  }
}
const isCodeSafe = (input: string) => !input.includes('<code>') && !input.includes('</code>')
const escapeAttribute = (input: string) => input
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')

export const blockFences: Array<Fence> = [
  makeBlock('`', 3),
  makeBlock('`', 4),
  makeBlock('`', 5),
  makeBlock('`', 6),
  makeBlock('~', 3),
  makeBlock('~', 4),
  makeBlock('~', 5),
  makeBlock('~', 6),
  makeBlock('`', 7),
  makeBlock('~', 7),
  makeBlock('`', 8),
  {
    opener: () => '<code>\n',
    closer: () => '\n</code>',
    isSafe: isCodeSafe,
  },
]
export const inlineFences: Array<Fence> = [
  makeInline(1),
  makeInline(2),
  makeInline(3),
  makeInline(4),
  {
    opener: payload => (payload?.language ? `<code language="${escapeAttribute(payload.language)}">` : '<code>'),
    closer: () => '</code>',
    isSafe: isCodeSafe,
  },
]
export const pickFence = (input: string, inline = false, language?: string): Fence => {
  const candidates = inline ? inlineFences : blockFences
  const fence = candidates.find(candidate => candidate.isSafe(input, language))
  if (!fence) {
    throw new RangeError('No safe fence is available.')
  }
  return fence
}
