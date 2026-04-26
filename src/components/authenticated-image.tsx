import type { ImgHTMLAttributes } from 'react'
import { useEffect, useState } from 'react'
import { apiBaseUrl } from '../shared/api/client'
import { resolveMediaUrl } from '../shared/lib/format'
import { useAuthStore } from '../store/auth-store'

interface AuthenticatedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null
}

const normalizedApiBaseUrl = apiBaseUrl.replace(/\/$/, '')

export function AuthenticatedImage({ src, alt, ...props }: AuthenticatedImageProps) {
  const token = useAuthStore((state) => state.token)
  const [resolvedSrc, setResolvedSrc] = useState('')

  useEffect(() => {
    if (!src) {
      setResolvedSrc('')
      return
    }

    const mediaUrl = resolveMediaUrl(src)
    const isBackendMedia = mediaUrl.startsWith(normalizedApiBaseUrl)

    if (!isBackendMedia) {
      setResolvedSrc(mediaUrl)
      return
    }

    if (!token) {
      setResolvedSrc('')
      return
    }

    const controller = new AbortController()
    let objectUrl: string | undefined
    setResolvedSrc('')

    fetch(mediaUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'image/*',
      },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Unable to load media: ${response.status}`)
        }

        const blob = await response.blob()
        objectUrl = URL.createObjectURL(blob)
        setResolvedSrc(objectUrl)
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') {
          setResolvedSrc('')
        }
      })

    return () => {
      controller.abort()
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [src, token])

  if (!resolvedSrc) {
    return null
  }

  return <img {...props} src={resolvedSrc} alt={alt} />
}
