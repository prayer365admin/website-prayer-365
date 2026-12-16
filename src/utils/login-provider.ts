const LOGIN_PROVIDER_LABELS: Record<string, string> = {
  password: 'Email & Password',
  google: 'Google',
  apple: 'Apple',
}

export const loginProviderLabel = (provider: string | null | undefined) =>
  (provider && LOGIN_PROVIDER_LABELS[provider]) || '—'
