import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { motion } from 'framer-motion'
import Icon from './Icon'
import { Service } from '../lib/data'
import { rupiah } from '../lib/format'
import { useWishlist } from '../lib/wishlist'
import { useToast } from '../context/ToastContext'

export default function ServiceCard({ s }: { s: Service }) {
  const { ids, toggle } = useWishlist()
  const toast = useToast()
  const fav = ids.includes(s.id)
  const min = Math.min(...s.packages.map(p => p.price))
  return (
    <motion.div whileHover={{ y: -4 }} className="card group relative overflow-hidden p-5 transition hover:border-brand/50">
      <button aria-label="Wishlist" onClick={() => { toggle(s.id); toast(fav ? 'Dihapus dari wishlist' : 'Ditambahkan ke wishlist') }}
        className="absolute right-4 top-4 rounded-full p-2 hover:bg-slate-100 dark:hover:bg-white/10">
        <Heart className={`h-4 w-4 ${fav ? 'fill-red-500 text-red-500' : ''}`} />
      </button>
      {s.thumb ? <img src={s.thumb} alt={s.name} loading="lazy" className="mb-4 h-28 w-full rounded-xl object-cover" /> : (
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand/20 to-accent/20 text-brand">
          <Icon name={s.icon} className="h-7 w-7" />
        </div>)}
      <h3 className="font-bold">{s.name}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{s.desc}</p>
      <div className="mt-4 flex items-end justify-between">
        <div><p className="text-xs text-slate-500">Mulai dari</p><p className="font-extrabold text-brand-dark dark:text-brand">{rupiah(min)}</p></div>
        <Link to={`/layanan/${s.slug}`} className="btn-primary !py-2">Pesan</Link>
      </div>
    </motion.div>
  )
}
