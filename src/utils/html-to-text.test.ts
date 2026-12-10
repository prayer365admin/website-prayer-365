import { describe, expect, it } from 'vitest'
import { htmlToPlainText } from './html-to-text'

describe('htmlToPlainText', () => {
  it('drops the style block', () => {
    expect(htmlToPlainText('<style>p{color:red}</style><p>Hi</p>')).toBe('Hi')
  })

  it('turns a break into a new line', () => {
    expect(htmlToPlainText('one<br />two')).toBe('one\ntwo')
  })

  it('decodes the entities our templates use', () => {
    expect(htmlToPlainText('Sent &middot; Prayer 365 &copy; 2026')).toBe('Sent · Prayer 365 © 2026')
  })

  it('keeps inline tags from splitting words', () => {
    expect(
      htmlToPlainText('Hello <strong>Maria</strong>, <a href="https://x">unsubscribe</a>.'),
    ).toBe('Hello Maria, unsubscribe.')
  })

  it('decodes typographic punctuation used in body copy', () => {
    expect(htmlToPlainText('Read today&rsquo;s prayer &mdash; <em>now</em>')).toBe(
      'Read today’s prayer — now',
    )
  })

  it('collapses runs of spaces', () => {
    expect(htmlToPlainText('<p>a   b</p>')).toBe('a b')
  })

  it('collapses blank lines', () => {
    expect(htmlToPlainText('<p>a</p><p></p><p></p><p>b</p>')).toBe('a\nb')
  })

  it('returns an empty string for empty input', () => {
    expect(htmlToPlainText('')).toBe('')
  })
})
