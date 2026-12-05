import LayoutIcon, { type LayoutIconName } from '@/components/common/layout-icon'
import { canUseNav, requirementForPath } from '@/data/nav-access'
import { useAccessPermission } from '@/hooks/data/access-permission'
import { useMyScopes } from '@/hooks/data/me'
import { MenuProps } from 'antd'
import { useRouter } from 'next/navigation'

/*
 * Menu entries carry the permission their page needs. `SidebarMenu` drops an
 * entry the caller cannot use and drops a whole group once no child survives,
 * so every role sees only its own work. The same map (`nav-access`) guards a
 * typed address, so the two can never disagree.
 */

type NavEntry = {
  key: string
  label: string
  icon: LayoutIconName
  href?: string
  children?: NavEntry[]
}

export const NAV_ENTRIES: NavEntry[] = [
  { key: '/dashboard', label: 'Dashboard', icon: 'dashboard', href: '/dashboard' },
  {
    key: '/dashboard/my-voice',
    label: 'My Voice',
    icon: 'microphone',
    href: '/dashboard/my-voice',
  },
  {
    key: '/dashboard/my-prayers',
    label: 'My Prayers',
    icon: 'handsPraying',
    href: '/dashboard/my-prayers',
  },
  {
    key: 'churches',
    label: 'Churches',
    icon: 'church',
    children: [
      {
        key: '/dashboard/churches',
        label: 'My Churches',
        icon: 'church',
        href: '/dashboard/churches',
      },
    ],
  },
  {
    key: 'user-management',
    label: 'User Management',
    icon: 'users',
    children: [
      {
        key: '/dashboard/user-management/user',
        label: 'Users',
        icon: 'users',
        href: '/dashboard/user-management/user',
      },
      {
        key: '/dashboard/user-management/role',
        label: 'Roles',
        icon: 'userSettings',
        href: '/dashboard/user-management/role',
      },
      {
        key: '/dashboard/customer',
        label: 'Customers',
        icon: 'customers',
        href: '/dashboard/customer',
      },
    ],
  },
  {
    key: 'central',
    label: 'Central',
    icon: 'eye',
    children: [
      {
        key: '/dashboard/central',
        label: 'Overview',
        icon: 'eye',
        href: '/dashboard/central',
      },
      {
        key: '/dashboard/central/churches',
        label: 'Churches',
        icon: 'church',
        href: '/dashboard/central/churches',
      },
      {
        key: '/dashboard/central/announcements',
        label: 'Announcements',
        icon: 'announcement',
        href: '/dashboard/central/announcements',
      },
      {
        key: '/dashboard/central/general-prayers',
        label: 'General Prayers',
        // A bible, not the praying hands: that one is the church-prayers entry, and its
        // dense artwork reads much heavier than the neighbouring outline icons.
        icon: 'bible',
        href: '/dashboard/central/general-prayers',
      },
      {
        key: '/dashboard/donations',
        label: 'Donations',
        // A receipt-style mark: this is a ledger report, not another prayer list.
        icon: 'verified',
        href: '/dashboard/donations',
      },
      {
        key: '/dashboard/central/prayers',
        label: 'Prayers',
        icon: 'bell',
        href: '/dashboard/central/prayers',
      },
      {
        key: '/dashboard/central/pastors',
        label: 'Pastors',
        icon: 'pastor',
        href: '/dashboard/central/pastors',
      },
      {
        key: '/dashboard/central/hierarchy',
        label: 'Hierarchy',
        icon: 'hierarchy',
        href: '/dashboard/central/hierarchy',
      },
      {
        key: '/dashboard/central/countries',
        label: 'Countries',
        icon: 'earth',
        href: '/dashboard/central/countries',
      },
      {
        key: '/dashboard/central/languages',
        label: 'Languages',
        icon: 'language',
        href: '/dashboard/central/languages',
      },
      {
        key: '/dashboard/central/voice-profiles',
        label: 'Voice Profiles',
        icon: 'smile',
        href: '/dashboard/central/voice-profiles',
      },
      {
        key: '/dashboard/central/notifications',
        label: 'Notifications',
        icon: 'bell',
        href: '/dashboard/central/notifications',
      },
    ],
  },
]

export const SidebarMenu = () => {
  const router = useRouter()
  const permission = useAccessPermission()
  const { central, staff } = useMyScopes()

  const build = (entries: NavEntry[]): NonNullable<MenuProps['items']> =>
    entries.reduce<NonNullable<MenuProps['items']>>((items, entry) => {
      if (entry.children?.length) {
        const children = build(entry.children)
        if (children.length === 0) return items
        items.push({
          key: entry.key,
          label: entry.label,
          icon: <LayoutIcon name={entry.icon} />,
          children,
        })
        return items
      }
      // The guard reads the same map for the same address, so a menu entry can
      // never survive while the page refuses it.
      if (!canUseNav(permission, requirementForPath(entry.href as string), { central, staff }))
        return items
      items.push({
        key: entry.key,
        label: entry.label,
        icon: <LayoutIcon name={entry.icon} />,
        onClick: () => {
          router.push(entry.href as string)
        },
      })
      return items
    }, [])

  return build(NAV_ENTRIES)
}
