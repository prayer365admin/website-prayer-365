'use client'

import SiteButton from '@/components/common/button'
import { AppleIcon } from '@/components/icon/apple'
import { GoogleIcon } from '@/components/icon/google'
import { App } from 'antd'
import { signIn } from 'next-auth/react'
import { useState } from 'react'

export default function OAuthButtons({
  appleLabel,
  googleLabel,
}: {
  appleLabel: string
  googleLabel: string
}) {
  const { message } = App.useApp()
  const [pending, setPending] = useState<'apple' | 'google' | null>(null)

  const continueWith = async (provider: 'apple' | 'google') => {
    setPending(provider)
    try {
      await signIn(provider, { redirectTo: '/customer/setup' })
    } catch {
      message.error(
        `${provider === 'apple' ? 'Apple' : 'Google'} authentication could not be started. Please try again.`,
      )
      setPending(null)
    }
  }

  return (
    <>
      <SiteButton
        className="w-full"
        disabled={pending === 'google'}
        icon={<AppleIcon aria-hidden style={{ fontSize: 20 }} />}
        loading={pending === 'apple'}
        onClick={() => continueWith('apple')}
        size="sm"
        variant="outlined"
      >
        {appleLabel}
      </SiteButton>
      <SiteButton
        className="w-full"
        disabled={pending === 'apple'}
        icon={<GoogleIcon aria-hidden style={{ fontSize: 20 }} />}
        loading={pending === 'google'}
        onClick={() => continueWith('google')}
        size="sm"
        variant="outlined"
      >
        {googleLabel}
      </SiteButton>
    </>
  )
}
