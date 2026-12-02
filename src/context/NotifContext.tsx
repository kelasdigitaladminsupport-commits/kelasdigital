import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

// Jumlah notifikasi belum dibaca, dipakai bersama oleh lonceng di navbar dan halaman notifikasi.
const Ctx = createContext({ unread: 0, refresh: async () => {} })
export const useNotif = () => useContext(Ctx)

export function NotifProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth(); const [unread, setUnread] = useState(0)
  const refresh = useCallback(async () => {
    if (!supabase || !user) { setUnread(0); return }
    const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('is_read', false)
    setUnread(count ?? 0)
  }, [user])
  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 30000)               // cek berkala agar notifikasi baru muncul di lonceng
    const onFocus = () => refresh()
    window.addEventListener('focus', onFocus)
    return () => { clearInterval(t); window.removeEventListener('focus', onFocus) }
  }, [refresh])
  return <Ctx.Provider value={{ unread, refresh }}>{children}</Ctx.Provider>
}
