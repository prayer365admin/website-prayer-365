import { GeneralPrayerOutput } from '@/models/general-prayer'
import { useConfirmModal } from '@/hooks/ui/confirm-modal'
import { ADDITIONAL_COLUMN_CONFIG } from '@/utils/constant'
import { DeleteFilled, EditFilled } from '@ant-design/icons'
import { Button, Collapse, TableProps, Tooltip } from 'antd'
import Link from 'next/link'

export type GeneralPrayerRow = GeneralPrayerOutput

const audioStatusLabels: Record<string, string> = {
  QUEUED: 'Queued',
  GENERATING: 'Generating',
  READY: 'Ready',
  FAILED: 'Failed',
}

const audioStatusClass: Record<string, string> = {
  QUEUED: 'bg-[#edf4ff] border-[#dce9fb] text-[#1758a6]',
  GENERATING: 'bg-[#edf4ff] border-[#dce9fb] text-[#1758a6]',
  READY: 'bg-[#edfdf9] border-[#d3faef] text-[#09a97c]',
  FAILED: 'bg-[#fdf0ef] border-[#f8c9c9] text-[#d12920]',
}

const updatedAtFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/**
 * Rows arrive sorted by cycle position, so the language versions of one prayer
 * are neighbours. The first row of a run owns the merged "No." cell and spans
 * the run; the others hide theirs. A run cut by the page edge simply starts
 * again on the next page.
 */
const positionRowSpan = (rows: readonly GeneralPrayerRow[], index: number) => {
  if (index > 0 && rows[index - 1].sequence === rows[index].sequence) return 0
  let span = 1
  while (index + span < rows.length && rows[index + span].sequence === rows[index].sequence) {
    span += 1
  }
  return span
}

/** Alternate shading per position, so one prayer's translations read as one block. */
export const generalPrayerRowClassName = (
  rows: readonly GeneralPrayerRow[],
  record: GeneralPrayerRow,
  index: number,
) => {
  const first = index === 0 || rows[index - 1].sequence !== record.sequence
  // Group index = how many position changes precede this row.
  let group = 0
  for (let i = 1; i <= index; i += 1) {
    if (rows[i].sequence !== rows[i - 1].sequence) group += 1
  }
  return [
    // Explicit on both shades: antd tints the whole sorted column ("No.") grey,
    // which would otherwise only be hidden on the shaded groups.
    group % 2 === 1 ? '[&>td]:!bg-[#fafbfc]' : '[&>td]:!bg-white',
    first && index > 0 ? '[&>td]:!border-t [&>td]:!border-t-[#dfe3ea]' : '',
  ]
    .filter(Boolean)
    .join(' ')
}

function DeletePositionButton({
  record,
  rows,
  filtered,
  onDelete,
}: {
  record: GeneralPrayerRow
  rows: readonly GeneralPrayerRow[]
  /** A list filter hides some language rows, so the list below can be partial. */
  filtered: boolean
  onDelete: (record: GeneralPrayerRow) => Promise<void>
}) {
  const versions = rows.filter((row) => row.sequence === record.sequence)
  const confirm = useConfirmModal({
    title: 'Delete this prayer?',
    content: (
      <div className="text-sm text-neutral-700 leading-relaxed mt-2">
        <p className="mb-2">Prayer {record.sequence} will be deleted in every language.</p>
        <Collapse
          className="mb-3"
          items={[
            {
              key: 'versions',
              label: `${versions.length} ${versions.length === 1 ? 'version' : 'versions'} will be removed`,
              children: (
                <ul className="m-0 max-h-56 list-none divide-y divide-neutral-200 overflow-y-auto p-0">
                  {versions.map((version) => (
                    <li className="flex gap-3 py-2" key={version.id}>
                      <span className="w-7 shrink-0 font-semibold uppercase text-primary-900">
                        {version.languageCode}
                      </span>
                      <span className="min-w-0 break-words">{version.title}</span>
                    </li>
                  ))}
                </ul>
              ),
            },
          ]}
          size="small"
        />
        {filtered ? (
          <p className="mb-3 text-warning-500">
            A filter is active, so other languages of this prayer may be missing from this list.
            They are deleted too.
          </p>
        ) : null}
        <p className="m-0 text-neutral-600">
          Every later prayer moves up one position, so the daily cycle keeps no empty day. This
          cannot be undone.
        </p>
      </div>
    ),
    okText: 'Delete',
    danger: true,
    onOk: () => onDelete(record),
  })
  return (
    <Tooltip title="Delete prayer">
      <Button
        aria-label={`Delete ${record.title}`}
        className="!size-8 !rounded-lg !border-danger-500 !bg-danger-500 !p-0 !text-white hover:!bg-danger-700 hover:!border-danger-700 flex items-center justify-center"
        icon={<DeleteFilled style={{ fontSize: 13 }} />}
        onClick={() => confirm()}
      />
    </Tooltip>
  )
}

export const GeneralPrayerColumns = ({
  rows,
  onOpen,
  orderDirection,
  canDelete,
  filtered,
  onDelete,
}: {
  rows: readonly GeneralPrayerRow[]
  onOpen: (generalPrayerId: string) => void
  orderDirection: 'asc' | 'desc'
  canDelete: boolean
  filtered: boolean
  onDelete: (record: GeneralPrayerRow) => Promise<void>
}): TableProps<GeneralPrayerRow>['columns'] => [
  {
    key: 'sequence',
    title: 'No.',
    width: 64,
    // Server-side sort by cycle position; the table only shows the arrow.
    sorter: true,
    sortOrder: orderDirection === 'asc' ? 'ascend' : 'descend',
    sortDirections: ['ascend', 'descend', 'ascend'],
    onCell: (_record, index) => ({ rowSpan: positionRowSpan(rows, index ?? 0) }),
    render: (_value, record) => (
      <span className="text-base font-semibold tabular-nums text-primary-900">
        {record.sequence}
      </span>
    ),
  },
  {
    key: 'title',
    title: 'Title',
    width: 420,
    render: (_value, record) => (
      <span className="font-normal text-neutral-900">
        <Link
          className="line-clamp-2 break-words whitespace-normal text-inherit hover:underline"
          href={`/dashboard/central/general-prayers/${record.id}`}
          onClick={() => onOpen(record.id)}
          title={record.title}
        >
          {record.title}
        </Link>
      </span>
    ),
  },
  {
    key: 'language',
    title: 'Language',
    width: 100,
    render: (_value, record) => (
      <span className="whitespace-nowrap uppercase">{record.languageCode}</span>
    ),
  },
  {
    key: 'audio_status',
    title: 'Audio',
    width: 130,
    render: (_value, record) => {
      const status = audioStatusLabels[record.audioStatus] ?? record.audioStatus
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold leading-none w-fit self-start shrink-0 ${
            audioStatusClass[record.audioStatus] ?? 'bg-[#f0f2f5] border-[#dde0e4] text-[#5c6370]'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
          {status}
        </span>
      )
    },
  },
  {
    key: 'is_active',
    title: 'Active',
    width: 90,
    render: (_value, record) =>
      record.isActive ? (
        <span className="text-[13px] font-semibold text-[#09a97c]">Active</span>
      ) : (
        <span className="text-[13px] font-semibold text-[#8f96a3]">Inactive</span>
      ),
  },
  {
    key: 'updated_at',
    title: 'Updated',
    width: 160,
    ...ADDITIONAL_COLUMN_CONFIG,
    render: (_value, record) => (
      <span className="whitespace-nowrap text-[13px] text-neutral-600">
        {record.updatedAt ? updatedAtFormat.format(new Date(record.updatedAt)) : '—'}
      </span>
    ),
  },
  {
    key: 'actions',
    title: 'Actions',
    width: 110,
    fixed: 'right',
    ...ADDITIONAL_COLUMN_CONFIG,
    render: (_value, record, index) => (
      <div className="flex items-center gap-2">
        <Tooltip title="Edit prayer">
          <Button
            aria-label={`Edit ${record.title}`}
            className="!size-8 !rounded-lg !border-neutral-200 !bg-white !p-0 !text-[#8F96A3] hover:!text-primary-900 hover:!border-[#B0B6BF] flex items-center justify-center"
            icon={<EditFilled style={{ fontSize: 13 }} />}
            onClick={() => onOpen(record.id)}
          />
        </Tooltip>
        {canDelete && positionRowSpan(rows, index) > 0 ? (
          <DeletePositionButton
            filtered={filtered}
            onDelete={onDelete}
            record={record}
            rows={rows}
          />
        ) : null}
      </div>
    ),
  },
]
