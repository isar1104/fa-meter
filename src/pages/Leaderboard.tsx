import type { Data } from '../lib'
import { Ranking } from '../components'

export default function Leaderboard({ members }: Data) {
  return <><h1>Leaderboard</h1><Ranking members={members} /></>
}
