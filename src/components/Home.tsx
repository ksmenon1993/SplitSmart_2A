import { useState } from 'react'
import { balanceClass, yourBalanceLabel } from '../lib/balance'
import { formatPaise, rupeesToPaise } from '../lib/money'
import { supabase } from '../lib/supabase'
import { useLoad } from '../lib/useLoad'
import type { View } from '../lib/useRoute'
import CreateGroup from './CreateGroup'
import EmptyState from './EmptyState'
import { LoadError, Loading } from './Status'
import YourBalance from './YourBalance'

/** Every group this person is in, with their own balance in each. */
async function loadGroups(userId: string) {
  const [groups, memberships] = await Promise.all([
    supabase
      .from('groups')
      .select('id, name')
      .order('created_at', { ascending: false })
      .throwOnError(),
    supabase.from('members').select('id').eq('user_id', userId).throwOnError(),
  ])
  const { data: balances } = await supabase
    .from('balances')
    .select('group_id, balance')
    .in(
      'member_id',
      memberships.data.map((m) => m.id),
    )
    .throwOnError()

  return groups.data.map((group) => ({
    ...group,
    paise: rupeesToPaise(balances.find((b) => b.group_id === group.id)?.balance ?? 0),
  }))
}

type Props = {
  userId: string
  myName: string
  openGroup: (id: string, view?: View) => void
}

function Home({ userId, myName, openGroup }: Props) {
  const [creating, setCreating] = useState(false)
  const groups = useLoad(userId, () => loadGroups(userId))

  if (creating) {
    return (
      <CreateGroup
        myName={myName}
        onCreated={(groupId) => openGroup(groupId)}
        onCancel={() => setCreating(false)}
      />
    )
  }
  if (groups.error) return <LoadError message={groups.error} onRetry={groups.reload} />
  if (!groups.data) return <Loading />

  const createButton = (
    <button type="button" className="button" onClick={() => setCreating(true)}>
      Create a group
    </button>
  )
  if (groups.data.length === 0) return <EmptyState>{createButton}</EmptyState>

  return (
    <section className="stack">
      <YourBalance paise={groups.data.reduce((sum, g) => sum + g.paise, 0)} />
      <h1>Your groups</h1>
      <ul className="list">
        {groups.data.map((group) => (
          <li key={group.id}>
            <button type="button" className="row" onClick={() => openGroup(group.id)}>
              {group.name}
              <span aria-hidden="true">›</span>
            </button>
            <button
              type="button"
              className="row"
              onClick={() => openGroup(group.id, 'balances')}
            >
              <span>
                <strong className={`big-money ${balanceClass(group.paise)}`}>
                  {formatPaise(Math.abs(group.paise))}
                </strong>
                <small>{yourBalanceLabel(group.paise)}</small>
              </span>
              <span className="tag">See balances ›</span>
            </button>
          </li>
        ))}
      </ul>
      {createButton}
    </section>
  )
}

export default Home
