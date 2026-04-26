import axios from 'axios'
import type {
  AuthResponse,
  Comment,
  Friendship,
  FriendshipStatus,
  LoginRequest,
  Message,
  Notification,
  NotificationType,
  Post,
  ProfileUpdateInput,
  Reaction,
  ReactionCountMap,
  ReactionType,
  RegisterRequest,
  User,
} from './types'
import { useAuthStore } from '../../store/auth-store'

export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    Accept: 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

const textRequestConfig = {
  headers: {
    'Content-Type': 'text/plain; charset=utf-8',
  },
}

const toFormData = (content: string, images?: File[]) => {
  const formData = new FormData()
  formData.append('content', content)

  images?.forEach((image) => {
    formData.append('images', image)
  })

  return formData
}

export const socialApi = {
  register: async (payload: RegisterRequest) => {
    const response = await api.post<AuthResponse>('/v1/auth/register', payload)
    return response.data
  },

  login: async (payload: LoginRequest) => {
    const response = await api.post<AuthResponse>('/v1/auth/login', payload)
    return response.data
  },

  updateProfile: async (id: number, payload: ProfileUpdateInput) => {
    const response = await api.put<User>(`/v1/users/${id}`, payload)
    return response.data
  },

  searchUsers: async (query: string) => {
    const response = await api.get<User[]>('/v1/users/search', {
      params: { q: query },
    })
    return response.data
  },

  getFeed: async (userId: number, page = 0, size = 20) => {
    const response = await api.get<Post[]>('/v1/feed', {
      params: { userId, page, size },
    })
    return response.data
  },

  getHomeFeed: async (userId: number, page = 0, size = 20) => {
    const [friendsFeed, ownPosts] = await Promise.all([
      socialApi.getFeed(userId, page, size),
      socialApi.getPostsByUser(userId, page, size),
    ])

    const mergedPosts = [...friendsFeed, ...ownPosts]
    const uniquePosts = Array.from(new Map(mergedPosts.map((post) => [post.id, post])).values())

    return uniquePosts
      .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
      .slice(0, size)
  },

  createPost: async (authorId: number, content: string, images?: File[]) => {
    const response = await api.post<Post>('/v1/posts', toFormData(content, images), {
      params: { authorId },
    })
    return response.data
  },

  updatePost: async (postId: number, authorId: number, content: string, images?: File[]) => {
    const response = await api.put<Post>(`/v1/posts/${postId}`, toFormData(content, images), {
      params: { authorId },
    })
    return response.data
  },

  deletePost: async (postId: number, authorId: number) => {
    await api.delete(`/v1/posts/${postId}`, {
      params: { authorId },
    })
  },

  getPostsByUser: async (userId: number, page = 0, size = 20) => {
    const response = await api.get<Post[]>(`/v1/posts/by-user/${userId}`, {
      params: { page, size },
    })
    return response.data
  },

  addComment: async (postId: number, authorId: number, text: string) => {
    const response = await api.post<Comment>('/v1/comments', text, {
      ...textRequestConfig,
      params: { postId, authorId },
    })
    return response.data
  },

  getCommentsByPost: async (postId: number) => {
    const response = await api.get<Comment[]>(`/v1/comments/by-post/${postId}`)
    return response.data
  },

  reactToPost: async (userId: number, postId: number, type: ReactionType) => {
    const response = await api.post<Reaction>('/v1/reactions/post', null, {
      params: { userId, postId, type },
    })
    return response.data
  },

  removePostReaction: async (userId: number, postId: number) => {
    await api.delete('/v1/reactions/post', {
      params: { userId, postId },
    })
  },

  reactToComment: async (userId: number, commentId: number, type: ReactionType) => {
    const response = await api.post<Reaction>('/v1/reactions/comment', null, {
      params: { userId, commentId, type },
    })
    return response.data
  },

  removeCommentReaction: async (userId: number, commentId: number) => {
    await api.delete('/v1/reactions/comment', {
      params: { userId, commentId },
    })
  },

  getPostReactionCounts: async (postId: number) => {
    const response = await api.get<ReactionCountMap>(`/v1/reactions/post/${postId}`)
    return response.data
  },

  getCommentReactionCounts: async (commentId: number) => {
    const response = await api.get<ReactionCountMap>(`/v1/reactions/comment/${commentId}`)
    return response.data
  },

  listReactionsForPost: async (postId: number) => {
    const response = await api.get<Reaction[]>(`/v1/reactions/post/${postId}/list`)
    return response.data
  },

  listReactionsForComment: async (commentId: number) => {
    const response = await api.get<Reaction[]>(`/v1/reactions/comment/${commentId}/list`)
    return response.data
  },

  sendFriendRequest: async (fromId: number, toId: number) => {
    const response = await api.post<Friendship>('/v1/friends/request', null, {
      params: { fromId, toId },
    })
    return response.data
  },

  respondToFriendRequest: async (requestId: number, accept: boolean) => {
    const response = await api.post<Friendship>('/v1/friends/respond', null, {
      params: { requestId, accept },
    })
    return response.data
  },

  listFriends: async (userId: number) => {
    const response = await api.get<User[]>(`/v1/friends/list/${userId}`)
    return response.data
  },

  getMutualCount: async (a: number, b: number) => {
    const response = await api.get<number>('/v1/friends/mutual', {
      params: { a, b },
    })
    return response.data
  },

  unfriend: async (a: number, b: number) => {
    await api.delete('/v1/friends/unfriend', { params: { a, b } })
  },

  getFriendshipStatus: async (a: number, b: number) => {
    const response = await api.get<FriendshipStatus>('/v1/friends/status', {
      params: { a, b },
    })
    return response.data
  },

  sendMessage: async (fromId: number, toId: number, text: string) => {
    const response = await api.post<Message>('/v1/messages/send', text, {
      ...textRequestConfig,
      params: { fromId, toId },
    })
    return response.data
  },

  getConversation: async (a: number, b: number) => {
    const response = await api.get<Message[]>('/v1/messages/conv', {
      params: { a, b },
    })
    return response.data
  },

  getInbox: async (userId: number) => {
    const response = await api.get<Message[]>(`/v1/messages/inbox/${userId}`)
    return response.data
  },

  getNotifications: async (userId: number) => {
    const response = await api.get<Notification[]>(`/v1/notifications/user/${userId}`)
    return response.data
  },

  getUnreadCount: async (userId: number) => {
    const response = await api.get<number>(`/v1/notifications/user/${userId}/unread-count`)
    return response.data
  },

  markAllNotificationsRead: async (userId: number) => {
    await api.post(`/v1/notifications/user/${userId}/mark-read`)
  },

  createNotification: async (userId: number, type: NotificationType, text: string) => {
    const response = await api.post<Notification>(`/v1/notifications/user/${userId}/create`, null, {
      params: { type, text },
    })
    return response.data
  },
}