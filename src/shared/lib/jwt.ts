interface TokenPayload {
  sub?: string
  email?: string
  exp?: number
}

const decodeSegment = (segment: string) => {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  return window.atob(padded)
}

export const parseJwt = (token: string): TokenPayload | null => {
  try {
    const [, payload] = token.split('.')

    if (!payload) {
      return null
    }

    return JSON.parse(decodeSegment(payload)) as TokenPayload
  } catch {
    return null
  }
}

export const parseSessionFromToken = (token: string) => {
  const payload = parseJwt(token)
  const userId = payload?.sub ? Number(payload.sub) : null

  return {
    token,
    userId: Number.isFinite(userId) ? userId : null,
    email: payload?.email ?? null,
  }
}