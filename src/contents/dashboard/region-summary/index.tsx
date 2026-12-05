'use client'

import { useRegionSummary } from '@/hooks/data/region-summary'
import { Skeleton } from 'antd'

/*
 * Regional aggregate panel for a deanery, diocese or country account. It shows
 * the numbers the role may read and nothing else: no church list, no rows.
 */

type Props = {
  regionId: string
  name: string
}

const money = (grossMinor: string, currency: string) => {
  const value = Number(grossMinor) / 100
  return Number.isFinite(value)
    ? `${currency} ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `${currency} —`
}

export const REGION_STATS = [
  { key: 'churchCount', label: 'Churches' },
  { key: 'memberCount', label: 'Members' },
  { key: 'activeMembers', label: 'Active members' },
  { key: 'prayerCount', label: 'Prayers' },
  { key: 'eventCount', label: 'Events' },
  { key: 'donationCount', label: 'Donations' },
] as const

export default function RegionSummaryPanel({ regionId, name }: Props) {
  const { data, loading } = useRegionSummary(regionId)

  return (
    <div className="flex flex-1 flex-col gap-4 pb-6">
      <div className="flex flex-col gap-1">
        <h1 className="m-0 font-font_heading text-2xl font-semibold leading-none tracking-[-1px] text-primary-900">
          {name}
        </h1>
        <p className="m-0 font-font_text text-sm leading-[21px] text-neutral-600">
          Aggregate numbers for every church in this area.
        </p>
      </div>

      {loading && !data ? (
        <div className="rounded-2xl bg-white p-4 shadow-[0px_1px_2px_rgba(0,0,0,0.05)]">
          <Skeleton active paragraph={{ rows: 3 }} />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {REGION_STATS.map((stat) => (
              <div
                key={stat.key}
                className="flex flex-col gap-1 rounded-2xl bg-white p-4 shadow-[0px_1px_2px_rgba(0,0,0,0.05)]"
              >
                <span className="text-sm text-neutral-600">{stat.label}</span>
                <span className="text-2xl font-semibold text-primary-900">
                  {data ? data[stat.key] : '—'}
                </span>
              </div>
            ))}
          </section>

          <section className="flex flex-col rounded-2xl bg-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)]">
            <header className="box-border border-b border-neutral-200 px-4 py-4">
              <h2 className="m-0 font-font_text text-base font-semibold leading-6 text-primary-900">
                Donations by currency
              </h2>
            </header>
            <div className="flex flex-col gap-2 p-4">
              {data?.totalGrossByCurrency?.length ? (
                data.totalGrossByCurrency.map((total) => (
                  <div key={total.currency} className="flex justify-between text-sm">
                    <span className="text-neutral-600">{total.currency}</span>
                    <span className="font-semibold text-primary-900">
                      {money(total.grossMinor, total.currency)}
                    </span>
                  </div>
                ))
              ) : (
                <span className="text-sm text-neutral-600">
                  No confirmed donations in this period.
                </span>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
