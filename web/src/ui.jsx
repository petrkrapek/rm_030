import React, { useId, useState } from 'react'
import {
  Archive,
  Ban,
  Check,
  ChevronDown,
  Circle,
  ClipboardList,
  Bed,
  Clock3,
  Files,
  FlaskConical,
  Folder,
  HeartPulse,
  ImagePlus,
  Lock,
  Pill,
  ScanLine,
  Search,
  Split,
  Stethoscope,
  X,
} from 'lucide-react'
import { outcomeLabel, outcomePlural, outcomes, versionLabel } from './copy'

export const count = (ts, k) => ts.filter((t) => t.outcome === k).length
export const blocks = (ts) => ts.filter((t) => t.blocker).length
// 100 % ukážeme, až když opravdu nic nezbývá.
export const percent = (ts) => {
  const left = count(ts, 'pending')
  if (!ts.length) return 0
  return Math.min(
    left ? 99 : 100,
    Math.round((100 * (ts.length - left)) / ts.length),
  )
}

export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="m0 11 20-10 20 10-20 10Z M0 20l5-3 15 8 15-8 5 3-20 10Z M0 29l5-3 15 8 15-8 5 3-20 10Z" />
      </svg>
      <span>
        Release Manager<small>NIS Chameleon</small>
      </span>
    </span>
  )
}

/* Formuláře */
export function Field({ label, hint, children }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {React.cloneElement(children, {
        id,
        'aria-describedby': hint ? id + 'h' : undefined,
      })}
      {hint && <small id={id + 'h'}>{hint}</small>}
    </div>
  )
}
export function Input({ label, hint, area, ...props }) {
  const Tag = area ? 'textarea' : 'input'
  return (
    <Field label={label} hint={hint}>
      <Tag required maxLength={area ? 4000 : 150} {...props} />
    </Field>
  )
}
export function Select({ children, className = '', ...props }) {
  return (
    <span className={'select ' + className}>
      <select {...props}>{children}</select>
      <ChevronDown aria-hidden="true" />
    </span>
  )
}
export function SelectField({ label, hint, ...props }) {
  return (
    <Field label={label} hint={hint}>
      <Select {...props} />
    </Field>
  )
}
export function Choice({ children, ...props }) {
  return (
    <label className="check">
      <input type="checkbox" {...props} />
      {children}
    </label>
  )
}
export function SearchBox({ value, set, label = 'Hledat scénář' }) {
  return (
    <div className="search">
      <Search aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  )
}
export function FilePicker({ label, hint, ...props }) {
  const id = useId(),
    [names, set] = useState([])
  return (
    <div className="field">
      <div className="picker-row">
        <input
          id={id}
          type="file"
          className="visually-hidden"
          aria-describedby={id + 'h'}
          onChange={(e) => set([...e.target.files].map((f) => f.name))}
          {...props}
        />
        <label htmlFor={id} className="btn">
          <ImagePlus aria-hidden="true" />
          {label}
        </label>
        <small id={id + 'h'}>{hint}</small>
      </div>
      {names.length > 0 && (
        <ul className="files" aria-live="polite">
          {names.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* Stavy. Každý stav má kromě barvy i vlastní tvar a slovo. */
export const outcomeIcon = {
  pass: Check,
  fail: X,
  unable: Ban,
  pending: Circle,
}
export function Mark({ k }) {
  const Icon = outcomeIcon[k]
  return <Icon className={'mark ' + k} aria-hidden="true" />
}
function Chip({ tone, icon: Icon, children }) {
  return (
    <span className={'chip ' + tone}>
      <Icon aria-hidden="true" />
      {children}
    </span>
  )
}
export function VersionStatus({ state }) {
  const icon = {
    open: Circle,
    deployed: Check,
    rejected: X,
    withdrawn: Archive,
  }
  return (
    <Chip tone={'v-' + state} icon={icon[state] || Lock}>
      {versionLabel[state]}
    </Chip>
  )
}
export function Outcome({ t }) {
  if (t.conflict && !t.decision)
    return (
      <Chip tone="unable" icon={Split}>
        Výsledky se liší
      </Chip>
    )
  if (t.late)
    return (
      <Chip tone="fail" icon={Clock3}>
        Po termínu
      </Chip>
    )
  return (
    <Chip tone={t.outcome} icon={outcomeIcon[t.outcome]}>
      {outcomeLabel[t.outcome]}
    </Chip>
  )
}
export function Bar({ ts }) {
  return (
    <span
      className="bar"
      role="img"
      aria-label={outcomes
        .map((k) => outcomePlural[k] + ' ' + count(ts, k))
        .join(', ')}
    >
      {outcomes.map((k) => {
        const n = count(ts, k)
        return n ? <span key={k} className={k} style={{ flexGrow: n }} /> : null
      })}
    </span>
  )
}
export function Note({ tone = 'info', icon: Icon, children }) {
  return (
    <div className={'note ' + tone}>
      <Icon aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}
export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

const groupIcons = [
  [/ambul/i, Stethoscope],
  [/hospital|lůž/i, Bed],
  [/lab/i, FlaskConical],
  [/medika|lé[kč]/i, Pill],
  [/radio/i, ScanLine],
  [/vykaz|pojišť/i, ClipboardList],
  [/opera/i, HeartPulse],
  [/dokument/i, Files],
]
export function GroupIcon({ group }) {
  const Icon = groupIcons.find(([r]) => r.test(group))?.[1] || Folder
  return <Icon className="group-icon" aria-hidden="true" />
}
