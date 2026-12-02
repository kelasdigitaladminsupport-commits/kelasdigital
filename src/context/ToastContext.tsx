import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
type T = { id: number; text: string; type: 'ok' | 'err' }
const Ctx = createContext<(text: string, type?: 'ok' | 'err') => void>(() => {})
export const useToast = () => useContext(Ctx)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([])
  const push = useCallback((text: string, type: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random()
    setList(l => [...l, { id, text, type }])
    setTimeout(() => setList(l => l.filter(t => t.id !== id)), 3500)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed bottom-24 right-4 z-[60] flex flex-col gap-2">
        <AnimatePresence>
          {list.map(t => (
            <motion.div key={t.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
              className={`rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${t.type === 'ok' ? 'bg-brand text-navy-950' : 'bg-red-500 text-white'}`}>
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
