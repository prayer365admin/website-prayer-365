import { PrayerOutput } from '@/models/prayer'
import { ID_COLUMN_WIDTH, ACTION_COLUMN_WIDTH, ADDITIONAL_COLUMN_CONFIG } from '@/utils/constant'
import { Button, Popconfirm, TableProps } from 'antd'

export const PrayerColumns = ({
  onOpen,
  onDelete,
  deleting = false,
  page,
  pageSize,
}: {
  onOpen: (prayerId: string) => void
  onDelete?: (prayerId: string) => void
  deleting?: boolean
  page: number
  pageSize: number
}) => {
  const column: TableProps<PrayerOutput>['columns'] = [
    {
      key: 'no',
      title: 'No.',
      width: ID_COLUMN_WIDTH,
      render: (_text, _record, index) =>
        (index + 1 + (page - 1) * pageSize).toString().padStart(2, '0'),
    },
    {
      key: 'title',
      title: 'Title',
      render: (_text, record) => record.current?.title ?? '-',
    },
    {
      key: 'publication',
      title: 'Publication information',
      render: (_text, record) => {
        if (record.scheduled)
          return `Scheduled • ${new Date(record.scheduled.scheduledAt).toLocaleString()}`
        if (record.published)
          return `Published • ${new Date(record.published.publishedAt).toLocaleDateString()}`
        return 'Draft'
      },
    },
    {
      key: 'actions',
      title: 'Action',
      width: ACTION_COLUMN_WIDTH,
      ...ADDITIONAL_COLUMN_CONFIG,
      render: (_text, record) => (
        <div className="flex items-center gap-2">
          <Button type="link" size="small" onClick={() => onOpen(record.id)}>
            Open
          </Button>
          {onDelete && (
            <Popconfirm
              title="Delete this prayer?"
              description={
                record.published
                  ? 'It will be removed from the public page first.'
                  : 'This cannot be undone.'
              }
              okText="Delete"
              okButtonProps={{ danger: true, loading: deleting }}
              onConfirm={() => onDelete(record.id)}
            >
              <Button danger type="link" size="small" disabled={deleting}>
                Delete
              </Button>
            </Popconfirm>
          )}
        </div>
      ),
    },
  ]
  return column
}
