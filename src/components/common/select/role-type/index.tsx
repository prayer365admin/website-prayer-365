import { RoleTypeData } from '@/data/role-type'
import { Form, Select } from 'antd'

export default function SelectRoleStatus({
  name,
  label,
  disabled = false,
}: {
  name: string
  label: string
  disabled?: boolean
}) {
  return (
    <Form.Item name={name} label={label}>
      <Select disabled={disabled} placeholder="Select role status" options={RoleTypeData} />
    </Form.Item>
  )
}
