import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, ShoppingBag, CreditCard, Package, Ticket, Users, Settings, Star } from 'lucide-react'
const items = [
  { to: '/admin', l: 'Ringkasan', i: LayoutDashboard, end: true }, { to: '/admin/pesanan', l: 'Pesanan', i: ShoppingBag },
  { to: '/admin/pembayaran', l: 'Pembayaran', i: CreditCard }, { to: '/admin/produk', l: 'Produk', i: Package },
  { to: '/admin/voucher', l: 'Voucher', i: Ticket }, { to: '/admin/pelanggan', l: 'Pelanggan', i: Users }, { to: '/admin/ulasan', l: 'Ulasan', i: Star }, { to: '/admin/pengaturan', l: 'Pengaturan', i: Settings }
]
export default function AdminLayout() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 lg:flex-row">
      <aside className="lg:w-52 lg:shrink-0">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {items.map(x => (
            <NavLink key={x.to} to={x.to} end={x.end} className={({ isActive }) => `flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold ${isActive ? 'bg-brand text-navy-950' : 'hover:bg-slate-100 dark:hover:bg-white/5'}`}>
              <x.i className="h-4 w-4" />{x.l}</NavLink>))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1"><Outlet /></div>
    </div>
  )
}
