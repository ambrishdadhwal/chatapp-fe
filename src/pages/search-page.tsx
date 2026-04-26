import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search, UserPlus } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { socialApi } from '../shared/api/client'
import { displayUserName } from '../shared/lib/format'
import { avatarGradient, avatarInitials } from '../shared/lib/avatar'
import { cn } from '../shared/lib/cn'
import { useAuthStore } from '../store/auth-store'

export function SearchPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.userId)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query.trim())

  const searchQuery = useQuery({
    queryKey: ['user-search', deferredQuery],
    queryFn: () => socialApi.searchUsers(deferredQuery),
    enabled: deferredQuery.length >= 2,
  })

  const friendRequestMutation = useMutation({
    mutationFn: (toId: number) => socialApi.sendFriendRequest(userId!, toId),
    onSuccess: async (_, toId) => {
      await queryClient.invalidateQueries({ queryKey: ['friendship-status', userId, toId] })
    },
  })

  const relationshipQueries = useQueries({
    queries: (searchQuery.data ?? []).map((user) => ({
      queryKey: ['friendship-status', userId, user.id],
      queryFn: () => socialApi.getFriendshipStatus(userId!, user.id),
      enabled: Boolean(userId) && user.id !== userId,
      staleTime: 15_000,
    })),
  })

  if (!userId) return null

  return (
    <div className="space-y-4 pb-20 xl:pb-0">
      {/* Search bar */}
      <div className="surface px-4 py-4 md:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-violet-400" />
            <input
              className="input pl-11"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for people by name…"
              autoFocus
            />
          </div>
          {deferredQuery.length >= 2 && (
            <span className="pill shrink-0">
              {searchQuery.data?.length ?? 0} result{searchQuery.data?.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {/* Results */}
      {(searchQuery.data?.length ?? 0) > 0 && (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(searchQuery.data ?? []).map((user, index) => {
            const name = displayUserName(user)
            const grad = avatarGradient(user.id)
            const initials = avatarInitials(name)
            const isMe = user.id === userId
            const sent = friendRequestMutation.variables === user.id && friendRequestMutation.isSuccess
            const relationship = relationshipQueries[index]?.data
            const outgoingPending = relationship?.status === 'PENDING' && relationship.requesterId === userId
            const incomingPending = relationship?.status === 'PENDING' && relationship.addresseeId === userId
            const alreadyFriends = relationship?.status === 'ACCEPTED'
            const rejected = relationship?.status === 'REJECTED'
            const isMutatingThisUser = friendRequestMutation.isPending && friendRequestMutation.variables === user.id

            let buttonLabel = 'Add friend'
            let buttonDisabled = friendRequestMutation.isPending || isMe || sent || outgoingPending || alreadyFriends
            let buttonClassName = 'btn-primary mt-4 w-full'
            let handleClick = () => friendRequestMutation.mutate(user.id)

            if (isMe) {
              buttonLabel = "That's you"
            } else if (incomingPending) {
              buttonLabel = 'Open request'
              buttonDisabled = false
              buttonClassName = 'btn-secondary mt-4 w-full'
              handleClick = () => navigate({ to: '/notifications' })
            } else if (outgoingPending || sent) {
              buttonLabel = 'Request sent'
            } else if (alreadyFriends) {
              buttonLabel = 'Friends'
              buttonClassName = 'btn-secondary mt-4 w-full'
            } else if (rejected) {
              buttonLabel = isMutatingThisUser ? 'Sending again...' : 'Send request again'
              buttonDisabled = isMutatingThisUser
            }

            return (
              <article key={user.id} className="panel animate-fade-in-up flex flex-col">
                {/* Card header */}
                <div className="flex items-center gap-3">
                  <div className={cn('avatar size-12 bg-gradient-to-br text-sm shrink-0', grad)}>
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-['Space_Grotesk'] font-bold text-slate-900 truncate">{name}</div>
                    <div className="text-xs text-slate-400">@member{user.id}</div>
                  </div>
                </div>

                {/* Bio / info */}
                {(user.bio || user.address) && (
                  <p className="mt-3 text-sm text-slate-600 line-clamp-2 flex-1">
                    {user.bio || user.address}
                  </p>
                )}

                {/* Pills */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {user.phoneNumber && <span className="pill text-xs">{user.phoneNumber}</span>}
                  {user.age && <span className="pill text-xs">{user.age} years</span>}
                </div>

                {/* Action */}
                <button
                  type="button"
                  className={cn(buttonClassName, sent && 'from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700')}
                  onClick={handleClick}
                  disabled={buttonDisabled}
                >
                  <UserPlus className="size-4" />
                  {buttonLabel}
                </button>
              </article>
            )
          })}
        </section>
      )}

      {/* Empty / hint states */}
      {query.length === 0 && (
        <div className="panel py-12 text-center">
          <div className="text-4xl mb-3">🔍</div>
          <div className="section-title">Find your people</div>
          <p className="mt-2 text-sm text-slate-500">Start typing a name to search the network.</p>
        </div>
      )}

      {query.length > 0 && deferredQuery.length < 2 && (
        <div className="panel text-center text-sm text-slate-500 py-6">
          Keep typing — at least 2 characters needed.
        </div>
      )}

      {deferredQuery.length >= 2 && searchQuery.data?.length === 0 && (
        <div className="panel py-12 text-center">
          <div className="text-4xl mb-3">😕</div>
          <div className="section-title">No results for "{deferredQuery}"</div>
          <p className="mt-2 text-sm text-slate-500">Try a different name or check the spelling.</p>
        </div>
      )}
    </div>
  )
}
