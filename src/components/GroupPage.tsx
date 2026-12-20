import { useState, type FormEvent } from 'react'
import { errorMessage, supabase } from '../lib/supabase'
import { useLoad } from '../lib/useLoad'
import { groupLink, type View } from '../lib/useRoute'
import Balances from './Balances'
import ExpenseForm from './ExpenseForm'
import ExpenseList from './ExpenseList'
import JoinGroup from './JoinGroup'
import { FormError, LoadError, Loading } from './Status'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

async function loadGroup(groupId: string) {
  if (!UUID.test(groupId)) return { kind: 'missing' as const }

  // Only members can read a group directly. Everyone else gets its invite.
  const [group, members, expenses] = await Promise.all([
    supabase.from('groups').select('name').eq('id', groupId).maybeSingle().throwOnError(),
    supabase
      .from('members')
      .select('id, name, user_id')
      .eq('group_id', groupId)
      .order('name')
      .throwOnError(),
    supabase
      .from('expenses')
      .select('id, description, amount, paid_by, created_at, expense_splits(member_id, share)')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false })
      .throwOnError(),
  ])
  if (group.data) {
    return {
      kind: 'member' as const,
      name: group.data.name,
      members: members.data,
      expenses: expenses.data,
    }
  }

  const { data: invite } = await supabase
    .rpc('get_group_invite', { invite_group_id: groupId })
    .throwOnError()
  if (invite.length === 0) return { kind: 'missing' as const }
  return {
    kind: 'invite' as const,
    name: invite[0].group_name,
    // A group with no unclaimed names comes back as one row without a member.
    unclaimed: invite
      .filter((row) => row.member_id)
      .map((row) => ({ id: row.member_id, name: row.member_name })),
  }
}

type Props = {
  groupId: string
  userId: string
  myName: string
  view: View
  onView: (view: View) => void
  onHome: () => void
}

function GroupPage({ groupId, userId, myName, view, onView, onHome }: Props) {
  const { data: group, error, reload } = useLoad(groupId, () => loadGroup(groupId))
  const [addingExpense, setAddingExpense] = useState(false)

  if (error) return <LoadError message={error} onRetry={reload} />
  if (!group) return <Loading />
  if (group.kind === 'missing') {
    return (
      <div className="centered stack">
        <h1>Group not found</h1>
        <p>Check that you have the full link, or ask for a new one.</p>
        <button type="button" className="button" onClick={onHome}>
          Go to your groups
        </button>
      </div>
    )
  }
  if (group.kind === 'invite') {
    return (
      <JoinGroup
        groupId={groupId}
        groupName={group.name}
        unclaimed={group.unclaimed}
        myName={myName}
        onJoined={reload}
      />
    )
  }

  if (view === 'balances') {
    return (
      <Balances
        groupId={groupId}
        groupName={group.name}
        members={group.members}
        userId={userId}
        onBack={() => onView('group')}
      />
    )
  }

  if (addingExpense) {
    return (
      <ExpenseForm
        groupId={groupId}
        members={group.members}
        userId={userId}
        onSaved={() => {
          setAddingExpense(false)
          reload()
        }}
        onCancel={() => setAddingExpense(false)}
      />
    )
  }

  const shareLink = <ShareLink groupId={groupId} groupName={group.name} />
  const isNew = group.expenses.length === 0

  return (
    <div className="stack">
      <button type="button" className="text-button" onClick={onHome}>
        ‹ All groups
      </button>
      <h1>{group.name}</h1>
      {/* Inviting people comes first in a new group; after that, expenses do. */}
      {isNew && shareLink}
      <section className="stack">
        <h2>Expenses</h2>
        <div className="actions">
          <button
            type="button"
            className="button"
            onClick={() => setAddingExpense(true)}
          >
            Add an expense
          </button>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => onView('balances')}
          >
            Balances
          </button>
        </div>
        <ExpenseList expenses={group.expenses} members={group.members} />
      </section>
      <section className="stack">
        <h2>Members</h2>
        <ul className="list">
          {group.members.map((member) => (
            <li key={member.id} className="row">
              {member.name}
              <span className="tag">
                {member.user_id === userId ? 'You' : member.user_id ? 'Joined' : 'Not joined yet'}
              </span>
            </li>
          ))}
        </ul>
        <AddMember groupId={groupId} onAdded={reload} />
      </section>
      {!isNew && shareLink}
    </div>
  )
}

function ShareLink({ groupId, groupName }: { groupId: string; groupName: string }) {
  const [status, setStatus] = useState('')
  const link = groupLink(groupId)

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setStatus('Link copied')
    } catch {
      setStatus('Select the link above and copy it.')
    }
  }

  async function share() {
    try {
      await navigator.share({ title: `Join ${groupName} on SplitSmart`, url: link })
    } catch {
      // The person closed the share sheet.
    }
  }

  return (
    <section className="card stack">
      <h2>Invite people</h2>
      <p>Anyone with this link can join the group.</p>
      <input
        readOnly
        value={link}
        aria-label="Group link"
        onFocus={(e) => e.target.select()}
      />
      <div className="actions">
        <button type="button" className="button" onClick={copy}>
          Copy link
        </button>
        {'share' in navigator && (
          <button type="button" className="button button-quiet" onClick={share}>
            Share
          </button>
        )}
      </div>
      <p role="status">{status}</p>
    </section>
  )
}

function AddMember({ groupId, onAdded }: { groupId: string; onAdded: () => void }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function add(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError('')
    const { error } = await supabase
      .from('members')
      .insert({ group_id: groupId, name: name.trim() })
    setBusy(false)
    if (error) return setError(errorMessage(error))
    setName('')
    onAdded()
  }

  return (
    <form className="stack" onSubmit={add}>
      <div className="actions">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="New member name"
          placeholder="Add a name"
          required
        />
        <button className="button button-quiet" disabled={busy}>
          Add
        </button>
      </div>
      <FormError message={error} />
    </form>
  )
}

export default GroupPage
