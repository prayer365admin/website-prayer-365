import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SiteI18nProvider } from '@/i18n/site-i18n'
import type { MobilePublicChurch } from '@/models/mobile'
import { axiosMock, renderWithProviders, resolveGet, sessionMock } from '@/test/frontend/render'
import ContentsSiteChurchProfile from './index'

vi.mock('@/components/common/google-map', () => ({
  GoogleMapPins: ({
    points,
    activeId,
  }: {
    points: { id: string; latitude: number; longitude: number }[]
    activeId?: string
  }) => (
    <div data-testid="gm-pins" data-count={points.length} data-active-id={activeId}>
      {points.map((p) => (
        <span key={p.id}>
          {p.id}:{p.latitude},{p.longitude}
        </span>
      ))}
    </div>
  ),
}))
const church = {
  id: 'c1',
  slug: 'c1',
  name: 'Grace',
  denomination: 'Lutheran',
  description: 'A historic parish in the heart of the city.',
  timezone: 'Europe/Tallinn',
  address: {
    line1: 'Main St 1',
    line2: null,
    city: 'Tallinn',
    postalCode: '10111',
    countryCode: 'EE',
  },
  coordinates: {
    latitude: 59.437,
    longitude: 24.7536,
  },
  contacts: {
    email: 'office@grace.ee',
    phone: '+372 123 4567',
  },
  website: 'https://grace.ee',
  socialLinks: [],
  coverAssetId: null,
  coverUrl: 'https://cdn.test/cover.jpg',
  heroAssetId: 'hero-1',
  heroUrl: 'https://cdn.test/hero.jpg',
  languageCodes: ['et', 'en'],
  pastorName: 'Pastor Demo Tamm',
  pastorRole: 'Lead Pastor & Deanery Provost',
  pastorImageUrl: 'https://cdn.test/pastor-demo-tamm.jpg',
  serviceTimes: [
    {
      weekday: 1,
      localTime: '10:00',
      label: null,
      languageCode: 'et',
    },
    {
      weekday: 2,
      localTime: '10:00',
      label: null,
      languageCode: 'et',
    },
    {
      weekday: 6,
      localTime: '11:00',
      label: 'Saturday Vigil',
      languageCode: 'et',
    },
    {
      weekday: 7,
      localTime: '09:00',
      label: 'Sunday Eucharist Service',
      languageCode: 'et',
    },
  ],
  distanceKm: 1.2,
}

function renderProfile(slug = 'c1') {
  return renderWithProviders(
    <SiteI18nProvider initialLocale="en">
      <ContentsSiteChurchProfile slug={slug} />
    </SiteI18nProvider>,
  )
}

describe('ContentsSiteChurchProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionMock.mockReturnValue({
      data: { user: { user_id: 'u1' } },
      status: 'authenticated',
    })
  })

  it('renders hero: church name (h1), denomination, description, distance, city, and Directions link', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet(church),
    })

    renderProfile()

    // H1 church name
    const heading = await screen.findByRole('heading', { level: 1, name: 'Grace' })
    expect(heading).toBeTruthy()

    // Denomination chip and text
    expect(screen.getAllByText('Lutheran').length).toBeGreaterThan(0)

    // Description
    expect(
      screen.getAllByText('A historic parish in the heart of the city.').length,
    ).toBeGreaterThan(0)

    // Distance and city
    expect(screen.getByText('1.2 km')).toBeTruthy()
    expect(screen.getAllByText(/Tallinn/).length).toBeGreaterThan(0)

    // Directions link with maps url
    const directionsLinks = screen.getAllByRole('link', { name: /directions/i })
    expect(directionsLinks[0].getAttribute('href')).toContain('google.com/maps')
    expect(directionsLinks[0].getAttribute('href')).toContain('59.437')
  })

  it('renders worship services card showing empty state when no service times exist', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet({
        ...church,
        serviceTimes: [],
      }),
    })

    renderProfile()

    expect(await screen.findByText('Worship Services')).toBeTruthy()
    expect(screen.getByText('No worship services listed for this congregation.')).toBeTruthy()
  })

  it('renders parish welcome card with real church description and pastor attribution from API', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet(church),
    })

    renderProfile()

    expect(await screen.findByText("Pastor's Welcome")).toBeTruthy()
    expect(
      screen.getAllByText('A historic parish in the heart of the city.').length,
    ).toBeGreaterThan(0)
    expect(screen.getByText('Pastor Demo Tamm')).toBeTruthy()
    expect(screen.getByText('Lead Pastor & Deanery Provost • Lutheran')).toBeTruthy()
    const pastorImage = screen.getByRole('img', { name: 'Pastor Demo Tamm' })
    expect(pastorImage.getAttribute('src')).toContain('pastor-demo-tamm.jpg')
    expect(pastorImage.getAttribute('width')).toBe('256')
    expect(pastorImage.getAttribute('height')).toBe('256')
  })

  it('renders empty description state when church description is absent', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet({
        ...church,
        description: null,
        pastorName: null,
      }),
    })

    renderProfile()

    expect(await screen.findByText('Parish description is not currently listed.')).toBeTruthy()
    expect(screen.getByText('About the Parish')).toBeTruthy()
  })

  it('shows unlisted empty states for sections lacking backing data', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet(church),
    })

    renderProfile()

    expect(
      await screen.findByText('Pastoral staff directory is not currently listed.'),
    ).toBeTruthy()
  })

  it('renders real worship schedule rows with weekday, time, timezone, and language badge', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet(church),
    })

    renderProfile()

    // Wait for worship services card
    expect(await screen.findByText('Worship Services')).toBeTruthy()
    const worshipSection = screen.getByText('Worship Services').closest('section')!

    // Real services from fixture
    expect(within(worshipSection).getByText('Sunday Eucharist Service')).toBeTruthy()
    expect(within(worshipSection).getByText('Saturday Vigil')).toBeTruthy()
    expect(within(worshipSection).getByText('09:00 • Europe/Tallinn')).toBeTruthy()
    expect(within(worshipSection).getByText('11:00 • Europe/Tallinn')).toBeTruthy()

    // No fake filter buttons (Eucharist, Contemplative)
    expect(within(worshipSection).queryByRole('button', { name: 'Eucharist' })).toBeNull()
    expect(within(worshipSection).queryByRole('button', { name: 'Contemplative' })).toBeNull()
  })

  it('handles stewardship amount selection, custom input, and disabled donation CTA', async () => {
    const user = userEvent.setup()
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet(church),
    })

    renderProfile()

    expect(await screen.findByText('Parish Stewardship')).toBeTruthy()

    // Default €5 selected — same ladder as mobile and the donate form.
    const btn5 = screen.getByRole('button', { name: '€5' })
    expect(btn5.getAttribute('aria-pressed')).toBe('true')
    for (const label of ['€10', '€25', '€50']) {
      expect(screen.getByRole('button', { name: label }).getAttribute('aria-pressed')).toBe('false')
    }

    // Click €50 preset
    const btn50 = screen.getByRole('button', { name: '€50' })
    await user.click(btn50)
    expect(btn50.getAttribute('aria-pressed')).toBe('true')
    expect(btn5.getAttribute('aria-pressed')).toBe('false')

    // Type custom amount
    const customInput = screen.getByPlaceholderText(/custom amount/i)
    await user.type(customInput, '75')
    expect(btn50.getAttribute('aria-pressed')).toBe('false')

    // WB-41: the CTA hands off to the church's real donate page.
    expect(screen.getByRole('link', { name: 'Donate' }).getAttribute('href')).toBe(
      '/donate?church=c1',
    )
  })

  it('renders pastoral care office contact links with tel: and mailto: hrefs', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet(church),
    })

    renderProfile()

    expect(await screen.findByText('Pastoral Care and Clergy')).toBeTruthy()

    const emailLink = screen.getByRole('link', { name: 'office@grace.ee' })
    expect(emailLink.getAttribute('href')).toBe('mailto:office@grace.ee')

    const phoneLink = screen.getByRole('link', { name: '+372 123 4567' })
    expect(phoneLink.getAttribute('href')).toBe('tel:+372 123 4567')
  })

  it('renders donation banner with CTA linking to the church donate page', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet(church),
    })

    renderProfile()

    expect(
      await screen.findByText(
        'Support the life of the congregation, the preservation of its spiritual heritage, and day-to-day pastoral care.',
      ),
    ).toBeTruthy()
    const donateLink = screen.getByRole('link', { name: 'Support This Parish' })
    expect(donateLink).toBeTruthy()
    expect(donateLink.getAttribute('href')).toBe('/donate?church=c1')
  })

  it('renders cover image when coverUrl is provided', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet({
        ...church,
        coverUrl: 'https://cdn.test/cover.jpg',
      }),
    })

    renderProfile()

    const imgs = await screen.findAllByRole('img', { name: 'Grace' })
    expect(imgs.length).toBeGreaterThanOrEqual(1)
  })

  it('uses only the dedicated hero image in the full-bleed hero layout', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet({
        ...church,
        gallery: [
          {
            assetId: 'gallery-1',
            url: 'https://cdn.test/altar.jpg',
            caption: 'Altar and stained glass',
            orderIndex: 0,
          },
          {
            assetId: 'duplicate-cover',
            url: church.coverUrl,
            caption: 'Duplicate cover',
            orderIndex: 1,
          },
          {
            assetId: 'gallery-2',
            url: 'https://cdn.test/organ.jpg',
            caption: 'Historic organ',
            orderIndex: 2,
          },
        ],
      }),
    })

    renderProfile()

    const heroImage = await screen.findByRole('img', { name: 'Grace' })
    const hero = heroImage.parentElement!
    const renderedImages = Array.from(hero.querySelectorAll<HTMLImageElement>('img'))
    expect(heroImage.getAttribute('src')).toContain('hero.jpg')
    expect(renderedImages).toHaveLength(1)
    expect(renderedImages.some((image) => image.src.includes('cover.jpg'))).toBe(false)
    expect(renderedImages.some((image) => image.src.includes('altar.jpg'))).toBe(false)
    expect(hero.classList.contains('min-h-[380px]')).toBe(true)
    expect(document.querySelector('.ant-carousel')).toBeNull()
  })

  it('falls back to default church image when heroUrl fails to load', async () => {
    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet({
        ...church,
        heroUrl: 'https://cdn.test/broken-hero.jpg',
      }),
    })

    renderProfile()

    const heroImg = await screen.findByRole('img', { name: 'Grace' })
    expect(heroImg.getAttribute('src')).toContain('broken-hero.jpg')

    fireEvent.error(heroImg)

    const fallbackImg = await screen.findByRole('img', { name: 'Grace' })
    expect(decodeURIComponent(fallbackImg.getAttribute('src') ?? '')).toContain(
      '/images/church.jpeg',
    )
  })

  it('renders not found state when church does not exist or is not approved', async () => {
    const error404 = Object.assign(new Error('Request failed with status code 404'), {
      isAxiosError: true,
      response: { status: 404 },
    })
    axiosMock.get.mockRejectedValueOnce(error404)

    renderProfile()

    expect(await screen.findByText('Church not found')).toBeTruthy()
  })

  it('renders generic error state and retries on button click', async () => {
    const user = userEvent.setup()
    axiosMock.get.mockRejectedValueOnce(new Error('boom'))

    renderProfile()

    expect(await screen.findByText('Something went wrong. Please try again.')).toBeTruthy()

    axiosMock.get.mockResolvedValueOnce({
      data: resolveGet(church),
    })

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Grace' })).toBeTruthy()
    })
  })

  it('keeps the server-rendered profile when the client refresh fails', async () => {
    axiosMock.get.mockRejectedValue(new Error('boom'))

    renderWithProviders(
      <SiteI18nProvider initialLocale="en">
        <ContentsSiteChurchProfile
          slug="c1"
          initialChurch={church as unknown as MobilePublicChurch}
        />
      </SiteI18nProvider>,
    )

    expect(await screen.findByRole('heading', { level: 1, name: 'Grace' })).toBeTruthy()
    expect(screen.queryByText('Something went wrong. Please try again.')).toBeNull()
  })

  it('links to the church donate page', async () => {
    axiosMock.get.mockResolvedValueOnce({ data: resolveGet(church) })

    renderProfile()

    expect(await screen.findByRole('heading', { level: 1, name: 'Grace' })).toBeTruthy()

    expect(screen.getByRole('link', { name: 'Donate' }).getAttribute('href')).toBe(
      '/donate?church=c1',
    )
  })

  it('renders gallery tiles with captions as image alt text and no caption overlay', async () => {
    const mockGallery = [
      {
        assetId: 'g1',
        url: 'https://cdn.test/altar.jpg',
        caption: 'Altar & stained glass',
        orderIndex: 0,
      },
      {
        assetId: 'g2',
        url: 'https://cdn.test/organ.jpg',
        caption: 'Historic organ pipe',
        orderIndex: 1,
      },
    ]

    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet({ ...church, gallery: mockGallery }) }
    })

    renderProfile()

    expect(await screen.findByAltText('Altar & stained glass')).toBeTruthy()
    expect(screen.getByAltText('Historic organ pipe')).toBeTruthy()
    expect(screen.queryByText('Altar & stained glass')).toBeNull()
    expect(screen.queryByText('Historic organ pipe')).toBeNull()
  })

  it('falls back to cover image when gallery tile image fails to load', async () => {
    const mockGallery = [
      {
        assetId: 'g1',
        url: 'https://cdn.test/broken-tile.jpg',
        caption: 'Altar & stained glass',
        orderIndex: 0,
      },
    ]

    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return {
        data: resolveGet({
          ...church,
          coverUrl: '/images/st-johns-church.jpeg',
          gallery: mockGallery,
        }),
      }
    })

    renderProfile()

    const tileImg = await screen.findByAltText('Altar & stained glass')
    expect(tileImg.getAttribute('src')).toContain('broken-tile.jpg')

    fireEvent.error(tileImg)

    expect(tileImg.getAttribute('src')).toContain('/images/st-johns-church.jpeg')
  })

  it('falls back to coverUrl tile when gallery is empty and coverUrl is present', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return {
        data: resolveGet({ ...church, gallery: [], coverUrl: 'https://cdn.test/cover.jpg' }),
      }
    })

    renderProfile()

    expect(await screen.findByAltText('Grace — Sanctuary')).toBeTruthy()
    expect(screen.queryByText('Grace — Sanctuary')).toBeNull()
  })

  it('renders noGalleryPhotos empty state when both gallery and coverUrl are absent', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet({ ...church, gallery: [], coverUrl: null }) }
    })

    renderProfile()

    expect(await screen.findByText('No sanctuary photographs currently available.')).toBeTruthy()
  })

  it('renders pastoral care staff rows from data.staff', async () => {
    const mockStaff = [
      {
        name: 'Pastor Jaan Tammsalu',
        pastoralRole: 'Provost',
        imageUrl: 'https://cdn.test/jaan.jpg',
      },
      { name: 'Diaconus Mark', pastoralRole: 'Community Care', imageUrl: null },
    ]

    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet({ ...church, staff: mockStaff }) }
    })

    renderProfile()

    expect(await screen.findByText('Pastor Jaan Tammsalu')).toBeTruthy()
    expect(screen.getByText('Provost')).toBeTruthy()
    const staffImage = screen.getByRole('img', { name: 'Pastor Jaan Tammsalu' })
    expect(staffImage.getAttribute('src')).toContain('jaan.jpg')
    expect(staffImage.getAttribute('width')).toBe('256')
    expect(staffImage.getAttribute('height')).toBe('256')
    expect(screen.getByText('Diaconus Mark')).toBeTruthy()
    expect(screen.getByText('Community Care')).toBeTruthy()
  })

  it('renders noStaffDirectory when data.staff is empty', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet({ ...church, staff: [] }) }
    })

    renderProfile()

    expect(
      await screen.findByText('Pastoral staff directory is not currently listed.'),
    ).toBeTruthy()
  })

  it('renders deaneryName badge when present and hides it when null', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet({ ...church, deaneryName: 'Tallinn Deanery' }) }
    })

    renderProfile()

    expect(await screen.findByText('Tallinn Deanery')).toBeTruthy()
  })

  it('hides deanery badge when deaneryName is null', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet({ ...church, deaneryName: null }) }
    })

    renderProfile()

    await screen.findByRole('heading', { level: 1, name: 'Grace' })
    expect(screen.queryByText('Tallinn Deanery')).toBeNull()
  })

  it('renders Primary Parish chip when home.mainChurch.id matches churchId', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: { id: 'c1' } }) }
      return { data: resolveGet(church) }
    })

    renderProfile('c1')

    expect(await screen.findByText('Primary Parish')).toBeTruthy()
  })

  it('does not render Primary Parish chip when home.mainChurch.id does not match', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: { id: 'c999' } }) }
      return { data: resolveGet(church) }
    })

    renderProfile('c1')

    await screen.findByRole('heading', { level: 1, name: 'Grace' })
    expect(screen.queryByText('Primary Parish')).toBeNull()
  })

  it('renders guided contemplation prayers without filters when prayers exist', async () => {
    const mockPrayers = [
      {
        id: 'p1',
        churchId: 'c1',
        publishedAt: '2026-10-15T00:00:00Z',
        version: {
          prayerVersionId: 'pv1',
          versionNumber: 1,
          pastorId: 'pas1',
          title: 'Peace in Uncertain Times',
          introduction:
            'Scripture meditation on Philippians 4:6–7 • Led by Pastor Daniel Carter, Hope Church',
          body: 'Do not be anxious about anything...',
          languageCode: 'et',
        },
        audio: {
          prayerAudioId: 'a1',
          assetId: 'm1',
          assetKey: 'media/c1/prayer/peace.mp3',
          assetUrl: 'https://cdn.test/media/c1/prayer/peace.mp3',
          approvedAt: '2026-10-15T00:00:00Z',
        },
      },
    ]

    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/prayers')) return { data: resolveGet(mockPrayers, 1) }
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet(church) }
    })

    renderProfile()

    expect(await screen.findByText('Peace in Uncertain Times')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Prayers' })).toBeTruthy()
    expect(screen.queryByText('Prayer Lists')).toBeNull()
    expect(screen.getByText(`Prayers by ${church.pastorName}`)).toBeTruthy()
    expect(screen.getAllByText('GUIDED CONTEMPLATION').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByText(
        'Scripture meditation on Philippians 4:6–7 • Led by Pastor Daniel Carter, Hope Church',
      ),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'All' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Eucharist' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Contemplative' })).toBeNull()

    // Toggle Play audio
    window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
    window.HTMLMediaElement.prototype.pause = vi.fn()

    const playBtn = screen.getByRole('button', { name: 'Play' })
    const user = userEvent.setup()
    axiosMock.post.mockResolvedValueOnce({ data: {} })
    await user.click(playBtn)

    // Signed in: playing the row records the listen for this church prayer.
    fireEvent.playing(document.querySelector('audio') as HTMLAudioElement)
    await waitFor(() =>
      expect(axiosMock.post).toHaveBeenCalledWith('/api/v1/site/analytics-events', {
        events: [expect.objectContaining({ eventType: 'prayer_listen', resourceId: 'p1' })],
      }),
    )

    // Slider appears when playing
    expect(screen.getByRole('slider', { name: 'Audio progress' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()

    // Shows audio action buttons: Download and Transcript (link to /prayers/:id)
    expect(screen.getByRole('link', { name: 'Download Audio' })).toBeTruthy()
    const transcriptLink = screen.getByRole('link', { name: 'View Transcript' })
    expect(transcriptLink).toBeTruthy()
    expect(transcriptLink.getAttribute('href')).toBe('/prayers/p1')
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Mute' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Unmute' })).toBeNull()
  })

  it('omits the prayers subtitle when the church has no pastor name', async () => {
    const mockPrayers = [
      {
        id: 'p1',
        churchId: 'c1',
        publishedAt: '2026-10-15T00:00:00Z',
        version: {
          prayerVersionId: 'pv1',
          versionNumber: 1,
          pastorId: 'pas1',
          title: 'Peace in Uncertain Times',
          introduction: 'Led by a guest preacher',
          body: 'Do not be anxious about anything...',
          languageCode: 'et',
        },
        audio: null,
      },
    ]

    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/prayers')) return { data: resolveGet(mockPrayers, 1) }
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet({ ...church, pastorName: null }) }
    })

    renderProfile()

    expect(await screen.findByText('Peace in Uncertain Times')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Prayers' })).toBeTruthy()
    expect(screen.queryByText(/^Prayers by /)).toBeNull()
  })

  it('disables playback and hides the download link when a prayer has no approved audio', async () => {
    const noAudioPrayer = [
      {
        id: 'p2',
        churchId: 'c1',
        publishedAt: '2026-10-15T00:00:00Z',
        version: {
          prayerVersionId: 'pv2',
          versionNumber: 1,
          pastorId: 'pas1',
          title: 'Text Only Prayer',
          introduction: 'Read only',
          body: 'Lord, hear us.',
          languageCode: 'et',
        },
        audio: null,
      },
    ]

    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/prayers')) return { data: resolveGet(noAudioPrayer, 1) }
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet(church) }
    })

    renderProfile()

    expect(await screen.findByText('Text Only Prayer')).toBeTruthy()
    const playBtn = screen.getByRole('button', { name: 'Audio not available' }) as HTMLButtonElement
    expect(playBtn.disabled).toBe(true)
    expect(screen.queryByRole('link', { name: 'Download Audio' })).toBeNull()
    // No sample file is substituted.
    expect(document.querySelector('audio')).toBeNull()
  })

  it('renders 5-tile gallery layout when 5+ images exist', async () => {
    const mock5Gallery = [
      {
        assetId: 'g1',
        url: '/images/1.jpg',
        caption: 'Central Nave & Neo-Gothic Vaults',
        orderIndex: 0,
      },
      { assetId: 'g2', url: '/images/2.jpg', caption: '1867 Walcker Pipe Organ', orderIndex: 1 },
      { assetId: 'g3', url: '/images/3.jpg', caption: 'Chancel Stained Glass', orderIndex: 2 },
      { assetId: 'g4', url: '/images/4.jpg', caption: 'Crypt Intercession Corner', orderIndex: 3 },
      {
        assetId: 'g5',
        url: '/images/5.jpg',
        caption: 'Tower & Spire over Freedom Square',
        orderIndex: 4,
      },
    ]

    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet({ ...church, gallery: mock5Gallery }) }
    })

    renderProfile()

    expect(await screen.findByAltText('Central Nave & Neo-Gothic Vaults')).toBeTruthy()
    expect(screen.getByAltText('1867 Walcker Pipe Organ')).toBeTruthy()
    expect(screen.getByAltText('Chancel Stained Glass')).toBeTruthy()
    expect(screen.getByAltText('Crypt Intercession Corner')).toBeTruthy()
    expect(screen.getByAltText('Tower & Spire over Freedom Square')).toBeTruthy()
    expect(screen.queryByText('Constructed 1862–1867')).toBeNull()
    expect(screen.queryByText('Architect Christoph August Gabler')).toBeNull()
  })

  it('renders Location card with map and Directions link when church has coordinates', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet(church) }
    })

    renderProfile()

    expect(await screen.findByRole('heading', { level: 2, name: 'Location' })).toBeTruthy()
    expect(screen.getByTestId('gm-pins')).toBeTruthy()
    expect(screen.getByTestId('gm-pins').getAttribute('data-count')).toBe('1')

    expect(screen.getByTestId('gm-pins').getAttribute('data-active-id')).toBe('c1')
    const directionsLinks = screen.getAllByRole('link', { name: 'Directions' })
    expect(directionsLinks.length).toBeGreaterThanOrEqual(1)
    const cardDirections = directionsLinks.find((l) =>
      l.getAttribute('href')?.includes('59.437%2C24.7536'),
    )
    expect(cardDirections).toBeTruthy()
  })

  it('does not render Location card when church coordinates are null', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      return { data: resolveGet({ ...church, coordinates: null }) }
    })

    renderProfile()

    expect(await screen.findByText('Grace')).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 2, name: 'Location' })).toBeNull()
    expect(screen.queryByTestId('gm-pins')).toBeNull()
  })

  it('renders Follow button and calls follow API on click when not followed', async () => {
    const user = userEvent.setup()
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      if (url.includes('/me/churches')) return { data: resolveGet([]) }
      return { data: resolveGet(church) }
    })
    axiosMock.put.mockResolvedValueOnce({ data: resolveGet({ churchId: 'c1', isFollowed: true }) })

    renderProfile('c1')

    const followButton = await screen.findByRole('button', { name: 'Follow' })
    expect(followButton).toBeTruthy()
    expect(followButton.getAttribute('aria-pressed')).toBe('false')

    await user.click(followButton)
    expect(axiosMock.put).toHaveBeenCalledWith('/api/v1/site/me/follows/c1')
  })

  it('renders Following button and calls unfollow API on click when followed', async () => {
    const user = userEvent.setup()
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      if (url.includes('/me/churches')) {
        return {
          data: resolveGet([
            {
              churchId: 'c1',
              churchName: 'Grace',
              isMain: false,
              isFollowed: true,
              city: 'Tallinn',
              address: 'Main St 1',
              coverAssetId: null,
              coverUrl: null,
            },
          ]),
        }
      }
      return { data: resolveGet(church) }
    })
    axiosMock.delete.mockResolvedValueOnce({
      data: resolveGet({ churchId: 'c1', isFollowed: false }),
    })

    renderProfile('c1')

    const followingButton = await screen.findByRole('button', { name: 'Unfollow Grace' })
    expect(followingButton).toBeTruthy()
    expect(followingButton.getAttribute('aria-pressed')).toBe('true')
    expect(within(followingButton).getByText('Following')).toBeTruthy()

    await user.click(followingButton)
    expect(axiosMock.delete).toHaveBeenCalledWith('/api/v1/site/me/follows/c1')
  })

  it('disables the button when church is the primary parish', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: { id: 'c1' } }) }
      if (url.includes('/me/churches')) {
        return {
          data: resolveGet([
            {
              churchId: 'c1',
              churchName: 'Grace',
              isMain: true,
              isFollowed: true,
              city: 'Tallinn',
              address: 'Main St 1',
              coverAssetId: null,
              coverUrl: null,
            },
          ]),
        }
      }
      return { data: resolveGet(church) }
    })

    renderProfile('c1')

    const followingButton = await screen.findByRole('button', { name: 'Unfollow Grace' })
    expect((followingButton as HTMLButtonElement).disabled).toBe(true)
    expect(within(followingButton).getByText('Following')).toBeTruthy()
  })

  it('renders Set as Main Church button and calls patch me API on click when not primary parish', async () => {
    const user = userEvent.setup()
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: null }) }
      if (url.includes('/me/churches')) return { data: resolveGet([]) }
      return { data: resolveGet(church) }
    })
    axiosMock.patch.mockResolvedValueOnce({
      data: resolveGet({ id: 'u1', mainChurchId: 'c1' }),
    })

    renderProfile('c1')

    const setMainButton = await screen.findByRole('button', { name: 'Set as Main Church' })
    expect(setMainButton).toBeTruthy()
    expect((setMainButton as HTMLButtonElement).disabled).toBe(false)

    await user.click(setMainButton)
    expect(axiosMock.patch).toHaveBeenCalledWith('/api/v1/site/me', { mainChurchId: 'c1' })
  })

  it('renders disabled Main Church button when church is already the primary parish', async () => {
    axiosMock.get.mockImplementation(async (url: string) => {
      if (url.includes('/events')) return { data: resolveGet([], 0) }
      if (url.includes('/announcements')) return { data: resolveGet([], 0) }
      if (url.includes('/home')) return { data: resolveGet({ mainChurch: { id: 'c1' } }) }
      if (url.includes('/me/churches')) {
        return {
          data: resolveGet([
            {
              churchId: 'c1',
              churchName: 'Grace',
              isMain: true,
              isFollowed: true,
              city: 'Tallinn',
              address: 'Main St 1',
              coverAssetId: null,
              coverUrl: null,
            },
          ]),
        }
      }
      return { data: resolveGet(church) }
    })

    renderProfile('c1')

    const mainChurchButton = await screen.findByRole('button', { name: 'Main Church' })
    expect(mainChurchButton).toBeTruthy()
    expect((mainChurchButton as HTMLButtonElement).disabled).toBe(true)
  })
})
