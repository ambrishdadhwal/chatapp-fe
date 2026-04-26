import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, LoaderCircle, MoreHorizontal, Send, Video, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { socialApi } from '../shared/api/client'
import { useAuthStore } from '../store/auth-store'
import { avatarGradient, avatarInitials } from '../shared/lib/avatar'
import { displayUserName } from '../shared/lib/format'
import { cn } from '../shared/lib/cn'

const MAX_CHARS = 500

interface PostComposerProps {
  authorId: number
  targetUserId?: number
  mode?: 'create' | 'update'
  postId?: number
  initialContent?: string
  buttonLabel?: string
  onComplete?: () => void
  compact?: boolean
  floating?: boolean
}

export function PostComposer({
  authorId,
  targetUserId,
  mode = 'create',
  postId,
  initialContent = '',
  buttonLabel,
  onComplete,
  compact = false,
  floating = false,
}: PostComposerProps) {
  const queryClient = useQueryClient()
  const profile = useAuthStore((state) => state.profile)
  const [content, setContent] = useState(initialContent)
  const [images, setImages] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [isFloatingOpen, setIsFloatingOpen] = useState(false)
  const [selectedCredentialId, setSelectedCredentialId] = useState('default')

  useEffect(() => {
    const urls = images.map((f) => URL.createObjectURL(f))
    setPreviews(urls)
    return () => { urls.forEach((u) => URL.revokeObjectURL(u)) }
  }, [images])

  useEffect(() => {
    if (!floating || !isFloatingOpen) {
      return
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFloatingOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [floating, isFloatingOpen])

  const mutation = useMutation({
    mutationFn: async () => {
      if (mode === 'update' && postId) {
        return socialApi.updatePost(postId, authorId, content, images)
      }
      return socialApi.createPost(authorId, content, images)
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['feed'] }),
        queryClient.invalidateQueries({ queryKey: ['posts-by-user', targetUserId ?? authorId] }),
      ])
      if (mode === 'create') {
        setContent('')
        setImages([])
        setIsFloatingOpen(false)
      }
      onComplete?.()
    },
  })

  const removeImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx))
  }

  const addImages = (files: FileList | null) => {
    if (!files?.length) {
      return
    }

    const nextImages = Array.from(files)
    setImages((prev) => {
      const seen = new Set(prev.map((file) => `${file.name}:${file.size}:${file.lastModified}`))
      const appended = nextImages.filter((file) => {
        const key = `${file.name}:${file.size}:${file.lastModified}`
        if (seen.has(key)) {
          return false
        }
        seen.add(key)
        return true
      })

      return [...prev, ...appended]
    })
  }

  const overLimit = content.length > MAX_CHARS

  const name = displayUserName(profile) || `Member #${authorId}`
  const initials = avatarInitials(name)
  const grad = avatarGradient(authorId)
  const showFloatingTrigger = compact && floating && mode === 'create'
  const useFloatingComposerActions = showFloatingTrigger && isFloatingOpen

  const postingCredentials = useMemo(() => {
    const options: Array<{ id: string; label: string; isDefault?: boolean }> = []
    const bio = profile.bio?.trim()
    const address = profile.address?.trim()

    if (bio) {
      options.push({ id: 'bio', label: bio, isDefault: true })
    }

    options.push({ id: 'default', label: name, isDefault: options.length === 0 })

    if (address) {
      options.push({ id: 'address', label: `Lives in ${address}` })
    }

    return options
  }, [name, profile.address, profile.bio])

  useEffect(() => {
    if (!postingCredentials.some((option) => option.id === selectedCredentialId)) {
      setSelectedCredentialId(postingCredentials[0]?.id ?? 'default')
    }
  }, [postingCredentials, selectedCredentialId])

  const body = (
    <>
      {!compact && (
        <div className="flex items-center gap-3">
          <div className={cn('avatar size-10 bg-gradient-to-br text-xs', grad)}>{initials}</div>
          <div>
            <div className="eyebrow">{mode === 'create' ? 'New post' : 'Edit post'}</div>
            <div className="section-title mt-0.5 text-base">
              {mode === 'create' ? "What's on your mind?" : 'Update your post'}
            </div>
          </div>
        </div>
      )}

      {compact && mode === 'create' && !floating && (
        <div className="mb-2 text-sm font-semibold text-slate-500">What's on your mind?</div>
      )}

      <div className={cn('relative', compact ? 'mt-0' : 'mt-3')}>
        <textarea
          className={cn('input min-h-[100px]', overLimit && 'border-rose-400 focus:border-rose-500 focus:ring-rose-100')}
          placeholder={mode === 'create' ? 'Share something with your network…' : 'Edit your post…'}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <span className={cn('absolute bottom-3 right-3 text-xs font-semibold', overLimit ? 'text-rose-500' : 'text-slate-400')}>
          {content.length}/{MAX_CHARS}
        </span>
      </div>

      {previews.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {previews.map((url, idx) => (
            <div key={url} className="relative">
              <img src={url} alt="preview" className="size-20 rounded-2xl object-cover" />
              <button
                type="button"
                className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-rose-500 text-white shadow hover:bg-rose-600"
                onClick={() => removeImage(idx)}
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {mode === 'create' && useFloatingComposerActions && postingCredentials.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/60">
          <div className="border-b border-slate-200 px-4 py-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Your Credentials
          </div>
          <div>
            {postingCredentials.map((option) => (
              <label
                key={option.id}
                className="flex cursor-pointer items-center gap-3 border-b border-slate-200 px-4 py-3 last:border-b-0 hover:bg-white dark:border-slate-700 dark:hover:bg-slate-800/50"
              >
                <input
                  type="radio"
                  name="posting-credential"
                  className="size-4 accent-indigo-600"
                  checked={selectedCredentialId === option.id}
                  onChange={() => setSelectedCredentialId(option.id)}
                />
                <span className="min-w-0 flex-1 text-base text-slate-800 dark:text-slate-200">{option.label}</span>
                <span className="text-sm text-slate-400 dark:text-slate-500">
                  {option.isDefault ? 'Default · Edit' : 'Edit'}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {!useFloatingComposerActions && (
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="btn-secondary cursor-pointer">
          <ImagePlus className="size-4" />
          {images.length ? `Add more photos (${images.length})` : 'Add photos'}
          <input
            className="hidden"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              addImages(e.target.files)
              e.target.value = ''
            }}
          />
        </label>

        <button
          type="button"
          className="btn-primary"
          disabled={!content.trim() || overLimit || mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
          {buttonLabel ?? (mode === 'create' ? 'Publish' : 'Save changes')}
        </button>
        </div>
      )}

      {mutation.error ? (
        <p className="mt-3 text-sm font-medium text-rose-700">{mutation.error.message}</p>
      ) : null}
    </>
  )

  if (showFloatingTrigger) {
    return (
      <>
        <div className="surface overflow-hidden rounded-xl px-4 py-3.5">
          <button
            type="button"
            onClick={() => setIsFloatingOpen(true)}
            className="flex w-full items-center gap-3 rounded-lg border border-slate-200/80 bg-slate-50 px-4 py-3 text-left transition hover:border-violet-300 hover:bg-white dark:border-slate-700 dark:bg-slate-900/80 dark:hover:border-violet-600"
          >
            <div className={cn('avatar size-10 shrink-0 bg-gradient-to-br text-sm', grad)}>{initials}</div>
            <span className="text-sm font-medium leading-none text-slate-500 dark:text-slate-400 md:text-base">
              What's on your mind?
            </span>
          </button>
        </div>

        {isFloatingOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-[680px] overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.35)] dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
                <div className="flex min-w-0 items-start gap-4">
                  <div className={cn('avatar size-11 shrink-0 bg-gradient-to-br text-sm', grad)}>{initials}</div>
                  <div className="min-w-0">
                    <div className="truncate text-xl font-bold text-slate-900 dark:text-slate-100">{name}</div>
                    <div className="mt-1 text-base text-slate-500 dark:text-slate-400">What's on your mind?</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-semibold text-slate-700 dark:text-slate-300">Drafts</span>
                  <button
                    type="button"
                    onClick={() => setIsFloatingOpen(false)}
                    className="flex size-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="size-5" />
                  </button>
                </div>
              </div>

              <div className="px-6 pb-5 pt-4">
                {body}

                <div className="mt-4 flex items-center justify-between gap-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                    <label className="flex size-11 cursor-pointer items-center justify-center rounded-2xl transition hover:bg-slate-100 dark:hover:bg-slate-800">
                      <ImagePlus className="size-5" />
                      <input
                        className="hidden"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          addImages(e.target.files)
                          e.target.value = ''
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="flex size-11 items-center justify-center rounded-2xl transition hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Video className="size-5" />
                    </button>
                    <button
                      type="button"
                      className="flex size-11 items-center justify-center rounded-2xl transition hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <MoreHorizontal className="size-5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsFloatingOpen(false)}
                      className="rounded-2xl bg-slate-100 px-5 py-2.5 text-base font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-base font-semibold text-white transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={!content.trim() || overLimit || mutation.isPending}
                      onClick={() => mutation.mutate()}
                    >
                      {mutation.isPending ? <LoaderCircle className="size-5 animate-spin" /> : 'Post'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </>
    )
  }

  if (compact) return <div>{body}</div>

  return <div className="panel">{body}</div>
}
