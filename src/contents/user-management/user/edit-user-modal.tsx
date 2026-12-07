'use client'

import { useHierarchy, useRoleAssignments } from '@/hooks/data/central'
import {
  PASSWORD_STRENGTH_REGEX,
  passwordStrengthMessage,
} from '@/components/common/password-input'
import { useMediaUpload } from '@/hooks/data/media-upload'
import { useRoles } from '@/hooks/data/role'
import { useUser } from '@/hooks/data/user'
import { HierarchyNode } from '@/models/hierarchy'
import { RoleDataModel } from '@/models/role'
import { RoleAssignmentSummary } from '@/models/role-assignment'
import { UserDataModel, UserPayloadUpdateModel } from '@/models/user'
import {
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  LoadingOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import { Avatar, Button, Drawer, Input, Select, Skeleton, Typography, Upload } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import s from './edit-user-modal.module.scss'
import { flattenHierarchy } from './hierarchy'
import { PermittedModules } from './permitted-modules'

const { Title } = Typography

const KIND_LABEL: Record<string, string> = {
  GLOBAL: 'Global',
  COUNTRY: 'Country',
  DIOCESE: 'Diocese',
  DEANERY: 'Deanery',
  CHURCH: 'Church',
}

export interface EditUserModalProps {
  open: boolean
  userId: string | null
  onClose: () => void
  onSaved: () => void
}

interface EditUserFormProps {
  user: UserDataModel
  roles: RoleDataModel[] | undefined
  assignments: RoleAssignmentSummary[] | undefined
  tree: HierarchyNode[] | undefined
  onUpdate: (payload: UserPayloadUpdateModel) => Promise<unknown>
  onCreateAssignment: (payload: {
    userId: string
    roleKey: string
    orgNodeId: string
  }) => Promise<unknown>
  onRevokeAssignment: (assignmentId: string) => Promise<unknown>
  onClose: () => void
  onSaved: () => void
}

function EditUserForm({
  user,
  roles,
  assignments,
  tree,
  onUpdate,
  onCreateAssignment,
  onRevokeAssignment,
  onClose,
  onSaved,
}: EditUserFormProps) {
  const flatNodes = useMemo(() => flattenHierarchy(tree ?? []), [tree])

  const [name, setName] = useState(user.name ?? '')
  const [email, setEmail] = useState(user.email ?? '')
  const [roleId, setRoleId] = useState<string | undefined>(
    user.role_id ?? user.role?.id ?? undefined,
  )
  const [photoUrl, setPhotoUrl] = useState<string | null>(
    user.avatarUrl ?? user.profile_picture ?? null,
  )
  const [photoAssetId, setPhotoAssetId] = useState<string | null>(user.profile_asset_id ?? null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [photoChanged, setPhotoChanged] = useState(false)
  const { onUpload: onUploadAvatar } = useMediaUpload({ purpose: 'USER_AVATAR' })
  const [provinceId, setProvinceId] = useState<string | undefined>(undefined)
  const [dioceseId, setDioceseId] = useState<string | undefined>(undefined)
  const [deaneryId, setDeaneryId] = useState<string | undefined>(undefined)
  const [churchNodeId, setChurchNodeId] = useState<string | undefined>(undefined)
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [granting, setGranting] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)

  // The reset section sits at the bottom of a scrolling body: bring a rejected password into view.
  useEffect(() => {
    if (passwordError) {
      document.getElementById('edit-user-password-error')?.scrollIntoView({ block: 'nearest' })
    }
  }, [passwordError])

  const countries = useMemo(() => flatNodes.filter((n) => n.kind === 'COUNTRY'), [flatNodes])
  const dioceses = useMemo(() => {
    const allDioceses = flatNodes.filter((n) => n.kind === 'DIOCESE')
    if (!provinceId) return allDioceses
    return allDioceses.filter((d) => d.parentId === provinceId)
  }, [flatNodes, provinceId])
  const deaneries = useMemo(() => {
    const allDeaneries = flatNodes.filter((n) => n.kind === 'DEANERY')
    if (!dioceseId) return allDeaneries
    return allDeaneries.filter((d) => d.parentId === dioceseId)
  }, [flatNodes, dioceseId])
  const churchNodes = useMemo(() => {
    const allChurches = flatNodes.filter((n) => n.kind === 'CHURCH')
    if (!deaneryId) return allChurches
    return allChurches.filter((c) => c.parentId === deaneryId)
  }, [flatNodes, deaneryId])
  const selectedNodeId = churchNodeId ?? deaneryId ?? dioceseId ?? provinceId
  const selectedRole = useMemo(() => roles?.find((r) => r.id === roleId), [roles, roleId])
  const currentPermissions = useMemo(() => selectedRole?.permission ?? [], [selectedRole])
  const selectedNodeKind = useMemo(
    () => flatNodes.find((n) => n.id === selectedNodeId)?.kind,
    [flatNodes, selectedNodeId],
  )
  const pastorScopeInvalid =
    selectedRole?.name === 'prayer_pastor' &&
    Boolean(selectedNodeId) &&
    selectedNodeKind !== 'CHURCH'

  const roleOptions = useMemo(
    () => (roles ?? []).map((r) => ({ label: r.name, value: r.id })),
    [roles],
  )

  const provinceOptions = useMemo(
    () => countries.map((c) => ({ label: c.name, value: c.id })),
    [countries],
  )

  const dioceseOptions = useMemo(
    () => dioceses.map((d) => ({ label: d.name, value: d.id })),
    [dioceses],
  )
  const deaneryOptions = useMemo(
    () => deaneries.map((d) => ({ label: d.name, value: d.id })),
    [deaneries],
  )
  const churchOptions = useMemo(
    () => churchNodes.map((c) => ({ label: c.name, value: c.id })),
    [churchNodes],
  )

  const handleGrantScope = async () => {
    if (!selectedNodeId || !selectedRole) return
    setGranting(true)
    try {
      await onCreateAssignment({
        userId: user.id,
        roleKey: selectedRole.name,
        orgNodeId: selectedNodeId,
      })
      setProvinceId(undefined)
      setDioceseId(undefined)
      setDeaneryId(undefined)
      setChurchNodeId(undefined)
    } finally {
      setGranting(false)
    }
  }

  const handleRevokeScope = async (assignmentId: string) => {
    await onRevokeAssignment(assignmentId)
    setConfirmRevokeId(null)
  }

  const handlePhotoUpload = async (file: File) => {
    const result = await onUploadAvatar(file)
    if (result) {
      setPhotoUrl(result.url)
      setPhotoAssetId(result.assetId)
      setPhotoRemoved(false)
      setPhotoChanged(true)
    }
    return false
  }

  const handleRemovePhoto = () => {
    setPhotoUrl(null)
    setPhotoAssetId(null)
    setPhotoRemoved(true)
    setPhotoChanged(true)
  }

  const handleSave = async () => {
    // Both fields empty means "keep the current password": nothing is sent for it.
    const resetsPassword = Boolean(newPassword || confirmPassword)
    if (resetsPassword && !PASSWORD_STRENGTH_REGEX.test(newPassword)) {
      setPasswordError(passwordStrengthMessage('Password'))
      return
    }
    if (resetsPassword && newPassword !== confirmPassword) {
      setPasswordError('The two passwords do not match.')
      return
    }
    setPasswordError(null)
    setSaving(true)
    try {
      const payload: UserPayloadUpdateModel = {
        name,
        email,
        role_id: roleId,
      }
      if (resetsPassword) payload.password = newPassword
      if (photoChanged) {
        payload.profile_asset_id = photoRemoved ? null : photoAssetId
      }
      await onUpdate(payload)
      // Scope changes are explicit actions below; Save only touches identity.
      onSaved()
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const initial = name?.[0]?.toUpperCase() ?? 'U'

  return (
    <>
      <div className="flex items-start justify-between px-6 pt-5 pb-3 border-b border-neutral-100 flex-shrink-0">
        <div>
          <Title level={5} className="!text-[16px] !font-semibold !text-primary-900 !mb-0.5">
            Edit Scoped Role
          </Title>
          <span className="text-xs text-[#8F96A3]">
            Manage jurisdiction and canonical access rights
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-8 h-8 rounded-lg border border-neutral-200 bg-white flex items-center justify-center text-neutral-600 hover:text-primary-900 hover:border-neutral-500 transition-colors cursor-pointer"
        >
          <CloseOutlined className="text-sm" />
        </button>
      </div>

      <div className={`flex-1 overflow-y-auto px-6 py-3 flex flex-col gap-3 ${s.bodyScroll}`}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="edit-user-name" className="text-sm font-semibold text-neutral-700">
            Name
          </label>
          <Input
            id="edit-user-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Pastor Daniel Carter"
            className="!h-10 !rounded-lg !border-neutral-200 !text-sm text-primary-900"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="edit-user-email" className="text-sm font-semibold text-neutral-700">
            Email
          </label>
          <Input
            id="edit-user-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="d.carter@gracecommunity.org.uk"
            className="!h-10 !rounded-lg !border-neutral-200 !text-sm text-primary-900"
          />
        </div>

        <div className="flex gap-4 rounded-xl border border-neutral-100 bg-neutral-50 p-3 items-center">
          <Avatar
            src={photoUrl ?? undefined}
            size={100}
            shape="square"
            className="rounded-xl flex-shrink-0 !w-[100px] !h-[100px] !leading-[100px] !text-3xl object-cover border border-neutral-100"
          >
            {initial}
          </Avatar>
          <div className="flex flex-col justify-between gap-3 flex-1">
            <p className="text-xs text-neutral-700 !m-0 leading-relaxed">
              Your profile picture and sacramental affiliation name are visible to prayer group
              leaders, fellowship coordinators, and pastoral clergy.
            </p>
            <div className="flex items-center gap-2">
              <Upload showUploadList={false} beforeUpload={handlePhotoUpload} accept="image/*">
                <Button
                  type="primary"
                  size="small"
                  icon={<UploadOutlined />}
                  className="!bg-[#2F7AD2] !h-8 !px-3 !rounded-lg !text-xs !font-semibold flex items-center gap-1.5 shadow-none"
                >
                  Change Photo
                </Button>
              </Upload>
              <Button
                size="small"
                icon={<DeleteOutlined />}
                onClick={handleRemovePhoto}
                className="!h-8 !px-3 !rounded-lg !border-[#2F7AD2] !text-[#2F7AD2] !bg-white !text-xs !font-semibold flex items-center gap-1.5 hover:!bg-[#F5F7FF]"
              >
                Remove
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="edit-user-role" className="text-sm font-semibold text-neutral-700">
            Supported Canonical Role
          </label>
          <Select
            id="edit-user-role"
            className="w-full [&_.ant-select-selector]:!h-10 [&_.ant-select-selector]:!rounded-lg [&_.ant-select-selector]:!border-neutral-200 [&_.ant-select-selection-item]:!leading-[40px]"
            value={roleId}
            onChange={(val) => setRoleId(val)}
            options={roleOptions}
            placeholder="Supported Canonical Role"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-neutral-700">Active scope assignments</label>
          {!assignments || assignments.length === 0 ? (
            <p className="m-0 text-xs text-neutral-600">No active scope assignment.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {assignments.map((assignment) => {
                const nodeKind = flatNodes.find((n) => n.id === assignment.org_node_id)?.kind
                return (
                  <li
                    key={assignment.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-neutral-100 bg-neutral-50 px-3 py-2"
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold text-primary-900">
                        {assignment.org_node_name}
                      </span>
                      <span className="text-xs text-neutral-600">
                        {nodeKind ? `${KIND_LABEL[nodeKind] ?? nodeKind} · ` : ''}
                        {assignment.role_key}
                      </span>
                    </div>
                    {confirmRevokeId === assignment.id ? (
                      <div className="flex flex-shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleRevokeScope(assignment.id)}
                          className="h-8 rounded-lg bg-danger-50 px-3 text-xs font-semibold text-danger-700 hover:bg-danger-200"
                        >
                          Confirm revoke
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRevokeId(null)}
                          className="h-8 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-600"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRevokeId(assignment.id)}
                        className="h-8 flex-shrink-0 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-600 hover:border-neutral-500 hover:text-primary-900"
                      >
                        Revoke
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-neutral-700">Assign a new scope</label>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-neutral-600">Province / Region</span>
              <Select
                id="edit-user-province"
                allowClear
                placeholder="Choose country"
                value={provinceId}
                onChange={(val) => {
                  setProvinceId(val)
                  setDioceseId(undefined)
                  setDeaneryId(undefined)
                  setChurchNodeId(undefined)
                }}
                options={provinceOptions}
                className="w-full [&_.ant-select-selector]:!h-10 [&_.ant-select-selector]:!rounded-lg [&_.ant-select-selector]:!border-neutral-200 [&_.ant-select-selection-item]:!leading-[40px]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-neutral-600">Diocese</span>
              <Select
                id="edit-user-diocese"
                allowClear
                placeholder="Choose diocese"
                value={dioceseId}
                onChange={(val) => {
                  setDioceseId(val)
                  setDeaneryId(undefined)
                  setChurchNodeId(undefined)
                }}
                options={dioceseOptions}
                className="w-full [&_.ant-select-selector]:!h-10 [&_.ant-select-selector]:!rounded-lg [&_.ant-select-selector]:!border-neutral-200 [&_.ant-select-selection-item]:!leading-[40px]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-neutral-600">Deanery</span>
              <Select
                id="edit-user-deanery"
                allowClear
                placeholder="Choose deanery"
                value={deaneryId}
                onChange={(val) => {
                  setDeaneryId(val)
                  setChurchNodeId(undefined)
                }}
                options={deaneryOptions}
                className="w-full [&_.ant-select-selector]:!h-10 [&_.ant-select-selector]:!rounded-lg [&_.ant-select-selector]:!border-neutral-200 [&_.ant-select-selection-item]:!leading-[40px]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-neutral-600">Church</span>
              <Select
                id="edit-user-church"
                allowClear
                placeholder="Choose church"
                value={churchNodeId}
                onChange={(val) => setChurchNodeId(val)}
                options={churchOptions}
                className="w-full [&_.ant-select-selector]:!h-10 [&_.ant-select-selector]:!rounded-lg [&_.ant-select-selector]:!border-neutral-200 [&_.ant-select-selection-item]:!leading-[40px]"
              />
            </div>
          </div>
          {pastorScopeInvalid && (
            <p className="m-0 text-xs text-danger-700">
              A pastor assignment must target a church. Choose the deanery, then the church.
            </p>
          )}
          <button
            type="button"
            onClick={handleGrantScope}
            disabled={!selectedNodeId || !selectedRole || pastorScopeInvalid || granting}
            className="mt-1 h-9 rounded-lg bg-primary-150 px-4 text-sm font-semibold text-primary-700 hover:bg-primary-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {granting ? 'Granting…' : 'Grant scope'}
          </button>
        </div>

        <PermittedModules permissions={currentPermissions} />

        <div className="flex flex-col gap-1.5 rounded-xl border border-neutral-100 bg-neutral-50 p-3">
          <span className="text-sm font-semibold text-neutral-700">Reset password</span>
          <p className="m-0 text-xs text-neutral-600">
            Leave both fields empty to keep the current password. The new password replaces it right
            away and signs this person out of the mobile app.
          </p>
          <label
            htmlFor="edit-user-new-password"
            className="mt-1 text-sm font-semibold text-neutral-700"
          >
            New password
          </label>
          <Input.Password
            id="edit-user-new-password"
            name="new_password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={passwordError ? 'edit-user-password-error' : undefined}
            className="!h-10 !rounded-lg !border-neutral-200 !text-sm text-primary-900"
          />
          <label
            htmlFor="edit-user-confirm-password"
            className="text-sm font-semibold text-neutral-700"
          >
            Confirm new password
          </label>
          <Input.Password
            id="edit-user-confirm-password"
            name="confirm_password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={passwordError ? 'edit-user-password-error' : undefined}
            className="!h-10 !rounded-lg !border-neutral-200 !text-sm text-primary-900"
          />
          {/* Kept mounted so the live region announces the message when it appears. */}
          <p
            id="edit-user-password-error"
            role="alert"
            aria-live="assertive"
            className="m-0 text-xs text-danger-700"
          >
            {passwordError ?? ''}
          </p>
        </div>
      </div>

      <div className="flex justify-between items-center px-6 py-3 border-t border-neutral-100 bg-white flex-shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="h-10 px-4 rounded-lg bg-primary-150 text-primary-700 font-semibold text-sm hover:bg-primary-100 transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="h-10 px-4 rounded-lg bg-[#2F7AD2] text-white font-semibold text-sm flex items-center gap-2 hover:bg-[#2555A7] transition-colors cursor-pointer disabled:opacity-50"
        >
          {saving ? (
            <LoadingOutlined className="text-sm" />
          ) : (
            <>
              <span>Save Changes</span>
              <CheckOutlined className="text-sm" />
            </>
          )}
        </button>
      </div>
    </>
  )
}

export default function EditUserModal({ open, userId, onClose, onSaved }: EditUserModalProps) {
  const { data: userData, loading: userLoading, onUpdate } = useUser(userId ?? '')
  const { data: roles } = useRoles({ queryString: '', enableFetch: open })
  const {
    data: assignments,
    onCreate: onCreateAssignment,
    onRevoke: onRevokeAssignment,
  } = useRoleAssignments({
    userId: userId ?? undefined,
    enableFetch: open && Boolean(userId),
  })
  const { data: tree } = useHierarchy(open && Boolean(userId))

  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="right"
      size={576}
      closable={false}
      destroyOnHidden
      mask={{ closable: true }}
      aria-label="Edit scoped role"
      rootClassName={s.drawer}
      styles={{
        wrapper: {
          boxSizing: 'border-box',
        },
        section: {
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(14, 32, 62, 0.15)',
          height: 'calc(100vh - 3rem)',
          maxHeight: 880,
          margin: 'auto 0',
        },
        body: {
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden',
        },
      }}
    >
      {userLoading || !userData ? (
        <div className="p-6">
          <Skeleton active />
        </div>
      ) : (
        <EditUserForm
          key={userData.id}
          user={userData}
          roles={roles}
          assignments={assignments}
          tree={tree}
          onUpdate={onUpdate}
          onCreateAssignment={onCreateAssignment}
          onRevokeAssignment={onRevokeAssignment}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Drawer>
  )
}
