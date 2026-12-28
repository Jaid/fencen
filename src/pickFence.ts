import getFence from 'safe-fence'

type Fence = {
  closer: () => string
  isSafe: (input: string, language?: string) => boolean
  opener: (payload?: {language?: string}) => string
}

const makeBlock = (character: '`' | '~', length: number): [string, Fence] => {
  const delimiter = character.repeat(length)
  const options = {
    character,
    fallbacks: [],
    minimum: length,
    maximum: length,
    exhaustion: 'null',
  } as const
  return [delimiter, {
    opener: payload => `${delimiter}${payload?.language ?? ''}\n`,
    closer: () => `\n${delimiter}`,
    isSafe: input => getFence(input, options) === delimiter,
  }]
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
const markdownBlocks = new Map([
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
])
const codeBlock: Fence = {
  opener: () => '<code>\n',
  closer: () => '\n</code>',
  isSafe: isCodeSafe,
}
const pickBlock = (input: string) => {
  const delimiter = getFence(input, {
    fallbackThreshold: 6,
    maximum: 8,
    exhaustion: 'null',
  })
  const fence = delimiter === null ? undefined : markdownBlocks.get(delimiter)
  return fence ?? (isCodeSafe(input) ? codeBlock : undefined)
}

export const blockFences: Array<Fence> = [...markdownBlocks.values(), codeBlock]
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
  const fence = inline ? inlineFences.find(candidate => candidate.isSafe(input, language)) : pickBlock(input)
  if (!fence) {
    throw new RangeError('No safe fence is available.')
  }
  return fence
}
