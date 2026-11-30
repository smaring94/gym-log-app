import { useEffect, useState } from 'react'

/** Keeps the screen on. Returns false when the browser does not allow it. */
export function useWakeLock(): boolean {
  const [ok, setOk] = useState('wakeLock' in navigator)
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let done = false
    const request = async () => {
      if (done || document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (done) return void next.release()
        lock = next
        setOk(true)
      } catch {
        setOk(false)
      }
    }
    // The phone drops the lock when you switch apps, so ask again on return.
    document.addEventListener('visibilitychange', request)
    void request()
    return () => {
      done = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])
  return ok
}
