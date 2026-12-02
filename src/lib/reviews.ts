import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Testimonial } from './data'

type Row = { id: string; rating: number; comment: string; display_name: string; avatar_path: string | null; service: string | null }
type State = { status: 'loading' | 'real' | 'demo'; items: Testimonial[] }

// Ulasan yang sudah ditayangkan admin (lewat fungsi get_public_reviews). Jika belum ada / belum dimigrasi → 'demo'.
export function usePublicReviews(limit = 12): State {
  const [state, setState] = useState<State>({ status: supabase ? 'loading' : 'demo', items: [] })
  useEffect(() => {
    if (!supabase) return
    let off = false
    supabase.rpc('get_public_reviews', { p_limit: limit }).then(({ data, error }) => {
      if (off) return
      const rows = (data as Row[] | null) ?? []
      if (error || !rows.length) return setState({ status: 'demo', items: [] })
      setState({
        status: 'real',
        items: rows.map(r => ({ name: r.display_name, text: r.comment, rating: r.rating, service: r.service ?? undefined, avatarPath: r.avatar_path }))
      })
    })
    return () => { off = true }
  }, [limit])
  return state
}
