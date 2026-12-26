import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Data } from '../lib'
import House from '../House'
import { Avatar, Meter, Ranking } from '../components'

export default function Dashboard({ me, members, entries }: Data) {
  const [pick, setPick] = useState(0) // which of the top three is on show
  const top = members.slice(0, 3)
  const star = top[pick] ?? members[0]
  const latest = entries.find(e => e.user_id === star.id)

  return <>
    <section className="scene">
      <svg className="hills" viewBox="0 0 1200 140" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 90 90 62 180 78 330 34 440 66 520 40 640 84 760 46 870 72 1010 30 1100 64 1200 50V140H0Z" />
      </svg>
      <div className="intro">
        <Link className="pill solid" to="/reports">Report an FA</Link>
        <Link className="pill" to="/leaderboard">See the leaderboard</Link>
      </div>
      <div className="float" key={star.id}><Avatar m={star} /><Meter value={star.total} max={members[0].total} /></div>
      <aside>
        <div className="glass">
          <h2>{star.total ? star.full_name : 'No champion yet'}</h2>
          <small>{latest ? latest.description : 'A clean record, for now.'}</small>
          <p className="big">{star.total} points, #{star.position}</p>
          <div className="picker">
            <span>Top three</span>
            {top.map((m, i) => <button key={m.id} aria-label={`Show ${m.full_name}`} aria-pressed={i === pick} onClick={() => setPick(i)}><Avatar m={m} /></button>)}
          </div>
          <Link className="pill solid wide" to={`/members/${star.id}`}>Open rap sheet</Link>
        </div>
        <Link className="glass mini" to={`/members/${me.id}`}>
          <Avatar m={me} />
          <span><b>{me.full_name}</b><small>You are #{me.position} with {me.total} points</small></span>
        </Link>
      </aside>
      <House />
    </section>
    <h2>Podium</h2>
    <div className="podium"><Ranking members={top} /></div>
  </>
}
