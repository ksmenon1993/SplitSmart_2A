import { useEffect, useState } from 'react'
import { errorMessage } from './supabase'

/** Loads data whenever `key` changes. `reload` keeps the old data on screen meanwhile. */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>()

  useEffect(() => {
    let stale = false
    load().then(
      (data) => !stale && setResult({ key, data }),
      (error) => !stale && setResult({ key, error: errorMessage(error) }),
    )
    return () => {
      stale = true
    }
    // `load` is a new function on every render; `key` says when it really changes.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [key, version])

  const current = result?.key === key ? result : undefined
  return {
    data: current?.data,
    error: current?.error,
    reload: () => setVersion((v) => v + 1),
  }
}
