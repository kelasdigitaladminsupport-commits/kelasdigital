import { useEffect, useRef, useState } from 'react'
// Cloudflare Turnstile. Tanpa VITE_TURNSTILE_SITE_KEY, komponen tidak menampilkan apa pun (captcha nonaktif).
const KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
export const captchaEnabled = Boolean(KEY)
let loader: Promise<void> | null = null
const load = () => (loader ??= new Promise<void>((res, rej) => {
  if ((window as any).turnstile) return res()
  const s = document.createElement('script')
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  s.async = true; s.onload = () => res(); s.onerror = () => { loader = null; rej(new Error('captcha')) }
  document.head.appendChild(s)
}))

// resetKey: ubah nilainya untuk memuat ulang widget (token captcha hanya berlaku sekali pakai).
// appearance 'interaction-only': kotak captcha disembunyikan dan baru tampil jika Cloudflare butuh interaksi pengguna.
export default function Captcha({ onToken, resetKey = 0 }: { onToken: (t: string | null) => void; resetKey?: number }) {
  const box = useRef<HTMLDivElement>(null); const cb = useRef(onToken); cb.current = onToken
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    if (!KEY) return
    let id: string | undefined; let dead = false
    setErr(null)
    load().then(() => {
      if (dead || !box.current) return
      id = (window as any).turnstile.render(box.current, {
        sitekey: KEY, theme: 'auto', appearance: 'interaction-only',
        callback: (t: string) => { setErr(null); cb.current(t) },
        'expired-callback': () => cb.current(null),
        'error-callback': (code: unknown) => { setErr(String(code ?? 'unknown')); cb.current(null) }
      })
    }).catch(() => { setErr('script'); cb.current(null) })
    return () => { dead = true; try { if (id !== undefined) (window as any).turnstile.remove(id) } catch { /* abaikan */ } }
  }, [resetKey])
  if (!KEY) return null
  return (
    <div>
      <div ref={box} className="flex justify-center" />
      {err && <p className="mt-2 text-center text-xs text-red-500">Verifikasi keamanan gagal (kode: {err}). Muat ulang halaman, atau coba tanpa VPN/pemblokir iklan.</p>}
    </div>
  )
}
