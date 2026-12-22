import { useParams } from 'react-router-dom'
import type { Data } from '../lib'
import { Avatar, FaList, Meter } from '../components'

export default function Profile({ members, entries }: Data) {
  const { id } = useParams() // the :id part of the URL
  const m = members.find(x => x.id === id)
  if (!m) return <p>No such member.</p>
  return <>
    <header className="card"><Avatar m={m} /><h1>{m.full_name}</h1></header>
    <section className="card hero"><Meter value={m.total} max={members[0].total} />
      <p>Rank #{m.position} · {m.fa_count} FAs · average {m.average} · worst {m.worst || '–'}</p></section>
    <h2>Rap sheet</h2><FaList members={members} entries={entries.filter(e => e.user_id === m.id)} />
  </>
}
