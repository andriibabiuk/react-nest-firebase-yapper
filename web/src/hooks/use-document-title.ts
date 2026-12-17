import { useEffect } from 'react'

const APP_TITLE = 'Yapper'

export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    if (title === null) return
    const previous = document.title
    document.title = `${title} - ${APP_TITLE}`
    return () => {
      document.title = previous
    }
  }, [title])
}
