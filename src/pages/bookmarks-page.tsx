import { Bookmark } from 'lucide-react'
import { PostCard } from '../components/post-card'
import { useBookmarkStore } from '../store/bookmark-store'
import { useAuthStore } from '../store/auth-store'

export function BookmarksPage() {
  const userId = useAuthStore((state) => state.userId)
  const bookmarks = useBookmarkStore((state) => state.bookmarks)

  if (!userId) return null

  return (
    <div className="space-y-4 pb-20 xl:pb-0">
      {bookmarks.length ? (
        bookmarks.map((post) => (
          <PostCard key={post.id} post={post} currentUserId={userId} />
        ))
      ) : (
        <div className="panel py-16 text-center">
          <Bookmark className="mx-auto mb-3 size-10 text-violet-300 dark:text-violet-600" />
          <div className="section-title">No bookmarks yet</div>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Save posts you want to revisit by clicking the bookmark icon on any post.
          </p>
        </div>
      )}
    </div>
  )
}
