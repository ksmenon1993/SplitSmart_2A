import { formatRupees } from '../lib/money'

type Expense = {
  id: string
  description: string | null
  amount: number
  paid_by: string
  created_at: string
  expense_splits: { member_id: string; share: number }[]
}

type Props = { expenses: Expense[]; members: { id: string; name: string }[] }

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function ExpenseList({ expenses, members }: Props) {
  if (expenses.length === 0) {
    return <p>Nothing here yet. Add the first expense and it will show up here.</p>
  }

  return (
    <ul className="list">
      {expenses.map((expense) => {
        // Going through members keeps the names in the same order on every expense.
        const shares = members.flatMap((m) => {
          const split = expense.expense_splits.find((s) => s.member_id === m.id)
          return split ? [`${m.name} ${formatRupees(split.share)}`] : []
        })
        const payer = members.find((m) => m.id === expense.paid_by)
        return (
          <li key={expense.id} className="expense">
            <div className="expense-top">
              <h3>{expense.description ?? 'Expense'}</h3>
              <span className="money">{formatRupees(expense.amount)}</span>
            </div>
            <p>
              {payer?.name} paid on {formatDate(expense.created_at)}
            </p>
            <p>Split: {shares.join(', ')}</p>
          </li>
        )
      })}
    </ul>
  )
}

export default ExpenseList
