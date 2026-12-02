import { FormEvent, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Captcha, { captchaEnabled } from '../components/Captcha'

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const Shell = ({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) => (
  <div className="mx-auto max-w-md px-4 py-16"><div className="card p-7"><h1 className="text-2xl font-extrabold">{title}</h1>{sub && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{sub}</p>}<div className="mt-6 space-y-4">{children}</div></div></div>
)
const Field = ({ label, error, ...p }: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div><label className="mb-1 block text-sm font-medium">{label}</label><input className="input" {...p} />{error && <p className="mt-1 text-xs text-red-500">{error}</p>}</div>
)
// Kolom password dengan tombol tutup/buka agar tidak salah ketik.
const PasswordField = ({ label, error, ...p }: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) => {
  const [show, setShow] = useState(false)
  return (
    <div><label className="mb-1 block text-sm font-medium">{label}</label>
      <div className="relative"><input className="input !pr-11" type={show ? 'text' : 'password'} {...p} />
        <button type="button" aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'} onClick={() => setShow(s => !s)} className="absolute right-3 top-2.5 text-slate-400 hover:text-brand">
          {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}</div>
  )
}
// Token captcha sekali pakai: setelah tiap percobaan, widget dimuat ulang.
function useCaptcha() {
  const [token, setToken] = useState<string | null>(null); const [key, setKey] = useState(0)
  return { token, setToken, key, reset: () => { setToken(null); setKey(k => k + 1) }, blocked: captchaEnabled && !token }
}

export function Login() {
  const { signIn, user } = useAuth(); const toast = useToast(); const nav = useNavigate(); const loc = useLocation(); const cp = useCaptcha()
  const from = (loc.state as { from?: string } | null)?.from || '/akun/pesanan'
  const [f, setF] = useState({ email: '', password: '' }); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  if (user) return <Navigate to={from} replace />
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    if (!emailOk(f.email)) return setErr('Email tidak valid.')
    if (!f.password) return setErr('Password wajib diisi.')
    if (cp.blocked) return setErr('Selesaikan verifikasi captcha dulu.')
    setBusy(true); const m = await signIn(f.email.trim(), f.password, cp.token); setBusy(false)
    if (m) { cp.reset(); return setErr(m) }
    toast('Berhasil masuk'); nav(from, { replace: true })
  }
  return (
    <Shell title="Masuk" sub="Masuk untuk memesan dan memantau pesanan.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
        <PasswordField label="Password" autoComplete="current-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
        <Captcha onToken={cp.setToken} resetKey={cp.key} />
        {err && <p className="text-sm text-red-500">{err}</p>}
        <button className="btn-primary w-full" disabled={busy || cp.blocked}>{busy ? 'Memproses...' : 'Masuk'}</button>
      </form>
      <div className="flex justify-between text-sm"><Link to="/lupa-password" className="text-brand">Lupa password?</Link><Link to="/daftar" className="text-brand">Buat akun</Link></div>
    </Shell>
  )
}

export function Register() {
  const { signUp, verifyOtp, resendOtp, user } = useAuth(); const toast = useToast(); const nav = useNavigate(); const cp = useCaptcha()
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '', confirm: '' }); const [e, setE] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false); const [step, setStep] = useState<'form' | 'otp'>('form')
  const [code, setCode] = useState(''); const [otpErr, setOtpErr] = useState(''); const [cool, setCool] = useState(0)
  useEffect(() => { if (cool <= 0) return; const t = setTimeout(() => setCool(c => c - 1), 1000); return () => clearTimeout(t) }, [cool])
  if (user) return <Navigate to="/akun/pesanan" replace />

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    const er: Record<string, string> = {}
    if (f.name.trim().length < 3) er.name = 'Nama minimal 3 karakter'
    if (!/^(\+?62|0)8\d{7,12}$/.test(f.phone)) er.phone = 'Nomor WhatsApp tidak valid'
    if (!emailOk(f.email)) er.email = 'Email tidak valid'
    if (f.password.length < 8) er.password = 'Password minimal 8 karakter'
    if (f.confirm !== f.password) er.confirm = 'Konfirmasi password tidak sama'
    if (cp.blocked) er.form = 'Selesaikan verifikasi captcha dulu.'
    setE(er); if (Object.keys(er).length) return
    setBusy(true); const r = await signUp(f.name.trim(), f.phone, f.email.trim(), f.password, cp.token); setBusy(false)
    cp.reset()
    if (r.error) return setE({ form: r.error })
    if (r.needsConfirm) { setStep('otp'); setCool(60) } else { toast('Akun dibuat'); nav('/akun/pesanan') }
  }
  const verify = async (ev: FormEvent) => {
    ev.preventDefault(); setOtpErr('')
    if (!/^\d{6}$/.test(code)) return setOtpErr('Masukkan 6 digit kode dari email.')
    setBusy(true); const m = await verifyOtp(f.email.trim(), code); setBusy(false)
    if (m) return setOtpErr(m)
    toast('Email terverifikasi, akun aktif') // sesi terbentuk → halaman beralih otomatis
  }
  const resend = async () => {
    if (cool > 0 || cp.blocked) return
    setOtpErr(''); const m = await resendOtp(f.email.trim(), cp.token); cp.reset()
    if (m) return setOtpErr(m)
    toast('Kode baru dikirim'); setCool(60)
  }

  if (step === 'otp') return (
    <Shell title="Verifikasi email" sub={`Kami mengirim kode 6 digit ke ${f.email}. Masukkan kode itu untuk mengaktifkan akun.`}>
      <form onSubmit={verify} className="space-y-4">
        <Field label="Kode verifikasi" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" value={code}
          onChange={x => setCode(x.target.value.replace(/\D/g, '').slice(0, 6))} style={{ letterSpacing: '0.5em', textAlign: 'center', fontSize: '1.25rem' }} />
        {otpErr && <p className="text-sm text-red-500">{otpErr}</p>}
        <button className="btn-primary w-full" disabled={busy || code.length !== 6}>{busy ? 'Memeriksa...' : 'Verifikasi'}</button>
      </form>
      {captchaEnabled && <div><p className="mb-2 text-xs text-slate-500">Untuk kirim ulang kode, selesaikan captcha:</p><Captcha onToken={cp.setToken} resetKey={cp.key} /></div>}
      <button type="button" className="text-sm text-brand disabled:text-slate-400" disabled={cool > 0 || cp.blocked} onClick={resend}>{cool > 0 ? `Kirim ulang kode (${cool} dtk)` : 'Kirim ulang kode'}</button>
      <p className="text-xs text-slate-500">Tidak ada email? Periksa folder spam. Salah email? <button type="button" className="text-brand" onClick={() => { setStep('form'); setCode(''); setOtpErr('') }}>Ubah data</button></p>
    </Shell>
  )
  return (
    <Shell title="Buat akun" sub="Gratis dan hanya butuh satu menit.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nama lengkap" value={f.name} error={e.name} onChange={x => setF({ ...f, name: x.target.value })} />
        <Field label="Nomor WhatsApp" placeholder="08xxxxxxxxxx" value={f.phone} error={e.phone} onChange={x => setF({ ...f, phone: x.target.value })} />
        <Field label="Email" type="email" autoComplete="email" value={f.email} error={e.email} onChange={x => setF({ ...f, email: x.target.value })} />
        <PasswordField label="Password" autoComplete="new-password" value={f.password} error={e.password} onChange={x => setF({ ...f, password: x.target.value })} />
        <PasswordField label="Konfirmasi password" autoComplete="new-password" value={f.confirm} error={e.confirm} onChange={x => setF({ ...f, confirm: x.target.value })} />
        <Captcha onToken={cp.setToken} resetKey={cp.key} />
        {e.form && <p className="text-sm text-red-500">{e.form}</p>}
        <button className="btn-primary w-full" disabled={busy || cp.blocked}>{busy ? 'Memproses...' : 'Daftar'}</button>
      </form>
      <p className="text-sm">Sudah punya akun? <Link to="/masuk" className="text-brand">Masuk</Link></p>
    </Shell>
  )
}

export function ForgotPassword() {
  const { forgot } = useAuth(); const cp = useCaptcha(); const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setMsg('')
    if (!emailOk(email)) return setErr('Email tidak valid.')
    if (cp.blocked) return setErr('Selesaikan verifikasi captcha dulu.')
    setBusy(true); const m = await forgot(email.trim(), cp.token); setBusy(false); cp.reset()
    m ? setErr(m) : setMsg('Jika email terdaftar, tautan reset password sudah dikirim.')
  }
  return (
    <Shell title="Lupa password" sub="Kami kirim tautan untuk membuat password baru.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
        <Captcha onToken={cp.setToken} resetKey={cp.key} />
        {err && <p className="text-sm text-red-500">{err}</p>}{msg && <p className="text-sm text-green-500">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy || cp.blocked}>{busy ? 'Mengirim...' : 'Kirim tautan'}</button>
      </form>
      <Link to="/masuk" className="text-sm text-brand">← Kembali masuk</Link>
    </Shell>
  )
}

export function ResetPassword() {
  const { updatePassword, user, loading } = useAuth(); const toast = useToast(); const nav = useNavigate()
  const [p, setP] = useState(''); const [p2, setP2] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    if (p.length < 8) return setErr('Password minimal 8 karakter.')
    if (p !== p2) return setErr('Konfirmasi password tidak sama.')
    setBusy(true); const m = await updatePassword(p); setBusy(false)
    if (m) return setErr(m)
    toast('Password diperbarui'); nav('/akun/pesanan')
  }
  if (!loading && !user) return <Shell title="Tautan tidak valid" sub="Tautan reset kedaluwarsa atau sudah dipakai."><Link to="/lupa-password" className="btn-primary w-full">Minta tautan baru</Link></Shell>
  return (
    <Shell title="Password baru">
      <form onSubmit={submit} className="space-y-4">
        <PasswordField label="Password baru" autoComplete="new-password" value={p} onChange={e => setP(e.target.value)} />
        <PasswordField label="Ulangi password" autoComplete="new-password" value={p2} onChange={e => setP2(e.target.value)} />
        {err && <p className="text-sm text-red-500">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan'}</button>
      </form>
    </Shell>
  )
}
