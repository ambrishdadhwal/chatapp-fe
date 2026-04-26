import { ChevronDown, Compass, Mail, Plus, ShieldCheck } from 'lucide-react'

type Space = {
  id: string
  name: string
  badge?: string
  avatar: string
}

type DiscoverSpace = {
  id: string
  name: string
  description: string
  cover: string
}

const yourSpaces: Space[] = [
  { id: 'yoga', name: 'Yoga My Life India', avatar: 'YM' },
  { id: 'product', name: 'Quora Product Updates', avatar: 'QP' },
  { id: 'creator', name: 'Quora Creator Hub', avatar: 'QC' },
  { id: 'divine', name: 'Formless Divine', badge: 'ADMIN', avatar: 'FD' },
]

const discoverSpaces: DiscoverSpace[] = [
  {
    id: 'stocks',
    name: 'Stock Investing/Trading',
    description: 'Information on stocks, mutual funds, crypto, currency, gold and more.',
    cover: 'from-sky-500 to-indigo-700',
  },
  {
    id: 'gitbit',
    name: 'GitBit',
    description: 'Small bits, big tech insights and practical coding notes.',
    cover: 'from-rose-500 to-orange-500',
  },
  {
    id: 'thinker',
    name: 'Activated Thinker',
    description: 'Space for deep thinking, practical ideas and actionable insights.',
    cover: 'from-lime-500 to-emerald-700',
  },
  {
    id: 'narrative',
    name: 'The Narrative Arc',
    description: 'Every story has a journey and every writer has a voice.',
    cover: 'from-slate-500 to-slate-800',
  },
]

export function SpacesPage() {
  return (
    <div className="space-y-6 pb-20 xl:pb-0">
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <article className="panel">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-['Space_Grotesk'] text-2xl font-bold text-slate-900 dark:text-slate-100">Your Spaces</h2>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Recently Visited
              <ChevronDown className="size-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full border border-sky-500/70 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-100 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Create a Space
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full border border-sky-500/70 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-100 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800"
            >
              <Compass className="size-4" />
              Discover Spaces
            </button>
          </div>

          <ul className="mt-5 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:divide-slate-800/90 dark:border-slate-800/80 dark:bg-slate-900/80">
            {yourSpaces.map((space) => (
              <li key={space.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 text-xs font-bold text-white">
                    {space.avatar}
                  </span>
                  <span className="text-lg font-semibold leading-none text-slate-900 dark:text-slate-100">{space.name}</span>
                  {space.badge ? (
                    <span className="ml-2 rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">
                      {space.badge}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </article>

        <article className="panel">
          <h3 className="font-['Space_Grotesk'] text-2xl font-bold text-slate-900 dark:text-slate-100">Pending Invites</h3>
          <div className="mt-4 flex min-h-48 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
            <Mail className="size-8" />
            <p className="mt-3 text-base">No invites</p>
          </div>
        </article>
      </section>

      <section className="space-y-4">
        <h3 className="font-['Space_Grotesk'] text-4xl font-bold tracking-tight text-slate-900 dark:text-white">Discover Spaces</h3>
        <p className="text-xl font-semibold text-slate-700 dark:text-slate-200">Spaces you might like</p>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {discoverSpaces.map((space, index) => (
            <article
              key={space.id}
              className="animate-fade-in-up overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-[0_16px_42px_rgba(15,23,42,0.12)] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:shadow-[0_16px_42px_rgba(15,23,42,0.35)]"
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <div className={`h-20 bg-gradient-to-r ${space.cover}`} />
              <div className="p-4">
                <div className="inline-flex size-10 -translate-y-8 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-violet-600 to-indigo-600 text-[11px] font-bold text-white dark:border-slate-900">
                  {space.name
                    .split(' ')
                    .slice(0, 2)
                    .map((chunk) => chunk[0])
                    .join('')}
                </div>
                <h4 className="-mt-5 font-['Space_Grotesk'] text-2xl font-bold text-slate-900 dark:text-white">{space.name}</h4>
                <p className="mt-2 text-base leading-7 text-slate-600 dark:text-slate-300">{space.description}</p>
                <button
                  type="button"
                  className="mt-4 inline-flex items-center gap-2 rounded-full border border-violet-300 bg-violet-50 px-3 py-1.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-400/50 dark:bg-violet-500/20 dark:text-violet-200 dark:hover:bg-violet-500/35"
                >
                  <ShieldCheck className="size-4" />
                  Join Space
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
