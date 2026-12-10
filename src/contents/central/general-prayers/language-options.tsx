'use client'

import { useLanguages } from '@/hooks/data/central'
import { useMemo } from 'react'

const englishNames = new Intl.DisplayNames(['en'], { type: 'language' })

/** `fi` -> `Finnish`. The registry stores each language's own name (`Suomi`); admins read English. */
const englishName = (code: string, registryName: string) => {
  try {
    return englishNames.of(code) ?? registryName
  } catch {
    return registryName
  }
}

/**
 * Content-language options for the general prayer screens: ENABLED registry
 * codes only (the API refuses anything else), labelled `EN - English`, with the
 * row's current code prepended when the registry no longer offers it, so an old
 * row stays editable.
 */
export const useGeneralPrayerLanguageOptions = (currentCode?: string) => {
  const { data: languages } = useLanguages()

  return useMemo(() => {
    const enabled = (languages ?? []).filter((row) => row.enabled)
    const options = enabled.map((row) => {
      const code = row.code.trim()
      return { value: code, label: `${code.toUpperCase()} - ${englishName(code, row.name)}` }
    })
    const current = currentCode?.trim()
    if (current && !options.some((option) => option.value === current)) {
      options.unshift({ value: current, label: current.toUpperCase() })
    }
    return options
  }, [languages, currentCode])
}
