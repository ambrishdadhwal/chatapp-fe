import type { ReactNode } from 'react'

export function renderHashtags(text: string): ReactNode {
  const parts = text.split(/(#\w+)/g)
  return (
    <>
      {parts.map((part, i) =>
        /^#\w+$/.test(part) ? (
          <span
            key={i}
            className="cursor-pointer font-semibold text-violet-600 transition-colors hover:text-violet-800 dark:text-violet-400 dark:hover:text-violet-300"
          >
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}
