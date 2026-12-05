'use client'

import { Alert } from 'antd'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/** Shown on the dashboard after the guard sends a caller back from a forbidden page. */
export default function AccessNotice() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  if (searchParams.get('notice') !== 'no_access') return null

  const dismiss = () => {
    const next = new URLSearchParams(searchParams.toString())
    next.delete('notice')
    const query = next.toString()
    router.replace(query ? `${pathname}?${query}` : pathname)
  }

  return (
    <Alert
      style={{ marginBottom: 16 }}
      type="warning"
      showIcon
      closable
      onClose={dismiss}
      title="Your role cannot open that page. You are back on your dashboard."
    />
  )
}
