'use client'

import type { LatestGeneralPrayerPosition } from '@/hooks/data/general-prayer'
import { Button } from 'antd'

/**
 * Explains the cycle position under the create form's number input and offers
 * the two things an admin almost always wants: add a NEW prayer after the last
 * one, or add another LANGUAGE to the last one. Picking either fills the number;
 * the parent decides what else follows from it (e.g. the next free language).
 */
export default function CyclePositionHelp({
  latest,
  value,
  onPick,
}: {
  latest: LatestGeneralPrayerPosition | null
  value: number | null | undefined
  onPick: (choice: 'next' | 'same') => void
}) {
  const next = (latest?.sequence ?? 0) + 1

  return (
    <div className="flex flex-col gap-2 pt-1 text-[13px] leading-snug text-neutral-600">
      <p className="m-0">
        The day in the repeating cycle. Translations of one prayer share the same number.
        {latest
          ? ` Latest: ${latest.sequence} (${latest.languages.map((code) => code.toUpperCase()).join(', ')}).`
          : ' No prayers yet: start at 1.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => onPick('next')}
          className="!px-4"
          size="middle"
          type={value === next ? 'primary' : 'default'}
        >
          New prayer ({next})
        </Button>
        {latest && (
          <Button
            onClick={() => onPick('same')}
            className="!px-4"
            size="middle"
            type={value === latest.sequence ? 'primary' : 'default'}
          >
            Add language ({latest.sequence})
          </Button>
        )}
      </div>
    </div>
  )
}
