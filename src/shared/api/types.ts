export const REACTION_TYPES = ['LIKE', 'DISLIKE', 'LOVE', 'HAHA', 'WOW', 'SAD', 'ANGRY'] as const
export const NOTIFICATION_TYPES = ['LIKE', 'COMMENT', 'FRIEND_REQUEST', 'MESSAGE', 'SYSTEM'] as const

export type ReactionType = (typeof REACTION_TYPES)[number]
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]
export type ReactionCountMap = Partial<Record<ReactionType, number>>

export interface User {
  id: number
  email: string
  passwordHash?: string
  displayName?: string | null
  firstName?: string | null
  lastName?: string | null
  address?: string | null
  age?: number | null
  phoneNumber?: string | null
  avatarUrl?: string | null
  bio?: string | null
  lastLoginAt?: string | null
  createdAt?: string | null
}

export interface Post {
  id: number
  author: User
  content: string
  images: string[]
  createdAt: string
}

export interface Comment {
  id: number
  post: Post
  author: User
  text: string
  createdAt: string
}

export interface Reaction {
  id: number
  user: User
  post?: Post | null
  comment?: Comment | null
  type: ReactionType
  createdAt: string
}

export interface Friendship {
  id: number
  requester: User
  addressee: User
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  createdAt: string
}

export interface FriendshipStatus {
  id: number | null
  requesterId: number | null
  addresseeId: number | null
  status: 'NONE' | 'PENDING' | 'ACCEPTED' | 'REJECTED'
}

export interface Message {
  id: number
  sender: User
  recipient: User
  text: string
  createdAt: string
  read: boolean
}

export interface Notification {
  id: number
  user: User
  type: NotificationType
  text: string
  referenceId?: number | null
  read: boolean
  createdAt: string
}

export interface AuthResponse {
  token: string
}

export interface RegisterRequest {
  email: string
  password: string
  displayName: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface ProfileUpdateInput {
  displayName?: string
  firstName?: string
  lastName?: string
  address?: string
  age?: number | null
  phoneNumber?: string
  avatarUrl?: string
  bio?: string
}