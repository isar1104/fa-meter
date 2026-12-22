import { useState, type FormEvent } from 'react'
import { supabase, type Data, type Report } from '../lib'
import { Avatar } from '../components'
import { Photo, upload } from '../images'

export default function Reports({ me, isAdmin, members, entries, reports, reload }: Data) {
  const [appeal, setAppeal] = useState(false)
  const [target, setTarget] = useState('') // member id for a report, FA id for an appeal
  const [text, setText] = useState('')
  const [severity, setSeverity] = useState(5)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const mine = entries.filter(e => e.user_id === me.id && !reports.some(r => r.entry_id === e.id))

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true); setMsg('')
    try {
      const image_path = file ? await upload(file, me.id) : null
      const { error } = await supabase.from('reports').insert({
        kind: appeal ? 'appeal' : 'report', description: text.trim(), image_path,
        target_id: appeal ? me.id : target,
        entry_id: appeal ? target : null,
        severity: appeal ? null : severity,
      })
      if (error) throw error
      setText(''); setTarget(''); setFile(null); form.reset(); await reload()
    } catch (err) { setMsg((err as Error).message) }
    setBusy(false)
  }

  async function run(request: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await request
    setMsg(error?.message ?? '')
    await reload()
  }

  const vote = (r: Report, up: boolean, sev: number | null) =>
    run(supabase.from('votes').upsert({ report_id: r.id, voter_id: me.id, up, severity: sev }))

  return <>
    <h1>Reports</h1>
    <form className="card" onSubmit={submit}>
      <div>{[false, true].map(a => <button type="button" key={String(a)} className={a === appeal ? '' : 'ghost'}
        onClick={() => { setAppeal(a); setTarget('') }}>{a ? 'Appeal my FA' : 'Report an FA'}</button>)}</div>
      <select required value={target} onChange={e => setTarget(e.target.value)}>
        <option value="">{appeal ? 'Which FA?' : 'Who did it?'}</option>
        {appeal ? mine.map(x => <option key={x.id} value={x.id}>{x.severity}/10: {x.description}</option>)
          : members.filter(m => m.id !== me.id).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
      </select>
      <textarea required maxLength={500} placeholder={appeal ? 'Your argument' : 'What happened?'} value={text} onChange={e => setText(e.target.value)} />
      {!appeal && <label>Severity: {severity}/10<input type="range" min="1" max="10" value={severity} onChange={e => setSeverity(Number(e.target.value))} /></label>}
      <label>Picture (optional, max 5 MB)<input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
      <button disabled={busy}>{busy ? 'Posting…' : 'Post'}</button>
    </form>
    {msg && <p className="card" role="alert">{msg}</p>}
    {!reports.length && <p>No reports yet.</p>}
    {reports.map(r => {
      const person = members.find(m => m.id === r.target_id)
      const author = members.find(m => m.id === r.reporter_id)
      const fa = entries.find(x => x.id === r.entry_id)
      const ups = r.votes.filter(v => v.up).length
      const rated = r.votes.flatMap(v => v.severity ?? [])
      const avg = rated.length ? (rated.reduce((a, b) => a + b, 0) / rated.length).toFixed(1) : '–'
      const my = r.votes.find(v => v.voter_id === me.id)
      const canVote = r.status === 'open' && r.target_id !== me.id
      return <article className="card post" key={r.id}>
        <div className="row">{person && <Avatar m={person} />}<div>
          <b>{r.kind === 'appeal' ? `${person?.full_name} appeals an FA` : `${person?.full_name} has been reported`}</b><br />
          <small>by {author?.full_name} · {new Date(r.created_at).toLocaleDateString()} · {r.status}</small></div></div>
        {fa && <small>Appealing: “{fa.description}” ({fa.severity}/10)</small>}
        <p>{r.description}</p>
        <Photo path={r.image_path} />
        <small>{ups} in favour · {r.votes.length - ups} against
          {r.kind === 'report' && ` · proposed ${r.severity}/10 · voters' average ${avg}`}</small>
        <div>
          <button disabled={!canVote} className={my?.up === true ? '' : 'ghost'} onClick={() => vote(r, true, my?.severity ?? null)}>👍 {ups}</button>
          <button disabled={!canVote} className={my?.up === false ? '' : 'ghost'} onClick={() => vote(r, false, my?.severity ?? null)}>👎 {r.votes.length - ups}</button>
          {canVote && r.kind === 'report' && my && <select className="small" value={my.severity ?? ''} onChange={e => vote(r, my.up, Number(e.target.value) || null)}>
            <option value="">Your severity?</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n} value={n}>{n}/10</option>)}</select>}
          {isAdmin && r.status === 'open' && <button onClick={() => window.confirm('Close voting and apply the result?') && run(supabase.rpc('resolve_report', { rid: r.id }))}>Close vote</button>}
          {isAdmin && <button className="ghost" onClick={() => window.confirm('Delete this post?') && run(supabase.from('reports').delete().eq('id', r.id))}>Delete</button>}
        </div>
      </article>
    })}
  </>
}
