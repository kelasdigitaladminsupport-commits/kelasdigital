import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabaseReady } from '../lib/supabase'
import { NotFound } from '../pages/Static'

const Spinner = () => <div className="grid place-items-center py-32"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" /></div>

export function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (supabaseReady && loading) return <Spinner />
  if (!user) return <Navigate to="/masuk" state={{ from: loc.pathname + loc.search }} replace />
  return children
}

// Penjaga UI saja. Keamanan data sebenarnya ada di RLS Supabase (is_admin()).
export function RequireAdmin({ children }: { children: JSX.Element }) {
  const { user, profile, isAdmin, loading } = useAuth()
  const loc = useLocation()
  if (supabaseReady && (loading || (user && !profile))) return <Spinner />
  if (!user) return <Navigate to="/masuk" state={{ from: loc.pathname }} replace />
  return isAdmin ? children : <NotFound />
}
