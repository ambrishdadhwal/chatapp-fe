import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import { apiBaseUrl } from '../api/client'
import type { ReactionCountMap, User } from '../api/types'

dayjs.extend(relativeTime)

export const displayUserName = (user?: Partial<User> | null) => {
  if (!user) {
    return 'Unknown user'
  }

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim()
  return user.displayName || fullName || user.email || `User #${user.id ?? '?'}`
}

export const formatRelativeTime = (value?: string | null) => {
  if (!value) {
    return 'just now'
  }

  return dayjs(value).fromNow()
}

export const resolveMediaUrl = (value?: string | null) => {
  if (!value) {
    return ''
  }

  const normalizedValue = value.replace(/\\/g, '/')

  if (/^https?:\/\//i.test(normalizedValue)) {
    return normalizedValue
  }

  if (/^[a-zA-Z]:\//.test(normalizedValue)) {
    const uploadsIndex = normalizedValue.toLowerCase().indexOf('/uploads/')
    if (uploadsIndex >= 0) {
      return `${apiBaseUrl.replace(/\/$/, '')}/${normalizedValue.slice(uploadsIndex + 1)}`
    }
  }

  return `${apiBaseUrl.replace(/\/$/, '')}/${normalizedValue.replace(/^\//, '')}`
}

export const summarizeReactionCounts = (counts?: ReactionCountMap) => {
  return Object.entries(counts ?? {})
    .filter((entry) => Number(entry[1]) > 0)
    .map(([type, count]) => `${type.toLowerCase()} ${count}`)
    .join(' · ')
}