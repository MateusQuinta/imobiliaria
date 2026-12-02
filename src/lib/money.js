export function moneyToInput(value) {
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number.toLocaleString('pt-BR', { maximumFractionDigits:2 }) : ''
}

export function formatMoneyInput(value) {
  const clean = String(value || '').replace(/[^\d,]/g, '')
  const [whole, ...decimalParts] = clean.split(',')
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return decimalParts.length ? (grouped || '0') + ',' + decimalParts.join('').slice(0,2) : grouped
}

export function parseMoneyInput(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : NaN
  const clean = String(value || '').trim()
  if (!clean) return 0
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{0,2})?$/.test(clean)) return NaN
  return Number(clean.replace(/\./g, '').replace(',', '.'))
}

export function commissionAmount(value,rate) {
  if (!Number.isFinite(value) || value < 0 || !Number.isFinite(rate) || rate < 0 || rate > 100) return NaN
  const cents = Math.round(value * 100)
  const basisPoints = Math.round(rate * 100)
  if (!Number.isSafeInteger(cents) || !Number.isSafeInteger(cents * basisPoints)) return NaN
  return Math.round(cents * basisPoints / 10000) / 100
}
