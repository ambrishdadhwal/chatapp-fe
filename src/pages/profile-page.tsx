import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Camera, Grid3x3, List, Save, UserCheck, UserMinus, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AuthenticatedImage } from '../components/authenticated-image'
import { PostCard } from '../components/post-card'
import { PostComposer } from '../components/post-composer'
import { socialApi } from '../shared/api/client'
import type { ProfileUpdateInput, User } from '../shared/api/types'
import { buildProfileSearch } from '../shared/lib/profile-search'
import { displayUserName } from '../shared/lib/format'
import { avatarGradient, avatarInitials } from '../shared/lib/avatar'
import { cn } from '../shared/lib/cn'
import { useAuthStore } from '../store/auth-store'

const COVER_GRADIENTS = [
  'from-violet-400 via-purple-500 to-indigo-600',
  'from-pink-400 via-rose-500 to-red-500',
  'from-cyan-400 via-sky-500 to-blue-600',
  'from-emerald-400 via-teal-500 to-green-600',
  'from-amber-400 via-orange-500 to-red-500',
  'from-fuchsia-400 via-violet-500 to-purple-600',
  'from-indigo-400 via-blue-500 to-cyan-500',
  'from-lime-400 via-green-500 to-emerald-600',
]

function coverGradient(userId: number) {
  return COVER_GRADIENTS[userId % COVER_GRADIENTS.length]
}

export function ProfilePage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const search = useSearch({ from: '/profile' })
  const currentUserId = useAuthStore((state) => state.userId)
  const profile = useAuthStore((state) => state.profile)
  const mergeProfile = useAuthStore((state) => state.mergeProfile)
  const [targetUserId, setTargetUserId] = useState(search.userId ?? String(currentUserId ?? ''))
  const [compareUserId, setCompareUserId] = useState('')
  const [activeTab, setActiveTab] = useState<'posts' | 'photos'>('posts')
  const [form, setForm] = useState<ProfileUpdateInput>({
    displayName: profile.displayName ?? '',
    firstName: profile.firstName ?? '',
    lastName: profile.lastName ?? '',
    address: profile.address ?? '',
    age: profile.age ?? null,
    phoneNumber: profile.phoneNumber ?? '',
    avatarUrl: profile.avatarUrl ?? '',
    bio: profile.bio ?? '',
  })

  useEffect(() => {
    setForm({
      displayName: profile.displayName ?? '',
      firstName: profile.firstName ?? '',
      lastName: profile.lastName ?? '',
      address: profile.address ?? '',
      age: profile.age ?? null,
      phoneNumber: profile.phoneNumber ?? '',
      avatarUrl: profile.avatarUrl ?? '',
      bio: profile.bio ?? '',
    })
  }, [profile])

  useEffect(() => {
    setTargetUserId(search.userId ?? String(currentUserId ?? ''))
  }, [search.userId, currentUserId])

  const resolvedTargetUserId = Number(targetUserId) || currentUserId || 0

  const postsQuery = useQuery({
    queryKey: ['posts-by-user', resolvedTargetUserId],
    queryFn: () => socialApi.getPostsByUser(resolvedTargetUserId, 0, 20),
    enabled: Boolean(resolvedTargetUserId),
  })

  const friendsQuery = useQuery({
    queryKey: ['friends', resolvedTargetUserId],
    queryFn: () => socialApi.listFriends(resolvedTargetUserId),
    enabled: Boolean(resolvedTargetUserId),
  })

  const mutualQuery = useQuery({
    queryKey: ['mutual-friends', currentUserId, compareUserId],
    queryFn: () => socialApi.getMutualCount(currentUserId!, Number(compareUserId)),
    enabled: Boolean(currentUserId && Number(compareUserId)),
  })

  const friendshipQuery = useQuery({
    queryKey: ['friendship-status', currentUserId, resolvedTargetUserId],
    queryFn: () => socialApi.getFriendshipStatus(currentUserId!, resolvedTargetUserId),
    enabled: resolvedTargetUserId !== currentUserId && Boolean(currentUserId) && Boolean(resolvedTargetUserId),
  })

  const addFriendMutation = useMutation({
    mutationFn: () => socialApi.sendFriendRequest(currentUserId!, resolvedTargetUserId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['friendship-status', currentUserId, resolvedTargetUserId] }),
  })

  const unfriendMutation = useMutation({
    mutationFn: () => socialApi.unfriend(currentUserId!, resolvedTargetUserId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friendship-status', currentUserId, resolvedTargetUserId] })
      queryClient.invalidateQueries({ queryKey: ['friends', resolvedTargetUserId] })
      queryClient.invalidateQueries({ queryKey: ['friends', currentUserId] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: () => socialApi.updateProfile(currentUserId!, form),
    onSuccess: async (user) => {
      mergeProfile(user)
      await queryClient.invalidateQueries({ queryKey: ['posts-by-user', currentUserId] })
    },
  })

  if (!currentUserId) return null

  const isOwnProfile = resolvedTargetUserId === currentUserId
  const viewedUser: Partial<User> = isOwnProfile
    ? profile
    : {
        id: resolvedTargetUserId,
        displayName: search.displayName,
        firstName: search.firstName,
        lastName: search.lastName,
        email: search.email,
        avatarUrl: search.avatarUrl,
        bio: search.bio,
        address: search.address,
      }

  const fallbackAuthor = postsQuery.data?.[0]?.author
  const effectiveViewedUser: Partial<User> =
    !isOwnProfile && fallbackAuthor?.id === resolvedTargetUserId
      ? { ...viewedUser, ...fallbackAuthor }
      : viewedUser

  const displayName = displayUserName(effectiveViewedUser)
  const initials = avatarInitials(displayName || `Member #${resolvedTargetUserId}`)
  const grad = avatarGradient(resolvedTargetUserId)
  const cover = coverGradient(resolvedTargetUserId)

  const allPhotos = (postsQuery.data ?? []).flatMap((p) => p.images)

  return (
    <div className="space-y-5 pb-20 xl:pb-0">
      {/* Cover + avatar hero */}
      <div className="surface overflow-hidden">
        <div className={cn('relative h-40 bg-gradient-to-r', cover)}>
          <div className="absolute inset-0 bg-black/10" />
        </div>

        <div className="px-6 pb-5">
          <div className="flex items-end justify-between -mt-8">
            <div className="relative">
              {effectiveViewedUser.avatarUrl ? (
                <AuthenticatedImage
                  src={effectiveViewedUser.avatarUrl}
                  alt={displayName}
                  className="size-20 rounded-full object-cover ring-4 ring-white shadow-lg dark:ring-slate-900"
                />
              ) : (
                <div className={cn('avatar size-20 bg-gradient-to-br text-2xl ring-4 ring-white shadow-lg dark:ring-slate-900', grad)}>
                  {initials}
                </div>
              )}
              {isOwnProfile && (
                <label className="absolute bottom-0 right-0 flex size-7 cursor-pointer items-center justify-center rounded-full bg-white shadow-md border border-slate-100 hover:bg-violet-50 transition dark:bg-slate-800 dark:border-slate-700">
                  <Camera className="size-3.5 text-slate-600 dark:text-slate-400" />
                  <input
                    type="text"
                    className="hidden"
                    onChange={(e) => setForm((v) => ({ ...v, avatarUrl: e.target.value }))}
                  />
                </label>
              )}
            </div>

            {isOwnProfile && (
              <button
                type="button"
                className="btn-primary gap-2"
                onClick={() => updateMutation.mutate()}
                disabled={updateMutation.isPending}
              >
                <Save className="size-4" />
                Save profile
              </button>
            )}

            {!isOwnProfile && (() => {
              const status = friendshipQuery.data?.status
              const isMe = friendshipQuery.data?.requesterId === currentUserId
              if (status === 'ACCEPTED') {
                return (
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-950/60"
                    disabled={unfriendMutation.isPending}
                    onClick={() => unfriendMutation.mutate()}
                  >
                    <UserMinus className="size-4" />
                    Unfriend
                  </button>
                )
              }
              if (status === 'PENDING' && isMe) {
                return (
                  <span className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                    <UserCheck className="size-4" />
                    Request sent
                  </span>
                )
              }
              if (status === 'PENDING' && !isMe) {
                return (
                  <span className="flex items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-400">
                    <UserCheck className="size-4" />
                    Pending their approval
                  </span>
                )
              }
              return (
                <button
                  type="button"
                  className="btn-primary gap-2"
                  disabled={addFriendMutation.isPending}
                  onClick={() => addFriendMutation.mutate()}
                >
                  <UserPlus className="size-4" />
                  Add friend
                </button>
              )
            })()}
          </div>

          <div className="mt-3">
            <h2 className="font-['Space_Grotesk'] text-2xl font-bold text-violet-950 dark:text-violet-100">
              {displayName || `Member #${resolvedTargetUserId}`}
            </h2>
            {effectiveViewedUser.bio && (
              <p className="mt-1 text-sm text-slate-500 max-w-lg dark:text-slate-400">{effectiveViewedUser.bio}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600 dark:text-slate-400">
              <span>
                <strong className="text-slate-900 dark:text-slate-100">{postsQuery.data?.length ?? 0}</strong> posts
              </span>
              <span>
                <strong className="text-slate-900 dark:text-slate-100">{friendsQuery.data?.length ?? 0}</strong> friends
              </span>
              <span>
                <strong className="text-slate-900 dark:text-slate-100">{allPhotos.length}</strong> photos
              </span>
              {effectiveViewedUser.address && <span>📍 {effectiveViewedUser.address}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Profile editor + viewer */}
      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        {isOwnProfile ? (
          <div className="panel">
            <div className="eyebrow">Edit profile</div>
            <div className="section-title mt-1">Your information</div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <label>
                <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Display name</span>
                <input className="input" value={form.displayName ?? ''} onChange={(e) => setForm((v) => ({ ...v, displayName: e.target.value }))} />
              </label>
              <label>
                <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Avatar URL</span>
                <input className="input" placeholder="https://…" value={form.avatarUrl ?? ''} onChange={(e) => setForm((v) => ({ ...v, avatarUrl: e.target.value }))} />
              </label>
              <label>
                <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">First name</span>
                <input className="input" value={form.firstName ?? ''} onChange={(e) => setForm((v) => ({ ...v, firstName: e.target.value }))} />
              </label>
              <label>
                <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Last name</span>
                <input className="input" value={form.lastName ?? ''} onChange={(e) => setForm((v) => ({ ...v, lastName: e.target.value }))} />
              </label>
              <label>
                <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Phone</span>
                <input className="input" value={form.phoneNumber ?? ''} onChange={(e) => setForm((v) => ({ ...v, phoneNumber: e.target.value }))} />
              </label>
              <label>
                <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Age</span>
                <input
                  className="input"
                  type="number"
                  value={form.age ?? ''}
                  onChange={(e) => setForm((v) => ({ ...v, age: e.target.value ? Number(e.target.value) : null }))}
                />
              </label>
            </div>

            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Location</span>
              <input className="input" placeholder="City, Country" value={form.address ?? ''} onChange={(e) => setForm((v) => ({ ...v, address: e.target.value }))} />
            </label>

            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Bio</span>
              <textarea className="input min-h-28" placeholder="Tell people about yourself…" value={form.bio ?? ''} onChange={(e) => setForm((v) => ({ ...v, bio: e.target.value }))} />
            </label>
          </div>
        ) : (
          <div className="panel">
            <div className="eyebrow">Viewing profile</div>
            <div className="section-title mt-1">User #{resolvedTargetUserId}</div>
          </div>
        )}

        <div className="panel space-y-4">
          <div>
            <div className="eyebrow">Lookup</div>
            <div className="section-title mt-1">View any profile</div>
          </div>
          <label>
            <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Profile user ID</span>
            <input
              className="input"
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              onBlur={() => navigate({ to: '/profile', search: buildProfileSearch(targetUserId ? { userId: targetUserId } : {}) })}
            />
          </label>
          <label>
            <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Mutual friends with user ID</span>
            <input className="input" placeholder="Enter a user ID" value={compareUserId} onChange={(e) => setCompareUserId(e.target.value)} />
          </label>
          {compareUserId && (
            <div className="pill">
              {mutualQuery.data ?? 0} mutual friend{mutualQuery.data !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </section>

      {isOwnProfile ? <PostComposer authorId={currentUserId} targetUserId={currentUserId} /> : null}

      {/* Tab switcher */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('posts')}
          className={cn(
            'flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition',
            activeTab === 'posts'
              ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20'
              : 'border border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:bg-violet-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-violet-600',
          )}
        >
          <List className="size-4" />
          Posts
          <span className={cn(
            'rounded-full px-1.5 py-0.5 text-[11px] font-bold',
            activeTab === 'posts' ? 'bg-white/20' : 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-400',
          )}>
            {postsQuery.data?.length ?? 0}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('photos')}
          className={cn(
            'flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition',
            activeTab === 'photos'
              ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20'
              : 'border border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:bg-violet-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-violet-600',
          )}
        >
          <Grid3x3 className="size-4" />
          Photos
          <span className={cn(
            'rounded-full px-1.5 py-0.5 text-[11px] font-bold',
            activeTab === 'photos' ? 'bg-white/20' : 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-400',
          )}>
            {allPhotos.length}
          </span>
        </button>
      </div>

      {/* Posts tab */}
      {activeTab === 'posts' && (
        <section className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <div className="space-y-4">
            {(postsQuery.data ?? []).map((post) => (
              <PostCard key={post.id} post={post} currentUserId={currentUserId} />
            ))}
            {postsQuery.data?.length === 0 ? (
              <div className="panel py-8 text-center">
                <div className="text-3xl mb-2">📝</div>
                <p className="text-sm text-slate-500 dark:text-slate-400">No posts yet.</p>
              </div>
            ) : null}
          </div>

          <aside className="panel">
            <div className="section-title mb-4">Friends</div>
            <div className="space-y-2">
              {(friendsQuery.data ?? []).map((friend) => {
                const fname = displayUserName(friend)
                const fgrad = avatarGradient(friend.id)
                const finitials = avatarInitials(fname)
                return (
                  <button
                    key={friend.id}
                    type="button"
                    onClick={() =>
                      navigate({
                        to: '/profile',
                        search: buildProfileSearch({
                          userId: String(friend.id),
                          displayName: friend.displayName ?? undefined,
                          firstName: friend.firstName ?? undefined,
                          lastName: friend.lastName ?? undefined,
                          email: friend.email ?? undefined,
                          avatarUrl: friend.avatarUrl ?? undefined,
                          bio: friend.bio ?? undefined,
                          address: friend.address ?? undefined,
                        }),
                      })
                    }
                    className="flex w-full items-center gap-3 rounded-[18px] border border-slate-100 bg-white p-3 text-left transition hover:border-violet-200 hover:bg-violet-50/60 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-violet-700 dark:hover:bg-violet-950/40"
                  >
                    <div className={cn('avatar size-9 bg-gradient-to-br text-xs', fgrad)}>{finitials}</div>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-sm text-slate-900 dark:text-slate-100">{fname}</div>
                      <div className="text-xs text-slate-400">@member{friend.id}</div>
                    </div>
                  </button>
                )
              })}
              {friendsQuery.data?.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">No friends yet.</p>
              )}
            </div>
          </aside>
        </section>
      )}

      {/* Photos tab */}
      {activeTab === 'photos' && (
        <div className="panel">
          {allPhotos.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {allPhotos.map((image, i) => (
                <div key={i} className="group relative aspect-square overflow-hidden rounded-[18px]">
                  <AuthenticatedImage
                    src={image}
                    alt={`Photo ${i + 1}`}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-slate-950/0 transition group-hover:bg-slate-950/15 rounded-[18px]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center">
              <div className="text-4xl mb-3">📷</div>
              <div className="section-title">No photos yet</div>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Photos from posts will appear here.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
