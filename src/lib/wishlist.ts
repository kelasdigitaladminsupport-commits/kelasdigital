import { useState } from 'react'
const KEY = 'kd_wishlist'
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
export function useWishlist() {
  const [ids, setIds] = useState<string[]>(read)
  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* abaikan */ }
    setIds(next)
  }
  return { ids, toggle }
}
