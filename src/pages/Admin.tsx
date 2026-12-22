import { useState, type FormEvent } from 'react'
import { upload } from '../images'
import { supabase, type Data, type Entry } from '../lib'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time
const blank = () => ({ user_id: '', description: '', severity: 5, incident_date: today() })

export default function Admin({ members, entries, reload }: Data) {
  const [form, setForm] = useState(blank)
  const [editing, setEditing] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileKey, setFileKey] = useState(0) // changing the key clears the file input
  const reset = () => { setForm(blank()); setEditing(null); setFile(null); setFileKey(k => k + 1) }

  async function save(e: FormEvent) {
    e.preventDefault()
    const row: ReturnType<typeof blank> & { image_path?: string } = { ...form, description: form.description.trim() }
    if (!row.user_id || !row.description) return setMsg('Pick a person and describe the FA.')
    setBusy(true)
    try { if (file) row.image_path = await upload(file, (await supabase.auth.getUser()).data.user!.id) }
    catch (err) { setBusy(false); return setMsg((err as Error).message) }
    const { error } = editing
      ? await supabase.from('fa_entries').update(row).eq('id', editing).select().single()
      : await supabase.from('fa_entries').insert(row)
    setBusy(false)
    if (error) return setMsg(error.message)
    setMsg(editing ? '✅ FA updated' : '✅ FA registered'); reset(); await reload()
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this FA?')) return
    const { error } = await supabase.from('fa_entries').delete().eq('id', id).select().single()
    setMsg(error ? error.message : '🗑️ FA deleted')
    if (!error) { if (editing === id) reset(); await reload() }
  }

  const edit = ({ id, user_id, description, severity, incident_date }: Entry) => {
    setEditing(id); setForm({ user_id, description, severity, incident_date }); window.scrollTo(0, 0)
  }

  return <>
    <h1>{editing ? 'Edit FA' : 'Register an FA'}</h1>
    {msg && <p className="card" role="status">{msg}</p>}
    {/* React concept: controlled inputs, where state is the source of truth */}
    <form className="card" onSubmit={save}>
      <label>Culprit<select required value={form.user_id} onChange={e => setForm({ ...form, user_id: e.target.value })}>
        <option value="">Choose…</option>{members.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select></label>
      <label>What happened?<textarea required maxLength={500} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
      <label>Severity: {form.severity}/10<input type="range" min="1" max="10" step="1" value={form.severity} onChange={e => setForm({ ...form, severity: Number(e.target.value) })} /></label>
      <label>Date<input type="date" required max={today()} value={form.incident_date} onChange={e => setForm({ ...form, incident_date: e.target.value })} /></label>
      <label>Picture (optional)<input key={fileKey} type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
      <button disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Register FA'}</button>
      {editing && <button type="button" onClick={reset}>Cancel</button>}
    </form>
    <h2>All FAs</h2>
    {!entries.length && <p>Nothing logged yet.</p>}
    {entries.map(x => <div className="card" key={x.id}><strong>{x.severity}</strong>
      <div className="name">{members.find(m => m.id === x.user_id)?.full_name}: {x.description}<br /><small>{x.incident_date}</small></div>
      <button onClick={() => edit(x)}>Edit</button><button onClick={() => remove(x.id)}>Delete</button></div>)}
  </>
}
