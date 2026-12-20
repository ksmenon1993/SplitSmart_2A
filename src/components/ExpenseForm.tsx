import { useState, type FormEvent } from 'react'
import { formatPaise, splitEqually, toPaise } from '../lib/money'
import { errorMessage, supabase } from '../lib/supabase'
import { FormError } from './Status'

type Member = { id: string; name: string; user_id: string | null }

type Props = {
  groupId: string
  members: Member[]
  userId: string
  onSaved: () => void
  onCancel: () => void
}

function ExpenseForm({ groupId, members, userId, onSaved, onCancel }: Props) {
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [payerId, setPayerId] = useState(
    () => members.find((m) => m.user_id === userId)?.id ?? members[0].id,
  )
  const [mode, setMode] = useState<'equal' | 'exact'>('equal')
  const [included, setIncluded] = useState(() => new Set(members.map((m) => m.id)))
  const [exact, setExact] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const total = toPaise(amount)
  const sharers = members.filter((m) => included.has(m.id))
  const equalShares = splitEqually(total ?? 0, sharers.length)
  // A blank exact amount counts as zero; null means it isn't a valid amount.
  const shares = sharers.map((m, i) =>
    mode === 'equal' ? equalShares[i] : toPaise(exact[m.id] || '0'),
  )
  const remaining = (total ?? 0) - shares.reduce<number>((sum, s) => sum + (s ?? 0), 0)

  function toggle(memberId: string) {
    const next = new Set(included)
    if (!next.delete(memberId)) next.add(memberId)
    setIncluded(next)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!total) return setError('Enter an amount above zero, like 250 or 250.50.')
    if (sharers.length === 0) return setError('Choose at least one person to split with.')
    if (shares.includes(null)) return setError('Check the split: one of the amounts is not valid.')
    if (remaining !== 0) return setError('The split must add up to the full amount.')

    setBusy(true)
    setError('')
    const { error } = await supabase.rpc('add_expense', {
      expense_group_id: groupId,
      payer_id: payerId,
      expense_amount: total / 100,
      expense_description: description,
      splits: sharers
        .map((m, i) => ({ member_id: m.id, share: (shares[i] ?? 0) / 100 }))
        .filter((split) => split.share > 0),
    })
    setBusy(false)
    if (error) setError(errorMessage(error))
    else onSaved()
  }

  return (
    <form className="stack" onSubmit={save}>
      <h1>Add an expense</h1>
      <label>
        Description (optional)
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Dinner at the beach"
        />
      </label>
      <label>
        Amount (₹)
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          required
        />
      </label>
      <label>
        Paid by
        <select value={payerId} onChange={(e) => setPayerId(e.target.value)}>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
              {m.user_id === userId ? ' (you)' : ''}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend>How to split it</legend>
        <div className="segments">
          <label>
            <input
              type="radio"
              name="mode"
              checked={mode === 'equal'}
              onChange={() => setMode('equal')}
            />
            Equally
          </label>
          <label>
            <input
              type="radio"
              name="mode"
              checked={mode === 'exact'}
              onChange={() => setMode('exact')}
            />
            By amount
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Split between</legend>
        <ul className="list">
          {members.map((m) => {
            const index = sharers.indexOf(m)
            return (
              <li key={m.id} className="row">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={index >= 0}
                    onChange={() => toggle(m.id)}
                  />
                  {m.name}
                </label>
                {index >= 0 &&
                  (mode === 'equal' ? (
                    <span className="money">{formatPaise(equalShares[index])}</span>
                  ) : (
                    <input
                      className="share-input"
                      value={exact[m.id] ?? ''}
                      onChange={(e) => setExact({ ...exact, [m.id]: e.target.value })}
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0.00"
                      aria-label={`${m.name}'s share in rupees`}
                    />
                  ))}
              </li>
            )
          })}
        </ul>
      </fieldset>
      {mode === 'exact' && total !== null && (
        <p role="status">
          {remaining === 0
            ? 'The split adds up.'
            : remaining > 0
              ? `${formatPaise(remaining)} left to split`
              : `${formatPaise(-remaining)} too much`}
        </p>
      )}

      <FormError message={error} />
      <button className="button" disabled={busy}>
        {busy ? 'Saving…' : 'Save expense'}
      </button>
      <button type="button" className="text-button" onClick={onCancel} disabled={busy}>
        Cancel
      </button>
    </form>
  )
}

export default ExpenseForm
