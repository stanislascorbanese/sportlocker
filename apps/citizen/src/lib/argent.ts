/** « 25 € », « 2,50 € », « €25.00 » — dans la langue de l'écran, sans décimales inutiles. */
export function formaterEuros(cents: number, lang: string): string {
  const entier = cents % 100 === 0
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: entier ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}
