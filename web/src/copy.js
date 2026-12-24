// Pojmy a texty, které se opakují. Stejná věc má v celé aplikaci stejný název.
export const outcomeLabel = {
  pass: 'Úspěšný',
  fail: 'Neúspěšný',
  unable: 'Nelze otestovat',
  pending: 'Neprovedený',
}
export const outcomePlural = {
  pass: 'Úspěšné',
  fail: 'Neúspěšné',
  unable: 'Nelze otestovat',
  pending: 'Neprovedené',
}
export const outcomes = Object.keys(outcomeLabel)
export const roleLabel = {
  admin: 'Administrátor',
  tester: 'Tester',
  viewer: 'Dohled',
}
export const versionLabel = {
  open: 'Otevřená',
  deployed: 'Nasazená',
  rejected: 'Zamítnutá',
  withdrawn: 'Stažená',
}
// Názvy událostí v historii ukládá server. Tady dostávají čitelnou podobu.
export const eventLabel = {
  'Potvrzení testu': 'Výsledek zapsán',
  'Změna výsledku': 'Výsledek změněn',
  'Překvalifikování blokru': 'Změna označení blokru',
  'Aktivace dvojí kontroly': 'Zapnuta dvojí kontrola',
  Delegování: 'Test delegován',
  'Rozpor dvojí kontroly': 'Výsledky se liší',
  'Rozhodnutí rozporu': 'O rozporu rozhodnuto',
  'Zrušení rozhodnutí po změně výsledku':
    'Rozhodnutí zrušeno, protože se změnil výsledek',
}

// 1 test, 2 testy, 5 testů
export const plural = (n, one, few, many) =>
  n + ' ' + (n === 1 ? one : n > 1 && n < 5 ? few : many)
export const tests = (n) => plural(n, 'test', 'testy', 'testů')
export const blockers = (n) => plural(n, 'blokr', 'blokry', 'blokrů')

const zone = 'Europe/Prague'
const part = (t, options) =>
  new Date(t * 1000).toLocaleString('cs-CZ', { timeZone: zone, ...options })
const year = (t) => part(t, { year: 'numeric' })
export const shortDay = (t) =>
  part(t, {
    day: 'numeric',
    month: 'numeric',
    ...(year(t) !== year(Date.now() / 1000) && { year: 'numeric' }),
  })
export const stamp = (t) =>
  shortDay(t) + ' v ' + part(t, { hour: 'numeric', minute: '2-digit' })
export const day = (s) => new Date(s).toLocaleDateString('cs-CZ')

export const LIMIT = 48 * 3600
export const deadline = (created) => created + LIMIT
const span = (s) =>
  s < 3600
    ? 'méně než hodinu'
    : plural(Math.floor(s / 3600), 'hodinu', 'hodiny', 'hodin')
export function remaining(created, now) {
  const s = deadline(created) - now
  if (s >= 0)
    return s < 3600
      ? 'zbývá ' + span(s)
      : 'zbývá ' + Math.floor(s / 3600) + ' h'
  const h = Math.floor(-s / 3600)
  return h < 1
    ? 'termín právě uplynul'
    : h < 48
      ? 'po termínu ' + h + ' h'
      : 'po termínu ' + plural(Math.floor(h / 24), 'den', 'dny', 'dní')
}
export const inTime = (created, now) => 'za ' + span(deadline(created) - now)
