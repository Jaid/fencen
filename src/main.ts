import {pickFence} from '#src/pickFence.ts'

export {blockFences, inlineFences, pickFence} from '#src/pickFence.ts'

type TrimOptions = {
  indentation?: boolean
  lines?: boolean
  vertical?: boolean
} | boolean

type Options = {
  inline?: 'auto' | boolean
  language?: string
  trim?: TrimOptions
}

const lineBreakPattern = /[\n\r\u{2028}\u{2029}]/u
const trimVertical = (input: string) => {
  const start = input.search(/^.*?\S/mu)
  if (start === -1) {
    return ''
  }
  const lastContentEnd = input.trimEnd().length
  const lineBreak = input.slice(lastContentEnd).search(lineBreakPattern)
  return input.slice(start, lineBreak === -1 ? undefined : lastContentEnd + lineBreak)
}
const getSharedIndentation = (input: string) => {
  let shared = Infinity
  for (const [line] of input.matchAll(/.+/gu)) {
    const length = line.search(/\S/u)
    if (length === 0) {
      return 0
    }
    if (length > 0) {
      shared = Math.min(shared, length)
    }
  }
  return shared === Infinity ? 0 : shared
}
const trimInput = (input: string, trim: TrimOptions = true) => {
  const {vertical, lines, indentation} = typeof trim === 'boolean' ? {vertical: trim} : trim
  const content = vertical ? trimVertical(input) : input
  const indent = indentation ? getSharedIndentation(content) : 0
  if (!lines && !indent) {
    return content
  }
  return content.replaceAll(/.+/gu, line => {
    const value = line.slice(indent)
    return lines ? value.trimEnd() : value
  })
}
const fencen = (input: string, options: Options = {}) => {
  const {inline = false, language, trim} = options
  const content = trimInput(input, trim)
  const useInline = !language && (inline === 'auto' ? !lineBreakPattern.test(content) : inline)
  const fence = pickFence(content, useInline)
  return `${fence.opener(options)}${content}${fence.closer()}`
}
fencen.inline = (input: string, options?: Omit<Options, 'inline'>) => fencen(input, {
  ...options,
  inline: true,
})
fencen.block = (input: string, options?: Omit<Options, 'inline'>) => fencen(input, {
  ...options,
  inline: false,
})

export default fencen
