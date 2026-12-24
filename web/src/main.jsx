import React, {
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  ListChecks,
  Layers,
  Users,
  Boxes,
  BookOpenCheck,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Plus,
  Download,
  LogOut,
  KeyRound,
  Menu,
  X,
  CalendarDays,
  Clock3,
  Box,
  GitBranch,
  ShieldAlert,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Bed,
  FlaskConical,
  Pill,
  ScanLine,
  ClipboardList,
  HeartPulse,
  Files,
  Folder,
  Pencil,
  Trash2,
  TriangleAlert,
  CheckCircle2,
  XCircle,
  Ban,
  FileText,
  LockKeyhole,
  EyeOff,
  UserRoundCheck,
  History,
  ExternalLink,
  ArrowRight,
  Paperclip,
  CircleHelp,
} from 'lucide-react'
import './style.css'
import Illustration from './Illustration'

const ctx = createContext(null),
  useApp = () => useContext(ctx)
const labels = {
  pass: 'Úspěšné',
  fail: 'Neúspěšné',
  unable: 'Nelze otestovat',
  pending: 'Neprovedené',
}
const singular = {
  pass: 'Úspěšný',
  fail: 'Neúspěšný',
  unable: 'Nelze otestovat',
  pending: 'Neprovedeno',
}
const role = { admin: 'Administrátor', tester: 'Tester', viewer: 'Dohled' }
const states = {
  open: 'Otevřená',
  deployed: 'Nasazená',
  rejected: 'Zamítnutá',
  withdrawn: 'Stažená',
}
const colors = {
  pass: '#19b586',
  fail: '#f46469',
  unable: '#f9ae3d',
  pending: '#cbd5e3',
}
const outcomes = Object.keys(labels)
const tabs = {
  Dashboard: LayoutDashboard,
  'Moje fronta': ListChecks,
  Verze: Layers,
  Scénáře: BookOpenCheck,
  Skupiny: Boxes,
  Uživatelé: Users,
}
const format = (t, short = false) =>
  new Date(t * 1000)
    .toLocaleString('cs-CZ', {
      timeZone: 'Europe/Prague',
      day: 'numeric',
      month: 'numeric',
      year: short ? undefined : 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    .replace(' v ', ', ')
const due = (v) => format(v.created + 172800)
const dueDate = (v) =>
  new Date((v.created + 172800) * 1000).toLocaleDateString('cs-CZ', {
    timeZone: 'Europe/Prague',
  })
const day = (s) => new Date(s).toLocaleDateString('cs-CZ')
const count = (ts, k) => ts.filter((t) => t.outcome === k).length
const percent = (ts) =>
  ts.length
    ? Math.round((100 * (ts.length - count(ts, 'pending'))) / ts.length)
    : 0
const blocks = (ts) => ts.filter((t) => t.blocker).length
const match = (s, q) =>
  s.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())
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
  )
  const result = await resp
    .json()
    .catch(() => ({ error: 'Server je nedostupný.' }))
  if (!resp.ok)
    throw Object.assign(new Error(result.error), {
      status: resp.status,
      demo: result.demo,
    })
  return result
}
function Brand() {
  return (
    <div className="brand">
      <svg width="37" height="38" viewBox="0 0 40 40" fill="#2664ed">
        <path
          d="M2 28 20 18 38 28Q40 29 38 31L22 39Q20 40 18 39L2 31Q0 29 2 28"
          fill="#1942b7"
        />
        <path
          d="M2 19 20 9 38 19Q40 20 38 22L22 30Q20 31 18 30L2 22Q0 20 2 19"
          fill="#3676fd"
          stroke="white"
          strokeWidth="1.7"
        />
        <path
          d="M2 10 18 2Q20 1 22 2L38 10Q40 12 38 13L22 21Q20 22 18 21L2 13Q0 12 2 10"
          stroke="white"
          strokeWidth="1.6"
        />
      </svg>
      <div>
        Release Manager<small>NIS Chameleon</small>
      </div>
    </div>
  )
}
function App() {
  const [s, set] = useState(null),
    [error, err] = useState(''),
    [msg, notify] = useState(''),
    [busy, wait] = useState(false)
  const [page, go] = useState('Dashboard'),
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
      }
    } catch (e) {
      if (i !== sequence.current) return
      if (e.status === 401) {
        set(false)
        setDemo(e.demo)
        navigate('Dashboard')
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
    document.body.style.overflow = 'hidden'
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
  if (s === null) return <div className="center">{error || 'Načítání…'}</div>
  if (!s)
    return (
      <main className="center">
        <form
          className="card login form"
          onSubmit={(e) => {
            e.preventDefault()
            send('login', fields(e), '')
          }}
        >
          <Brand />
          <h2>Přihlášení</h2>
          <Input
            label="Přihlašovací jméno"
            name="login"
            autoComplete="username"
          />
          <Input
            label="Heslo"
            type="password"
            name="password"
            autoComplete="current-password"
          />
          {error && <div className="error">{error}</div>}
          <button disabled={busy} className="primary">
            Přihlásit se <ArrowRight />
          </button>
          {demo && (
            <p>
              Ukázka • admin, tester2 nebo dohled
              <br />
              Heslo Chameleon123!
            </p>
          )}
        </form>
      </main>
    )
  const { me } = s,
    admin = me.roles.includes('admin'),
    tester = me.roles.includes('tester'),
    report = admin || me.roles.includes('viewer')
  const name = (id) => s.users.find((u) => u.id === id)?.name || '–'
  const queue = s.tasks.filter((t) => t.slot || t.can_resolve)
  const family = s.versions
    .filter((v) => v.id === s.current || v.parent === s.current)
    .reverse()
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
  }
  return (
    <ctx.Provider value={value}>
      {nav && <div className="veil" onClick={() => show(false)} />}
      <aside className={nav ? 'shown' : ''}>
        <Brand />
        <nav>
          {Object.entries(tabs).map(([p, I], i) => {
            if (
              (i === 1 && !tester && !queue.length) ||
              (i === 2 && !admin) ||
              (i >= 3 && !admin && (!tester || i > 3))
            )
              return null
            return (
              <React.Fragment key={p}>
                {i === 3 && <div className="section">Správa</div>}
                <button
                  onClick={() => navigate(p)}
                  className={page === p ? 'selected' : ''}
                >
                  <I />
                  {p}
                  {i === 1 && queue.length > 0 && (
                    <b className="badge">{queue.length}</b>
                  )}
                </button>
              </React.Fragment>
            )
          })}
        </nav>
        <div className="bottom">
          <Illustration />
          <button
            className="help"
            onClick={() => {
              show(false)
              open('help')
            }}
          >
            <CircleHelp />
            Nápověda
          </button>
          <button
            className="profile"
            onClick={() => {
              show(false)
              open('account')
            }}
          >
            <span className="avatar">{initials(me.name)}</span>
            <span>
              {me.name}
              <small>{role[me.roles[0]]}</small>
            </span>
            <ChevronDown />
          </button>
        </div>
      </aside>
      <div className="mobile">
        <button onClick={() => show(true)}>
          <Menu />
        </button>
        <Brand />
      </div>
      <main className="content">
        <div className="wrap">
          {error && !modal && <div className="error">{error}</div>}
          {page === 'Dashboard' ? (
            <Dashboard />
          ) : page === 'Moje fronta' ? (
            <Queue />
          ) : (
            <Manage page={page} key={page} />
          )}
        </div>
      </main>
      {modal && (
        <Dialog key={stack.length + modal.type} back={stack.length > 1} />
      )}
      {msg && (
        <div className="toast" role="status">
          <CheckCircle2 />
          {msg}
        </div>
      )}
    </ctx.Provider>
  )
}
function Title({ children, actions }) {
  return (
    <header>
      <h1>{children}</h1>
      <div className="row actions">{actions}</div>
    </header>
  )
}
function Input({ label, area, ...props }) {
  const Tag = area ? 'textarea' : 'input'
  return (
    <label>
      {label}
      <Tag required maxLength={area ? 4000 : 150} {...props} />
    </label>
  )
}
function Empty({ children }) {
  return <div className="empty">{children}</div>
}
function GroupIcon({ group }) {
  const options = [
    [/ambul/i, Stethoscope, '#2464ec'],
    [/hospital|lůž/i, Bed, '#7e51d9'],
    [/lab/i, FlaskConical, '#079a8b'],
    [/medika|lé[kč]/i, Pill, '#df821f'],
    [/radio/i, ScanLine, '#e15486'],
    [/vykaz|pojišť/i, ClipboardList, '#357dc3'],
    [/opera/i, HeartPulse, '#dc5961'],
    [/dokument/i, Files, '#7655be'],
  ]
  const [, Icon, c] = options.find(([r]) => r.test(group)) || [
    null,
    Folder,
    '#357dc3',
  ]
  return (
    <span className="groupIcon" style={{ background: c + '12', color: c }}>
      <Icon />
    </span>
  )
}
function Status({ state }) {
  return (
    <span className={'status ' + state}>
      <i />
      {states[state]}
    </span>
  )
}
function Outcome({ t }) {
  return (
    <span className={'status ' + (t.late ? 'late' : t.outcome)}>
      <i />
      {t.late
        ? 'Po termínu'
        : t.conflict && !t.decision
          ? 'Rozpor'
          : singular[t.outcome]}
    </span>
  )
}
function Bar({ ts }) {
  return (
    <div className="bar">
      {outcomes.map((k) => {
        const n = count(ts, k)
        return n ? (
          <span
            key={k}
            style={{ flex: n, background: colors[k] }}
            title={labels[k] + ' • ' + n}
          />
        ) : null
      })}
    </div>
  )
}
function Ring({ ts }) {
  let pos = 0
  const pct = percent(ts)
  return (
    <div className="ring">
      <svg viewBox="0 0 160 160">
        {outcomes.map((k) => {
          const n = (count(ts, k) / ts.length) * 100,
            start = pos
          pos += n
          return n > 0 ? (
            <circle
              key={k}
              cx="80"
              cy="80"
              r="70"
              pathLength="100"
              fill="none"
              stroke={colors[k]}
              strokeWidth="17"
              strokeDasharray={
                Math.max(0.15, n - (n === 100 ? 0 : 0.65)) + ' 100'
              }
              strokeDashoffset={-start}
              transform="rotate(-90 80 80)"
            />
          ) : null
        })}
      </svg>
      <div>
        <strong>{pct} %</strong>
        <small>Dokončeno</small>
      </div>
    </div>
  )
}
function Export({ vid }) {
  return (
    <a className="btn" href={'/api/report/' + vid}>
      <Download />
      Exportovat PDF
    </a>
  )
}
function NewVersion() {
  const { open } = useApp()
  return (
    <button className="primary" onClick={() => open('version')}>
      <Plus />
      Nová verze
    </button>
  )
}
function VersionItem({ v }) {
  const { open } = useApp(),
    Icon = v.parent ? GitBranch : Box
  return (
    <button className="version" onClick={() => open('release', { id: v.id })}>
      <span className={'cube ' + (v.parent ? 'branch' : '')}>
        <Icon />
      </span>
      <span className="vname">
        {v.number}
        <small>{v.parent ? 'Přírůstková' : 'Hlavní'}</small>
      </span>
      <Status state={v.status} />
      <span className="deadline" title={'Termín testování ' + due(v)}>
        <CalendarDays />
        {dueDate(v)}
      </span>
      <ChevronRight className="chev" />
    </button>
  )
}
function Dashboard() {
  const { admin, report, current, family, tasks, open, navigate } = useApp()
  const [version, select] = useState(0),
    [filter, setFilter] = useState(''),
    [show, more] = useState(false)
  const vid = family.some((v) => v.id === version) ? version : 0
  const ts = tasks.filter((t) =>
    vid ? t.vid === vid : family.some((v) => v.id === t.vid),
  )
  const n = blocks(ts),
    late = ts.filter((t) => t.late).length
  const visible = ts.filter(
    (t) =>
      !filter ||
      t.outcome === filter ||
      (filter === 'blocker' && t.blocker) ||
      (filter === 'late' && t.late) ||
      (filter === 'dual' && t.dual),
  )
  const list = (ts, title) => open('list', { ids: ts.map((t) => t.id), title })
  const groups = grouped(visible)
  return (
    <>
      <Title
        actions={
          <>
            {report && current && <Export vid={current} />}
            {admin && <NewVersion />}
          </>
        }
      >
        Dashboard
      </Title>
      {!current ? (
        <div className="card welcome">
          <Box />
          <h2>Zatím tu není žádná verze</h2>
          {admin ? (
            <>
              <p>
                Vytvořte účty testerů, skupiny a scénáře. Potom založte hlavní
                verzi.
              </p>
              <div className="row">
                {['Uživatelé', 'Skupiny', 'Scénáře'].map((p) => (
                  <button key={p} onClick={() => navigate(p)}>
                    {p}
                    <ChevronRight />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p>Po založení verze se zde objeví průběh testování.</p>
          )}
        </div>
      ) : (
        <>
          <section className="overview">
            <article className="card summary">
              <div className="spread">
                <h2>Průběh testování</h2>
                <span className="muted">{ts.length} testů</span>
              </div>
              <div className="chart">
                <Ring ts={ts} />
                <div className="legend">
                  {outcomes.map((k) => (
                    <button
                      key={k}
                      onClick={() =>
                        list(
                          ts.filter((t) => t.outcome === k),
                          labels[k],
                        )
                      }
                    >
                      <i style={{ background: colors[k] }} />
                      {labels[k]}
                      <b>{count(ts, k)}</b>
                    </button>
                  ))}
                </div>
              </div>
              <div className="summaryFoot">
                <button
                  onClick={() =>
                    list(
                      ts.filter((t) => t.blocker),
                      'Blokry nasazení',
                    )
                  }
                  className="link"
                >
                  <ShieldAlert className="red" />
                  Blokry nasazení{' '}
                  <b className={n ? 'badCount' : 'badge'}>{n}</b>
                  <ChevronRight className="chev" />
                </button>
                {late > 0 && (
                  <button
                    className="link red"
                    onClick={() =>
                      list(
                        ts.filter((t) => t.late),
                        'Po termínu',
                      )
                    }
                  >
                    <Clock3 />
                    {late} po termínu
                  </button>
                )}
              </div>
            </article>
            <article className="card releases">
              <div className="spread">
                <h2>Přehled verzí</h2>
                {admin && (
                  <button
                    className="link blue"
                    onClick={() => navigate('Verze')}
                  >
                    Všechny verze
                    <ArrowRight />
                  </button>
                )}
              </div>
              <div className="versionList">
                {family.map((v) => (
                  <VersionItem key={v.id} v={v} />
                ))}
              </div>
            </article>
          </section>
          <section className="card stats">
            <div className="spread statsTop">
              <h2>Testování podle skupin</h2>
              <div className="row">
                <div className="selectWrap">
                  <Layers />
                  <select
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
                  </select>
                  <ChevronDown />
                </div>
                <button
                  onClick={() => more(!show)}
                  className={filter || show ? 'tint' : ''}
                >
                  <SlidersHorizontal />
                  Filtry{filter ? ' (1)' : ''}
                </button>
              </div>
            </div>
            {show && (
              <div className="filters">
                {Object.entries({
                  '': 'Vše',
                  ...labels,
                  blocker: 'Blokry',
                  late: 'Po termínu',
                  dual: 'Dvojí kontrola',
                }).map(([k, l]) => (
                  <button
                    key={k}
                    className={filter === k ? 'tint' : ''}
                    onClick={() => setFilter(k)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            )}
            <div className="table">
              <div className="tr th">
                <span>Skupina</span>
                <span>Průběh</span>
                {outcomes.map((k) => (
                  <span key={k}>
                    <i style={{ background: colors[k] }} />
                    {labels[k]}
                  </span>
                ))}
                <span>Blokry</span>
                <span />
              </div>
              {groups.map((tests) => {
                const g = tests[0],
                  all = ts.filter((t) => t.gid === g.gid)
                return (
                  <button
                    className="tr"
                    key={g.gid}
                    onClick={() => list(tests, g.group_name)}
                  >
                    <span>
                      <GroupIcon group={g.group_name} />
                      <span className="groupLabel">
                        {g.group_name}
                        <span className="mobileCounts">
                          {outcomes.map((k) => (
                            <small
                              key={k}
                              className={
                                k === 'pending' && all.some((t) => t.late)
                                  ? 'red'
                                  : ''
                              }
                            >
                              <i style={{ background: colors[k] }} />
                              {count(all, k)}
                            </small>
                          ))}
                        </span>
                      </span>
                    </span>
                    <span className="progress">
                      <Bar ts={all} />
                      <b>{percent(all)} %</b>
                    </span>
                    {outcomes.map((k) => (
                      <span
                        key={k}
                        className={
                          k === 'pending' && all.some((t) => t.late)
                            ? 'red'
                            : ''
                        }
                      >
                        {count(all, k)}
                      </span>
                    ))}
                    <span>
                      {blocks(all) ? (
                        <b className="badCount">{blocks(all)}</b>
                      ) : (
                        <em>–</em>
                      )}
                    </span>
                    <ChevronRight className="chev" />
                  </button>
                )
              })}
            </div>
            {!groups.length && <Empty>Výběru neodpovídají žádné testy.</Empty>}
          </section>
        </>
      )}
    </>
  )
}
function SearchBox({ value, set, placeholder = 'Hledat scénář…' }) {
  return (
    <div className="search">
      <Search />
      <input
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  )
}
function Queue() {
  const { queue, versions } = useApp()
  const [q, set] = useState(''),
    [vid, select] = useState(0)
  const ts = queue.filter(
    (t) => (!vid || t.vid === vid) && match(t.name + ' ' + t.group_name, q),
  )
  return (
    <>
      <Title>Moje fronta</Title>
      <div className="row mb">
        <SearchBox value={q} set={set} />
        <select value={vid} onChange={(e) => select(+e.target.value)}>
          <option value={0}>Všechny verze</option>
          {versions
            .filter((v) => v.status === 'open')
            .map((v) => (
              <option key={v.id} value={v.id}>
                {v.number}
              </option>
            ))}
        </select>
      </div>
      {grouped(ts).map((group) => (
        <section className="card block" key={group[0].gid}>
          <h2 className="row">
            <GroupIcon group={group[0].group_name} />
            {group[0].group_name}
            <b className="badge">{group.length}</b>
          </h2>
          <Tasks ts={group} />
        </section>
      ))}
      {!ts.length && (
        <Empty>
          {queue.length ? 'Nic nenalezeno.' : 'Nemáte žádné čekající testy.'}
        </Empty>
      )}
    </>
  )
}
function Tasks({ ts }) {
  const { open } = useApp()
  return (
    <div className="tasks">
      {ts.map((t) => (
        <button
          key={t.id}
          className="item"
          onClick={() => open('test', { id: t.id })}
        >
          <b className="badge">{t.number}</b>
          <span className="grow">
            {t.name}
            <small>
              {t.group_name}
              {t.dual ? ' · Dvojí kontrola' : ''}
              {t.outcome === 'pending'
                ? ' · Do ' + format(t.started + 172800)
                : ''}
            </small>
          </span>
          {t.blocker && <ShieldAlert className="red" />}
          <Outcome t={t} />
          <ChevronRight className="chev" />
        </button>
      ))}
      {!ts.length && <Empty>Žádné testy</Empty>}
    </div>
  )
}
function Manage({ page }) {
  const { admin, open, users, groups, scenarios, versions, name } = useApp()
  const [q, set] = useState(''),
    [gid, select] = useState(0)
  const [add, type] = {
    Verze: ['Nová verze', 'version'],
    Skupiny: ['Nová skupina', 'group'],
    Uživatelé: ['Nový uživatel', 'user'],
    Scénáře: ['Nový scénář', 'scenario'],
  }[page]
  const entries = {
    version: versions,
    group: groups,
    user: users,
    scenario: scenarios,
  }[type]
  const list = entries.filter(
    (item) =>
      (!gid || item.gid === gid) &&
      match((item.name || item.number) + ' ' + (item.login || ''), q),
  )
  return (
    <>
      <Title
        actions={
          <button className="primary" onClick={() => open(type, { gid })}>
            <Plus />
            {add}
          </button>
        }
      >
        {page}
      </Title>
      <div className="row mb">
        <SearchBox value={q} set={set} placeholder="Hledat…" />
        {type === 'scenario' && (
          <select value={gid} onChange={(e) => select(+e.target.value)}>
            <option value={0}>Všechny skupiny</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="card block">
        {list.map((item) => {
          const { id } = item
          if (type === 'version') return <VersionItem v={item} key={id} />
          const sub =
            type === 'group'
              ? 'Hlavní tester – ' +
                name(item.lead) +
                '  ·  Zástupy – ' +
                item.backups.map(name).join(', ')
              : type === 'user'
                ? item.login +
                  '  ·  ' +
                  item.roles.map((r) => role[r]).join(', ') +
                  (item.editable ? '  ·  Úpravy výsledků' : '') +
                  (item.active ? '' : '  ·  Neaktivní')
                : groups.find((g) => g.id === item.gid)?.name
          return (
            <div key={id} className="row manage">
              <button
                className="item grow"
                onClick={() => open(type, { item })}
              >
                {type === 'group' ? (
                  <GroupIcon group={item.name} />
                ) : type === 'user' ? (
                  <span className="avatar">{initials(item.name)}</span>
                ) : (
                  <FileText />
                )}
                <span className="grow">
                  {item.name}
                  <small>{sub}</small>
                </span>
                {type === 'scenario' ? <ChevronRight /> : <Pencil />}
              </button>
              {admin && type !== 'user' && (
                <button
                  className="icon"
                  title="Archivovat"
                  onClick={() => open('archive', { item, kind: type })}
                >
                  <Trash2 />
                </button>
              )}
            </div>
          )
        })}
        {!list.length && (
          <Empty>
            {q ? 'Nic nenalezeno.' : 'Zatím zde nejsou žádné záznamy.'}
          </Empty>
        )}
      </div>
    </>
  )
}
function Dialog({ back }) {
  const { modal: m, close, error, busy, load, err } = useApp()
  const titles = {
    user: m.item ? 'Správa účtu' : 'Nový uživatel',
    scenario: m.item ? 'Detail scénáře' : 'Nový scénář',
    group: m.item ? 'Obsazení skupiny' : 'Nová skupina',
    archive: 'Archivovat záznam?',
    version: 'Nová verze',
    release: 'Detail verze',
    close: 'Uzavřít verzi',
    list: m.title,
    test: 'Detail testu',
    account: 'Můj účet',
    password: 'Změna hesla',
    history: 'Historie změn',
    edit: 'Upravit výsledek',
    assignment: 'Delegování testera',
    dual: 'Aktivovat dvojí kontrolu?',
    help: 'Nápověda',
    blocker: 'Překvalifikování blokru',
  }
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
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => e.preventDefault()}
      className={
        ['release', 'test', 'list', 'version', 'history'].includes(m.type)
          ? 'wide'
          : ''
      }
      onClick={(e) => {
        if (e.target === ref.current && !busy) close()
      }}
    >
      <div className="dialogBody">
        <div className="spread dialogHeader">
          <h2 className="row">
            {back && (
              <button className="icon" aria-label="Zpět" onClick={close}>
                <ChevronLeft />
              </button>
            )}
            {titles[m.type]}
          </h2>
          <button className="icon" aria-label="Zavřít" onClick={close}>
            <X />
          </button>
        </div>
        {error && (
          <div className="error">
            {error}{' '}
            <button
              className="link"
              onClick={() => {
                err('')
                load()
              }}
            >
              Obnovit data
            </button>
          </div>
        )}
        <View {...m} />
      </div>
    </dialog>
  )
}
function Submit({ label = 'Uložit' }) {
  const { busy, close } = useApp()
  return (
    <footer>
      <button type="button" onClick={close}>
        Zrušit
      </button>
      <button disabled={busy} className="primary">
        {label}
      </button>
    </footer>
  )
}
function Choice({ children, ...props }) {
  return (
    <label className="check">
      <input type="checkbox" {...props} />
      {children}
    </label>
  )
}
function Account() {
  const { me, open, send, demo } = useApp()
  return (
    <div className="form">
      <h3>
        {me.name} · {me.login}
      </h3>
      <div>{me.roles.map((r) => role[r]).join(', ')}</div>
      {demo && <p>Ukázková databáze · Vkládejte jen fiktivní údaje.</p>}
      <button onClick={() => open('password')}>
        <KeyRound />
        Změnit heslo
      </button>
      <button onClick={() => send('logout', {}, '')}>
        <LogOut />
        Odhlásit se
      </button>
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
      <PasswordInput />
      <Submit />
    </form>
  )
}
function PasswordInput({ optional = false }) {
  return (
    <Input
      label={
        (optional ? 'Nové heslo (prázdné ponechá stávající)' : 'Heslo') +
        ' · min. 12 znaků'
      }
      type="password"
      name="password"
      autoComplete="new-password"
      minLength={12}
      maxLength={256}
      required={!optional}
    />
  )
}
function Help() {
  return (
    <div className="form text">
      <h3>Testování NIS Chameleon</h3>
      <p>
        V části Moje fronta vyberte test. Proveďte všechny kroky na testovací
        databázi, případně přiložte snímek a potvrďte výsledek. Neúspěšný test
        vyžaduje odkaz na požadavek v helpdesku.
      </p>
      <h3>Dvojí kontrola</h3>
      <p>
        Hlavní tester a zástup zapisují výsledek nezávisle. Při rozporu najde
        pověřený tester úkol k rozhodnutí ve své frontě.
      </p>
      <h3>Verze a termíny</h3>
      <p>
        Na testování je 48 hodin. Časy odpovídají pásmu Evropa/Praha. Dashboard
        uvádí poslední hlavní verzi a její opravy. PDF obsahuje celou tuto sadu
        bez ohledu na filtr.
      </p>
      <h3>Správa</h3>
      <p>
        Administrátor založí účty, přiřadí testery do skupin a přidá scénáře. V
        detailu verze může nastavit dvojí kontrolu podle skupin, exportovat
        report nebo verzi uzavřít. Jednotlivé testy lze delegovat v detailu
        testu.
      </p>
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
        send('users', {
          ...d,
          id: u?.id,
          roles,
          editable: !!d.editable,
          active: !!d.active,
        })
      }}
    >
      <Input label="Jméno a příjmení" name="name" defaultValue={u?.name} />
      <Input
        label="Přihlašovací jméno"
        name="login"
        maxLength={64}
        defaultValue={u?.login}
        autoComplete="off"
      />
      <PasswordInput optional={!!u} />
      <strong>Role</strong>
      <div className="row flex">
        {Object.entries(role).map(([k, v]) => (
          <Choice
            key={k}
            checked={roles.includes(k)}
            onChange={() => pick(toggle(roles, k))}
          >
            {v}
          </Choice>
        ))}
      </div>
      <Choice name="editable" defaultChecked={u?.editable}>
        Smí měnit potvrzené výsledky
      </Choice>
      <Choice name="active" defaultChecked={u?.active ?? true}>
        Aktivní účet
      </Choice>
      <Submit />
    </form>
  )
}
function GroupForm({ item: g }) {
  const { users, send } = useApp()
  const testers = users.filter((u) => u.roles.includes('tester') && u.active)
  const [lead, choose] = useState(g?.lead || testers[0]?.id),
    [backups, pick] = useState(g?.backups || [])
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        send('groups', { ...fields(e), id: g?.id, lead, backups })
      }}
    >
      {g ? <h3>{g.name}</h3> : <Input label="Název skupiny" name="name" />}
      {testers.length < 2 ? (
        <p>Nejdříve vytvořte alespoň dva aktivní účty s rolí tester.</p>
      ) : (
        <>
          <label>
            Hlavní tester
            <select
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
            </select>
          </label>
          <strong>Zástupy</strong>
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
          <Submit />
        </>
      )}
    </form>
  )
}
function Instructions({ t }) {
  return (
    <div className="instructions">
      {[
        ['Popis', t.description],
        ['Kroky', t.steps],
        ['Očekávaný výsledek', t.expected],
      ].map(([k, v]) => (
        <div key={k}>
          <strong>{k}</strong>
          <p>{v}</p>
        </div>
      ))}
    </div>
  )
}
function Scenario({ item, gid }) {
  const { groups, send } = useApp()
  if (item)
    return (
      <>
        <h3>{item.name}</h3>
        <Instructions t={item} />
      </>
    )
  return groups.length ? (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        const d = fields(e)
        send('scenarios', { ...d, gid: +d.gid }, 'Scénář přidán')
      }}
    >
      <label>
        Skupina
        <select name="gid" defaultValue={gid || groups[0].id}>
          {groups.map((g) => (
            <option value={g.id} key={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <Input label="Název scénáře" name="name" />
      <Input area label="Popis" name="description" />
      <Input area label="Kroky" name="steps" maxLength={8000} />
      <Input area label="Očekávaný výsledek" name="expected" />
      <Submit label="Přidat scénář" />
    </form>
  ) : (
    <p>Pro přidání scénáře potřebujete skupinu.</p>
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
        send(
          'versions',
          { number: fields(e).number, parent: parent || null, cases },
          'Verze založena',
        )
      }}
    >
      <div className="split">
        <Input
          label="Číslo verze"
          name="number"
          placeholder="např. 678"
          pattern="[0-9]{3}"
          inputMode="numeric"
          maxLength={3}
        />
        <label>
          Typ verze
          <select
            value={parent ? 'patch' : 'main'}
            onChange={(e) => change(e.target.value === 'main' ? 0 : current)}
          >
            <option value="main">Hlavní</option>
            <option value="patch" disabled={!current}>
              Přírůstková
            </option>
          </select>
        </label>
      </div>
      {parent ? (
        <>
          <label>
            Hlavní verze
            <select value={parent} onChange={(e) => change(+e.target.value)}>
              {mains.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.number}
                </option>
              ))}
            </select>
          </label>
          <strong>
            Rozsah testování · {cases.length} z {scenarios.length}
          </strong>
          <p>Předvybrány jsou blokry hlavní verze. Výběr můžete upravit.</p>
          <div className="picker">
            {groups.map((g) => {
              const items = scenarios.filter((s) => s.gid === g.id),
                ids = items.map((s) => s.id),
                n = ids.filter((i) => cases.includes(i)).length
              if (!ids.length) return null
              return (
                <details key={g.id}>
                  <summary>
                    {g.name} · {n}/{ids.length}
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
                    Celá skupina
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
        </>
      ) : (
        <p>
          Hlavní verze bude obsahovat všechny aktivní scénáře (
          {scenarios.length}).
        </p>
      )}
      <div className="hint">
        <Clock3 />
        Termín testování je 48 hodin od založení.
      </div>
      <Submit label="Založit verzi" />
    </form>
  )
}
function Release({ id }) {
  const { versions, tasks, admin, open, report } = useApp()
  const v = versions.find((v) => v.id === id),
    ts = tasks.filter((t) => t.vid === id)
  const [gid, select] = useState(0),
    [q, set] = useState('')
  const editable = admin && v.status === 'open'
  return (
    <div className="form">
      <div className="spread">
        <h2>
          {v.parent ? 'Přírůstková' : 'Hlavní'} verze {v.number}
        </h2>
        <Status state={v.status} />
      </div>
      <p>
        {v.parent
          ? 'Hlavní verze ' +
            versions.find((x) => x.id === v.parent)?.number +
            ' · '
          : ''}
        Založeno {format(v.created)}
        <br />
        Termín testování {due(v)}
      </p>
      {v.approver && (
        <div className="hint">
          <LockKeyhole />
          Schválil/a {v.approver} dne {day(v.approved)}
        </div>
      )}
      <div className="row flex">
        {report && <Export vid={v.parent || id} />}
        {editable && (
          <button onClick={() => open('close', { id })}>
            <LockKeyhole />
            Uzavřít verzi
          </button>
        )}
      </div>
      <div className="row flex">
        <SearchBox value={q} set={set} />
        <select
          className="grow"
          value={gid}
          onChange={(e) => select(+e.target.value)}
        >
          <option value={0}>Všechny skupiny</option>
          {grouped(ts).map(([t]) => (
            <option key={t.gid} value={t.gid}>
              {t.group_name}
            </option>
          ))}
        </select>
      </div>
      {editable && gid > 0 && (
        <button onClick={() => open('dual', { vid: id, gid })}>
          <EyeOff />
          Dvojí kontrola pro celou skupinu
        </button>
      )}
      <Tasks
        ts={ts.filter((t) => (!gid || gid === t.gid) && match(t.name, q))}
      />
    </div>
  )
}
function CloseForm({ id }) {
  const { send, versions, tasks } = useApp(),
    [status, choose] = useState('deployed')
  const ts = tasks.filter((t) => t.vid === id)
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        send('close', { ...fields(e), id, status }, 'Verze uzavřena')
      }}
    >
      <h3>Verze {versions.find((v) => v.id === id).number}</h3>
      <div className="hint warn">
        <TriangleAlert />
        Uzavření je nevratné. Blokry – {blocks(ts)}, neprovedené testy –{' '}
        {count(ts, 'pending')}.
      </div>
      <label>
        Konečný stav
        <select value={status} onChange={(e) => choose(e.target.value)}>
          {Object.entries(states)
            .slice(1)
            .map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
        </select>
      </label>
      {status === 'deployed' && (
        <>
          <Input name="approver" label="Jméno schvalovatele" />
          <Input type="date" name="approved" label="Datum schválení" />
        </>
      )}
      <Submit label="Uzavřít a uzamknout" />
    </form>
  )
}
function TestList({ ids }) {
  const { tasks } = useApp(),
    [q, set] = useState('')
  return (
    <>
      <div className="mb">
        <SearchBox value={q} set={set} />
      </div>
      <Tasks
        ts={tasks.filter(
          (t) => ids.includes(t.id) && match(t.name + ' ' + t.number, q),
        )}
      />
    </>
  )
}
function Confirm({ type, item, kind, id, gid, vid, slot }) {
  const { send, tasks } = useApp()
  const t = tasks.find((t) => t.id === id)
  const [msg, data, label] =
    type === 'archive'
      ? [
          'Záznam „' +
            item.name +
            '“' +
            (kind === 'group' ? ' i jeho scénáře' : '') +
            ' zmizí z nabídky. Existující verze si ponechají své testy.',
          { type: kind, id: item.id },
          'Archivovat',
        ]
      : type === 'dual'
        ? [
            'Každý vybraný test bude vyžadovat potvrzení dvou různých osob. Dosavadní výsledek zůstane do druhého potvrzení skrytý.',
            gid ? { gid, vid } : taskID(t),
            'Aktivovat',
          ]
        : [
            t.results.find((r) => r.slot === slot).blocker
              ? 'Označit chybu za neblokující?'
              : 'Označit chybu jako blokr nasazení?',
            { ...taskID(t), slot },
            'Potvrdit',
          ]
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        send(type, data)
      }}
    >
      <p>{msg}</p>
      <Submit label={label} />
    </form>
  )
}
function Test({ id }) {
  const { tasks, admin, name, me, open, send } = useApp()
  const t = tasks.find((t) => t.id === id)
  if (!t) return <Empty>Test není dostupný.</Empty>
  const live = t.state === 'open'
  return (
    <div className="form">
      <div className="spread">
        <span className="muted">
          Verze {t.number} · {t.group_name}
        </span>
        <Outcome t={t} />
      </div>
      <h2>{t.name}</h2>
      <Instructions t={t} />
      {!!t.dual && (
        <div className="hint">
          <EyeOff />
          Dvojí kontrola · {t.results.length}/2{' '}
          {t.blind && ' · Do obou potvrzení jsou výsledky skryté.'}
        </div>
      )}
      <p>
        Hlavní tester – {name(t.delegate1 || t.lead)}
        {t.delegate1 ? ' (delegován)' : ''}
        <br />
        Zástup –{' '}
        {t.delegate2
          ? name(t.delegate2) + ' (delegován)'
          : t.backups.map(name).join(', ')}
      </p>
      {t.results.map((r) => (
        <div key={r.slot} className="result">
          <p>
            {r.name} · {format(r.time)}
          </p>
          {!r.hidden && (
            <>
              <Details r={r} />
              {live && (
                <div className="row flex">
                  {me.editable && (
                    <button onClick={() => open('edit', { id, slot: r.slot })}>
                      <Pencil />
                      Upravit výsledek
                    </button>
                  )}
                  {admin && r.outcome === 'fail' && (
                    <button
                      onClick={() => open('blocker', { id, slot: r.slot })}
                    >
                      <ShieldAlert />
                      {r.blocker ? 'Zrušit blokr' : 'Označit jako blokr'}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      ))}
      {t.conflict && (
        <div className="result">
          <h3>Rozpor dvojí kontroly</h3>
          {t.decision ? (
            <>
              <p>
                Rozhodl/a {t.decision.name} · {format(t.decision.time)}
              </p>
              <Details r={t.decision} />
            </>
          ) : (
            <>
              <p>Rozhoduje {name(t.resolve_by)}</p>
              {t.can_resolve && (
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
                  <Input
                    area
                    name="note"
                    label="Odůvodnění (nepovinné)"
                    required={false}
                  />
                  {t.results.map((r) => (
                    <button value={r.slot} key={r.slot}>
                      Přijmout výsledek – {r.name} · {singular[r.outcome]}
                      {r.blocker ? ' (blokr)' : ''}
                    </button>
                  ))}
                </form>
              )}
            </>
          )}
        </div>
      )}
      {t.slot && <ResultForm t={t} slot={t.slot} />}
      <div className="row flex">
        {!t.blind && (
          <button onClick={() => open('history', { id })}>
            <History />
            Historie
          </button>
        )}
        {live && admin && (
          <>
            {!t.dual && (
              <button onClick={() => open('dual', { id })}>
                <EyeOff />
                Dvojí kontrola
              </button>
            )}
            {t.results.length < (t.dual ? 2 : 1) && (
              <button onClick={() => open('assignment', { id })}>
                <UserRoundCheck />
                Delegovat
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
function Details({ r }) {
  if (!r) return null
  if (Array.isArray(r)) return r.map((x) => <Details key={x.slot} r={x} />)
  if (!r.outcome) return null
  return (
    <div className="details">
      <div className="row">
        <Outcome t={r} />
        {r.blocker && <b className="red">Blokr</b>}
        {r.hd && (
          <a href={r.hd} rel="noreferrer" target="_blank">
            Helpdesk <ExternalLink />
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
          <Paperclip />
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
        send(
          'delegate',
          { ...taskID(t), slot, uid: +fields(e).uid || null },
          'Přiřazení uloženo',
        )
      }}
    >
      {!!t.dual && (
        <label>
          Role
          <select value={slot} onChange={(e) => pick(+e.target.value)}>
            {slots.map((x) => (
              <option key={x} value={x}>
                {x === 1 ? 'Hlavní tester' : 'Zástup'}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Delegovaný uživatel
        <select name="uid" key={slot} defaultValue={t['delegate' + slot] || 0}>
          <option value={0}>Výchozí obsazení</option>
          {users
            .filter((u) => u.active && !t.results.some((r) => r.uid === u.id))
            .map((u) => (
              <option value={u.id} key={u.id}>
                {u.name}
              </option>
            ))}
        </select>
      </label>
      <Submit />
    </form>
  )
}
function EditResult({ id, slot }) {
  const { tasks } = useApp(),
    t = tasks.find((t) => t.id === id)
  if (!t || t.blind) return <Empty>Výsledek není k dispozici.</Empty>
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
    send('result', data, r ? 'Výsledek změněn' : 'Test potvrzen')
  }
  return (
    <form className="form testForm" onSubmit={save}>
      <strong>{r ? 'Nový výsledek' : 'Potvrdit výsledek'}</strong>
      <Input
        area
        label="Poznámka (nepovinné)"
        maxLength={5000}
        name="note"
        required={false}
        defaultValue={r?.note}
      />
      {r?.files.map((f) => (
        <Choice
          key={f.id}
          checked={keep.includes(f.id)}
          onChange={() => pick(toggle(keep, f.id))}
        >
          Ponechat {f.name}
        </Choice>
      ))}
      <label>
        Snímky obrazovky (nejvýše 5 snímků po 5 MB)
        <input
          type="file"
          name="images"
          accept="image/png,image/jpeg,image/webp"
          multiple
        />
      </label>
      <small>
        Používejte pouze testovací data bez údajů skutečných pacientů.
      </small>
      {fail && (
        <>
          <Input
            name="hd"
            type="url"
            maxLength={1000}
            defaultValue={r?.hd}
            label="Odkaz na požadavek v helpdesku"
            placeholder="https://"
          />
          <Choice name="blocker" defaultChecked={r?.blocker}>
            Chyba blokuje nasazení
          </Choice>
        </>
      )}
      <div className="row flex">
        {fail ? (
          <button type="button" onClick={() => expand(false)}>
            Jiný výsledek
          </button>
        ) : (
          <button className="success" disabled={busy} value="pass">
            <CheckCircle2 />
            Úspěšný
          </button>
        )}
        <button className="danger" disabled={busy} value="fail">
          <XCircle />
          {fail ? 'Potvrdit neúspěch' : 'Neúspěšný'}
        </button>
        {!fail && (
          <button disabled={busy} value="unable">
            <Ban />
            Nelze otestovat
          </button>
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
      .catch((e) => err(e.message))
  }, [id])
  return events?.length ? (
    <div className="form">
      {events.map((h) => (
        <div className="result" key={h.id}>
          <strong>{h.action}</strong>
          <p>
            {h.name} · {format(h.created)}
          </p>
          {h.action === 'Delegování' ? (
            <p>
              {h.old ? name(h.old) : 'Výchozí'} →{' '}
              {h.new ? name(h.new) : 'Výchozí'}
            </p>
          ) : (
            <>
              {h.old && (
                <>
                  <small>Původní hodnota</small>
                  <Details r={h.old} />
                </>
              )}
              {h.new && (
                <>
                  <small>Nová hodnota</small>
                  <Details r={h.new} />
                </>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  ) : (
    <Empty>{events ? 'Zatím bez změn' : 'Načítání…'}</Empty>
  )
}
createRoot(document.getElementById('root')).render(<App />)
