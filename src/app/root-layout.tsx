import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  Navigate,
  Outlet,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import {
  Bookmark,
  Bell,
  BookUser,
  ChevronDown,
  ChevronUp,
  Compass,
  FileText,
  Home,
  House,
  LogOut,
  MessageSquareMore,
  Mic,
  Moon,
  MoreHorizontal,
  Newspaper,
  Play,
  Radio,
  Search,
  Sun,
  Users,
  UsersRound,
  Video,
  Zap,
} from 'lucide-react'
import { AuthenticatedImage } from '../components/authenticated-image'
import { socialApi } from '../shared/api/client'
import { displayUserName, formatRelativeTime } from '../shared/lib/format'
import { avatarGradient, avatarInitials } from '../shared/lib/avatar'
import { cn } from '../shared/lib/cn'
import { useAuthStore } from '../store/auth-store'
import { useThemeStore } from '../store/theme-store'

const navItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/spaces', label: 'Spaces', icon: Search },
  { to: '/bookmarks', label: 'Saved', icon: Bookmark },
  { to: '/profile', label: 'Profile', icon: BookUser },
  { to: '/network', label: 'Network', icon: Users },
  { to: '/messages', label: 'Messages', icon: MessageSquareMore },
  { to: '/notifications', label: 'Alerts', icon: Bell },
]

export function RootLayout() {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const token = useAuthStore((state) => state.token)
  const userId = useAuthStore((state) => state.userId)
  const email = useAuthStore((state) => state.email)
  const profile = useAuthStore((state) => state.profile)
  const logout = useAuthStore((state) => state.logout)
  const isDark = useThemeStore((state) => state.isDark)
  const toggleTheme = useThemeStore((state) => state.toggle)
  const [chatDockOpen, setChatDockOpen] = useState(true)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const [createMenuOpen, setCreateMenuOpen] = useState(false)
  const [postMenuOpen, setPostMenuOpen] = useState(false)

  const unreadCountQuery = useQuery({
    queryKey: ['notification-unread', userId],
    queryFn: () => socialApi.getUnreadCount(userId!),
    enabled: Boolean(userId),
    refetchInterval: 10_000,
  })

  const inboxQuery = useQuery({
    queryKey: ['inbox-preview', userId],
    queryFn: () => socialApi.getInbox(userId!),
    enabled: Boolean(userId),
    refetchInterval: 5_000,
  })

  const suggestionSeed = ((profile.displayName || email || 'an').trim().slice(0, 2) || 'an').toLowerCase()

  const suggestionsQuery = useQuery({
    queryKey: ['sidebar-suggestions', suggestionSeed],
    queryFn: () => socialApi.searchUsers(suggestionSeed),
    enabled: Boolean(userId),
  })

  const friendsQuery = useQuery({
    queryKey: ['friends-online-dock', userId],
    queryFn: () => socialApi.listFriends(userId!),
    enabled: Boolean(userId),
    refetchInterval: 30_000,
  })

  if (!token && pathname !== '/auth') {
    return <Navigate to="/auth" />
  }

  if (token && pathname === '/auth') {
    return <Navigate to="/" />
  }

  if (!token) {
    return <Outlet />
  }

  const suggestionUsers = (suggestionsQuery.data ?? [])
    .filter((suggestedUser) => suggestedUser.id !== userId)
    .slice(0, 5)

  const loggedInName = profile.displayName || email || `Member #${userId}`
  const userInitials = avatarInitials(loggedInName)
  const userGradient = avatarGradient(userId ?? 0)
  const unreadCount = unreadCountQuery.data ?? 0
  const inboxCount = (inboxQuery.data ?? []).filter((message) => !message.read).length
  const onlineWindowMs = 10 * 60 * 1000
  const onlineFriends = (friendsQuery.data ?? [])
    .filter((friend) => {
      if (!friend.lastLoginAt) return false
      return Date.now() - new Date(friend.lastLoginAt).getTime() <= onlineWindowMs
    })
    .sort((left, right) => {
      const leftTime = left.lastLoginAt ? new Date(left.lastLoginAt).getTime() : 0
      const rightTime = right.lastLoginAt ? new Date(right.lastLoginAt).getTime() : 0
      return rightTime - leftTime
    })

  const topNavItems = [
    { to: '/', label: 'Home', icon: House },
    { to: '/network', label: 'Following', icon: UsersRound },
    { to: '/spaces', label: 'Spaces', icon: Compass },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ]

  return (
    <div className="min-h-screen px-4 pb-4 md:px-8 md:pb-6 xl:px-12">
      {/* Top header */}
      <header className="sticky top-0 z-40 -mx-4 mb-3 border-b border-slate-200/80 bg-white/95 px-3 py-2 backdrop-blur md:-mx-8 md:px-4 xl:-mx-12">
        <div className="mx-auto grid max-w-[1600px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 md:gap-3">
          <div className="flex items-center gap-2 md:gap-3">
            <button
              type="button"
              onClick={() => navigate({ to: '/' })}
              aria-label="Go to Home"
              title="Home"
              className="hidden rounded-xl p-1 text-left transition hover:bg-slate-100 md:block"
            >
              <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-md shadow-violet-500/25">
                <Zap className="size-5 text-white" />
              </div>
            </button>

            <nav className="flex items-center gap-1">
            {topNavItems.map((item) => {
              const Icon = item.icon
              const active = pathname === item.to
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => navigate({ to: item.to })}
                  aria-label={item.label}
                  title={item.label}
                  className={cn(
                    'relative flex items-center justify-center rounded-lg px-2.5 py-2 text-sm font-semibold transition md:px-3',
                    active
                      ? 'text-blue-600'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700',
                  )}
                >
                  <Icon className="size-5" />
                  {active ? <span className="absolute -bottom-2 left-1/2 h-0.5 w-9 -translate-x-1/2 rounded-full bg-blue-600" /> : null}
                  {item.to === '/notifications' && unreadCount > 0 ? (
                    <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  ) : null}
                </button>
              )
            })}
            </nav>
          </div>

          <div className="flex min-w-0 justify-center px-1">
            <button
              type="button"
              onClick={() => navigate({ to: '/search' })}
              className="flex w-[220px] max-w-full items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-left text-slate-500 transition hover:border-slate-400 hover:bg-white md:w-[320px] lg:w-[420px]"
            >
                <Search className="size-5 shrink-0" />
              <span className="truncate text-sm">Search Sabha</span>
            </button>
          </div>

          <div className="ml-auto flex items-center gap-2 md:gap-3">
            <button
              type="button"
              className="hidden shrink-0 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 md:inline-flex"
            >
              Try Sabha +
            </button>

            <button
              type="button"
              onClick={() => navigate({ to: '/profile' })}
              aria-label="Profile"
              title="Profile"
              className="inline-flex shrink-0 items-center rounded-xl px-1.5 py-1.5 transition hover:bg-slate-100"
            >
              <div className={cn('avatar size-10 bg-gradient-to-br text-sm', userGradient)}>{userInitials}</div>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setPostMenuOpen((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-orange-600"
              >
                Post
                <ChevronDown className={cn('size-4 transition-transform', postMenuOpen && 'rotate-180')} />
              </button>

              {postMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => setPostMenuOpen(false)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <FileText className="size-4" />
                      <span>Note</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigate({ to: '/article/new' })
                        setPostMenuOpen(false)
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <Newspaper className="size-4" />
                      <span>Article</span>
                    </button>
                    <div className="border-t border-slate-100 dark:border-slate-700" />
                    <button
                      type="button"
                      onClick={() => setPostMenuOpen(false)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <Play className="size-4" />
                      <span>Video</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] gap-5 xl:grid-cols-[300px_minmax(0,1fr)_300px]">

        {/* Desktop Sidebar */}
        <aside className="surface sticky top-20 hidden self-start p-5 xl:flex xl:flex-col xl:min-h-[calc(100vh-96px)]">
          <div className="space-y-6">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-lg shadow-violet-500/30">
                <Zap className="size-5 text-white" />
              </div>
              <div>
                <h1 className="font-['Space_Grotesk'] text-xl font-bold tracking-tight text-violet-950 dark:text-violet-100">
                  Sabha
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Your community hub</p>
              </div>
            </div>

            {/* User card */}

            {/* Nav */}
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const active = pathname === item.to

                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => navigate({ to: item.to })}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[13px] font-semibold transition',
                      active
                        ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/25'
                        : 'text-slate-600 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-violet-950/50 dark:hover:text-violet-300',
                    )}
                  >
                    <Icon className="size-4" />
                    <span>{item.label}</span>
                    {item.to === '/notifications' && unreadCount > 0 ? (
                      <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    ) : null}
                    {item.to === '/messages' && inboxCount > 0 ? (
                      <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-bold text-white">
                        {inboxCount > 9 ? '9+' : inboxCount}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </nav>

            {/* Create button */}
            <div className="relative mt-3">
              <button
                type="button"
                onClick={() => setCreateMenuOpen((v) => !v)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-3 text-[13px] font-bold text-white shadow-md transition hover:bg-orange-600 active:bg-orange-700"
              >
                <span>Create</span>
                <ChevronDown className={cn('size-4 transition-transform', createMenuOpen && 'rotate-180')} />
              </button>

              {createMenuOpen && (
                <div className="absolute bottom-full left-0 right-0 mb-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800 z-50">
                  <div className="py-1">
                    <button type="button" onClick={() => setCreateMenuOpen(false)} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
                      <FileText className="size-4" />
                      <span>Note</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigate({ to: '/article/new' })
                        setCreateMenuOpen(false)
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <Newspaper className="size-4" />
                      <span>Article</span>
                    </button>
                    <div className="border-t border-slate-100 dark:border-slate-700" />
                    <button type="button" onClick={() => setCreateMenuOpen(false)} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
                      <Play className="size-4" />
                      <span>Video</span>
                    </button>
                    <button type="button" onClick={() => setCreateMenuOpen(false)} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
                      <Mic className="size-4" />
                      <span>Podcast</span>
                    </button>
                    <button type="button" onClick={() => setCreateMenuOpen(false)} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
                      <Radio className="size-4" />
                      <span>Live</span>
                    </button>
                    <button type="button" onClick={() => setCreateMenuOpen(false)} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
                      <Video className="size-4" />
                      <span>Recording studio</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Spacer to push More to bottom */}
          <div className="flex-1" />

          {/* More menu button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[13px] font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <MoreHorizontal className="size-4" />
                <span>More</span>
              </button>

              {/* Dropdown menu - opens upward */}
              {moreMenuOpen && (
                <div className="absolute bottom-full left-0 right-0 mb-2 w-full rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800 z-50">
                  <div className="space-y-1 p-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigate({ to: '/profile' })
                        setMoreMenuOpen(false)
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <BookUser className="size-4" />
                      <span>Profile</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMoreMenuOpen(false)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <Bookmark className="size-4" />
                      <span>Archive</span>
                    </button>

                    <div className="border-t border-slate-200 dark:border-slate-700" />

                    <button
                      type="button"
                      onClick={() => { toggleTheme(); setMoreMenuOpen(false) }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4 text-slate-500" />}
                      <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMoreMenuOpen(false)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <span>Settings</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMoreMenuOpen(false)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <span>Support</span>
                    </button>

                    <div className="border-t border-slate-200 dark:border-slate-700" />

                    <button
                      type="button"
                      onClick={() => {
                        logout()
                        navigate({ to: '/auth' })
                        setMoreMenuOpen(false)
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <LogOut className="size-4" />
                      <span>Sign out</span>
                    </button>
                  </div>

                  <div className="border-t border-slate-200 px-3 py-2 dark:border-slate-700">
                    <div className="flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <button type="button" className="hover:text-slate-700 dark:hover:text-slate-300">About</button>
                      <span>·</span>
                      <button type="button" className="hover:text-slate-700 dark:hover:text-slate-300">Privacy</button>
                      <span>·</span>
                      <button type="button" className="hover:text-slate-700 dark:hover:text-slate-300">Terms</button>
                      <span>·</span>
                      <button type="button" className="hover:text-slate-700 dark:hover:text-slate-300">Data</button>
                      <span>·</span>
                      <button type="button" className="hover:text-slate-700 dark:hover:text-slate-300">Accessibility</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 space-y-4 xl:px-4">
          <div className="mx-auto w-full max-w-[980px]">
            <Outlet />
          </div>

          {/* Mobile bottom nav */}
          <nav className="surface fixed inset-x-3 bottom-3 z-20 grid grid-cols-6 gap-1 p-2 xl:hidden">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = pathname === item.to

              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => navigate({ to: item.to })}
                  className={cn(
                    'relative flex flex-col items-center justify-center rounded-2xl px-1 py-2 text-[9px] font-semibold transition',
                    active
                      ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white'
                      : 'text-slate-500 hover:bg-violet-50 dark:text-slate-400 dark:hover:bg-violet-950/50',
                  )}
                >
                  <Icon className="mb-0.5 size-4" />
                  {item.label}
                  {item.to === '/notifications' && unreadCount > 0 ? (
                    <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-rose-500" />
                  ) : null}
                </button>
              )
            })}
          </nav>
        </main>

        {/* Right sidebar */}
        <aside className="hidden space-y-4 xl:block sticky top-20 self-start">
          {/* Up next — recent posts from network */}
          <div className="overflow-hidden rounded-[20px] border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between px-4 py-3.5">
              <span className="text-base font-bold text-slate-900 dark:text-slate-100">Up next</span>
              <button
                type="button"
                onClick={() => navigate({ to: '/' })}
                className="text-sm font-semibold text-violet-600 hover:text-violet-700 dark:text-violet-400"
              >
                See all
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(suggestionsQuery.data ?? []).slice(0, 3).length ? (
                (suggestionsQuery.data ?? []).slice(0, 3).map((suggestedUser) => {
                  const name = displayUserName(suggestedUser)
                  const grad = avatarGradient(suggestedUser.id)
                  const initials = avatarInitials(name)
                  return (
                    <div key={suggestedUser.id} className="flex items-start gap-3 px-4 py-3">
                      <div className={cn('avatar size-7 shrink-0 bg-gradient-to-br text-[10px] mt-0.5', grad)}>{initials}</div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">{name}</p>
                        <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
                          {suggestedUser.bio || suggestedUser.address || 'Discover a new voice in your network'}
                        </p>
                        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                          {suggestedUser.address ? `📍 ${suggestedUser.address}` : 'New member'}
                        </p>
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="px-4 py-6 text-center text-sm text-slate-400 dark:text-slate-500">Connect with people to see updates here.</p>
              )}
            </div>
          </div>

          {/* New connections — who to follow */}
          <div className="overflow-hidden rounded-[20px] border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between px-4 py-3.5">
              <span className="text-base font-bold text-slate-900 dark:text-slate-100">Who to follow</span>
              <button
                type="button"
                onClick={() => navigate({ to: '/search' })}
                className="text-sm font-semibold text-violet-600 hover:text-violet-700 dark:text-violet-400"
              >
                See all
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {suggestionUsers.length ? (
                suggestionUsers.map((suggestedUser, idx) => {
                  const name = displayUserName(suggestedUser)
                  const grad = avatarGradient(suggestedUser.id)
                  const initials = avatarInitials(name)
                  return (
                    <div key={suggestedUser.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="w-4 shrink-0 text-center text-sm font-bold text-slate-400">{idx + 1}</span>
                      <div className={cn('avatar size-9 shrink-0 bg-gradient-to-br text-xs', grad)}>{initials}</div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{name}</p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {suggestedUser.bio || suggestedUser.address || 'Sabha member'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate({ to: '/search' })}
                        className="shrink-0 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300 dark:hover:bg-violet-950/70"
                      >
                        Follow
                      </button>
                    </div>
                  )
                })
              ) : (
                <p className="px-4 py-6 text-center text-sm text-slate-400 dark:text-slate-500">No suggestions yet.</p>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Chat dock */}
      <div className="fixed bottom-5 right-5 z-30 hidden w-[320px] lg:block xl:right-8">
        <div className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/95 shadow-[0_20px_60px_rgba(60,40,160,0.18)] backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-900/95">
          <button
            type="button"
            onClick={() => setChatDockOpen((value) => !value)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
                </span>
                Chat
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {onlineFriends.length} friend{onlineFriends.length === 1 ? '' : 's'} online
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="flex min-w-8 items-center justify-center rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                {onlineFriends.length}
              </span>
              {chatDockOpen ? <ChevronDown className="size-4 text-slate-500" /> : <ChevronUp className="size-4 text-slate-500" />}
            </div>
          </button>

          {chatDockOpen ? (
            <div className="border-t border-slate-100 px-3 py-3 dark:border-slate-700/60">
              {onlineFriends.length ? (
                <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                  {onlineFriends.map((friend) => {
                    const name = displayUserName(friend)
                    const initials = avatarInitials(name)
                    const grad = avatarGradient(friend.id)

                    return (
                      <button
                        key={friend.id}
                        type="button"
                        onClick={() => {
                          window.sessionStorage.setItem('sabha-active-peer-id', String(friend.id))
                          navigate({ to: '/messages' })
                        }}
                        className="flex w-full items-center gap-3 rounded-[18px] border border-slate-100 bg-white px-3 py-2.5 text-left transition hover:border-violet-200 hover:bg-violet-50/60 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-violet-700 dark:hover:bg-violet-950/40"
                      >
                        <div className="relative shrink-0">
                          {friend.avatarUrl ? (
                            <AuthenticatedImage
                              src={friend.avatarUrl}
                              alt={name}
                              className="size-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className={cn('avatar size-10 bg-gradient-to-br text-xs', grad)}>{initials}</div>
                          )}
                          <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{name}</div>
                          <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                            Active {formatRelativeTime(friend.lastLoginAt)}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="rounded-[18px] border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center dark:border-slate-700 dark:bg-slate-800/40">
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">Nobody is online right now</div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">This list updates from recent friend activity every 30 seconds.</p>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
