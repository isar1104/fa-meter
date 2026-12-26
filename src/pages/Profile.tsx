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
      <dl className="stats">{([['Rank', `#${m.position}`], ['FAs', m.fa_count], ['Average', m.average], ['Worst', m.worst || '–']] as const)
        .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
    <h2>Rap sheet</h2><FaList members={members} entries={entries.filter(e => e.user_id === m.id)} />
  </>
}
