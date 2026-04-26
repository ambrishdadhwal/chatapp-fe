import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Post } from '../shared/api/types'

interface BookmarkState {
  bookmarks: Post[]
  add: (post: Post) => void
  remove: (postId: number) => void
  has: (postId: number) => boolean
}

export const useBookmarkStore = create<BookmarkState>()(
  persist(
    (set, get) => ({
      bookmarks: [],
      add: (post) =>
        set((s) => ({
          bookmarks: [post, ...s.bookmarks.filter((b) => b.id !== post.id)],
        })),
      remove: (postId) =>
        set((s) => ({ bookmarks: s.bookmarks.filter((b) => b.id !== postId) })),
      has: (postId) => get().bookmarks.some((b) => b.id === postId),
    }),
    { name: 'sabha-bookmarks' },
  ),
)
