import { useEffect, useState } from 'react'
import { supabase } from './lib'

export async function upload(file: File, uid: string) {
  const path = `${uid}/${crypto.randomUUID()}`
  const { error } = await supabase.storage.from('fa-images').upload(path, file)
  if (error) throw error
  return path
}

// the bucket is private, so each picture needs a temporary signed link
export function Photo({ path }: { path: string | null }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (path) supabase.storage.from('fa-images').createSignedUrl(path, 3600).then(r => setUrl(r.data?.signedUrl ?? ''))
  }, [path])
  return path && url ? <img className="photo" src={url} alt="Evidence" /> : null
}
