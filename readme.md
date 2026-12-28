# fencen

Wrap code in Markdown fences that don’t collide with the content.

```sh
bun add fencen
```

## Usage

```ts
import fencen from 'fencen'

fencen('hello') // '```\nhello\n```'
fencen.block('const x = 1', {language: 'ts'}) // '```ts\nconst x = 1\n```'
fencen.inline('hello ` world') // '`` hello ` world ``'
fencen('\nhello\n', {inline: 'auto'}) // '`hello`'
```

`fencen` defaults to a block. `fencen.inline` and `fencen.block` set `inline` to `true` and `false`, respectively. With `inline: 'auto'`, a single line after trimming gets an inline fence and multiple lines get a block.

A nonempty `language` always selects a block, even with `fencen.inline`. Markdown blocks append the language directly to the opening delimiter, so use a single-line language identifier like `ts`. The `<code>` block fallback omits the language.

## Trimming

The default, `trim: true`, removes only surrounding blank lines. Use `trim: false` to preserve the input exactly or select individual operations. In an object, omitted options are off.

```ts
fencen('  one  \r\n    two\t', {
  trim: {
    vertical: true,
    lines: true,
    indentation: true,
  },
}) // '```\none\r\n  two\n```'
```

- `vertical` removes surrounding blank lines.
- `lines` removes trailing whitespace from each line.
- `indentation` removes the minimum leading whitespace count across nonblank lines. Tabs count as one character.

Internal line endings are preserved. Fence selection uses the trimmed content.

## Choosing a fence directly

`pickFence(input, inline = false, language?)` skips trimming and returns the first candidate whose `isSafe(input, language)` succeeds. It throws a `RangeError` if none fits.

```ts
import {pickFence} from 'fencen'

const block = pickFence('```')
block.opener() // '````\n'
block.closer() // '\n````'

const inline = pickFence('value', true, 'ts')
inline.opener({language: 'ts'}) // '<code language="ts">'
inline.closer() // '</code>'
```

Unlike `fencen`, `pickFence` honors an explicit inline request with a language. It selects the `<code>` renderer, which escapes the language attribute when you pass it to `opener`.

For just the Markdown delimiter, use [safe-fence](https://www.npmjs.com/package/safe-fence). `fencen` uses it with `fallbackThreshold: 6` to prefer backticks through length 6, then maps the delimiter to a renderer. If no supported Markdown delimiter fits, it tries the `<code>` fallback.

The exported arrays list candidates in preference order:

- `blockFences`: 3–6 backticks, 3–6 tildes, 7 backticks, 7 tildes, 8 backticks and finally `<code>` on separate lines. A matching delimiter after 0–3 spaces at the start of any line rules out that candidate.
- `inlineFences`: 1–4 backticks, then `<code>`. Any occurrence of the delimiter rules it out. Multi-backtick fences add one space on each side of the content.

Both `<code>` fallbacks reject literal `<code>` and `</code>` in the input. They don’t escape the body or sanitize HTML.
