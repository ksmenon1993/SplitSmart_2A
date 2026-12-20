import { useState, type FormEvent } from 'react'
import { errorMessage, supabase } from '../lib/supabase'
import { FormError } from './Status'

type Props = {
  groupId: string
  groupName: string
  unclaimed: { id: string; name: string }[]
  myName: string
  onJoined: () => void
}

function JoinGroup({ groupId, groupName, unclaimed, myName, onJoined }: Props) {
  const [name, setName] = useState(myName)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function finish(request: PromiseLike<{ error: unknown }>) {
    setBusy(true)
    setError('')
    const { error } = await request
    setBusy(false)
    if (error) setError(errorMessage(error))
    else onJoined()
  }

  const claim = (memberId: string) =>
    finish(
      supabase.rpc('claim_member', {
        invite_group_id: groupId,
        claimed_member_id: memberId,
      }),
    )

  function join(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return setError('Enter your name.')
    finish(supabase.rpc('join_group', { invite_group_id: groupId, new_member_name: name }))
  }

  return (
    <div className="stack">
      <h1>Join {groupName}</h1>
      {unclaimed.length > 0 && (
        <section className="stack">
          <p>Are you one of these people? Tap your name.</p>
          <ul className="list">
            {unclaimed.map((member) => (
              <li key={member.id}>
                <button
                  type="button"
                  className="row"
                  disabled={busy}
                  onClick={() => claim(member.id)}
                >
                  {member.name}
                  <span className="tag">That's me</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <form className="stack" onSubmit={join}>
        <label>
          {unclaimed.length > 0 ? 'Not on the list? Join as' : 'Join as'}
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <FormError message={error} />
        <button className="button" disabled={busy}>
          Join group
        </button>
      </form>
    </div>
  )
}

export default JoinGroup
