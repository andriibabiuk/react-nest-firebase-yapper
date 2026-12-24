import { ImageOffIcon } from 'lucide-react'
import { useState } from 'react'
import { useStorageUrl } from '@/features/storage/storage-url-query'
import { cn } from '@/lib/utils'

type PostImageProps = {
  path: string
  alt: string
  className?: string
}

export function PostImage({ path, alt, className }: PostImageProps) {
  const url = useStorageUrl(path)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const src = url.data
  const failed = url.isError || (src !== undefined && failedSrc === src)
  const loaded = src !== undefined && loadedSrc === src

  const handleLoad = () => {
    setLoadedSrc(src ?? null)
  }

  const handleError = () => {
    setFailedSrc(src ?? null)
  }

  return (
    <div
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-lg bg-muted',
        !failed && !loaded && 'animate-pulse',
        className,
      )}
    >
      {failed ? (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <ImageOffIcon aria-hidden className="size-8" />
          <span className="sr-only">Image unavailable</span>
        </div>
      ) : (
        src && (
          <img
            key={src}
            src={src}
            alt={alt}
            onLoad={handleLoad}
            onError={handleError}
            className={cn('size-full object-contain transition-opacity', loaded ? 'opacity-100' : 'opacity-0')}
          />
        )
      )}
    </div>
  )
}
