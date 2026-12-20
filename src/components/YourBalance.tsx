import { balanceClass, yourBalanceLabel } from '../lib/balance'
import { formatPaise } from '../lib/money'

function YourBalance({ paise }: { paise: number }) {
  return (
    <p className="your-balance">
      {yourBalanceLabel(paise)}
      <strong className={balanceClass(paise)}>{formatPaise(Math.abs(paise))}</strong>
    </p>
  )
}

export default YourBalance
