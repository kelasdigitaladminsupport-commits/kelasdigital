import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const supabaseReady = Boolean(url && key && !url.includes('YOUR-PROJECT'))
// Hanya anon key di frontend. Keamanan data dijaga RLS, bukan oleh kerahasiaan key ini.
export const supabase = supabaseReady ? createClient(url!, key!) : null
