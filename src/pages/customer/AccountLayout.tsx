import { NavLink, Outlet } from 'react-router-dom'
const tabs = [{ to: '/akun/pesanan', l: 'Pesanan' }, { to: '/akun/notifikasi', l: 'Notifikasi' }, { to: '/akun/profil', l: 'Profil' }]
export default function AccountLayout() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Akun Saya</h1>
      <nav className="mt-4 flex gap-2 border-b border-slate-200 dark:border-white/10">
        {tabs.map(t => <NavLink key={t.to} to={t.to} className={({ isActive }) => `-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${isActive ? 'border-brand text-brand' : 'border-transparent'}`}>{t.l}</NavLink>)}
      </nav>
      <div className="mt-6"><Outlet /></div>
    </div>
  )
}
