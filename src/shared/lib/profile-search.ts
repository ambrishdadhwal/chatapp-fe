export interface ProfileSearchParams {
  userId?: string
  displayName?: string
  firstName?: string
  lastName?: string
  email?: string
  avatarUrl?: string
  bio?: string
  address?: string
}

export const buildProfileSearch = (
  overrides: Partial<ProfileSearchParams> = {},
): ProfileSearchParams => ({
  userId: undefined,
  displayName: undefined,
  firstName: undefined,
  lastName: undefined,
  email: undefined,
  avatarUrl: undefined,
  bio: undefined,
  address: undefined,
  ...overrides,
})
