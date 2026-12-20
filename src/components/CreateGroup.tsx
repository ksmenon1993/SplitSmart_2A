import { useState, type FormEvent } from 'react'
import { errorMessage, supabase } from '../lib/supabase'
import { FormError } from './Status'

type Props = {
  myName: string
  onCreated: (groupId: string) => void
  onCancel: () => void
}

function CreateGroup({ myName, onCreated, onCancel }: Props) {
  const [name, setName] = useState('')
  const [members, setMembers] = useState(['', ''])
  // Set once the group is saved, so a retry only saves the members again.
  const [savedGroupId, setSavedGroupId] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function create(event: FormEvent) {
    event.preventDefault()
    const groupName = name.trim()
    const memberNames = members.map((m) => m.trim()).filter(Boolean)
    const everyone = [myName, ...memberNames].map((m) => m.toLowerCase())
    if (!groupName) return setError('Give your group a name.')
    if (new Set(everyone).size !== everyone.length) {
      return setError('Each name must be different. You are already included.')
    }

    setBusy(true)
    setError('')
    let groupId = savedGroupId
    if (!groupId) {
      const { data, error } = await supabase.rpc('create_group', { group_name: groupName })
      if (error) {
        setBusy(false)
        return setError(errorMessage(error))
      }
      groupId = data
      setSavedGroupId(groupId)
    }
    if (memberNames.length > 0) {
      const { error } = await supabase
        .from('members')
        .insert(memberNames.map((member) => ({ group_id: groupId, name: member })))
      if (error) {
        setBusy(false)
        return setError(
          `The group was saved, but its members were not. ${errorMessage(error)} Try again.`,
        )
      }
    }
    onCreated(groupId)
  }

  return (
    <form className="stack" onSubmit={create}>
      <h1>New group</h1>
      <label>
        Group name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Goa trip"
          disabled={savedGroupId !== undefined}
          required
        />
      </label>
      <fieldset className="stack">
        <legend>Members</legend>
        <p>You're in as {myName}. Add the others now, or share the link later.</p>
        {members.map((member, index) => (
          <input
            key={index}
            value={member}
            onChange={(e) =>
              setMembers(members.map((m, i) => (i === index ? e.target.value : m)))
            }
            aria-label={`Member ${index + 1} name`}
            placeholder="Name"
          />
        ))}
        <button
          type="button"
          className="text-button"
          onClick={() => setMembers([...members, ''])}
        >
          + Add another
        </button>
      </fieldset>
      <FormError message={error} />
      <button className="button" disabled={busy}>
        {busy ? 'Saving…' : 'Create group'}
      </button>
      <button type="button" className="text-button" onClick={onCancel} disabled={busy}>
        Cancel
      </button>
    </form>
  )
}

export default CreateGroup
