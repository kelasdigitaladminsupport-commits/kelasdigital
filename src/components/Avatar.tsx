import { useEffect, useState } from 'react'
import { avatarUrl } from '../lib/avatar'

type Props = { path?: string | null; name: string; size?: number; className?: string }

// Foto profil bulat. Jika belum ada foto (atau gagal dimuat), tampil huruf pertama nama.
export default function Avatar({ path, name, size = 40, className = '' }: Props) {
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [path])
  const url = bad ? null : avatarUrl(path)
  const box = { width: size, height: size }
  if (url) return <img src={url} alt="" loading="lazy" width={size} height={size} style={box} onError={() => setBad(true)} className={`shrink-0 rounded-full object-cover ${className}`} />
  return (
    <span aria-hidden style={{ ...box, fontSize: size * 0.42 }} className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-accent font-extrabold text-navy-950 ${className}`}>
      {(name.trim().charAt(0) || '?').toUpperCase()}
    </span>
  )
}
