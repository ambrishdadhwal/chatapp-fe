import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '../shared/api/types'
import { parseSessionFromToken } from '../shared/lib/jwt'

interface AuthState {
  token: string | null
  userId: number | null
  email: string | null
  profile: Partial<User>
  setSession: (token: string) => void
  mergeProfile: (profile: Partial<User>) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      userId: null,
      email: null,
      profile: {},
      setSession: (token) => {
        const session = parseSessionFromToken(token)
        set((state) => ({
          token: session.token,
          userId: session.userId,
          email: session.email,
          profile: {
            ...state.profile,
            email: session.email ?? state.profile.email,
            id: session.userId ?? state.profile.id,
          },
        }))
      },
      mergeProfile: (profile) => {
        set((state) => ({
          profile: {
            ...state.profile,
            ...profile,
          },
        }))
      },
      logout: () => {
        set({
          token: null,
          userId: null,
          email: null,
          profile: {},
        })
      },
    }),
    {
      name: 'sabha-auth-session',
      partialize: (state) => ({
        token: state.token,
        userId: state.userId,
        email: state.email,
        profile: state.profile,
      }),
    },
  ),
)