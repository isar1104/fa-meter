import { Link } from 'react-router-dom'
import type { Entry, Member } from './lib'
import { Photo } from './images'

export const Avatar = ({ m }: { m: Member }) => m.avatar_url
  ? <img className="avatar" src={m.avatar_url} alt="" referrerPolicy="no-referrer" />
  : <span className="avatar">{m.full_name[0]}</span>

// speedometer: the arc fills relative to the current top score
export function Meter({ value, max }: { value: number; max: number }) {
  const pct = max ? (value / max) * 100 : 0
  return <svg className="meter" viewBox="0 0 120 70" role="img" aria-label={`${value} FA points`}>
    <path d="M10 60 A50 50 0 0 1 110 60" pathLength="100" />
    <path className="fill" d="M10 60 A50 50 0 0 1 110 60" pathLength="100" strokeDasharray={`${pct} 100`} />
    <text x="60" y="60">{value}</text>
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
