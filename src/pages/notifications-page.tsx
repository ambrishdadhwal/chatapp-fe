import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCheck, X } from 'lucide-react'
import { useState } from 'react'
import { socialApi } from '../shared/api/client'
import type { NotificationType } from '../shared/api/types'
import { formatRelativeTime } from '../shared/lib/format'
import { cn } from '../shared/lib/cn'
import { useAuthStore } from '../store/auth-store'

const TYPE_CONFIG: Record<NotificationType, { emoji: string; label: string; color: string }> = {
  LIKE:           { emoji: '❤️', label: 'Like',           color: 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800/60 dark:text-rose-400' },
  COMMENT:        { emoji: '💬', label: 'Comment',        color: 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-800/60 dark:text-indigo-400' },
  FRIEND_REQUEST: { emoji: '👤', label: 'Friend Request', color: 'bg-violet-50 border-violet-200 text-violet-700 dark:bg-violet-950/40 dark:border-violet-800/60 dark:text-violet-400' },
  MESSAGE:        { emoji: '✉️', label: 'Message',        color: 'bg-sky-50 border-sky-200 text-sky-700 dark:bg-sky-950/40 dark:border-sky-800/60 dark:text-sky-400' },
  SYSTEM:         { emoji: '🔔', label: 'System',         color: 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-400' },
}

export function NotificationsPage() {
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.userId)
  const [handledRequestIds, setHandledRequestIds] = useState<Record<number, 'ACCEPTED' | 'REJECTED'>>({})

  const notificationsQuery = useQuery({
    queryKey: ['notifications', userId],
    queryFn: () => socialApi.getNotifications(userId!),
    enabled: Boolean(userId),
    refetchInterval: 3_000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread', userId],
    queryFn: () => socialApi.getUnreadCount(userId!),
    enabled: Boolean(userId),
    refetchInterval: 3_000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const markReadMutation = useMutation({
    mutationFn: () => socialApi.markAllNotificationsRead(userId!),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications', userId] }),
        queryClient.invalidateQueries({ queryKey: ['notifications-unread', userId] }),
        queryClient.invalidateQueries({ queryKey: ['notification-unread', userId] }),
      ])
    },
  })

  const respondMutation = useMutation({
    mutationFn: ({ requestId, accept }: { requestId: number; accept: boolean }) =>
      socialApi.respondToFriendRequest(requestId, accept),
    onSuccess: async (_, variables) => {
      setHandledRequestIds((current) => ({
        ...current,
        [variables.requestId]: variables.accept ? 'ACCEPTED' : 'REJECTED',
      }))

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications', userId] }),
        queryClient.invalidateQueries({ queryKey: ['notifications-unread', userId] }),
        queryClient.invalidateQueries({ queryKey: ['notification-unread', userId] }),
        queryClient.invalidateQueries({ queryKey: ['friends'] }),
      ])
    },
  })

  if (!userId) return null

  const unread = unreadQuery.data ?? 0
  const notifications = notificationsQuery.data ?? []

  return (
    <div className="space-y-4 pb-20 xl:pb-0">
      <div className="panel">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="eyebrow">Inbox</div>
            <div className="section-title mt-1">Notifications</div>
          </div>
          <div className="flex items-center gap-3">
            {unread > 0 && (
              <span className="pill">
                <Bell className="size-3.5" />
                {unread} unread
              </span>
            )}
            <button
              type="button"
              className="btn-secondary gap-2 py-2 text-xs"
              onClick={() => markReadMutation.mutate()}
              disabled={unread === 0 || markReadMutation.isPending}
            >
              <CheckCheck className="size-3.5" />
              Mark all read
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          {notifications.map((notification) => {
            const config = TYPE_CONFIG[notification.type]
            const handledState = notification.referenceId ? handledRequestIds[notification.referenceId] : undefined
            const canRespond = notification.type === 'FRIEND_REQUEST' && Boolean(notification.referenceId) && !handledState

            return (
              <article
                key={notification.id}
                className={cn(
                  'flex items-start gap-4 rounded-[20px] border p-4 transition',
                  notification.read
                    ? 'border-slate-100 bg-white dark:border-slate-700 dark:bg-slate-800/50'
                    : 'border-violet-200 bg-violet-50/60 dark:border-violet-800/60 dark:bg-violet-950/30',
                )}
              >
                <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-full border text-lg', config.color)}>
                  {config.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', config.color)}>
                      {config.label}
                    </span>
                    <span className="text-xs text-slate-400 shrink-0">{formatRelativeTime(notification.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">{notification.text}</p>

                  {canRespond ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn-primary py-2 text-xs"
                        onClick={() => respondMutation.mutate({ requestId: notification.referenceId!, accept: true })}
                        disabled={respondMutation.isPending}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn-secondary py-2 text-xs"
                        onClick={() => respondMutation.mutate({ requestId: notification.referenceId!, accept: false })}
                        disabled={respondMutation.isPending}
                      >
                        <X className="size-3.5" />
                        Reject
                      </button>
                    </div>
                  ) : null}

                  {handledState ? (
                    <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Request {handledState.toLowerCase()}
                    </div>
                  ) : null}
                </div>
                {!notification.read && (
                  <div className="size-2 shrink-0 rounded-full bg-violet-500 mt-1.5" />
                )}
              </article>
            )
          })}

          {notifications.length === 0 && (
            <div className="py-12 text-center">
              <div className="text-4xl mb-3">🎉</div>
              <div className="section-title">You're all caught up!</div>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No notifications right now. Check back later.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
