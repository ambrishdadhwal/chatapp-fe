import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { socialApi } from '../shared/api/client'
import { displayUserName, formatRelativeTime } from '../shared/lib/format'
import { avatarGradient, avatarInitials } from '../shared/lib/avatar'
import { cn } from '../shared/lib/cn'
import { buildProfileSearch } from '../shared/lib/profile-search'
import { useAuthStore } from '../store/auth-store'

export function NetworkPage() {
  const navigate = useNavigate()
  const userId = useAuthStore((state) => state.userId)

  const friendsQuery = useQuery({
    queryKey: ['friends', userId],
    queryFn: () => socialApi.listFriends(userId!),
    enabled: Boolean(userId),
  })

  if (!userId) return null

  return (
    <div className="space-y-4 pb-20 xl:pb-0">
      <div className="panel">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="eyebrow">Your network</div>
            <div className="section-title mt-1">Friends</div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Open any friend card to view that person's profile.</p>
          </div>
          <span className="pill">
            <Users className="size-3.5" />
            {(friendsQuery.data ?? []).length}
          </span>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(friendsQuery.data ?? []).map((friend) => {
            const name = displayUserName(friend)
            const grad = avatarGradient(friend.id)
            const initials = avatarInitials(name)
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
                className="flex items-center gap-3 rounded-[20px] border border-slate-100 bg-white p-4 text-left transition hover:border-violet-200 hover:bg-violet-50/60 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-violet-700 dark:hover:bg-violet-950/40"
              >
                <div className={cn('avatar size-10 bg-gradient-to-br text-xs shrink-0', grad)}>
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">{name}</div>
                  <div className="text-xs text-slate-400">
                    @member{friend.id} · joined {formatRelativeTime(friend.createdAt ?? '')}
                  </div>
                </div>
              </button>
            )
          })}
          {friendsQuery.data?.length === 0 && (
            <div className="panel py-8 text-center md:col-span-2 xl:col-span-3">
              <div className="text-3xl mb-2">🤝</div>
              <p className="text-sm text-slate-500 dark:text-slate-400">No connections yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
