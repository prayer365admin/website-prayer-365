import { NextRequest } from 'next/server'
import { MobileChurchListQuerySchema } from '@/models/mobile'
import { listPublishedPrayers } from '@/controller/mobile'
import { list, httpError } from '@/utils/response'
import { validate } from '@/utils/validate'

export async function GET(req: NextRequest, { params }: { params: Promise<{ churchId: string }> }) {
  try {
    const { churchId } = await params
    const query = validate(
      MobileChurchListQuerySchema,
      Object.fromEntries(req.nextUrl.searchParams),
    )
    const { result, total } = await listPublishedPrayers({ churchId, query })
    return list(result as unknown[], total, query.page, query.limit, 'Prayers retrieved.')
  } catch (e) {
    return httpError(e)
  }
}
