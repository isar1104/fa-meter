import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Entry, Member } from './lib'
import { Photo } from './images'

export const Avatar = ({ m }: { m: Member }) => m.avatar_url
  ? <img className="avatar" src={m.avatar_url} alt="" referrerPolicy="no-referrer" />
  : <span className="avatar">{m.full_name[0]}</span>

// speedometer: the arc fills relative to the current top score
export function Meter({ value, max }: { value: number; max: number }) {
  const pct = max ? (value / max) * 100 : 0
  const arc = 'M10 60 A50 50 0 0 1 110 60'
  return <svg className="meter" viewBox="0 0 120 84" role="img" aria-label={`${value} FA points`}>
    <path d={arc} />
    <path className="fill" d={arc} pathLength="100" strokeDasharray={`${pct} 100`} />
    <path className="ticks" d="M20 60 A40 40 0 0 1 100 60" pathLength="100" />
    <line x1="60" y1="60" x2="60" y2="18" style={{ transform: `rotate(${pct * 1.8 - 90}deg)` }} />
    <circle cx="60" cy="60" r="4" />
    <text x="60" y="82">{value}</text>
  </svg>
}

// React concept: props pass data down; .map needs a stable key
export const Ranking = ({ members }: { members: Member[] }) => <ol className="ranking">{members.map(m =>
  <li key={m.id} className={m.total ? `p${m.position}` : ''}>
    <Link to={`/members/${m.id}`}>
      <b>#{m.position}</b><Avatar m={m} /><span className="name">{m.full_name}</span>
      <small>{m.fa_count} FAs</small><strong>{m.total}</strong>
    </Link></li>)}</ol>

export const FaList = ({ entries, members }: { entries: Entry[]; members: Member[] }) => {
  const name = (id: string) => members.find(m => m.id === id)?.full_name ?? 'Unknown'
  if (!entries.length) return <p className="card">No FAs yet. Suspiciously clean.</p>
  return <>{entries.map(e => <article className="card" key={e.id}>
    <strong>{e.severity}/10</strong>
    <div><Link to={`/members/${e.user_id}`}>{name(e.user_id)}</Link><p>{e.description}</p><Photo path={e.image_path} />
      <small>{e.incident_date} · logged by {name(e.submitted_by)}</small></div>
  </article>)}</>
}

export const Thumb = ({ down }: { down?: boolean }) => <svg className={down ? 'icon down' : 'icon'} viewBox="0 0 24 24" aria-hidden="true">
  <path d="M7 10v11H3V10h4zm0 0 4-8c2 0 3 1 3 3l-1 4h6a2 2 0 0 1 2 2.3l-1.4 8a2 2 0 0 1-2 1.7H7" />
</svg>

export function HistoryLog({ entries, members }: { entries: Entry[]; members: Member[] }) {
  const ref = useRef<HTMLDialogElement>(null)
  const recent = [...entries].sort((a, b) => b.created_at.localeCompare(a.created_at))
  return <>
    <button onClick={() => ref.current?.showModal()}>History</button>
    {/* a click on the dimmed backdrop or on a name closes the panel */}
    <dialog className="drawer" ref={ref} aria-label="History of FAs" onClick={e => {
      if (e.target === ref.current || (e.target as Element).closest('a')) ref.current?.close()
    }}>
      <div>
        <header><h2>Fresh FAs</h2><button className="ghost" onClick={() => ref.current?.close()}>Close</button></header>
        <FaList entries={recent} members={members} />
      </div>
    </dialog>
  </>
}

export function FileDrop({ file, onPick }: { file: File | null; onPick: (f: File | null) => void }) {
  const [over, setOver] = useState(false)
  const take = (f?: File) => { if (f?.type.startsWith('image/')) onPick(f) }
  return <div>
    <label className={over ? 'drop over' : 'drop'} onDragOver={e => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]) }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></svg>
      <b>{file ? file.name : 'Drop a picture here'}</b>
      <small>{file ? 'Click or drop to replace it' : 'or click to browse (optional, max 5 MB)'}</small>
      <input type="file" accept="image/*" onChange={e => { take(e.target.files?.[0]); e.target.value = '' }} />
    </label>
    {file && <button type="button" className="ghost" onClick={() => onPick(null)}>Remove picture</button>}
  </div>
}

interface Question { title: string; text: string; ok: string }

// ask() returns a promise that resolves to true or false, like window.confirm but styled
export function useConfirm() {
  const [question, setQuestion] = useState<Question | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  const answer = useRef<(yes: boolean) => void>(() => {})
  const ask = (q: Question) => new Promise<boolean>(resolve => { answer.current = resolve; setQuestion(q) })
  useEffect(() => {
    if (question && ref.current) { ref.current.returnValue = ''; ref.current.showModal() }
  }, [question])
  const popup = question && <dialog className="popup" ref={ref}
    onClose={() => { answer.current(ref.current?.returnValue === 'ok'); setQuestion(null) }}>
    <h2>{question.title}</h2>
    <p>{question.text}</p>
    <form method="dialog">
      <button className="ghost" value="cancel" autoFocus>Cancel</button>
      <button value="ok">{question.ok}</button>
    </form>
  </dialog>
  return [ask, popup] as const
}

export function SeveritySlider({ saved, start, onSave }: { saved: number | null; start: number; onSave: (n: number) => void }) {
  const [value, setValue] = useState(saved ?? start)
  return <div className="rate">
    <label>Your severity: {value}/10
      <input type="range" min="1" max="10" value={value} onChange={e => setValue(Number(e.target.value))} /></label>
    <button type="button" disabled={value === saved} onClick={() => onSave(value)}>{value === saved ? 'Saved' : 'Save severity'}</button>
  </div>
}
