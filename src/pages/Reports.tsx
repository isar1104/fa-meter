import { useState, type FormEvent } from 'react'
import { supabase, type Data, type Report } from '../lib'
import { Avatar, FileDrop, SeveritySlider, Thumb, useConfirm } from '../components'
import { Photo, upload } from '../images'

export default function Reports({ me, isAdmin, members, entries, reports, reload }: Data) {
  const [appeal, setAppeal] = useState(false)
  const [target, setTarget] = useState('') // member id for a report, FA id for an appeal
  const [text, setText] = useState('')
  const [severity, setSeverity] = useState(5)
  const [file, setFile] = useState<File | null>(null)
  const [ask, popup] = useConfirm()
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
    {popup}
    <h1>Reports</h1>
    <form className="card" onSubmit={submit}>
      <div className={appeal ? 'seg right' : 'seg'}>{[false, true].map(a => <button type="button" key={String(a)} className={a === appeal ? 'on' : ''}
        onClick={() => { setAppeal(a); setTarget('') }}>{a ? 'Appeal my FA' : 'Report an FA'}</button>)}</div>
      <div className="swap" key={String(appeal)}>
      <select required value={target} onChange={e => setTarget(e.target.value)}>
        <option value="">{appeal ? 'Which FA?' : 'Who did it?'}</option>
        {appeal ? mine.map(x => <option key={x.id} value={x.id}>{x.severity}/10: {x.description}</option>)
          : members.filter(m => m.id !== me.id).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
      </select>
      <textarea required maxLength={500} placeholder={appeal ? 'Your argument' : 'What happened?'} value={text} onChange={e => setText(e.target.value)} />
      {!appeal && <label>Severity: {severity}/10<input type="range" min="1" max="10" value={severity} onChange={e => setSeverity(Number(e.target.value))} /></label>}
      </div>
      <FileDrop file={file} onPick={setFile} />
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
          <small>by {author?.full_name}, {new Date(r.created_at).toLocaleDateString()}</small></div>
          <span className={`status ${r.status}`}>{r.status === 'open' ? 'Open' : r.status === 'approved' ? 'Upheld' : 'Dismissed'}</span></div>
        {fa && <small>Appealing: “{fa.description}” ({fa.severity}/10)</small>}
        <p>{r.description}</p>
        <Photo path={r.image_path} />
        <div className={r.votes.length ? 'split voted' : 'split'} role="img" aria-label={`${ups} in favour, ${r.votes.length - ups} against`}>
          <i style={{ width: `${r.votes.length ? (ups / r.votes.length) * 100 : 0}%` }} /></div>
        <small>{ups} in favour, {r.votes.length - ups} against.
          {r.kind === 'report' && ` Proposed ${r.severity}/10, voters' average ${avg}.`}</small>
        {canVote && r.kind === 'report' && (my
          ? <SeveritySlider saved={my.severity} start={r.severity ?? 5} onSave={n => vote(r, my.up, n)} />
          : <small>Vote with a thumb to rate the severity.</small>)}
        <div>
          <button disabled={!canVote} className={my?.up === true ? '' : 'ghost'} aria-label="Vote in favour" onClick={() => vote(r, true, my?.severity ?? null)}><Thumb />{ups}</button>
          <button disabled={!canVote} className={my?.up === false ? '' : 'ghost'} aria-label="Vote against" onClick={() => vote(r, false, my?.severity ?? null)}><Thumb down />{r.votes.length - ups}</button>
          {isAdmin && r.status === 'open' && <button onClick={() => ask({ title: 'Close voting?', text: 'The result is applied to the leaderboard and voting cannot reopen.', ok: 'Close vote' }).then(async yes => { if (yes) await run(supabase.rpc('resolve_report', { rid: r.id })) })}>Close vote</button>}
          {isAdmin && <button className="ghost" onClick={() => ask({ title: 'Delete this post?', text: 'The post and its votes are removed for everyone.', ok: 'Delete post' }).then(async yes => { if (yes) await run(supabase.from('reports').delete().eq('id', r.id)) })}>Delete</button>}
        </div>
      </article>
    })}
  </>
}
