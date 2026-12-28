import {describe, expect, test} from 'bun:test'

import fencen, {blockFences, inlineFences, pickFence} from '#src/main.ts'

describe('fence selection', () => {
  test('keeps the existing block candidates and their individual collision checks', () => {
    const input = '   `````ts'
    const fence = pickFence(input)
    expect(blockFences[3]).toBe(fence)
    expect(fence.opener()).toBe('``````\n')
    expect(fence.isSafe(input)).toBe(true)
    expect(fence.isSafe('``````')).toBe(false)
  })
  test('switches to tildes before longer backtick fences', () => {
    const input = '``````\u{2028}~~~'
    expect(fencen.block(input, {language: 'md'})).toBe('~~~~md\n``````\u{2028}~~~\n~~~~')
  })
  test('pads multi-backtick inline fences on both sides', () => {
    expect(fencen.inline('`a``b`')).toBe('``` `a``b` ```')
  })
  test('uses the block fallback only when it can surround the input', () => {
    const input = '````````\n~~~~~~~'
    expect(blockFences.at(-1)).toBe(pickFence(input))
    expect(fencen(input)).toBe(`<code>\n${input}\n</code>`)
    expect(() => pickFence(`${input}\n<code>`)).toThrow(RangeError)
    expect(() => pickFence(`${input}~\n<code>`)).toThrow(RangeError)
  })
  test('uses unpadded tags as the last inline candidate', () => {
    expect(fencen('````', {inline: true})).toBe('<code>````</code>')
    expect(() => fencen.inline('````</code>')).toThrow(RangeError)
  })
  test('honors an explicit inline language at the low-level renderer', () => {
    const language = '"ts&xml<>'
    const fence = pickFence('value', true, language)
    expect(inlineFences.at(-1)).toBe(fence)
    expect(fence.opener({language})).toBe('<code language="&quot;ts&amp;xml&lt;&gt;">')
    expect(() => pickFence('</code>', true, language)).toThrow(RangeError)
  })
})
describe('rendering mode', () => {
  test('auto decides after trimming and preserves internal line breaks', () => {
    expect(fencen('\r\nhello\n', {inline: 'auto'})).toBe('`hello`')
    expect(fencen('hello\u{2029}world', {inline: 'auto'})).toBe('```\nhello\u{2029}world\n```')
  })
  test('a language forces a block even for a single line', () => {
    expect(fencen('hello', {
      inline: 'auto',
      language: 'txt',
    })).toBe('```txt\nhello\n```')
    expect(fencen.inline('</code>', {language: 'html'})).toBe('```html\n</code>\n```')
  })
})
describe('trimming', () => {
  const input = '\n  one  \r\n    two\t\n \n'
  test('defaults to removing only surrounding blank lines', () => {
    expect(fencen(input)).toBe('```\n  one  \r\n    two\t\n```')
    expect(fencen(' \t\r\n  ', {trim: true})).toBe('```\n\n```')
  })
  test('can preserve all whitespace', () => {
    expect(fencen.inline(input, {trim: false})).toBe(`\`${input}\``)
  })
  test('trims trailing whitespace independently of indentation and blank lines', () => {
    expect(fencen(input, {trim: {lines: true}})).toBe('```\n\n  one\r\n    two\n\n\n```')
  })
  test('ignores blank lines when measuring shared indentation', () => {
    expect(fencen(input, {trim: {indentation: true}})).toBe('```\n\none  \r\n  two\t\n\n\n```')
  })
  test('keeps indentation when a later line starts in the first column', () => {
    expect(fencen('  one\ntwo', {trim: {indentation: true}})).toBe('```\n  one\ntwo\n```')
  })
  test('checks for fence collisions after combined trimming', () => {
    const trim = {
      vertical: true,
      lines: true,
      indentation: true,
    }
    expect(fencen('\n    ```  \r\n      body\t\n', {trim})).toBe('````\n```\r\n  body\n````')
  })
})
