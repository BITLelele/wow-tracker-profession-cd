
import { useEffect, useState } from 'react'

export function useNow() {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const update = () => setNow(Date.now())

    const interval = window.setInterval(update, 1000)

    document.addEventListener('visibilitychange', update)
    window.addEventListener('focus', update)

    return () => {
      window.clearInterval(interval)

      document.removeEventListener(
        'visibilitychange',
        update
      )

      window.removeEventListener('focus', update)
    }
  }, [])

  return now
}
