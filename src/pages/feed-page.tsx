import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { PostCard } from '../components/post-card'
import { PostComposer } from '../components/post-composer'
import { socialApi } from '../shared/api/client'
import { useAuthStore } from '../store/auth-store'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function FeedSkeleton() {
  return (
    <div className="space-y-4 animate-fade-in-up">
      {[0, 1, 2].map((i) => (
        <div key={i} className="panel space-y-4">
          <div className="flex items-center gap-3">
            <div className="skeleton size-12 rounded-full" />
            <div className="space-y-2 flex-1">
              <div className="skeleton h-4 w-32 rounded-xl" />
              <div className="skeleton h-3 w-20 rounded-xl" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="skeleton h-4 w-full rounded-xl" />
            <div className="skeleton h-4 w-4/5 rounded-xl" />
            <div className="skeleton h-4 w-2/3 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function FeedPage() {
  const userId = useAuthStore((state) => state.userId)
  const [page, setPage] = useState(0)

  const feedQuery = useQuery({
    queryKey: ['feed', userId, page],
    queryFn: () => socialApi.getHomeFeed(userId!, page, 20),
    enabled: Boolean(userId),
  })

  if (!userId) return null

  return (
    <div className="space-y-3 pb-20 xl:pb-0">
      <PostComposer authorId={userId} compact floating />

      {feedQuery.isLoading ? (
        <FeedSkeleton />
      ) : (
        <section className="space-y-2.5">
          {(feedQuery.data ?? []).map((post) => (
            <PostCard key={post.id} post={post} currentUserId={userId} />
          ))}
        </section>
      )}

      {!feedQuery.isLoading && feedQuery.data?.length === 0 ? (
        <div className="panel py-12 text-center">
          <div className="mb-3 text-4xl">👋</div>
          <div className="section-title">Your feed is empty</div>
          <p className="mt-2 text-sm text-slate-500">Add friends and create posts to see activity here.</p>
        </div>
      ) : null}

      {!feedQuery.isLoading && (feedQuery.data?.length ?? 0) > 0 && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="btn-secondary gap-1.5"
            onClick={() => setPage((v) => Math.max(v - 1, 0))}
            disabled={page === 0}
          >
            <ChevronLeft className="size-4" />
            Newer
          </button>
          <span className="pill">Page {page + 1}</span>
          <button
            type="button"
            className="btn-secondary gap-1.5"
            onClick={() => setPage((v) => v + 1)}
          >
            Older
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
