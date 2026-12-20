import { balanceClass } from '../lib/balance'
import { formatPaise, rupeesToPaise } from '../lib/money'
import { settleUp } from '../lib/settleUp'
import { supabase } from '../lib/supabase'
import { useLoad } from '../lib/useLoad'
import { LoadError, Loading } from './Status'
import YourBalance from './YourBalance'

type Props = {
  groupId: string
  groupName: string
  members: { id: string; name: string; user_id: string | null }[]
  userId: string
  onBack: () => void
}

function Balances({ groupId, groupName, members, userId, onBack }: Props) {
  const { data, error, reload } = useLoad(groupId, async () => {
    const { data } = await supabase
      .from('balances')
      .select('member_id, balance')
      .eq('group_id', groupId)
      .throwOnError()
    return data
  })

  if (error) return <LoadError message={error} onRetry={reload} />
  if (!data) return <Loading />

  const people = members
    .map((m) => ({
      id: m.id,
      name: m.user_id === userId ? `${m.name} (you)` : m.name,
      isYou: m.user_id === userId,
      paise: rupeesToPaise(data.find((row) => row.member_id === m.id)?.balance ?? 0),
    }))
    .sort((a, b) => b.paise - a.paise)
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name
  const payments = settleUp(people)

  return (
    <div className="stack">
      <button type="button" className="text-button" onClick={onBack}>
        ‹ {groupName}
      </button>
      <h1>Balances</h1>
      <YourBalance paise={people.find((p) => p.isYou)?.paise ?? 0} />

      <section className="stack">
        <h2>Everyone</h2>
        <ul className="list">
          {people.map((person) => (
            <li key={person.id} className="row">
              <span>
                {person.name}
                <small>
                  {person.paise > 0 ? 'is owed' : person.paise < 0 ? 'owes' : 'settled up'}
                </small>
              </span>
              <strong className={`big-money ${balanceClass(person.paise)}`}>
                {formatPaise(Math.abs(person.paise))}
              </strong>
            </li>
          ))}
        </ul>
      </section>

      <section className="stack">
        <h2>Settle up</h2>
        {payments.length === 0 ? (
          <p>Nobody owes anything.</p>
        ) : (
          <>
            <p>
              {payments.length === 1
                ? 'One payment clears everything.'
                : `${payments.length} payments clear everything.`}
            </p>
            <ul className="list">
              {payments.map((payment) => (
                <li key={`${payment.from}-${payment.to}`} className="row">
                  <span>
                    {nameOf(payment.from)}
                    <small>pays {nameOf(payment.to)}</small>
                  </span>
                  <strong className="big-money">{formatPaise(payment.paise)}</strong>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}

export default Balances
