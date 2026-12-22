import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) throw new Error('Missing Supabase variables: copy .env.example to .env.local')
export const supabase = createClient(url, key)

// TypeScript concept: interfaces describe the shape of database rows
export interface Member { id: string; full_name: string; avatar_url: string | null; total: number; fa_count: number; average: number; worst: number; position: number }
export interface Entry { id: string; user_id: string; description: string; severity: number; incident_date: string; submitted_by: string; created_at: string }
export interface Data { me: Member; isAdmin: boolean; members: Member[]; entries: Entry[]; reload: () => Promise<void> }
