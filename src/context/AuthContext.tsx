import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, supabaseReady } from '../lib/supabase'

export type Profile = { id: string; full_name: string; email: string | null; phone: string | null; role: 'customer' | 'admin'; avatar_path?: string | null }
type Cap = string | null | undefined
type AuthCtx = {
  user: User | null; profile: Profile | null; loading: boolean; isAdmin: boolean
  signIn: (email: string, password: string, captcha?: Cap) => Promise<string | null>
  signUp: (name: string, phone: string, email: string, password: string, captcha?: Cap) => Promise<{ error: string | null; needsConfirm: boolean }>
  verifyOtp: (email: string, code: string) => Promise<string | null>
  resendOtp: (email: string, captcha?: Cap) => Promise<string | null>
  signOut: () => Promise<void>
  forgot: (email: string, captcha?: Cap) => Promise<string | null>
  updatePassword: (password: string) => Promise<string | null>
  refreshProfile: () => Promise<void>
}
const NOT_READY = 'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env.'
const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx)
export const useAuth = () => useContext(Ctx)
const cap = (t: Cap) => (t ? { captchaToken: t } : {})
const friendly = (m: string) => /captcha/i.test(m) ? 'Verifikasi captcha gagal. Ulangi captcha lalu coba lagi.' : /rate limit|too many/i.test(m) ? 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.' : m

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(supabaseReady)

  const loadProfile = async (uid: string | undefined) => {
    if (!supabase || !uid) { setProfile(null); return }
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
    setProfile((data as Profile) ?? null)
  }
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(async ({ data }) => { setSession(data.session); await loadProfile(data.session?.user.id); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); setTimeout(() => loadProfile(s?.user.id), 0) })
    return () => sub.subscription.unsubscribe()
  }, [])

  const value: AuthCtx = {
    user: session?.user ?? null, profile, loading, isAdmin: profile?.role === 'admin',
    signIn: async (email, password, c) => {
      if (!supabase) return NOT_READY
      const { error } = await supabase.auth.signInWithPassword({ email, password, options: cap(c) })
      return error ? (/Invalid login/i.test(error.message) ? 'Email atau password salah.' : /not confirmed/i.test(error.message) ? 'Email belum diverifikasi. Daftar ulang untuk menerima kode baru.' : friendly(error.message)) : null
    },
    signUp: async (name, phone, email, password, c) => {
      if (!supabase) return { error: NOT_READY, needsConfirm: false }
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name, phone }, ...cap(c) } })
      return { error: error ? friendly(error.message) : null, needsConfirm: !error && !data.session }
    },
    verifyOtp: async (email, code) => {
      if (!supabase) return NOT_READY
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' })
      return error ? (/expired|invalid/i.test(error.message) ? 'Kode salah atau sudah kedaluwarsa.' : friendly(error.message)) : null
    },
    resendOtp: async (email, c) => {
      if (!supabase) return NOT_READY
      const { error } = await supabase.auth.resend({ type: 'signup', email, options: cap(c) })
      return error ? friendly(error.message) : null
    },
    signOut: async () => { await supabase?.auth.signOut(); setProfile(null) },
    forgot: async (email, c) => {
      if (!supabase) return NOT_READY
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password`, ...cap(c) })
      return error ? friendly(error.message) : null
    },
    updatePassword: async password => {
      if (!supabase) return NOT_READY
      const { error } = await supabase.auth.updateUser({ password })
      return error?.message ?? null
    },
    refreshProfile: () => loadProfile(session?.user.id)
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
