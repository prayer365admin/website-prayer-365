'use client'

import { useState } from 'react'
import { Alert, Form, Input, Modal } from 'antd'
import {
  PASSWORD_STRENGTH_REGEX,
  passwordStrengthMessage,
} from '@/components/common/password-input'
import { useChangeMyPassword } from '@/hooks/data/me'
import { useMainNotification } from '@/hooks/ui/notification'

const FORM_ID = 'change-password-form'

type ChangePasswordValues = {
  current_password: string
  new_password: string
  confirm_password: string
}

/** Only what the modal reacts to: the server's error code and its human-readable detail. */
const errorBody = (error: unknown) =>
  (error as { response?: { data?: { error_code?: string; details?: string } } } | null)?.response
    ?.data

/**
 * Self-service password change for the signed-in staff member. The current password is verified
 * server side, so a wrong one comes back as INVALID_CURRENT_PASSWORD and is shown on that field.
 * The dashboard session survives the change: its JWT is not tied to auth_version.
 */
export default function ChangePasswordModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [form] = Form.useForm<ChangePasswordValues>()
  const { onChange, loading } = useChangeMyPassword()
  const notification = useMainNotification()
  const [formError, setFormError] = useState<string | null>(null)
  // antd renders field errors without a live region; this announces the same text.
  const [announce, setAnnounce] = useState('')

  const submit = async () => {
    setFormError(null)
    let values: ChangePasswordValues
    try {
      values = await form.validateFields()
    } catch (error) {
      const first = (error as { errorFields?: { errors: string[] }[] } | null)?.errorFields?.[0]
        ?.errors?.[0]
      setAnnounce(first ?? '')
      return
    }
    try {
      await onChange(values)
      notification({ type: 'success', entity: 'password', action: 'changed' })
      form.resetFields()
      onClose()
    } catch (error) {
      const body = errorBody(error)
      if (body?.error_code === 'INVALID_CURRENT_PASSWORD') {
        const message = 'Current password is incorrect. Check it and try again.'
        form.setFields([{ name: 'current_password', errors: [message] }])
        setAnnounce(message)
        return
      }
      const message = body?.details ?? 'Could not change the password. Try again.'
      setFormError(message)
      setAnnounce(message)
    }
  }

  return (
    <Modal
      open={open}
      title="Change password"
      okText="Change password"
      cancelText="Cancel"
      confirmLoading={loading}
      okButtonProps={{ disabled: loading }}
      cancelButtonProps={{ disabled: loading }}
      onCancel={onClose}
      onOk={submit}
      destroyOnHidden
      afterClose={() => {
        setFormError(null)
        setAnnounce('')
        form.resetFields()
      }}
    >
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
      {formError && <Alert type="error" showIcon className="mb-4" title={formError} />}
      <Form
        id={FORM_ID}
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={submit}
        autoComplete="off"
      >
        <Form.Item
          label="Current password"
          name="current_password"
          rules={[{ required: true, message: 'Enter your current password.' }]}
        >
          <Input.Password autoComplete="current-password" autoFocus />
        </Form.Item>
        <Form.Item
          label="New password"
          name="new_password"
          rules={[
            { required: true, message: 'Enter a new password.' },
            { pattern: PASSWORD_STRENGTH_REGEX, message: passwordStrengthMessage('New password') },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('current_password') !== value) return Promise.resolve()
                return Promise.reject(new Error('Choose a password you have not used here.'))
              },
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          label="Confirm new password"
          name="confirm_password"
          dependencies={['new_password']}
          rules={[
            { required: true, message: 'Confirm the new password.' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('new_password') === value) return Promise.resolve()
                return Promise.reject(new Error('The two passwords do not match.'))
              },
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
