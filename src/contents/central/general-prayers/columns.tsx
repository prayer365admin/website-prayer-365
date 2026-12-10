import { GeneralPrayerOutput } from '@/models/general-prayer'
import { ADDITIONAL_COLUMN_CONFIG } from '@/utils/constant'
import { EditFilled } from '@ant-design/icons'
import { Button, TableProps, Tooltip } from 'antd'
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

export const GeneralPrayerColumns = ({
  rows,
  onOpen,
  orderDirection,
}: {
  rows: readonly GeneralPrayerRow[]
  onOpen: (generalPrayerId: string) => void
  orderDirection: 'asc' | 'desc'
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
      <span className="font-bold text-neutral-900">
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
            audioStatusClass[record.audioStatus] ??
            'bg-[#f0f2f5] border-neutral-200 text-neutral-600'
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
    width: 100,
    fixed: 'right',
    ...ADDITIONAL_COLUMN_CONFIG,
    render: (_value, record) => (
      <Tooltip title="Edit prayer">
        <Button
          aria-label={`Edit ${record.title}`}
          className="!size-8 !rounded-lg !border-neutral-200 !bg-white !p-0 !text-[#8F96A3] hover:!text-primary-900 hover:!border-[#B0B6BF] flex items-center justify-center"
          icon={<EditFilled style={{ fontSize: 13 }} />}
          onClick={() => onOpen(record.id)}
        />
      </Tooltip>
    ),
  },
]
