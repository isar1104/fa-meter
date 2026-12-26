import { useCallback, useEffect, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase, type Data, type Entry, type Member, type Report } from './lib'
import { HistoryLog } from './components'
import Dashboard from './pages/Dashboard'
import Leaderboard from './pages/Leaderboard'
import Profile from './pages/Profile'
import Admin from './pages/Admin'
import Reports from './pages/Reports'

const login = () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
const logout = () => supabase.auth.signOut()

export default function App() {
  // React concept: state is data that re-renders the component when it changes
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [data, setData] = useState<Omit<Data, 'reload'> | null>(null)
  const [error, setError] = useState('')
  const path = useLocation().pathname
  const uid = session?.user.id

  // React concept: effects sync with the outside world; the return value cleans up
  useEffect(() => {
    const { data: l } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => l.subscription.unsubscribe()
  }, [])

  const reload = useCallback(async () => {
    if (!uid) return
    setError('')
    const joined = await supabase.rpc('join_group')
    const [board, fas, mine, posts] = await Promise.all([
      supabase.from('leaderboard').select('*').order('position').order('full_name'),
      supabase.from('fa_entries').select('*').order('incident_date', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('profiles').select('role').eq('id', uid).maybeSingle(),
      supabase.from('reports').select('*, votes(*)').order('created_at', { ascending: false }),
    ])
    const failed = joined.error ?? board.error ?? fas.error ?? mine.error ?? posts.error
    if (failed) return setError(failed.message)
    const me = (board.data as Member[]).find(m => m.id === uid)
    if (!me) return setError('Could not create your profile. Try again.')
    setData({ me, isAdmin: mine.data?.role === 'admin', members: board.data as Member[], entries: fas.data as Entry[], reports: posts.data as Report[] })
  }, [uid])

  // refetch on login and on every page change, so scores stay fresh
  useEffect(() => { if (uid) reload(); else setData(null) }, [uid, path, reload])

  if (session === undefined) return <p className="center">Loading…</p>
  if (!session) return <div className="center"><h1>FA<span>METER</span></h1><p>Every mistake counts. Literally.</p><button onClick={login}>Sign in with Google</button></div>
  if (error) return <div className="center"><p role="alert">{error}</p><button onClick={reload}>Retry</button><button onClick={logout}>Log out</button></div>
  if (!data || data.me.id !== uid) return <p className="center">Calibrating the meter…</p>
  const all = { ...data, reload }

  return <>
    <nav><b>FA<span>METER</span></b>
      <NavLink to="/">Home</NavLink><NavLink to="/leaderboard">Leaderboard</NavLink><NavLink to="/reports">Reports</NavLink>
      {data.isAdmin && <NavLink to="/admin">Register an FA</NavLink>}
      <HistoryLog entries={data.entries} members={data.members} />
      <button onClick={logout}>Log out</button></nav>
    <main><div className="page" key={path}><Routes>
      <Route path="/" element={<Dashboard {...all} />} />
      <Route path="/leaderboard" element={<Leaderboard {...all} />} />
      <Route path="/members/:id" element={<Profile {...all} />} />
      <Route path="/reports" element={<Reports {...all} />} />
      <Route path="/admin" element={data.isAdmin ? <Admin {...all} /> : <p>Admins only.</p>} />
      <Route path="*" element={<p>Page not found.</p>} />
    </Routes></div></main>
  </>
}
