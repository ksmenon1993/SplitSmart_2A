/** The CSS class that colours an amount: green when owed, red when owing. */
export const balanceClass = (paise: number) =>
  paise > 0 ? 'owed' : paise < 0 ? 'owes' : 'settled'

export const yourBalanceLabel = (paise: number) =>
  paise > 0 ? 'You are owed' : paise < 0 ? 'You owe' : 'You are all settled up'
