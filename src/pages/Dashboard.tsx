import { Link } from 'react-router-dom'
import type { Data } from '../lib'
import { Avatar, FaList, Meter, Ranking } from '../components'

export default function Dashboard({ me, members, entries }: Data) {
  const top = members[0]
  const leaders = members.filter(m => m.position === 1 && m.total > 0).map(m => m.full_name).join(' & ')
  return <>
    <header className="card"><Avatar m={me} /><div><h1>Welcome, {me.full_name}</h1>
      <p>You are #{me.position} with {me.total} points. <Link to={`/members/${me.id}`}>Your record</Link></p></div></header>
    <section className="card hero"><Meter value={top.total} max={top.total} />
      <h2>{leaders ? `👑 ${leaders}` : 'The throne is empty'}</h2><p>Reigning FA champion</p></section>
    <h2>Podium</h2><Ranking members={members.slice(0, 3)} /><Link to="/leaderboard">Full leaderboard →</Link>
    <h2>Fresh FAs</h2>
    <FaList members={members} entries={[...entries].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5)} />
  </>
}
