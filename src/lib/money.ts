// Sums are done in whole paise, so rounding can never lose or add money.

/** "1,250.5" → 125050. Returns null if the text isn't an amount. */
export function toPaise(text: string): number | null {
  const match = /^(\d{1,10})(?:\.(\d{0,2}))?$/.exec(text.replace(/[,\s]/g, ''))
  if (!match) return null
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
}

/** Splits evenly, giving any leftover paise to the first people: 10000 / 3 → 3334, 3333, 3333. */
export function splitEqually(paise: number, people: number): number[] {
  const share = Math.floor(paise / people)
  const leftover = paise % people
  return Array.from({ length: people }, (_, i) => share + (i < leftover ? 1 : 0))
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

export const formatPaise = (paise: number) => rupees.format(paise / 100)
export const formatRupees = (amount: number) => rupees.format(amount)

/** Database amounts are rupees with two decimals. */
export const rupeesToPaise = (amount: number | null) => Math.round((amount ?? 0) * 100)
