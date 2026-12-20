import { useEffect, useState } from 'react'

export type View = 'group' | 'balances'

function readRoute() {
  const params = new URLSearchParams(window.location.search)
  const view: View = params.get('view') === 'balances' ? 'balances' : 'group'
  return { groupId: params.get('group'), view }
}

export const groupLink = (id: string) =>
  `${window.location.origin}${window.location.pathname}?group=${id}`

/** The open screen lives in the URL, so refreshing or sharing it opens the same one. */
export function useRoute() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const onPopState = () => setRoute(readRoute())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const openHome = () => {
    window.history.pushState(null, '', window.location.pathname)
    setRoute(readRoute())
  }
  const openGroup = (id: string, view: View = 'group') => {
    window.history.pushState(
      null,
      '',
      groupLink(id) + (view === 'balances' ? '&view=balances' : ''),
    )
    setRoute(readRoute())
    window.scrollTo(0, 0)
  }

  return { ...route, openHome, openGroup }
}
