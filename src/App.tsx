import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import GroupPage from './components/GroupPage'
import Home from './components/Home'
import ProfileForm from './components/ProfileForm'
import SignIn from './components/SignIn'
import { LoadError, Loading } from './components/Status'
import { supabase } from './lib/supabase'
import { useRoute } from './lib/useRoute'
import { useLoad } from './lib/useLoad'
import './App.css'

function App() {
  // undefined while the saved session is being read
  const [session, setSession] = useState<Session | null>()
  const route = useRoute()

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <div className="app">
      <header className="app-header">
        <button type="button" className="brand" onClick={route.openHome}>
          <img src="/favicon.svg" width="32" height="32" alt="" />
          <span>SplitSmart</span>
        </button>
        {session && (
          <button
            type="button"
            className="text-button"
            onClick={() => supabase.auth.signOut({ scope: 'local' })}
          >
            Sign out
          </button>
        )}
      </header>
      <main className="app-main">
        {session === undefined ? (
          <Loading />
        ) : session === null ? (
          <SignIn invited={route.groupId !== null} />
        ) : (
          <SignedIn key={session.user.id} userId={session.user.id} route={route} />
        )}
      </main>
    </div>
  )
}

type SignedInProps = { userId: string; route: ReturnType<typeof useRoute> }

function SignedIn({ userId, route }: SignedInProps) {
  const { groupId, view, openHome, openGroup } = route
  const profile = useLoad(userId, async () => {
    const { data } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', userId)
      .maybeSingle()
      .throwOnError()
    return data
  })

  if (profile.error) return <LoadError message={profile.error} onRetry={profile.reload} />
  if (profile.data === undefined) return <Loading />
  if (profile.data === null) return <ProfileForm userId={userId} onSaved={profile.reload} />

  const myName = profile.data.full_name
  return groupId ? (
    <GroupPage
      key={groupId}
      groupId={groupId}
      userId={userId}
      myName={myName}
      view={view}
      onView={(next) => openGroup(groupId, next)}
      onHome={openHome}
    />
  ) : (
    <Home userId={userId} myName={myName} openGroup={openGroup} />
  )
}

export default App
