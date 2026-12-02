import { useEffect, useRef } from 'react'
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
export default function Captcha({ onToken, resetKey = 0 }: { onToken: (t: string | null) => void; resetKey?: number }) {
  const box = useRef<HTMLDivElement>(null); const cb = useRef(onToken); cb.current = onToken
  useEffect(() => {
    if (!KEY) return
    let id: string | undefined; let dead = false
    load().then(() => {
      if (dead || !box.current) return
      id = (window as any).turnstile.render(box.current, { sitekey: KEY, theme: 'auto',
        callback: (t: string) => cb.current(t), 'expired-callback': () => cb.current(null), 'error-callback': () => cb.current(null) })
    }).catch(() => cb.current(null))
    return () => { dead = true; try { if (id !== undefined) (window as any).turnstile.remove(id) } catch { /* abaikan */ } }
  }, [resetKey])
  return KEY ? <div ref={box} className="flex min-h-[65px] justify-center" /> : null
}
