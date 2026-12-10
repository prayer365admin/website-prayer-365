const ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&middot;': '·',
  '&copy;': '©',
  '&#8594;': '→',
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&mdash;': '—',
  '&ndash;': '–',
  '&bull;': '•',
  '&#10003;': '✓',
}

/**
 * Text twin of a rendered HTML email, for the multipart/alternative part.
 *
 * ponytail: tag stripping with regexes, not a parser — the input is our own
 * templates, which never nest comments and never carry a raw `<` in body copy.
 * Swap for a real parser only if a template ever renders untrusted HTML.
 */
export function htmlToPlainText(html: string): string {
  const withoutCode = html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')

  const withBreaks = withoutCode
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|td|h1|h2|h3|table)>/gi, '\n')

  return (
    withBreaks
      // Inline tags carry no space in the rendered mail, so dropping them to a space
      // turned "Hello <strong>Maria</strong>," into "Hello Maria ,".
      .replace(/<\/?(?:a|strong|em|b|i|u|span|small|font)\b[^>]*>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&[a-z#0-9]+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? ' ')
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .filter((line) => line.length > 0)
      .join('\n')
      .trim()
  )
}
