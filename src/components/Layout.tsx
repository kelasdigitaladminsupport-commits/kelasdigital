import Avatar from './Avatar'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X, Moon, Sun, MessageCircle, Zap, Bell, ShieldCheck, LogOut } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { useNotif } from '../context/NotifContext'
import { waLink } from '../lib/format'

const links = [
  { to: '/', label: 'Beranda' },
  { to: '/layanan', label: 'Semua Layanan' },
  { to: '/kategori', label: 'Kategori' },
  { to: '/cara-pemesanan', label: 'Cara Pemesanan' },
  { to: '/faq', label: 'FAQ' },
  { to: '/akun/pesanan', label: 'Riwayat Pesanan' }
]

export function Logo() {
  const { site } = useSettings()
  const [first, ...rest] = site.name.split(' ')
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap text-base font-extrabold tracking-tight sm:text-lg">
      {site.logo_url ? <img src={site.logo_url} alt={site.name} className="h-9 w-9 rounded-xl object-contain" /> :
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-navy-950"><Zap className="h-5 w-5" /></span>}
      {first}{rest.length > 0 && <span className="text-brand">{rest.join(' ')}</span>}
    </Link>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const { dark, toggle } = useTheme()
  const loc = useLocation()
  const { user, profile, isAdmin, signOut } = useAuth()
  const { site } = useSettings()
  const { unread } = useNotif()
  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-navy-950/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4">
          <Logo />
          <nav className="hidden gap-6 text-sm font-medium lg:flex">
            {links.map(l => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) => isActive ? 'text-brand' : 'hover:text-brand'}>{l.label}</NavLink>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button aria-label="Ganti tema" onClick={toggle} className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-white/10">{dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>
            <a href={waLink()} target="_blank" rel="noreferrer" className="btn-ghost hidden !py-2 sm:inline-flex"><MessageCircle className="h-4 w-4" />WhatsApp</a>
            {user ? (
              <>
                {isAdmin && <Link to="/admin" className="btn-ghost hidden !py-2 sm:inline-flex">Admin</Link>}
                <Link to="/akun/profil" aria-label="Profil saya" className="rounded-full ring-2 ring-transparent transition hover:ring-brand/50"><Avatar path={profile?.avatar_path} name={profile?.full_name || user.email || ''} size={32} /></Link>
                <Link to="/akun/notifikasi" aria-label="Notifikasi" className="relative rounded-full p-2 hover:bg-slate-100 dark:hover:bg-white/10"><Bell className="h-5 w-5" />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}</Link>
                <Link to="/akun/pesanan" className="btn-ghost hidden !py-2 sm:inline-flex">Akun</Link>
                <button onClick={() => signOut()} className="btn-primary hidden !py-2 sm:inline-flex">Keluar</button>
              </>
            ) : <Link to="/masuk" className="btn-primary !py-2">Masuk</Link>}
            <button aria-label="Menu" aria-expanded={open} className="shrink-0 rounded-full p-2 lg:hidden" onClick={() => setOpen(o => !o)}>{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-slate-200 p-4 dark:border-white/10 lg:hidden">
            {links.map(l => <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-white/5">{l.label}</Link>)}
            {isAdmin && <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg bg-brand/15 px-3 py-2 font-semibold text-brand"><ShieldCheck className="h-4 w-4" />Dashboard Admin</Link>}
            {user ? <Link to="/akun/pesanan" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-white/5">Akun</Link>
              : <Link to="/daftar" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-white/5">Daftar</Link>}
            <a href={waLink()} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-white/5 sm:hidden"><MessageCircle className="h-4 w-4" />WhatsApp</a>
            {user && <button onClick={() => { setOpen(false); signOut() }} className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-red-500 hover:bg-red-500/10 sm:hidden"><LogOut className="h-4 w-4" />Keluar</button>}
          </nav>
        )}
      </header>
      <AnimatePresence mode="wait">
        <motion.main key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <Outlet />
        </motion.main>
      </AnimatePresence>
      <footer className="mt-20 border-t border-slate-200 bg-white dark:border-white/10 dark:bg-navy-900">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4">
          <div className="md:col-span-2"><Logo /><p className="mt-3 max-w-sm text-sm text-slate-500 dark:text-slate-400">Marketplace jasa akademik, kreatif, dan digital dengan pembayaran QRIS otomatis.</p></div>
          <div className="text-sm"><p className="mb-2 font-bold">Tautan</p><ul className="space-y-1 text-slate-500 dark:text-slate-400">
            <li><Link to="/layanan">Semua Layanan</Link></li><li><Link to="/cara-pemesanan">Cara Pemesanan</Link></li><li><Link to="/faq">FAQ</Link></li></ul></div>
          <div className="text-sm"><p className="mb-2 font-bold">Legal</p><ul className="space-y-1 text-slate-500 dark:text-slate-400">
            <li><Link to="/kebijakan-privasi">Kebijakan Privasi</Link></li><li><Link to="/syarat-ketentuan">Syarat & Ketentuan</Link></li><li><a href={waLink()} target="_blank" rel="noreferrer">WhatsApp</a></li>{site.email && <li><a href={`mailto:${site.email}`}>{site.email}</a></li>}{site.instagram && <li><a href={site.instagram} target="_blank" rel="noreferrer">Instagram</a></li>}</ul></div>
        </div>
        <p className="border-t border-slate-200 py-4 text-center text-xs text-slate-500 dark:border-white/10">© {new Date().getFullYear()} {site.name}. {site.footer || 'Semua hak dilindungi.'}</p>
      </footer>
      <a href={waLink()} target="_blank" rel="noreferrer" aria-label="Chat WhatsApp" className="fixed bottom-5 right-4 z-50 grid h-14 w-14 place-items-center rounded-full bg-green-500 text-white shadow-xl transition hover:scale-110"><MessageCircle /></a>
    </div>
  )
}
