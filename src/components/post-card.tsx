import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, MessageSquareText, Pencil, Plus, Trash2, Users, X, ZoomOut } from 'lucide-react'
import { useEffect, useState } from 'react'
import { socialApi } from '../shared/api/client'
import type { Comment, Post, ReactionType } from '../shared/api/types'
import { REACTION_TYPES } from '../shared/api/types'
import {
  displayUserName,
  formatRelativeTime,
} from '../shared/lib/format'
import { avatarGradient, avatarInitials } from '../shared/lib/avatar'
import { cn } from '../shared/lib/cn'
import { renderHashtags } from '../shared/lib/hashtag'
import { AuthenticatedImage } from './authenticated-image'
import { PostComposer } from './post-composer'
import { useBookmarkStore } from '../store/bookmark-store'

const REACTION_EMOJI: Record<ReactionType, string> = {
  LIKE: '👍',
  LOVE: '❤️',
  HAHA: '😂',
  WOW: '😮',
  SAD: '😢',
  ANGRY: '😡',
  DISLIKE: '👎',
}

function reactionSummary(counts: Partial<Record<ReactionType, number>> | undefined): string {
  if (!counts) return ''
  return Object.entries(counts)
    .filter(([, n]) => (n ?? 0) > 0)
    .map(([type, n]) => `${REACTION_EMOJI[type as ReactionType]} ${n}`)
    .join('  ·  ')
}

interface PostCardProps {
  post: Post
  currentUserId: number
}

export function PostCard({ post, currentUserId }: PostCardProps) {
  const queryClient = useQueryClient()
  const bookmarkStore = useBookmarkStore()
  const [showComments, setShowComments] = useState(false)
  const [showReactionList, setShowReactionList] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [editing, setEditing] = useState(false)
  const [activeImageIndex, setActiveImageIndex] = useState<number | null>(null)
  const [zoomLevel, setZoomLevel] = useState(1)

  const isBookmarked = bookmarkStore.has(post.id)

  useEffect(() => {
    if (activeImageIndex === null) {
      return
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveImageIndex(null)
        setZoomLevel(1)
        return
      }

      if (!post.images.length) {
        return
      }

      if (event.key === 'ArrowRight') {
        setActiveImageIndex((current) => (current === null ? 0 : (current + 1) % post.images.length))
        setZoomLevel(1)
      }

      if (event.key === 'ArrowLeft') {
        setActiveImageIndex((current) => (current === null ? 0 : (current - 1 + post.images.length) % post.images.length))
        setZoomLevel(1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activeImageIndex, post.images])

  const commentsQuery = useQuery({
    queryKey: ['comments', post.id],
    queryFn: () => socialApi.getCommentsByPost(post.id),
    enabled: showComments,
  })

  const reactionCountsQuery = useQuery({
    queryKey: ['post-reaction-counts', post.id],
    queryFn: () => socialApi.getPostReactionCounts(post.id),
  })

  const reactionListQuery = useQuery({
    queryKey: ['post-reaction-list', post.id],
    queryFn: () => socialApi.listReactionsForPost(post.id),
    enabled: showReactionList,
  })

  const addCommentMutation = useMutation({
    mutationFn: () => socialApi.addComment(post.id, currentUserId, commentText.trim()),
    onSuccess: async () => {
      setCommentText('')
      await queryClient.invalidateQueries({ queryKey: ['comments', post.id] })
    },
  })

  const reactMutation = useMutation({
    mutationFn: (type: ReactionType) => socialApi.reactToPost(currentUserId, post.id, type),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['post-reaction-counts', post.id] }),
        queryClient.invalidateQueries({ queryKey: ['post-reaction-list', post.id] }),
      ])
    },
  })

  const removeReactionMutation = useMutation({
    mutationFn: () => socialApi.removePostReaction(currentUserId, post.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['post-reaction-counts', post.id] }),
        queryClient.invalidateQueries({ queryKey: ['post-reaction-list', post.id] }),
      ])
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => socialApi.deletePost(post.id, currentUserId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['feed'] }),
        queryClient.invalidateQueries({ queryKey: ['posts-by-user'] }),
      ])
    },
  })

  const authorName = displayUserName(post.author)
  const authorInitials = avatarInitials(authorName)
  const authorGrad = avatarGradient(post.author.id)
  const summary = reactionSummary(reactionCountsQuery.data)
  const activeImage = activeImageIndex === null ? null : post.images[activeImageIndex] ?? null

  const closeLightbox = () => {
    setActiveImageIndex(null)
    setZoomLevel(1)
  }

  const showPreviousImage = () => {
    if (!post.images.length) return
    setActiveImageIndex((current) => (current === null ? 0 : (current - 1 + post.images.length) % post.images.length))
    setZoomLevel(1)
  }

  const showNextImage = () => {
    if (!post.images.length) return
    setActiveImageIndex((current) => (current === null ? 0 : (current + 1) % post.images.length))
    setZoomLevel(1)
  }

  const increaseZoom = () => {
    setZoomLevel((current) => Math.min(Number((current + 0.5).toFixed(1)), 3))
  }

  const decreaseZoom = () => {
    setZoomLevel((current) => Math.max(Number((current - 0.5).toFixed(1)), 1))
  }

  return (
    <>
      <article className="panel animate-fade-in-up rounded-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {post.author.avatarUrl ? (
              <AuthenticatedImage
                src={post.author.avatarUrl}
                alt={authorName}
                className="size-11 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className={cn('avatar size-11 bg-gradient-to-br text-sm', authorGrad)}>
                {authorInitials}
              </div>
            )}
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">{authorName}</div>
              <div className="text-xs text-slate-400">{formatRelativeTime(post.createdAt)}</div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Bookmark button */}
            <button
              type="button"
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark post'}
              className={cn(
                'btn-secondary px-3 py-2',
                isBookmarked && 'border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-700 dark:bg-violet-950/40 dark:text-violet-400',
              )}
              onClick={() => isBookmarked ? bookmarkStore.remove(post.id) : bookmarkStore.add(post)}
            >
              {isBookmarked
                ? <BookmarkCheck className="size-3.5" />
                : <Bookmark className="size-3.5" />
              }
            </button>

            {post.author.id === currentUserId ? (
              <>
                <button
                  type="button"
                  className="btn-secondary px-3 py-2"
                  onClick={() => setEditing((value) => !value)}
                >
                  <Pencil className="size-3.5" />
                </button>
                <button
                  type="button"
                  className="btn-secondary px-3 py-2 text-rose-600 hover:border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/40"
                  onClick={() => deleteMutation.mutate()}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </>
            ) : null}
          </div>
        </div>

        <p className="mt-4 whitespace-pre-wrap text-[15px] leading-7 text-slate-700 dark:text-slate-300">
          {renderHashtags(post.content)}
        </p>

        {post.images.length ? (
          <div className={cn('mt-4 gap-2', post.images.length === 1 ? 'block' : 'grid md:grid-cols-2')}>
            {post.images.map((image, index) => (
              <button
                key={image}
                type="button"
                className="group relative overflow-hidden rounded-xl text-left"
                onClick={() => {
                  setActiveImageIndex(index)
                  setZoomLevel(1)
                }}
              >
                <AuthenticatedImage
                  src={image}
                  alt="Post media"
                  className="h-56 w-full rounded-xl object-cover transition duration-300 group-hover:scale-[1.02]"
                />
                <div className="pointer-events-none absolute inset-0 bg-slate-950/0 transition group-hover:bg-slate-950/10" />
                <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm dark:bg-slate-900/90 dark:text-slate-300">
                  Click to expand
                </div>
              </button>
            ))}
          </div>
        ) : null}

        {editing ? (
          <div className="mt-4">
            <PostComposer
              authorId={currentUserId}
              targetUserId={post.author.id}
              mode="update"
              postId={post.id}
              initialContent={post.content}
              buttonLabel="Save changes"
              onComplete={() => setEditing(false)}
            />
          </div>
        ) : null}

        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-700/50">
          {summary ? <div className="mb-3 text-sm text-slate-500 dark:text-slate-400">{summary}</div> : null}

          <div className="mb-3 flex flex-wrap items-center gap-1">
            {REACTION_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                title={type}
                className="reaction-btn"
                onClick={() => reactMutation.mutate(type)}
                disabled={reactMutation.isPending}
              >
                {REACTION_EMOJI[type]}
              </button>
            ))}
            <button
              type="button"
              className="btn-secondary px-3 py-1.5 text-xs"
              onClick={() => removeReactionMutation.mutate()}
              disabled={removeReactionMutation.isPending}
              title="Remove your reaction"
            >
              Remove
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={cn(
                'btn-secondary px-3 py-2 text-xs',
                showComments && 'border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-700 dark:bg-violet-950/40 dark:text-violet-400',
              )}
              onClick={() => setShowComments((value) => !value)}
            >
              <MessageSquareText className="size-3.5" />
              {showComments ? 'Hide comments' : 'Comments'}
            </button>
            <button
              type="button"
              className={cn(
                'btn-secondary px-3 py-2 text-xs',
                showReactionList && 'border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-700 dark:bg-violet-950/40 dark:text-violet-400',
              )}
              onClick={() => setShowReactionList((value) => !value)}
            >
              <Users className="size-3.5" />
              {showReactionList ? 'Hide' : 'Who reacted'}
            </button>
          </div>
        </div>

        {showReactionList ? (
          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700/50 dark:bg-slate-800/40">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Reactions</div>
            <div className="flex flex-wrap gap-2">
              {(reactionListQuery.data ?? []).map((reaction) => (
                <span key={reaction.id} className="pill text-xs">
                  {REACTION_EMOJI[reaction.type]} {displayUserName(reaction.user)}
                </span>
              ))}
              {reactionListQuery.data?.length === 0 ? (
                <span className="text-sm text-slate-500 dark:text-slate-400">No reactions yet.</span>
              ) : null}
            </div>
          </div>
        ) : null}

        {showComments ? (
          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700/50 dark:bg-slate-800/40">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Comments</div>

            <div className="flex gap-3">
              <textarea
                className="input min-h-[80px] flex-1 text-sm"
                placeholder="Write a comment…"
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    if (commentText.trim()) addCommentMutation.mutate()
                  }
                }}
              />
              <button
                type="button"
                className="btn-primary self-start px-3 py-2"
                onClick={() => addCommentMutation.mutate()}
                disabled={!commentText.trim() || addCommentMutation.isPending}
              >
                Post
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {(commentsQuery.data ?? []).map((comment) => (
                <CommentRow key={comment.id} comment={comment} currentUserId={currentUserId} />
              ))}
              {commentsQuery.data?.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No comments yet — be the first!</p>
              ) : null}
            </div>
          </div>
        ) : null}
      </article>

      {activeImage ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4 backdrop-blur-sm"
          onClick={closeLightbox}
        >
          <div
            className="relative flex h-full w-full max-w-6xl flex-col justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
              <button
                type="button"
                className="flex size-11 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={decreaseZoom}
                disabled={zoomLevel <= 1}
              >
                <ZoomOut className="size-5" />
              </button>
              <button
                type="button"
                className="flex size-11 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={increaseZoom}
                disabled={zoomLevel >= 3}
              >
                <Plus className="size-5" />
              </button>
              <button
                type="button"
                className="flex size-11 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20"
                onClick={closeLightbox}
              >
                <X className="size-5" />
              </button>
            </div>

            {post.images.length > 1 ? (
              <>
                <button
                  type="button"
                  className="absolute left-2 top-1/2 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20"
                  onClick={showPreviousImage}
                >
                  <ChevronLeft className="size-6" />
                </button>
                <button
                  type="button"
                  className="absolute right-2 top-1/2 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20"
                  onClick={showNextImage}
                >
                  <ChevronRight className="size-6" />
                </button>
              </>
            ) : null}

            <div className="flex flex-1 items-center justify-center overflow-auto rounded-[28px] border border-white/10 bg-black/20 p-4">
              <AuthenticatedImage
                src={activeImage}
                alt="Expanded post media"
                className="max-h-full max-w-full cursor-zoom-in rounded-[24px] object-contain transition duration-300 ease-out"
                style={{ transform: `scale(${zoomLevel})` }}
                onClick={() => setZoomLevel((current) => (current > 1 ? 1 : 2))}
              />
            </div>

            <div className="mt-4 flex items-center justify-between text-sm text-white/75">
              <span>Image {activeImageIndex! + 1} of {post.images.length}</span>
              <span>Zoom {Math.round(zoomLevel * 100)}%</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

function CommentRow({ comment, currentUserId }: { comment: Comment; currentUserId: number }) {
  const queryClient = useQueryClient()
  const [reactionType, setReactionType] = useState<ReactionType>('LIKE')
  const [showReactionList, setShowReactionList] = useState(false)

  const countsQuery = useQuery({
    queryKey: ['comment-reaction-counts', comment.id],
    queryFn: () => socialApi.getCommentReactionCounts(comment.id),
  })

  const listQuery = useQuery({
    queryKey: ['comment-reaction-list', comment.id],
    queryFn: () => socialApi.listReactionsForComment(comment.id),
    enabled: showReactionList,
  })

  const reactMutation = useMutation({
    mutationFn: () => socialApi.reactToComment(currentUserId, comment.id, reactionType),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['comment-reaction-counts', comment.id] }),
        queryClient.invalidateQueries({ queryKey: ['comment-reaction-list', comment.id] }),
      ])
    },
  })

  const removeMutation = useMutation({
    mutationFn: () => socialApi.removeCommentReaction(currentUserId, comment.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['comment-reaction-counts', comment.id] }),
        queryClient.invalidateQueries({ queryKey: ['comment-reaction-list', comment.id] }),
      ])
    },
  })

  const authorName = displayUserName(comment.author)
  const authorGrad = avatarGradient(comment.author.id)
  const authorInitials = avatarInitials(authorName)
  const summary = reactionSummary(countsQuery.data)

  return (
    <div className="flex gap-3 animate-slide-in-right">
      <div className={cn('avatar size-8 bg-gradient-to-br text-[10px] mt-0.5 shrink-0', authorGrad)}>
        {authorInitials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="rounded-[16px] border border-white bg-white px-4 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">{authorName}</div>
            <div className="text-xs text-slate-400 shrink-0">{formatRelativeTime(comment.createdAt)}</div>
          </div>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">{comment.text}</p>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1 pl-1">
          {summary && <span className="text-xs text-slate-500 mr-1 dark:text-slate-400">{summary}</span>}
          {REACTION_TYPES.slice(0, 4).map((type) => (
            <button
              key={type}
              type="button"
              title={type}
              className="text-base leading-none hover:scale-125 transition-transform"
              onClick={() => {
                setReactionType(type)
                reactMutation.mutate()
              }}
            >
              {REACTION_EMOJI[type]}
            </button>
          ))}
          <button
            type="button"
            className="text-xs text-slate-400 hover:text-slate-600 px-1 dark:hover:text-slate-300"
            onClick={() => removeMutation.mutate()}
          >
            Remove
          </button>
          <button
            type="button"
            className="text-xs text-slate-400 hover:text-violet-600 px-1 dark:hover:text-violet-400"
            onClick={() => setShowReactionList((v) => !v)}
          >
            {showReactionList ? 'Hide' : 'See reactions'}
          </button>
        </div>

        {showReactionList && listQuery.data?.length ? (
          <div className="mt-2 flex flex-wrap gap-1 pl-1">
            {listQuery.data.map((r) => (
              <span key={r.id} className="pill text-[11px]">
                {REACTION_EMOJI[r.type]} {displayUserName(r.user)}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
