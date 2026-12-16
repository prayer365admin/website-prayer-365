/* eslint-disable no-console -- command-line script */
/*
 * Demo churches around the world, for testing the mobile map pins and clustering.
 * Names are made up ("Demo Church …"), slugs start with `demo-world-` so they can be removed again.
 *
 *   bunx tsx src/script/seed-world-churches.ts            # dry run: lists what would be created
 *   bunx tsx src/script/seed-world-churches.ts --apply    # writes to DATABASE_URL
 *   bunx tsx src/script/seed-world-churches.ts --remove   # deletes the demo-world- rows again
 */
import 'dotenv/config'

const PREFIX = 'demo-world-'

// [city, country code, timezone, latitude, longitude]
const PLACES: [string, string, string, number, number][] = [
  ['Helsinki', 'FI', 'Europe/Helsinki', 60.1699, 24.9384],
  ['Stockholm', 'SE', 'Europe/Stockholm', 59.3293, 18.0686],
  ['London', 'GB', 'Europe/London', 51.5074, -0.1278],
  ['Rome', 'IT', 'Europe/Rome', 41.9028, 12.4964],
  ['Nairobi', 'KE', 'Africa/Nairobi', -1.2921, 36.8219],
  ['Lagos', 'NG', 'Africa/Lagos', 6.5244, 3.3792],
  ['Cape Town', 'ZA', 'Africa/Johannesburg', -33.9249, 18.4241],
  ['Jakarta', 'ID', 'Asia/Jakarta', -6.2088, 106.8456],
  ['Denpasar', 'ID', 'Asia/Makassar', -8.6705, 115.2126],
  ['Tokyo', 'JP', 'Asia/Tokyo', 35.6762, 139.6503],
  ['Seoul', 'KR', 'Asia/Seoul', 37.5665, 126.978],
  ['Manila', 'PH', 'Asia/Manila', 14.5995, 120.9842],
  ['Sydney', 'AU', 'Australia/Sydney', -33.8688, 151.2093],
  ['Auckland', 'NZ', 'Pacific/Auckland', -36.8485, 174.7633],
  ['New York', 'US', 'America/New_York', 40.7128, -74.006],
  ['Los Angeles', 'US', 'America/Los_Angeles', 34.0522, -118.2437],
  ['Toronto', 'CA', 'America/Toronto', 43.6532, -79.3832],
  ['Mexico City', 'MX', 'America/Mexico_City', 19.4326, -99.1332],
  ['Sao Paulo', 'BR', 'America/Sao_Paulo', -23.5505, -46.6333],
  ['Buenos Aires', 'AR', 'America/Argentina/Buenos_Aires', -34.6037, -58.3816],
]

const slugOf = (city: string) => `${PREFIX}${city.toLowerCase().replace(/ /g, '-')}`

async function main() {
  const mode = process.argv.includes('--apply')
    ? 'apply'
    : process.argv.includes('--remove')
      ? 'remove'
      : 'dry'
  const host = new URL(process.env.DATABASE_URL ?? 'postgres://unset').host
  console.log(`database: ${host}  mode: ${mode}`)
  if (mode === 'dry') {
    PLACES.forEach(([city, cc, , lat, lng]) =>
      console.log(`${slugOf(city)}  ${cc}  ${lat}, ${lng}`),
    )
    return
  }

  const { db } = await import('../utils/db-connection')
  try {
    if (mode === 'remove') {
      const rows = await db.church.findMany({
        where: { slug: { startsWith: PREFIX } },
        select: { id: true, org_node_id: true },
      })
      await db.$transaction([
        db.church.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } }),
        db.orgNode.deleteMany({ where: { id: { in: rows.map((r) => r.org_node_id) } } }),
      ])
      console.log(`removed ${rows.length}`)
      return
    }

    const root = await db.orgNode.findFirst({ where: { kind: 'GLOBAL' } })
    let created = 0
    for (const [city, countryCode, timezone, latitude, longitude] of PLACES) {
      const slug = slugOf(city)
      if (await db.church.findUnique({ where: { slug }, select: { id: true } })) continue
      await db.church.create({
        data: {
          slug,
          name: `Demo Church ${city}`,
          status: 'APPROVED',
          timezone,
          description: 'Test data for the church map.',
          address: { line1: 'Demo street 1', line2: null, city, postalCode: null, countryCode },
          latitude,
          longitude,
          contacts: {},
          social_links: [],
          org_node: {
            create: { kind: 'CHURCH', name: `Demo Church ${city} Node`, parent_id: root?.id },
          },
        },
      })
      created++
    }
    console.log(`created ${created}`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
