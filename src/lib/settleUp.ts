export type Balance = { id: string; paise: number }
export type Payment = { from: string; to: string; paise: number }

// Finding the true minimum doubles in work with each person, so very large groups
// use the simpler method: never more than one payment fewer than there are people.
const EXACT_LIMIT = 16

/**
 * The fewest payments that clear every balance.
 *
 * A set of people whose balances cancel out can settle among themselves with one
 * payment fewer than there are people in it. So the more such sets we can divide the
 * group into, the fewer payments are needed.
 */
export function settleUp(balances: Balance[]): Payment[] {
  const open = balances.filter((b) => b.paise !== 0)
  const sets = open.length <= EXACT_LIMIT ? splitIntoSets(open) : [open]
  return sets.flatMap(settleSet)
}

/** Divides people into as many sets that cancel out as possible. */
function splitIntoSets(people: Balance[]): Balance[][] {
  // Each subset of people is a bitmask: bit i is set when people[i] is in it.
  const everyone = (1 << people.length) - 1
  const sum = new Array<number>(everyone + 1).fill(0)
  const mostSets = new Array<number>(everyone + 1).fill(0)
  const removeNext = new Array<number>(everyone + 1).fill(0)

  for (let subset = 1; subset <= everyone; subset++) {
    let best = -1
    for (let i = 0; i < people.length; i++) {
      if (!(subset & (1 << i))) continue
      const rest = subset ^ (1 << i)
      sum[subset] = sum[rest] + people[i].paise
      if (mostSets[rest] > best) {
        best = mostSets[rest]
        removeNext[subset] = i
      }
    }
    mostSets[subset] = best + (sum[subset] === 0 ? 1 : 0)
  }

  // Remove people in the best order; each time the rest cancel out, a set is complete.
  const sets: Balance[][] = []
  let current: Balance[] = []
  for (let subset = everyone; subset > 0; ) {
    const i = removeNext[subset]
    current.push(people[i])
    subset ^= 1 << i
    if (sum[subset] === 0) {
      sets.push(current)
      current = []
    }
  }
  return sets
}

/** The person who owes most pays the person owed most, until everyone is clear. */
function settleSet(people: Balance[]): Payment[] {
  const byAmount = (a: Balance, b: Balance) => b.paise - a.paise
  const owed = people.filter((p) => p.paise > 0).map((p) => ({ ...p })).sort(byAmount)
  const owing = people
    .filter((p) => p.paise < 0)
    .map((p) => ({ ...p, paise: -p.paise }))
    .sort(byAmount)

  const payments: Payment[] = []
  while (owed.length > 0 && owing.length > 0) {
    const paise = Math.min(owed[0].paise, owing[0].paise)
    payments.push({ from: owing[0].id, to: owed[0].id, paise })
    owed[0].paise -= paise
    owing[0].paise -= paise
    if (owed[0].paise === 0) owed.shift()
    if (owing[0].paise === 0) owing.shift()
  }
  return payments
}
