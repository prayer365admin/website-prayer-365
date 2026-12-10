import { screen, waitFor } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosMock, renderWithProviders } from '@/test/frontend/render'
import ChangePasswordModal from '.'

const fill = async (user: UserEvent, values: Record<string, string>) => {
  for (const [label, value] of Object.entries(values)) {
    await user.type(screen.getByLabelText(label), value)
  }
}

const submit = async (user: UserEvent) => {
  await user.click(screen.getByRole('button', { name: 'Change password' }))
}

describe('ChangePasswordModal', () => {
  beforeEach(() => {
    axiosMock.post.mockReset()
    axiosMock.get.mockReset()
  })

  it('posts the three fields with the session user and closes on success', async () => {
    const user = userEvent.setup()
    axiosMock.post.mockResolvedValueOnce({ data: { result: { success: true } } })
    const onClose = vi.fn()

    renderWithProviders(<ChangePasswordModal open onClose={onClose} />)
    await fill(user, {
      'Current password': 'Old-pass1!',
      'New password': 'Newpass1!',
      'Confirm new password': 'Newpass1!',
    })
    await submit(user)

    await waitFor(() =>
      expect(axiosMock.post).toHaveBeenCalledWith('/api/v1/admin/me/password', {
        current_password: 'Old-pass1!',
        new_password: 'Newpass1!',
        confirm_password: 'Newpass1!',
      }),
    )
    await waitFor(() => expect(onClose).toHaveBeenCalled())
  })

  it('blocks a mismatched confirmation without a request', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    renderWithProviders(<ChangePasswordModal open onClose={onClose} />)
    await fill(user, {
      'Current password': 'Old-pass1!',
      'New password': 'Newpass1!',
      'Confirm new password': 'Newpass2!',
    })
    await submit(user)

    expect((await screen.findAllByText('The two passwords do not match.')).length).toBeGreaterThan(
      0,
    )
    expect(screen.getByRole('status').textContent).toBe('The two passwords do not match.')
    expect(axiosMock.post).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('blocks a weak new password without a request', async () => {
    const user = userEvent.setup()

    renderWithProviders(<ChangePasswordModal open onClose={vi.fn()} />)
    await fill(user, {
      'Current password': 'Old-pass1!',
      'New password': 'weakpass',
      'Confirm new password': 'weakpass',
    })
    await submit(user)

    expect((await screen.findAllByText(/must be at least 8 characters/)).length).toBeGreaterThan(0)
    expect(axiosMock.post).not.toHaveBeenCalled()
  })

  it('shows a wrong current password on its own field and keeps the modal open', async () => {
    const user = userEvent.setup()
    axiosMock.post.mockRejectedValueOnce({
      response: { data: { error_code: 'INVALID_CURRENT_PASSWORD' } },
    })
    const onClose = vi.fn()

    renderWithProviders(<ChangePasswordModal open onClose={onClose} />)
    await fill(user, {
      'Current password': 'Wrong-pass1!',
      'New password': 'Newpass1!',
      'Confirm new password': 'Newpass1!',
    })
    await submit(user)

    expect((await screen.findAllByText(/Current password is incorrect/)).length).toBeGreaterThan(0)
    expect(screen.getByRole('status').textContent).toBe(
      'Current password is incorrect. Check it and try again.',
    )
    expect(onClose).not.toHaveBeenCalled()
  })

  it('shows any other failure as a form-level alert and keeps the modal open', async () => {
    const user = userEvent.setup()
    axiosMock.post.mockRejectedValueOnce({
      response: { data: { error_code: 'ACCOUNT_LOCKED', details: 'Too many failed attempts.' } },
    })
    const onClose = vi.fn()

    renderWithProviders(<ChangePasswordModal open onClose={onClose} />)
    await fill(user, {
      'Current password': 'Old-pass1!',
      'New password': 'Newpass1!',
      'Confirm new password': 'Newpass1!',
    })
    await submit(user)

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect((await screen.findAllByText('Too many failed attempts.')).length).toBeGreaterThan(0)
    expect(onClose).not.toHaveBeenCalled()
  })
})
