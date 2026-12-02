import { useCallback, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react'
import { testimonials, type Testimonial } from '../lib/data'
import Avatar from './Avatar'

const INTERVAL = 6000 // ms per slide

const variants = {
  enter: (d: number) => ({ x: d > 0 ? 90 : -90, opacity: 0, scale: 0.96 }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (d: number) => ({ x: d > 0 ? -90 : 90, opacity: 0, scale: 0.96 })
}

// items kosong/tidak diisi → pakai data demo dari lib/data.ts
export default function Testimonials({ items = testimonials }: { items?: Testimonial[] }) {
  const total = items.length
  const reduce = useReducedMotion()
  const [[page, dir], setPage] = useState<[number, number]>([0, 1])
  const [paused, setPaused] = useState(false)

  const index = total ? ((page % total) + total) % total : 0
  const go = useCallback((to: number, d: number) => setPage([to, d]), [])
  const next = useCallback(() => go(index + 1, 1), [go, index])
  const prev = useCallback(() => go(index - 1, -1), [go, index])

  if (!total) return null
  const t = items[index]
  const rating = t.rating ?? 5
  const multi = total > 1

  return (
    <div
      role="region" aria-roledescription="carousel" aria-label="Testimoni pelanggan" tabIndex={0}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onKeyDown={e => { if (!multi) return; if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev() }}
      className="relative mx-auto max-w-3xl rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
    >
      <div className="pointer-events-none absolute -left-10 top-10 h-48 w-48 rounded-full bg-brand/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 bottom-0 h-48 w-48 rounded-full bg-accent/15 blur-3xl" />

      <div className="relative mb-6 flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-extrabold">Testimoni</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Kata mereka yang sudah memakai layanan kami</p>
        </div>
        {multi && (
          <div className="flex items-center gap-2">
            <span className="mr-1 text-xs tabular-nums text-slate-500">{index + 1} / {total}</span>
            <button type="button" onClick={prev} aria-label="Testimoni sebelumnya" className="btn-ghost !p-2.5"><ChevronLeft className="h-4 w-4" /></button>
            <button type="button" onClick={next} aria-label="Testimoni berikutnya" className="btn-ghost !p-2.5"><ChevronRight className="h-4 w-4" /></button>
          </div>
        )}
      </div>

      <div className="relative overflow-hidden rounded-3xl">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.figure
            key={index} custom={dir} variants={variants} initial="enter" animate="center" exit="exit"
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 30 }}
            drag={multi ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} style={{ touchAction: 'pan-y' }}
            onDragEnd={(_, info) => { if (info.offset.x < -60) next(); else if (info.offset.x > 60) prev() }}
            aria-live={paused ? 'polite' : 'off'}
            className={`card relative m-0 select-none overflow-hidden p-7 md:p-10 ${multi ? 'cursor-grab active:cursor-grabbing' : ''}`}
          >
            <Quote className="pointer-events-none absolute right-6 top-6 h-20 w-20 text-brand/15" aria-hidden />
            <div className="relative flex gap-1" aria-label={`Rating ${rating} dari 5`}>
              {[0, 1, 2, 3, 4].map(i => (
                <motion.span key={i} initial={reduce ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.15 + i * 0.07, type: 'spring', stiffness: 400, damping: 15 }}>
                  <Star className={`h-5 w-5 ${i < rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-white/20'}`} />
                </motion.span>
              ))}
            </div>
            <blockquote className="relative mt-5 whitespace-pre-line break-words text-lg font-medium leading-relaxed md:text-xl">“{t.text}”</blockquote>
            <figcaption className="relative mt-7 flex items-center gap-3">
              <Avatar path={t.avatarPath} name={t.name} size={48} />
              <span>
                <span className="block font-bold">{t.name}</span>
                {t.service && <span className="mt-0.5 inline-block rounded-full border border-brand/40 px-2.5 py-0.5 text-xs font-semibold text-brand">{t.service}</span>}
              </span>
            </figcaption>
          </motion.figure>
        </AnimatePresence>

        {/* Pindah slide otomatis saat bar progres selesai; berhenti saat di-hover/fokus. */}
        {multi && !reduce && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-slate-200/60 dark:bg-white/10">
            <div
              key={index}
              onAnimationEnd={next}
              className="h-full origin-left bg-gradient-to-r from-brand to-accent"
              style={{ animation: `tprogress ${INTERVAL}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' }}
            />
          </div>
        )}
      </div>

      {multi && (
        <div className="mt-5 flex justify-center gap-2" role="tablist" aria-label="Pilih testimoni">
          {items.map((x, i) => (
            <button
              key={`${x.name}-${i}`} type="button" role="tab" aria-selected={i === index} aria-label={`Testimoni dari ${x.name}`}
              onClick={() => go(i, i > index ? 1 : -1)}
              className={`h-2 rounded-full transition-all duration-300 ${i === index ? 'w-8 bg-gradient-to-r from-brand to-accent' : 'w-2 bg-slate-300 hover:bg-slate-400 dark:bg-white/20 dark:hover:bg-white/40'}`}
            />
          ))}
        </div>
      )}
    </div>
  )
}
