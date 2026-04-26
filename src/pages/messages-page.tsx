import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCheck, Send } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { socialApi } from '../shared/api/client'
import type { Message } from '../shared/api/types'
import { displayUserName, formatRelativeTime } from '../shared/lib/format'
import { avatarGradient, avatarInitials } from '../shared/lib/avatar'
import { cn } from '../shared/lib/cn'
import { useAuthStore } from '../store/auth-store'

const ACTIVE_PEER_STORAGE_KEY = 'sabha-active-peer-id'

export function MessagesPage() {
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.userId)
  const [peerId, setPeerId] = useState(() => window.sessionStorage.getItem(ACTIVE_PEER_STORAGE_KEY) ?? '')
  const [messageText, setMessageText] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  const inboxQuery = useQuery({
    queryKey: ['inbox', userId],
    queryFn: () => socialApi.getInbox(userId!),
    enabled: Boolean(userId),
    refetchInterval: 5_000,
  })

  const conversationQuery = useQuery({
    queryKey: ['conversation', userId, peerId],
    queryFn: () => socialApi.getConversation(userId!, Number(peerId)),
    enabled: Boolean(userId && Number(peerId)),
    refetchInterval: peerId ? 3_000 : false,
  })

  const sendMessageMutation = useMutation({
    mutationFn: () => socialApi.sendMessage(userId!, Number(peerId), messageText.trim()),
    onSuccess: async () => {
      setMessageText('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['conversation', userId, peerId] }),
        queryClient.invalidateQueries({ queryKey: ['inbox', userId] }),
      ])
    },
  })

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversationQuery.data])

  useEffect(() => {
    if (peerId) {
      window.sessionStorage.setItem(ACTIVE_PEER_STORAGE_KEY, peerId)
      return
    }
    window.sessionStorage.removeItem(ACTIVE_PEER_STORAGE_KEY)
  }, [peerId])

  const threads = useMemo(() => {
    const index = new Map<number, Message>()
    ;(inboxQuery.data ?? []).forEach((message) => {
      const otherUser = message.sender.id === userId ? message.recipient : message.sender
      const existing = index.get(otherUser.id)
      if (!existing || new Date(message.createdAt).getTime() > new Date(existing.createdAt).getTime()) {
        index.set(otherUser.id, message)
      }
    })
    return Array.from(index.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
  }, [inboxQuery.data, userId])

  const activePeer = useMemo(() => {
    if (!peerId) return null
    const thread = threads.find((m) => {
      const other = m.sender.id === userId ? m.recipient : m.sender
      return other.id === Number(peerId)
    })
    if (!thread) return null
    return thread.sender.id === userId ? thread.recipient : thread.sender
  }, [threads, peerId, userId])

  if (!userId) return null

  const canSend = Boolean(Number(peerId)) && messageText.trim().length > 0 && !sendMessageMutation.isPending
  const messages = conversationQuery.data ?? []

  // Find the last message I sent, to show read receipt below it
  const lastSentIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].sender.id === userId) return i
    }
    return -1
  })()

  const isTyping = Boolean(Number(peerId)) && messageText.length > 0

  return (
    <div className="grid gap-4 pb-20 lg:grid-cols-[320px_minmax(0,1fr)] xl:pb-0">
      {/* Inbox sidebar */}
      <section className="panel">
        <div className="eyebrow">Messages</div>
        <div className="section-title mt-1">Inbox</div>

        <div className="mt-4 space-y-2">
          {threads.map((message) => {
            const otherUser = message.sender.id === userId ? message.recipient : message.sender
            const isActive = String(otherUser.id) === peerId
            const name = displayUserName(otherUser)
            const grad = avatarGradient(otherUser.id)
            const initials = avatarInitials(name)
            const hasUnread = !message.read && message.recipient.id === userId

            return (
              <button
                key={message.id}
                type="button"
                onClick={() => setPeerId(String(otherUser.id))}
                className={cn(
                  'flex w-full items-center gap-3 rounded-[20px] border p-3 text-left transition',
                  isActive
                    ? 'border-violet-300 bg-violet-50 dark:border-violet-700 dark:bg-violet-950/50'
                    : 'border-slate-100 bg-white hover:border-violet-200 hover:bg-violet-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-violet-700 dark:hover:bg-violet-950/30',
                )}
              >
                <div className="relative shrink-0">
                  <div className={cn('avatar size-10 bg-gradient-to-br text-xs', grad)}>
                    {initials}
                  </div>
                  {hasUnread && (
                    <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-white bg-violet-500 dark:border-slate-900" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className={cn(
                      'truncate text-sm',
                      hasUnread ? 'font-bold text-slate-900 dark:text-slate-100' : 'font-semibold text-slate-900 dark:text-slate-100',
                    )}>
                      {name}
                    </div>
                    <div className="text-[11px] text-slate-400 shrink-0">{formatRelativeTime(message.createdAt)}</div>
                  </div>
                  <p className={cn(
                    'mt-0.5 truncate text-xs',
                    hasUnread ? 'font-semibold text-slate-700 dark:text-slate-300' : 'text-slate-500 dark:text-slate-400',
                  )}>
                    {message.sender.id === userId ? 'You: ' : ''}{message.text}
                  </p>
                </div>
              </button>
            )
          })}
          {threads.length === 0 && (
            <div className="py-8 text-center">
              <div className="text-3xl mb-2">💬</div>
              <p className="text-sm text-slate-500 dark:text-slate-400">No conversations yet.</p>
            </div>
          )}
        </div>

        {/* Start new conversation */}
        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-700/50">
          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              New conversation — User ID
            </span>
            <input
              className="input text-sm"
              placeholder="Enter a user ID…"
              value={peerId}
              onChange={(e) => setPeerId(e.target.value)}
            />
          </label>
        </div>
      </section>

      {/* Conversation panel */}
      <section className="panel flex min-h-[65vh] flex-col">
        {/* Conversation header */}
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-700/50">
          {activePeer ? (
            <>
              <div className={cn('avatar size-10 bg-gradient-to-br text-xs shrink-0', avatarGradient(activePeer.id))}>
                {avatarInitials(displayUserName(activePeer))}
              </div>
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">{displayUserName(activePeer)}</div>
                <div className="text-xs text-slate-400">
                  {isTyping ? (
                    <span className="flex items-center gap-1.5 text-violet-500 dark:text-violet-400">
                      <span className="typing-dot" />
                      <span className="typing-dot" style={{ animationDelay: '0.15s' }} />
                      <span className="typing-dot" style={{ animationDelay: '0.3s' }} />
                      <span>Composing…</span>
                    </span>
                  ) : 'Active now'}
                </div>
              </div>
            </>
          ) : (
            <div>
              <div className="section-title">Select a conversation</div>
              <p className="text-sm text-slate-400 mt-0.5">Pick from your inbox or enter a user ID.</p>
            </div>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-auto py-4">
          {messages.map((message, index) => {
            const mine = message.sender.id === userId
            const isLastSent = index === lastSentIndex

            return (
              <div key={message.id}>
                <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                  {!mine && (
                    <div className={cn('avatar size-7 bg-gradient-to-br text-[10px] mr-2 mt-1 shrink-0', avatarGradient(message.sender.id))}>
                      {avatarInitials(displayUserName(message.sender))}
                    </div>
                  )}
                  <div
                    className={cn(
                      'max-w-[75%] rounded-[20px] px-4 py-3',
                      mine
                        ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white'
                        : 'bg-white border border-slate-100 text-slate-800 shadow-sm dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100',
                    )}
                  >
                    <div className="text-sm leading-6">{message.text}</div>
                    <div className={cn('mt-1 text-[11px]', mine ? 'text-white/60 text-right' : 'text-slate-400')}>
                      {formatRelativeTime(message.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Read receipt below my last sent message */}
                {mine && isLastSent && (
                  <div className="flex justify-end mt-1 pr-1">
                    <span className={cn(
                      'flex items-center gap-1 text-[11px]',
                      message.read ? 'text-violet-500 dark:text-violet-400' : 'text-slate-400',
                    )}>
                      <CheckCheck className="size-3" />
                      {message.read ? 'Seen' : 'Delivered'}
                    </span>
                  </div>
                )}
              </div>
            )
          })}

          {conversationQuery.data?.length === 0 && peerId && (
            <div className="py-12 text-center">
              <div className="text-3xl mb-2">👋</div>
              <p className="text-sm text-slate-500 dark:text-slate-400">No messages yet — say hello!</p>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Message input */}
        <div className="border-t border-slate-100 pt-4 dark:border-slate-700/50">
          <div className="flex gap-3">
            <textarea
              className="input min-h-[80px] flex-1 text-sm"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={peerId ? 'Write a message… (Enter to send, Shift+Enter for new line)' : 'Select a conversation first'}
              disabled={!Number(peerId)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  if (canSend) sendMessageMutation.mutate()
                }
              }}
            />
            <button
              type="button"
              className="btn-primary self-end"
              onClick={() => sendMessageMutation.mutate()}
              disabled={!canSend}
            >
              <Send className="size-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
