import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  createContext,
  useContext,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  Archive,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  ExternalLink,
  EyeOff,
  History,
  KeyRound,
  LockKeyhole,
  LogOut,
  Menu,
  Paperclip,
  Pencil,
  Plus,
  ShieldAlert,
  TriangleAlert,
  UserRoundCheck,
  X,
} from 'lucide-react'
import './tokens.css'
import './style.css'
import Mascot from './Mascot'
import {
  blockers,
  day,
  deadline,
  eventLabel,
  inTime,
  outcomeLabel,
  outcomePlural,
  outcomes,
  plural,
  remaining,
  roleLabel,
  shortDay,
  stamp,
  tests,
  versionLabel,
} from './copy'
import {
  Bar,
  Brand,
  Choice,
  Empty,
  FilePicker,
  GroupIcon,
  Input,
  Mark,
  Note,
  Outcome,
  SearchBox,
  Select,
  SelectField,
  VersionStatus,
  blocks,
  count,
  percent,
} from './ui'

const ctx = createContext(null),
  useApp = () => useContext(ctx)
const OFFLINE =
  'Server neodpovídá. Zkontrolujte připojení k síti a zkuste to znovu.'
const match = (s, q) =>
  s.toLocaleLowerCase('cs').includes(q.trim().toLocaleLowerCase('cs'))
const grouped = (ts) =>
  Object.values(
    ts.reduce((all, t) => {
      ;(all[t.gid] ??= []).push(t)
      return all
    }, {}),
  )
const fields = (e) => Object.fromEntries(new FormData(e.currentTarget))
const toggle = (a, v) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v])
const initials = (s) =>
  s
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
const taskID = (t) => ({ id: t.id, revision: t.revision })
async function request(path, data) {
  const multi = data instanceof FormData
  const resp = await fetch(
    '/api/' + path,
    data
      ? {
          method: 'POST',
          headers: {
            'X-RM': '1',
            ...(!multi && { 'Content-Type': 'application/json' }),
          },
          body: multi ? data : JSON.stringify(data),
        }
      : {},
  ).catch(() => {
    throw new Error(OFFLINE)
  })
  const result = await resp.json().catch(() => ({ error: OFFLINE }))
  if (!resp.ok)
    throw Object.assign(new Error(result.error), {
      status: resp.status,
      demo: result.demo,
    })
  return result
}

function App() {
  const [s, set] = useState(null),
    [error, err] = useState(''),
    [msg, notify] = useState(''),
    [busy, wait] = useState(false)
  const [page, go] = useState('overview'),
    [stack, push] = useState([]),
    [nav, show] = useState(false)
  const [demo, setDemo] = useState(false)
  const sequence = useRef(0),
    timer = useRef()
  const modal = stack.at(-1),
    open = (type, data = {}) => {
      err('')
      push((p) => [...p, { type, ...data }])
    }
  const close = () => {
    err('')
    push((p) => p.slice(0, -1))
  }
  const navigate = (p) => {
    err('')
    go(p)
    push([])
    show(false)
    window.scrollTo(0, 0)
  }
  async function load() {
    const i = ++sequence.current
    try {
      const u = await request('state')
      if (i === sequence.current) {
        set(u)
        setDemo(u.demo)
        err((e) => (e === OFFLINE ? '' : e))
      }
    } catch (e) {
      if (i !== sequence.current) return
      if (e.status === 401) {
        set(false)
        setDemo(e.demo)
        navigate('overview')
      } else err(e.message)
    }
  }
  useEffect(() => {
    load()
  }, [])
  useEffect(() => {
    if (!s || busy || modal) return
    const id = setInterval(() => {
      if (!document.hidden) load()
    }, 30000)
    return () => clearInterval(id)
  }, [!!s, busy, !!modal])
  useEffect(() => {
    if (!modal && !nav) return
    if (modal) document.body.style.overflow = 'hidden'
    const esc = (e) => {
      if (e.key === 'Escape' && !busy) modal ? close() : show(false)
    }
    window.addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', esc)
    }
  }, [modal, nav, busy])
  async function send(path, data, message = 'Uloženo', back = 1) {
    if (busy) return
    wait(true)
    err('')
    try {
      await request(path, data)
      await load()
      if (back) push((p) => p.slice(0, -back))
      if (message) {
        notify(message)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => notify(''), 3200)
      }
    } catch (e) {
      if (e.status === 401 && path !== 'login') await load()
      err(e.message)
    } finally {
      wait(false)
    }
  }
  if (s === null)
    return (
      <main className="center">
        {error ? (
          <Empty
            title={error}
            action={
              <button
                onClick={() => {
                  err('')
                  load()
                }}
              >
                Zkusit znovu
              </button>
            }
          />
        ) : (
          'Načítám data…'
        )}
      </main>
    )
  if (!s)
    return (
      <main className="center">
        <form
          className="login form"
          onSubmit={(e) => {
            e.preventDefault()
            send('login', fields(e), '')
          }}
        >
          <Brand />
          <h1>Přihlášení</h1>
          <Input
            label="Přihlašovací jméno"
            name="login"
            autoComplete="username"
            autoCapitalize="none"
          />
          <Input
            label="Heslo"
            type="password"
            name="password"
            autoComplete="current-password"
          />
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          <button disabled={busy} className="primary">
            {busy ? 'Přihlašuji…' : 'Přihlásit se'}
          </button>
          <p className="quiet">
            {demo ? (
              <>
                Ukázka s fiktivními daty. Přihlaste se jako <b>admin</b>,{' '}
                <b>tester2</b> nebo <b>dohled</b>, heslo je <b>Chameleon123!</b>
              </>
            ) : (
              'Zapomenuté heslo vám nastaví administrátor aplikace.'
            )}
          </p>
        </form>
      </main>
    )
  const { me } = s,
    admin = me.roles.includes('admin'),
    tester = me.roles.includes('tester'),
    report = admin || me.roles.includes('viewer')
  const name = (id) => s.users.find((u) => u.id === id)?.name || 'neznámý účet'
  const queue = s.tasks.filter((t) => t.slot || t.can_resolve)
  const family = s.versions
    .filter((v) => v.id === s.current || v.parent === s.current)
    .reverse()
  const pages = [
    ['overview', 'Přehled', true],
    ['queue', 'Moje fronta', tester || queue.length > 0],
    ['versions', 'Verze', admin],
    ['scenarios', 'Scénáře', admin || tester],
    ['groups', 'Skupiny', admin],
    ['users', 'Uživatelé', admin],
  ].filter(([, , allowed]) => allowed)
  const toast = msg && (
    <div className="toast" role="status">
      <CheckCircle2 aria-hidden="true" />
      {msg}
    </div>
  )
  const value = {
    ...s,
    admin,
    tester,
    report,
    name,
    queue,
    family,
    send,
    load,
    open,
    close,
    modal,
    navigate,
    busy,
    error,
    err,
    toast,
  }
  return (
    <ctx.Provider value={value}>
      <PageTitle>{pages.find(([id]) => id === page)?.[1]}</PageTitle>
      <div className="topbar">
        <div className="wrap">
          <Brand />
          <button
            className="menu"
            aria-expanded={nav}
            aria-controls="menu"
            onClick={() => show(!nav)}
          >
            {nav ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            Nabídka
          </button>
          <div id="menu" className={nav ? 'shown' : ''}>
            <nav aria-label="Hlavní nabídka">
              {pages.map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => navigate(id)}
                  aria-current={page === id ? 'page' : undefined}
                >
                  {label}
                  {id === 'queue' && queue.length > 0 && (
                    <b className="number">{queue.length}</b>
                  )}
                </button>
              ))}
            </nav>
            <button
              className="plain"
              onClick={() => {
                show(false)
                open('help')
              }}
            >
              Nápověda
            </button>
            <button
              className="plain profile"
              onClick={() => {
                show(false)
                open('account')
              }}
            >
              <span className="avatar" aria-hidden="true">
                {initials(me.name)}
              </span>
              {me.name}
            </button>
          </div>
        </div>
      </div>
      <main className="wrap content">
        {error && !modal && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {page === 'overview' ? (
          <Overview />
        ) : page === 'queue' ? (
          <Queue />
        ) : (
          <Manage page={page} key={page} />
        )}
      </main>
      {modal ? (
        <Dialog key={stack.length + modal.type} back={stack.length > 1} />
      ) : (
        toast
      )}
    </ctx.Provider>
  )
}
function PageTitle({ children }) {
  useEffect(() => {
    document.title = children + ' – Release Manager'
  }, [children])
  return null
}
function Title({ children, sub, actions }) {
  return (
    <header>
      <div>
        <h1>{children}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="row actions">{actions}</div>}
    </header>
  )
}
function Report({ vid }) {
  return (
    <a className="btn" href={'/api/report/' + vid}>
      <Download aria-hidden="true" />
      Stáhnout report
    </a>
  )
}

/* Přehled */
function summary({ family, tasks, time, name }) {
  const main = family[0],
    open = family.filter((v) => v.status === 'open')
  if (!open.length) {
    const mood = main.status === 'deployed' ? 'pass' : 'pending'
    return {
      mood,
      title: `Verze ${main.number} je ${versionLabel[main.status].toLowerCase()}`,
      sub: main.approver
        ? `Schválení nasazení: ${main.approver}, ${day(main.approved)}`
        : 'Výsledky jsou uzamčené.',
    }
  }
  const live = tasks.filter((t) => open.some((v) => v.id === t.vid)),
    n = blocks(live),
    late = live.filter((t) => t.late).length,
    left = count(live, 'pending'),
    failed = count(live, 'fail')
  const next = open
    .filter(
      (v) =>
        deadline(v.created) > time &&
        live.some((t) => t.vid === v.id && t.outcome === 'pending'),
    )
    .sort((a, b) => a.created - b.created)[0]
  const progress = left
    ? `Zbývá provést ${tests(left)}.`
    : 'Všechny testy jsou hotové.'
  const term = next
    ? ` Termín verze ${next.number} vyprší ${inTime(next.created, time)}.`
    : ''
  if (n)
    return {
      mood: 'fail',
      title: `Nasazení brání ${blockers(n)}`,
      sub: progress + (late ? ` Po termínu: ${late}.` : '') + term,
    }
  if (late)
    return {
      mood: 'unable',
      title: `${tests(late)} po termínu`,
      sub: 'Blokry nejsou evidované.' + term,
    }
  if (left)
    return {
      mood: 'run',
      title: `Zbývá provést ${tests(left)}`,
      sub: 'Blokry nejsou evidované.' + term,
    }
  return {
    mood: 'pass',
    title: 'Testování je hotové, bez blokrů',
    sub: failed
      ? `Neúspěšné testy bez označení blokru: ${failed}.`
      : 'Všechny testy mají zapsaný výsledek.',
  }
}
function Overview() {
  const app = useApp()
  const { admin, report, current, family, tasks, open, navigate, name } = app
  const [version, select] = useState(0),
    [filter, setFilter] = useState('')
  if (!current) return <Setup />
  const all = tasks.filter((t) => family.some((v) => v.id === t.vid))
  const { mood, title, sub } = summary({ ...app, tasks: all })
  const list = (ts, title) => open('list', { ids: ts.map((t) => t.id), title })
  const n = blocks(all),
    late = all.filter((t) => t.late)
  const vid = family.some((v) => v.id === version) ? version : 0
  const ts = vid ? all.filter((t) => t.vid === vid) : all
  const visible = ts.filter(
    (t) =>
      !filter ||
      t.outcome === filter ||
      (filter === 'blocker' && t.blocker) ||
      (filter === 'late' && t.late) ||
      (filter === 'dual' && t.dual),
  )
  const groups = grouped(visible)
  return (
    <>
      <Title
        sub={sub}
        actions={
          (report || admin) && (
            <>
              {report && <Report vid={current} />}
              {admin && (
                <button className="primary" onClick={() => open('version')}>
                  <Plus aria-hidden="true" />
                  Nová verze
                </button>
              )}
            </>
          )
        }
      >
        {title}
      </Title>
      <section className={'branch ' + mood} aria-label="Průběh testování">
        <div className="twig" style={{ '--done': percent(all) + '%' }}>
          <Mascot />
          <Bar ts={all} />
        </div>
        <div className="legend">
          {outcomes.map((k) => (
            <button
              key={k}
              className="plain"
              disabled={!count(all, k)}
              onClick={() =>
                list(
                  all.filter((t) => t.outcome === k),
                  outcomePlural[k] + ' testy',
                )
              }
            >
              <Mark k={k} />
              {outcomePlural[k]}
              <b>{count(all, k)}</b>
            </button>
          ))}
          <span className="legend-end">
            {late.length > 0 && (
              <button
                className="plain bad"
                onClick={() => list(late, 'Testy po termínu')}
              >
                <Clock3 aria-hidden="true" />
                Po termínu
                <b>{late.length}</b>
              </button>
            )}
            <button
              className={'plain' + (n ? ' bad' : '')}
              disabled={!n}
              onClick={() =>
                list(
                  all.filter((t) => t.blocker),
                  'Blokry nasazení',
                )
              }
            >
              <ShieldAlert aria-hidden="true" />
              Blokry
              <b>{n}</b>
            </button>
          </span>
        </div>
      </section>
      <div className="columns">
        <section>
          <div className="section-head">
            <h2>Skupiny</h2>
            <Select
              value={vid}
              onChange={(e) => select(+e.target.value)}
              aria-label="Verze"
            >
              <option value={0}>Všechny verze</option>
              {family.map((v) => (
                <option key={v.id} value={v.id}>
                  Verze {v.number}
                </option>
              ))}
            </Select>
            <Select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Výsledek"
            >
              <option value="">Všechny výsledky</option>
              {outcomes.map((k) => (
                <option key={k} value={k}>
                  {outcomePlural[k]}
                </option>
              ))}
              <option value="blocker">Blokry</option>
              <option value="late">Po termínu</option>
              <option value="dual">Dvojí kontrola</option>
            </Select>
          </div>
          <div className="panel">
            {groups.length ? (
              <table>
                <thead>
                  <tr>
                    <th>Skupina a hlavní tester</th>
                    <th>Hotovo</th>
                    {outcomes.map((k) => (
                      <th key={k} className="num wide-only">
                        <span title={outcomePlural[k]}>
                          <Mark k={k} />
                          <span className="visually-hidden">
                            {outcomePlural[k]}
                          </span>
                        </span>
                      </th>
                    ))}
                    <th className="num">Blokry</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((shown) => {
                    const g = shown[0],
                      rows = ts.filter((t) => t.gid === g.gid),
                      overdue = rows.some((t) => t.late)
                    return (
                      <tr key={g.gid}>
                        <th scope="row">
                          <GroupIcon group={g.group_name} />
                          <span>
                            <button
                              className="plain cover"
                              onClick={() => list(shown, g.group_name)}
                            >
                              {g.group_name}
                            </button>
                            <small>{name(g.lead)}</small>
                          </span>
                        </th>
                        <td className="progress">
                          <Bar ts={rows} />
                          <b>{percent(rows)} %</b>
                        </td>
                        {outcomes.map((k) => {
                          const c = count(rows, k)
                          return (
                            <td
                              key={k}
                              className={
                                'num wide-only' +
                                (c ? '' : ' zero') +
                                (k === 'pending' && overdue ? ' bad' : '')
                              }
                            >
                              {c}
                            </td>
                          )
                        })}
                        <td className={'num' + (blocks(rows) ? '' : ' zero')}>
                          {blocks(rows) ? (
                            <b className="number bad">{blocks(rows)}</b>
                          ) : (
                            0
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : (
              <Empty
                title="Výběru neodpovídá žádný test"
                action={
                  <button
                    onClick={() => {
                      select(0)
                      setFilter('')
                    }}
                  >
                    Zobrazit všechny skupiny
                  </button>
                }
              />
            )}
          </div>
        </section>
        <section>
          <div className="section-head">
            <h2>Verze</h2>
            {admin && (
              <button
                className="plain link"
                onClick={() => navigate('versions')}
              >
                Všechny verze
              </button>
            )}
          </div>
          <div className="versions">
            {family.map((v) => (
              <VersionItem key={v.id} v={v} />
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
function Setup() {
  const { admin, users, groups, scenarios, navigate, open } = useApp()
  if (!admin)
    return (
      <>
        <Title sub="Průběh testování se tu objeví, jakmile administrátor založí hlavní verzi.">
          Zatím není co testovat
        </Title>
      </>
    )
  const testers = users.filter((u) => u.active && u.roles.includes('tester'))
  const steps = [
    [
      'Založte testery',
      'Skupina potřebuje hlavního testera a zástup, tedy alespoň dva účty.',
      testers.length > 1,
      () => navigate('users'),
      'Přejít na uživatele',
    ],
    [
      'Vytvořte skupiny',
      'Každá skupina odpovídá jedné oblasti NIS, například ambulancím.',
      groups.length > 0,
      () => navigate('groups'),
      'Přejít na skupiny',
    ],
    [
      'Přidejte scénáře',
      'Scénář popisuje kroky testu a výsledek, který má tester vidět.',
      scenarios.length > 0,
      () => navigate('scenarios'),
      'Přejít na scénáře',
    ],
    [
      'Založte hlavní verzi',
      'Od založení mají testeři na otestování 48 hodin.',
      false,
      () => open('version'),
      'Nová verze',
    ],
  ]
  const next = steps.findIndex(([, , done]) => !done)
  return (
    <>
      <Title sub="Než založíte první verzi, připravte testery, skupiny a scénáře.">
        Příprava testování
      </Title>
      <ol className="steps panel">
        {steps.map(([title, text, done, go, label], i) => (
          <li key={title} className={done ? 'done' : ''}>
            <span className="step">
              {done ? <Check aria-label="Hotovo" /> : i + 1}
            </span>
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
            {i <= next && (
              <button className={i === next ? 'primary' : ''} onClick={go}>
                {label}
              </button>
            )}
          </li>
        ))}
      </ol>
    </>
  )
}
function VersionItem({ v }) {
  const { open, tasks, time } = useApp(),
    ts = tasks.filter((t) => t.vid === v.id)
  const live = v.status === 'open' && count(ts, 'pending') > 0
  return (
    <button
      className={'plain version' + (v.parent ? ' patch' : '')}
      onClick={() => open('release', { id: v.id })}
    >
      <span className="version-number">{v.number}</span>
      <span className="grow">
        {v.parent ? 'Přírůstková' : 'Hlavní'}
        <small
          className={live && deadline(v.created) < time ? 'bad' : ''}
          title={'Termín ' + stamp(deadline(v.created))}
        >
          {live
            ? remaining(v.created, time)
            : v.status === 'open' && ts.length
              ? 'otestováno'
              : 'založena ' + shortDay(v.created)}
        </small>
      </span>
      <VersionStatus state={v.status} />
      {ts.length > 0 && <Bar ts={ts} />}
    </button>
  )
}

/* Fronta a seznamy testů */
const NotFound = ({ q, reset }) => (
  <Empty
    title={q ? `Hledání „${q}“ nic nenašlo` : 'Výběru nic neodpovídá'}
    action={<button onClick={reset}>Zrušit výběr</button>}
  />
)
function Queue() {
  const { queue, versions, time } = useApp()
  const [q, set] = useState(''),
    [vid, select] = useState(0)
  const ts = queue.filter(
    (t) => (!vid || t.vid === vid) && match(t.name + ' ' + t.group_name, q),
  )
  const next = [...queue].sort((a, b) => a.started - b.started)[0]
  if (!queue.length)
    return (
      <Title sub="Nový test se tu objeví, jakmile administrátor založí verzi, která zahrnuje vaši skupinu.">
        Máte hotovo
      </Title>
    )
  return (
    <>
      <Title
        sub={`Nejbližší termín: ${stamp(deadline(next.started))}, ${remaining(next.started, time)}.`}
      >
        {plural(queue.length, 'test čeká', 'testy čekají', 'testů čeká')} na vás
      </Title>
      <div className="toolbar">
        <SearchBox value={q} set={set} label="Hledat scénář nebo skupinu" />
        <Select
          value={vid}
          onChange={(e) => select(+e.target.value)}
          aria-label="Verze"
        >
          <option value={0}>Všechny verze</option>
          {versions
            .filter((v) => v.status === 'open')
            .map((v) => (
              <option key={v.id} value={v.id}>
                Verze {v.number}
              </option>
            ))}
        </Select>
      </div>
      {grouped(ts).map((group) => (
        <section className="group" key={group[0].gid}>
          <div className="section-head">
            <GroupIcon group={group[0].group_name} />
            <h2>{group[0].group_name}</h2>
            <span className="quiet">{tests(group.length)}</span>
          </div>
          <div className="panel">
            <Tasks ts={group} queue />
          </div>
        </section>
      ))}
      {!ts.length && (
        <NotFound
          q={q}
          reset={() => {
            set('')
            select(0)
          }}
        />
      )}
    </>
  )
}
function Tasks({ ts, queue }) {
  const { open, time } = useApp()
  return (
    <div className="tasks">
      {ts.map((t) => {
        const waiting = t.outcome === 'pending' && t.state === 'open'
        return (
          <button
            key={t.id}
            className="plain item"
            onClick={() => open('test', { id: t.id })}
          >
            <span className="tag">{t.number}</span>
            <span className="grow">
              {t.name}
              <small>
                {[
                  !queue && t.group_name,
                  t.dual && 'dvojí kontrola',
                  waiting && remaining(t.started, time),
                ]
                  .filter(Boolean)
                  .join(', ')}
              </small>
            </span>
            {t.blocker && (
              <span className="bad with-icon">
                <ShieldAlert aria-hidden="true" />
                Blokr
              </span>
            )}
            {(!queue || t.late || t.conflict) && <Outcome t={t} />}
            <ChevronRight className="chev" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}

/* Správa */
const kinds = {
  versions: {
    title: 'Verze',
    type: 'version',
    add: 'Nová verze',
    search: 'Hledat podle čísla verze',
    empty: 'Zatím tu není žádná verze',
    hint: 'Hlavní verze převezme všechny aktivní scénáře. Přírůstková ověřuje opravy.',
  },
  groups: {
    title: 'Skupiny',
    type: 'group',
    add: 'Nová skupina',
    search: 'Hledat skupinu',
    empty: 'Zatím tu není žádná skupina',
    hint: 'Skupina spojuje scénáře jedné oblasti s testery, kteří za ni odpovídají.',
  },
  users: {
    title: 'Uživatelé',
    type: 'user',
    add: 'Nový uživatel',
    search: 'Hledat podle jména nebo přihlášení',
  },
  scenarios: {
    title: 'Scénáře',
    type: 'scenario',
    add: 'Nový scénář',
    search: 'Hledat scénář',
    empty: 'Zatím tu není žádný scénář',
    hint: 'Scénář popisuje kroky testu a výsledek, který má tester vidět.',
  },
}
function Manage({ page }) {
  const app = useApp()
  const { admin, open, groups, name } = app
  const [q, set] = useState(''),
    [gid, select] = useState(0)
  const { title, type, add, search, empty, hint } = kinds[page],
    entries = app[page]
  const list = entries.filter(
    (item) =>
      (!gid || item.gid === gid) &&
      match((item.name || item.number) + ' ' + (item.login || ''), q),
  )
  const create = (
    <button className="primary" onClick={() => open(type, { gid })}>
      <Plus aria-hidden="true" />
      {add}
    </button>
  )
  if (!entries.length)
    return (
      <>
        <Title>{title}</Title>
        <div className="panel">
          <Empty title={empty} action={create}>
            {hint}
          </Empty>
        </div>
      </>
    )
  return (
    <>
      <Title actions={create}>{title}</Title>
      <div className="toolbar">
        <SearchBox value={q} set={set} label={search} />
        {type === 'scenario' && (
          <Select
            value={gid}
            onChange={(e) => select(+e.target.value)}
            aria-label="Skupina"
          >
            <option value={0}>Všechny skupiny</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        )}
      </div>
      <div className={'panel ' + (type === 'version' ? 'version-table' : '')}>
        {list.map((item) => {
          const { id } = item
          if (type === 'version') return <VersionItem v={item} key={id} />
          return (
            <div key={id} className="manage">
              <button
                className="plain item"
                onClick={() => open(type, { item })}
              >
                {type === 'group' ? (
                  <GroupIcon group={item.name} />
                ) : type === 'user' ? (
                  <span className="avatar" aria-hidden="true">
                    {initials(item.name)}
                  </span>
                ) : null}
                <span className="grow">
                  {item.name}
                  <small>
                    {type === 'group'
                      ? `Testuje ${name(item.lead)}, ${item.backups.length > 1 ? 'zástupy' : 'zástup'} ${item.backups.map(name).join(', ')}`
                      : type === 'user'
                        ? item.login
                        : groups.find((g) => g.id === item.gid)?.name}
                  </small>
                </span>
                {type === 'user' && (
                  <span className="user-roles">
                    {item.roles.map((r) => roleLabel[r]).join(', ')}
                    <small>
                      {!item.active
                        ? 'Neaktivní účet'
                        : item.editable
                          ? 'Smí měnit zapsané výsledky'
                          : ''}
                    </small>
                  </span>
                )}
                <ChevronRight className="chev" aria-hidden="true" />
              </button>
              {admin && type !== 'user' && (
                <button
                  className="plain icon"
                  title="Archivovat"
                  aria-label={'Archivovat ' + item.name}
                  onClick={() => open('archive', { item, kind: type })}
                >
                  <Archive aria-hidden="true" />
                </button>
              )}
            </div>
          )
        })}
        {!list.length && (
          <NotFound
            q={q}
            reset={() => {
              set('')
              select(0)
            }}
          />
        )}
      </div>
    </>
  )
}

/* Dialogy */
function Dialog({ back }) {
  const {
    modal: m,
    close,
    error,
    busy,
    load,
    err,
    toast,
    tasks,
    versions,
  } = useApp()
  const version = () => versions.find((v) => v.id === m.id)
  const title = {
    user: () => (m.item ? 'Upravit uživatele' : 'Nový uživatel'),
    scenario: () => (m.item ? m.item.name : 'Nový scénář'),
    group: () => (m.item ? 'Obsazení skupiny ' + m.item.name : 'Nová skupina'),
    archive: () =>
      m.kind === 'group' ? 'Archivovat skupinu?' : 'Archivovat scénář?',
    version: () => 'Nová verze',
    release: () =>
      (version().parent ? 'Přírůstková verze ' : 'Hlavní verze ') +
      version().number,
    close: () => 'Uzavřít verzi ' + version().number,
    list: () => m.title,
    test: () => tasks.find((t) => t.id === m.id)?.name || 'Test',
    account: () => 'Můj účet',
    password: () => 'Změnit heslo',
    history: () => 'Historie testu',
    edit: () => 'Upravit výsledek',
    assignment: () => 'Delegovat test',
    dual: () => 'Zapnout dvojí kontrolu?',
    help: () => 'Nápověda',
    blocker: () => (m.on ? 'Zrušit označení blokru?' : 'Označit jako blokr?'),
  }[m.type]()
  const View =
    {
      user: UserForm,
      group: GroupForm,
      scenario: Scenario,
      version: VersionForm,
      release: Release,
      close: CloseForm,
      list: TestList,
      test: Test,
      edit: EditResult,
      account: Account,
      password: Password,
      history: HistoryView,
      assignment: Assignment,
      help: Help,
    }[m.type] || Confirm
  const ref = useRef()
  // Layout effect zavře dialog ještě v DOM, takže se fokus vrátí na místo otevření.
  useLayoutEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => e.preventDefault()}
      className={
        [
          'release',
          'test',
          'list',
          'version',
          'history',
          'scenario',
          'edit',
        ].includes(m.type)
          ? 'wide'
          : ''
      }
      onClick={(e) => {
        if (e.target === ref.current && !busy) close()
      }}
    >
      <div className="dialog-head">
        {back && (
          <button className="plain icon" aria-label="Zpět" onClick={close}>
            <ArrowLeft aria-hidden="true" />
          </button>
        )}
        <h2 id="dialog-title">{title}</h2>
        <button className="plain icon" aria-label="Zavřít" onClick={close}>
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="dialog-body">
        {error && (
          <div className="error" role="alert">
            {error}{' '}
            <button
              className="plain link"
              onClick={() => {
                err('')
                load()
              }}
            >
              Načíst aktuální data
            </button>
          </div>
        )}
        <View {...m} />
      </div>
      {toast}
    </dialog>
  )
}
function Submit({ label, cancel = 'Zrušit', danger }) {
  const { busy, close } = useApp()
  return (
    <footer>
      <button type="button" onClick={close}>
        {cancel}
      </button>
      <button disabled={busy} className={danger ? 'danger' : 'primary'}>
        {label}
      </button>
    </footer>
  )
}
function Facts({ items }) {
  return (
    <dl className="facts">
      {items
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
    </dl>
  )
}
function Account() {
  const { me, open, send, demo } = useApp()
  return (
    <div className="form">
      <Facts
        items={[
          ['Jméno', me.name],
          ['Přihlašovací jméno', me.login],
          ['Role', me.roles.map((r) => roleLabel[r]).join(', ')],
        ]}
      />
      {demo && (
        <Note icon={TriangleAlert} tone="warn">
          Toto je ukázka. Zapisujte jen fiktivní údaje.
        </Note>
      )}
      <div className="row flex">
        <button onClick={() => open('password')}>
          <KeyRound aria-hidden="true" />
          Změnit heslo
        </button>
        <button onClick={() => send('logout', {}, '')}>
          <LogOut aria-hidden="true" />
          Odhlásit se
        </button>
      </div>
    </div>
  )
}
function Password() {
  const { send } = useApp()
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        send('password', fields(e), 'Heslo změněno', 2)
      }}
    >
      <Input
        label="Současné heslo"
        type="password"
        maxLength={256}
        name="old"
        autoComplete="current-password"
      />
      <PasswordInput
        label="Nové heslo"
        hint="Nejméně 12 znaků. Na ostatních zařízeních vás změna odhlásí."
      />
      <Submit label="Změnit heslo" />
    </form>
  )
}
function PasswordInput(props) {
  return (
    <Input
      type="password"
      name="password"
      autoComplete="new-password"
      minLength={12}
      maxLength={256}
      {...props}
    />
  )
}
function Help() {
  return (
    <div className="form help">
      <section>
        <h3>Jak otestovat scénář</h3>
        <p>
          V části Moje fronta otevřete test a proveďte všechny kroky v testovací
          databázi. Pak zvolte výsledek. Neúspěšný test potřebuje odkaz na
          požadavek v helpdesku.
        </p>
      </section>
      <section>
        <h3>Do kdy testovat</h3>
        <p>
          Na každou verzi je 48 hodin od založení. Časy platí pro Prahu. Test po
          termínu můžete dokončit, dokud je verze otevřená.
        </p>
      </section>
      <section>
        <h3>Co je blokr</h3>
        <p>
          Chyba, kvůli které se verze nemá nasadit. Označí ji tester u
          neúspěšného výsledku, administrátor může označení změnit.
        </p>
      </section>
      <section>
        <h3>Jak funguje dvojí kontrola</h3>
        <p>
          Hlavní tester a zástup zapisují výsledek nezávisle. Dokud ho nezapíšou
          oba, nevidí ho nikdo. Když se výsledky liší, pověřený tester najde ve
          své frontě úkol k rozhodnutí.
        </p>
      </section>
      <section>
        <h3>Co obsahuje report</h3>
        <p>
          PDF s výsledky hlavní verze a všech jejích přírůstkových verzí. Filtry
          v přehledu na něj nemají vliv. Stáhnout ho může administrátor a
          dohled.
        </p>
      </section>
      <section>
        <h3>Co dělá chameleon</h3>
        <p>
          Sedí tam, kam testování došlo, a mění barvu. Červený znamená blokr,
          oranžový testy po termínu, petrolejový probíhající testování a zelený
          hotové testy bez blokrů.
        </p>
      </section>
    </div>
  )
}
function UserForm({ item: u }) {
  const { send } = useApp()
  const [roles, pick] = useState(u?.roles || ['tester'])
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        const d = fields(e)
        send(
          'users',
          {
            ...d,
            id: u?.id,
            roles,
            editable: !!d.editable,
            active: !!d.active,
          },
          u ? 'Změny uloženy' : 'Uživatel vytvořen',
        )
      }}
    >
      <Input label="Jméno a příjmení" name="name" defaultValue={u?.name} />
      <Input
        label="Přihlašovací jméno"
        hint="Písmena bez diakritiky, čísla a znaky . _ @ -"
        name="login"
        maxLength={64}
        defaultValue={u?.login}
        autoComplete="off"
        autoCapitalize="none"
      />
      {u ? (
        <PasswordInput
          label="Nové heslo"
          hint="Nejméně 12 znaků. Když pole nevyplníte, heslo zůstane stejné."
          required={false}
        />
      ) : (
        <PasswordInput label="Heslo" hint="Nejméně 12 znaků." />
      )}
      <fieldset>
        <legend>Role</legend>
        {Object.entries(roleLabel).map(([k, v]) => (
          <Choice
            key={k}
            checked={roles.includes(k)}
            onChange={() => pick(toggle(roles, k))}
          >
            {v}
            <small>
              {
                {
                  admin: 'spravuje verze, skupiny, scénáře a účty',
                  tester: 'provádí testy',
                  viewer: 'sleduje průběh a stahuje report',
                }[k]
              }
            </small>
          </Choice>
        ))}
      </fieldset>
      <fieldset>
        <legend>Účet</legend>
        <Choice name="editable" defaultChecked={u?.editable}>
          Smí měnit zapsané výsledky
        </Choice>
        <Choice name="active" defaultChecked={u?.active ?? true}>
          Účet je aktivní
          <small>neaktivní účet se nepřihlásí</small>
        </Choice>
      </fieldset>
      <Submit label={u ? 'Uložit změny' : 'Vytvořit uživatele'} />
    </form>
  )
}
function GroupForm({ item: g }) {
  const { users, send, navigate } = useApp()
  const testers = users.filter((u) => u.roles.includes('tester') && u.active)
  const [lead, choose] = useState(g?.lead || testers[0]?.id),
    [backups, pick] = useState(g?.backups || [])
  if (testers.length < 2)
    return (
      <Empty
        title="Chybí testeři"
        action={
          <button className="primary" onClick={() => navigate('users')}>
            Přejít na uživatele
          </button>
        }
      >
        Skupina potřebuje hlavního testera a zástup. Vytvořte alespoň dva
        aktivní účty s rolí Tester.
      </Empty>
    )
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        send(
          'groups',
          { ...fields(e), id: g?.id, lead, backups },
          g ? 'Obsazení uloženo' : 'Skupina vytvořena',
        )
      }}
    >
      {!g && (
        <Input
          label="Název skupiny"
          name="name"
          placeholder="Například Ambulance"
        />
      )}
      <SelectField
        label="Hlavní tester"
        value={lead}
        onChange={(e) => {
          choose(+e.target.value)
          pick(backups.filter((i) => i !== +e.target.value))
        }}
      >
        {testers.map((u) => (
          <option value={u.id} key={u.id}>
            {u.name}
          </option>
        ))}
      </SelectField>
      <fieldset>
        <legend>Zástupy (vyberte alespoň jeden)</legend>
        {testers
          .filter((u) => u.id !== lead)
          .map((u) => (
            <Choice
              key={u.id}
              checked={backups.includes(u.id)}
              onChange={() => pick(toggle(backups, u.id))}
            >
              {u.name}
            </Choice>
          ))}
      </fieldset>
      <Submit label={g ? 'Uložit obsazení' : 'Vytvořit skupinu'} />
    </form>
  )
}
function Instructions({ t }) {
  return (
    <div className="instructions">
      {[
        ['Co se ověřuje', t.description],
        ['Kroky', t.steps],
        ['Očekávaný výsledek', t.expected],
      ].map(([k, v]) => (
        <div key={k}>
          <h3>{k}</h3>
          <p>{v}</p>
        </div>
      ))}
    </div>
  )
}
function Scenario({ item, gid }) {
  const { groups, send, admin, navigate } = useApp()
  if (item) return <Instructions t={item} />
  if (!groups.length)
    return (
      <Empty
        title="Chybí skupina"
        action={
          admin && (
            <button className="primary" onClick={() => navigate('groups')}>
              Přejít na skupiny
            </button>
          )
        }
      >
        {admin
          ? 'Každý scénář patří do skupiny. Nejdřív nějakou vytvořte.'
          : 'Scénáře můžete přidávat jen do skupin, ve kterých testujete. O zařazení požádejte administrátora.'}
      </Empty>
    )
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        const d = fields(e)
        send('scenarios', { ...d, gid: +d.gid }, 'Scénář přidán')
      }}
    >
      <SelectField
        label="Skupina"
        name="gid"
        defaultValue={gid || groups[0].id}
      >
        {groups.map((g) => (
          <option value={g.id} key={g.id}>
            {g.name}
          </option>
        ))}
      </SelectField>
      <Input label="Název scénáře" name="name" />
      <Input area label="Co se ověřuje" name="description" />
      <Input
        area
        label="Kroky"
        hint="Každý krok na samostatný řádek."
        name="steps"
        maxLength={8000}
      />
      <Input
        area
        label="Očekávaný výsledek"
        hint="Podle čeho tester pozná, že test uspěl."
        name="expected"
      />
      <Note icon={Clock3}>
        Scénář se hned přidá do otevřených hlavních verzí a do oprav, které
        zahrnují tuto skupinu.
      </Note>
      <Submit label="Přidat scénář" />
    </form>
  )
}
function VersionForm() {
  const { versions, current, send, groups, scenarios, tasks } = useApp()
  const mains = versions.filter((v) => !v.parent)
  const [parent, select] = useState(0),
    [cases, pick] = useState([])
  function change(p) {
    select(p)
    pick(
      tasks
        .filter(
          (t) =>
            t.vid === p && t.blocker && scenarios.some((s) => s.id === t.sid),
        )
        .map((t) => t.sid),
    )
  }
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        const { number } = fields(e)
        send(
          'versions',
          { number, parent: parent || null, cases },
          `Verze ${number} založena`,
        )
      }}
    >
      <div className="split">
        <Input
          label="Číslo verze"
          hint="Tři číslice, například 678."
          name="number"
          pattern="[0-9]{3}"
          title="Zadejte tři číslice."
          inputMode="numeric"
          maxLength={3}
          autoComplete="off"
        />
        <SelectField
          label="Typ verze"
          value={parent ? 'patch' : 'main'}
          onChange={(e) => change(e.target.value === 'main' ? 0 : current)}
        >
          <option value="main">Hlavní</option>
          <option value="patch" disabled={!current}>
            Přírůstková (oprava)
          </option>
        </SelectField>
      </div>
      {parent ? (
        <>
          <SelectField
            label="Opravuje hlavní verzi"
            value={parent}
            onChange={(e) => change(+e.target.value)}
          >
            {mains.map((v) => (
              <option key={v.id} value={v.id}>
                {v.number}
              </option>
            ))}
          </SelectField>
          <fieldset>
            <legend>
              Vybráno {cases.length} z {scenarios.length} scénářů
            </legend>
            <p>Předvybrané jsou blokry hlavní verze. Výběr můžete změnit.</p>
            <div className="picker">
              {groups.map((g) => {
                const items = scenarios.filter((s) => s.gid === g.id),
                  ids = items.map((s) => s.id),
                  n = ids.filter((i) => cases.includes(i)).length
                if (!ids.length) return null
                return (
                  <details key={g.id}>
                    <summary>
                      {g.name}
                      <span>
                        {n} z {ids.length}
                      </span>
                    </summary>
                    <Choice
                      checked={n === ids.length}
                      onChange={() =>
                        pick(
                          n === ids.length
                            ? cases.filter((i) => !ids.includes(i))
                            : [...new Set([...cases, ...ids])],
                        )
                      }
                    >
                      <b>Celá skupina</b>
                    </Choice>
                    {items.map((s) => (
                      <Choice
                        key={s.id}
                        checked={cases.includes(s.id)}
                        onChange={() => pick(toggle(cases, s.id))}
                      >
                        {s.name}
                      </Choice>
                    ))}
                  </details>
                )
              })}
            </div>
          </fieldset>
        </>
      ) : (
        <p>
          Hlavní verze zahrne všechny aktivní scénáře. Teď jich je{' '}
          {scenarios.length}.
        </p>
      )}
      <Note icon={Clock3}>Po založení začne běžet 48 hodin na otestování.</Note>
      <Submit label="Založit verzi" />
    </form>
  )
}
function Release({ id }) {
  const { versions, tasks, admin, open, report, time } = useApp()
  const v = versions.find((v) => v.id === id),
    ts = tasks.filter((t) => t.vid === id)
  const [gid, select] = useState(0),
    [q, set] = useState('')
  const editable = admin && v.status === 'open'
  const shown = ts.filter((t) => (!gid || gid === t.gid) && match(t.name, q))
  return (
    <div className="form">
      <Facts
        items={[
          ['Stav', <VersionStatus state={v.status} />],
          ['Opravuje verzi', versions.find((x) => x.id === v.parent)?.number],
          ['Založena', stamp(v.created)],
          [
            'Termín testování',
            stamp(deadline(v.created)) +
              (v.status === 'open' && count(ts, 'pending')
                ? `, ${remaining(v.created, time)}`
                : ''),
          ],
          [
            'Schválení nasazení',
            v.approver && `${v.approver}, ${day(v.approved)}`,
          ],
        ]}
      />
      {(report || editable) && (
        <div className="row flex">
          {report && <Report vid={v.parent || id} />}
          {editable && (
            <button onClick={() => open('close', { id })}>
              <LockKeyhole aria-hidden="true" />
              Uzavřít verzi
            </button>
          )}
        </div>
      )}
      <div className="toolbar">
        <SearchBox value={q} set={set} />
        <Select
          value={gid}
          onChange={(e) => select(+e.target.value)}
          aria-label="Skupina"
        >
          <option value={0}>Všechny skupiny</option>
          {grouped(ts).map(([t]) => (
            <option key={t.gid} value={t.gid}>
              {t.group_name}
            </option>
          ))}
        </Select>
      </div>
      {editable && gid > 0 && (
        <div>
          <button onClick={() => open('dual', { vid: id, gid })}>
            <EyeOff aria-hidden="true" />
            Zapnout dvojí kontrolu pro skupinu
          </button>
        </div>
      )}
      {shown.length ? (
        <Tasks ts={shown} />
      ) : (
        <NotFound
          q={q}
          reset={() => {
            set('')
            select(0)
          }}
        />
      )}
    </div>
  )
}
function CloseForm({ id }) {
  const { send, tasks } = useApp(),
    [status, choose] = useState('deployed')
  const ts = tasks.filter((t) => t.vid === id),
    n = blocks(ts),
    left = count(ts, 'pending')
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        send('close', { ...fields(e), id, status }, 'Verze uzavřena')
      }}
    >
      <Note icon={TriangleAlert} tone="warn">
        {(n > 0 || left > 0) && (
          <b>
            Verze má{' '}
            {[
              n && blockers(n),
              left &&
                plural(
                  left,
                  'neprovedený test',
                  'neprovedené testy',
                  'neprovedených testů',
                ),
            ]
              .filter(Boolean)
              .join(' a ')}
            .{' '}
          </b>
        )}
        Uzavřením se všechny výsledky uzamknou. Verzi už nepůjde znovu otevřít.
      </Note>
      <SelectField
        label="Konečný stav"
        value={status}
        onChange={(e) => choose(e.target.value)}
      >
        {Object.entries(versionLabel)
          .slice(1)
          .map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
      </SelectField>
      {status === 'deployed' && (
        <div className="split">
          <Input name="approver" label="Kdo nasazení schválil" />
          <Input type="date" name="approved" label="Datum schválení" />
        </div>
      )}
      <Submit
        label="Uzavřít verzi"
        cancel="Ponechat otevřenou"
        danger={n > 0 || left > 0}
      />
    </form>
  )
}
function TestList({ ids }) {
  const { tasks } = useApp(),
    [q, set] = useState('')
  const ts = tasks.filter(
    (t) => ids.includes(t.id) && match(t.name + ' ' + t.number, q),
  )
  return (
    <div className="form">
      <SearchBox value={q} set={set} label="Hledat scénář nebo číslo verze" />
      {ts.length ? <Tasks ts={ts} /> : <NotFound q={q} reset={() => set('')} />}
    </div>
  )
}
function Confirm({ type, item, kind, id, gid, vid, slot, on }) {
  const { send, tasks } = useApp()
  const t = tasks.find((t) => t.id === id)
  const view = {
    archive: () => ({
      text:
        kind === 'group'
          ? `Skupina „${item.name}“ i její scénáře se přestanou nabízet pro nové verze. Založené verze si své testy a výsledky ponechají.`
          : `Scénář „${item.name}“ se přestane nabízet pro nové verze. Založené verze si své testy a výsledky ponechají.`,
      data: { type: kind, id: item.id },
      label: kind === 'group' ? 'Archivovat skupinu' : 'Archivovat scénář',
      cancel: kind === 'group' ? 'Ponechat skupinu' : 'Ponechat scénář',
      done: kind === 'group' ? 'Skupina archivována' : 'Scénář archivován',
    }),
    dual: () => ({
      text:
        (gid ? 'Každý test skupiny' : 'Test') +
        ' budou muset nezávisle potvrdit dva lidé. Už zapsaný výsledek se skryje, dokud nepřibude druhý. Pro tuto verzi už nepůjde dvojí kontrolu vypnout.',
      data: gid ? { gid, vid } : taskID(t),
      label: 'Zapnout dvojí kontrolu',
      done: 'Dvojí kontrola zapnuta',
    }),
    blocker: () => ({
      text: on
        ? 'Test zůstane neúspěšný, ale přestane se počítat mezi blokry nasazení.'
        : 'Test se začne počítat mezi blokry nasazení.',
      data: { ...taskID(t), slot },
      label: on ? 'Zrušit označení' : 'Označit jako blokr',
      cancel: on ? 'Ponechat blokr' : 'Zpět',
      done: on ? 'Označení zrušeno' : 'Označeno jako blokr',
    }),
  }[type]()
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        send(type, view.data, view.done)
      }}
    >
      <p>{view.text}</p>
      <Submit label={view.label} cancel={view.cancel} />
    </form>
  )
}
function Test({ id }) {
  const { tasks, admin, name, me, open, send, time } = useApp()
  const t = tasks.find((t) => t.id === id)
  if (!t)
    return (
      <Empty title="Test není dostupný">
        Verze se mohla mezitím uzavřít nebo už test nepatří do vaší skupiny.
      </Empty>
    )
  const live = t.state === 'open',
    free = t.results.length < (t.dual ? 2 : 1)
  return (
    <div className="form">
      <Facts
        items={[
          ['Stav', <Outcome t={t} />],
          ['Verze', t.number],
          ['Skupina', t.group_name],
          [
            'Termín',
            live &&
              t.outcome === 'pending' &&
              `${stamp(deadline(t.started))}, ${remaining(t.started, time)}`,
          ],
          [
            'Hlavní tester',
            name(t.delegate1 || t.lead) + (t.delegate1 ? ' (delegováno)' : ''),
          ],
          [
            'Zástup',
            t.delegate2
              ? name(t.delegate2) + ' (delegováno)'
              : t.backups.map(name).join(', '),
          ],
        ]}
      />
      <Instructions t={t} />
      {!!t.dual && (
        <Note icon={EyeOff}>
          Dvojí kontrola, potvrzeno {t.results.length} ze 2.
          {t.blind && ' Výsledek se ukáže, až ho zapíšou oba testeři.'}
        </Note>
      )}
      {t.results.map((r) => (
        <div key={r.slot} className="result">
          <div className="result-head">
            <b>{r.name}</b>
            <span className="quiet">{stamp(r.time)}</span>
          </div>
          {!r.hidden && (
            <>
              <Details r={r} />
              {live && (me.editable || (admin && r.outcome === 'fail')) && (
                <div className="row flex">
                  {me.editable && (
                    <button onClick={() => open('edit', { id, slot: r.slot })}>
                      <Pencil aria-hidden="true" />
                      Upravit výsledek
                    </button>
                  )}
                  {admin && r.outcome === 'fail' && (
                    <button
                      onClick={() =>
                        open('blocker', { id, slot: r.slot, on: r.blocker })
                      }
                    >
                      <ShieldAlert aria-hidden="true" />
                      {r.blocker
                        ? 'Zrušit označení blokru'
                        : 'Označit jako blokr'}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      ))}
      {t.conflict && (
        <div className="result conflict">
          <h3>Výsledky testerů se liší</h3>
          {t.decision ? (
            <>
              <div className="result-head">
                <b>Rozhodnutí: {t.decision.name}</b>
                <span className="quiet">{stamp(t.decision.time)}</span>
              </div>
              <Details r={t.decision} />
            </>
          ) : t.can_resolve ? (
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault()
                send(
                  'resolve',
                  {
                    ...taskID(t),
                    note: fields(e).note,
                    slot: +e.nativeEvent.submitter.value,
                  },
                  'Rozhodnutí uloženo',
                )
              }}
            >
              <p>Který výsledek platí, rozhodujete vy.</p>
              <Input
                area
                name="note"
                label="Odůvodnění (nepovinné)"
                required={false}
              />
              <div className="row flex">
                {t.results.map((r) => (
                  <button value={r.slot} key={r.slot}>
                    <Mark k={r.outcome} />
                    Platí výsledek: {r.name},{' '}
                    {outcomeLabel[r.outcome].toLowerCase()}
                    {r.blocker ? ', blokr' : ''}
                  </button>
                ))}
              </div>
            </form>
          ) : (
            <p>O platném výsledku rozhodne {name(t.resolve_by)}.</p>
          )}
        </div>
      )}
      {(!t.blind || (live && admin)) && (
        <div className="row flex">
          {!t.blind && (
            <button onClick={() => open('history', { id })}>
              <History aria-hidden="true" />
              Historie
            </button>
          )}
          {live && admin && !t.dual && (
            <button onClick={() => open('dual', { id })}>
              <EyeOff aria-hidden="true" />
              Zapnout dvojí kontrolu
            </button>
          )}
          {live && admin && free && (
            <button onClick={() => open('assignment', { id })}>
              <UserRoundCheck aria-hidden="true" />
              Delegovat test
            </button>
          )}
        </div>
      )}
      {t.slot && <ResultForm t={t} slot={t.slot} />}
    </div>
  )
}
function Details({ r }) {
  if (!r) return null
  if (Array.isArray(r)) return r.map((x) => <Details key={x.slot} r={x} />)
  if (!r.outcome) return null
  return (
    <div className="details">
      <div className="row flex">
        <Outcome t={r} />
        {r.blocker && (
          <b className="bad with-icon">
            <ShieldAlert aria-hidden="true" />
            Blokr
          </b>
        )}
        {r.hd && (
          <a href={r.hd} rel="noreferrer" target="_blank">
            Požadavek v helpdesku <ExternalLink aria-label="(nové okno)" />
          </a>
        )}
      </div>
      {r.note && <p>{r.note}</p>}
      {r.files?.map((f) => (
        <a
          key={f.id}
          href={'/api/files/' + f.id}
          target="_blank"
          rel="noreferrer"
        >
          <Paperclip aria-hidden="true" />
          {f.name}
        </a>
      ))}
    </div>
  )
}
function Assignment({ id }) {
  const { send, tasks, users } = useApp()
  const t = tasks.find((t) => t.id === id),
    slots = (t.dual ? [1, 2] : [1]).filter(
      (x) => !t.results.some((r) => r.slot === x),
    )
  const [slot, pick] = useState(slots[0])
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        const uid = +fields(e).uid || null
        send(
          'delegate',
          { ...taskID(t), slot, uid },
          uid ? 'Test delegován' : 'Delegování zrušeno',
        )
      }}
    >
      {!!t.dual && (
        <SelectField
          label="Koho nahradit"
          value={slot}
          onChange={(e) => pick(+e.target.value)}
        >
          {slots.map((x) => (
            <option key={x} value={x}>
              {x === 1 ? 'Hlavního testera' : 'Zástup'}
            </option>
          ))}
        </SelectField>
      )}
      <SelectField
        label="Kdo test provede"
        hint="Delegování platí jen pro tento test v této verzi."
        name="uid"
        key={slot}
        defaultValue={t['delegate' + slot] || 0}
      >
        <option value={0}>Podle obsazení skupiny</option>
        {users
          .filter((u) => u.active && !t.results.some((r) => r.uid === u.id))
          .map((u) => (
            <option value={u.id} key={u.id}>
              {u.name}
            </option>
          ))}
      </SelectField>
      <Submit label="Uložit delegování" />
    </form>
  )
}
function EditResult({ id, slot }) {
  const { tasks } = useApp(),
    t = tasks.find((t) => t.id === id)
  if (!t || t.blind)
    return (
      <Empty title="Výsledek teď nejde upravit">
        U testu mezitím někdo zapnul dvojí kontrolu a výsledek je skrytý.
      </Empty>
    )
  return (
    <ResultForm slot={slot} t={t} r={t.results.find((r) => r.slot === slot)} />
  )
}
function ResultForm({ t, slot, r }) {
  const { send, busy } = useApp()
  const [fail, expand] = useState(r?.outcome === 'fail'),
    [keep, pick] = useState(r?.files.map((f) => f.id) || [])
  function save(e) {
    e.preventDefault()
    const outcome = e.nativeEvent.submitter.value
    if (outcome === 'fail' && !fail) {
      expand(true)
      return
    }
    const form = new FormData(e.currentTarget),
      data = new FormData()
    data.set(
      'data',
      JSON.stringify({
        ...taskID(t),
        slot,
        outcome,
        edit: !!r,
        keep,
        note: form.get('note'),
        hd: form.get('hd') || '',
        blocker: form.has('blocker'),
      }),
    )
    for (const f of form.getAll('images')) if (f.size) data.append('images', f)
    send('result', data, r ? 'Výsledek změněn' : 'Výsledek zapsán')
  }
  return (
    <form className="form result-form" onSubmit={save}>
      <Input
        area
        label="Poznámka (nepovinná)"
        maxLength={5000}
        name="note"
        required={false}
        defaultValue={r?.note}
      />
      {r?.files.length > 0 && (
        <fieldset>
          <legend>Ponechat snímky</legend>
          {r.files.map((f) => (
            <Choice
              key={f.id}
              checked={keep.includes(f.id)}
              onChange={() => pick(toggle(keep, f.id))}
            >
              {f.name}
            </Choice>
          ))}
        </fieldset>
      )}
      <FilePicker
        label="Přiložit snímky"
        hint="Nejvýše 5 snímků PNG, JPEG nebo WebP, každý do 5 MB. Bez údajů skutečných pacientů."
        name="images"
        accept="image/png,image/jpeg,image/webp"
        multiple
      />
      {fail && (
        <>
          <Input
            name="hd"
            type="url"
            maxLength={1000}
            defaultValue={r?.hd}
            label="Odkaz na požadavek v helpdesku"
            hint="Chybu nejdřív nahlaste v helpdesku a sem vložte adresu požadavku."
            placeholder="https://"
            autoFocus={!r}
          />
          <Choice name="blocker" defaultChecked={r?.blocker}>
            Chyba je blokr
            <small>verze se s ní nemá nasadit</small>
          </Choice>
        </>
      )}
      <div className="verdict">
        <h3>{r ? 'Nový výsledek' : 'Jak test dopadl?'}</h3>
        <div className="row flex">
          {fail ? (
            <>
              <button className="fail" disabled={busy} value="fail">
                <X aria-hidden="true" />
                {r ? 'Uložit jako neúspěšný' : 'Zapsat jako neúspěšný'}
              </button>
              <button type="button" onClick={() => expand(false)}>
                Zvolit jiný výsledek
              </button>
            </>
          ) : (
            <>
              <button className="pass" disabled={busy} value="pass">
                <Check aria-hidden="true" />
                Úspěšný
              </button>
              <button className="fail" disabled={busy} value="fail">
                <X aria-hidden="true" />
                Neúspěšný
              </button>
              <button disabled={busy} value="unable">
                <Ban aria-hidden="true" />
                Nelze otestovat
              </button>
            </>
          )}
        </div>
        {!fail && (
          <small>
            Úspěšný a Nelze otestovat se zapíše hned. U neúspěšného ještě
            doplníte odkaz na helpdesk.
          </small>
        )}
      </div>
    </form>
  )
}
function HistoryView({ id }) {
  const { name, err } = useApp(),
    [events, set] = useState(null)
  useEffect(() => {
    request('history/' + id)
      .then(set)
      .catch((e) => {
        err(e.message)
        set(false)
      })
  }, [id])
  if (events === false) return null
  if (!events) return <p>Načítám historii…</p>
  if (!events.length)
    return (
      <Empty title="Zatím beze změn">
        Zapíše se sem každý výsledek, jeho úprava i delegování.
      </Empty>
    )
  return (
    <ol className="history">
      {events.map((h) => (
        <li key={h.id}>
          <div className="result-head">
            <b>{eventLabel[h.action] || h.action}</b>
            <span className="quiet">
              {h.name}, {stamp(h.created)}
            </span>
          </div>
          {h.action === 'Delegování' ? (
            <p>
              Provede {h.new ? name(h.new) : 'tester podle obsazení skupiny'},
              předtím {h.old ? name(h.old) : 'tester podle obsazení skupiny'}.
            </p>
          ) : (
            <>
              {h.old && (
                <div>
                  <small>Původně</small>
                  <Details r={h.old} />
                </div>
              )}
              {h.new && (
                <div>
                  {h.old && <small>Nově</small>}
                  <Details r={h.new} />
                </div>
              )}
            </>
          )}
        </li>
      ))}
    </ol>
  )
}
createRoot(document.getElementById('root')).render(<App />)
