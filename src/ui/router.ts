// Tiny "#/page/id" router, so no extra library or server setup is needed.
import { useEffect, useState } from 'react'

const read = () => window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)

export function useRoute(): string[] {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onChange = () => {
      setRoute(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export function go(path: string, { replace = false } = {}) {
  if (replace) window.location.replace(`#/${path}`)
  else window.location.hash = `/${path}`
}
