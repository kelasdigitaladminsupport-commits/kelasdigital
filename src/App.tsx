import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Services from './pages/Services'
import ServiceDetail from './pages/ServiceDetail'
import Checkout from './pages/Checkout'
import Payment from './pages/Payment'
import { Login, Register, ForgotPassword, ResetPassword } from './pages/Auth'
import Profile from './pages/Profile'
import AccountLayout from './pages/customer/AccountLayout'
import Orders from './pages/customer/Orders'
import OrderDetail from './pages/customer/OrderDetail'
import Notifications from './pages/customer/Notifications'
import AdminLayout from './pages/admin/AdminLayout'
import Overview from './pages/admin/Overview'
import AdminOrders from './pages/admin/AdminOrders'
import AdminOrderDetail from './pages/admin/AdminOrderDetail'
import AdminPayments from './pages/admin/AdminPayments'
import AdminProducts from './pages/admin/AdminProducts'
import AdminVouchers from './pages/admin/AdminVouchers'
import AdminCustomers from './pages/admin/AdminCustomers'
import AdminSettings from './pages/admin/AdminSettings'
import AdminReviews from './pages/admin/AdminReviews'
import { RequireAuth, RequireAdmin } from './components/Guards'
import { Categories, HowToOrder, FAQPage, Privacy, Terms, NotFound, ComingSoon } from './pages/Static'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="layanan" element={<Services />} />
        <Route path="layanan/:slug" element={<ServiceDetail />} />
        <Route path="kategori" element={<Categories />} />
        <Route path="cara-pemesanan" element={<HowToOrder />} />
        <Route path="faq" element={<FAQPage />} />
        <Route path="checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
        <Route path="pembayaran/:code" element={<RequireAuth><Payment /></RequireAuth>} />
        <Route path="kebijakan-privasi" element={<Privacy />} />
        <Route path="syarat-ketentuan" element={<Terms />} />
        <Route path="masuk" element={<Login />} />
        <Route path="daftar" element={<Register />} />
        <Route path="lupa-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="akun" element={<RequireAuth><AccountLayout /></RequireAuth>}>
          <Route index element={<Navigate to="pesanan" replace />} />
          <Route path="pesanan" element={<Orders />} />
          <Route path="pesanan/:code" element={<OrderDetail />} />
          <Route path="notifikasi" element={<Notifications />} />
          <Route path="profil" element={<Profile />} />
        </Route>
        <Route path="admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route index element={<Overview />} />
          <Route path="pesanan" element={<AdminOrders />} />
          <Route path="pesanan/:code" element={<AdminOrderDetail />} />
          <Route path="pembayaran" element={<AdminPayments />} />
          <Route path="produk" element={<AdminProducts />} />
          <Route path="voucher" element={<AdminVouchers />} />
          <Route path="pelanggan" element={<AdminCustomers />} />
          <Route path="ulasan" element={<AdminReviews />} />
          <Route path="pengaturan" element={<AdminSettings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
