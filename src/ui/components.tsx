import { createContext, useCallback, useContext, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { go } from './router'

type Variant = 'primary' | 'secondary' | 'danger'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-lime-400 text-zinc-950 active:bg-lime-300',
  secondary: 'bg-zinc-800 text-zinc-100 active:bg-zinc-700',
  danger: 'bg-red-950 text-red-300 active:bg-red-900',
}

export function Button({
  variant = 'secondary', className = '', ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-xl px-4 font-semibold disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

export function Page({
  title, back, action, children,
}: { title: string; back?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-xl px-3 pb-28">
      <header className="sticky top-0 z-10 -mx-3 flex items-center gap-2 bg-zinc-950/95 px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {back !== undefined && (
          <Button aria-label="Back" onClick={() => go(back)} className="w-12 !px-0 text-xl">‹</Button>
        )}
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{title}</h1>
        {action}
      </header>
      <main className="space-y-3">{children}</main>
    </div>
  )
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-2xl bg-zinc-900 p-3 ${className}`}>{children}</section>
)

/** A bottom sheet over the screen. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/70" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[85dvh] w-full max-w-xl space-y-3 overflow-y-auto rounded-t-3xl bg-zinc-900 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold">{title}</h2>
        {children}
      </div>
    </div>
  )
}

type Ask = { message: string; confirm: string; danger?: boolean }
const ConfirmContext = createContext<(ask: Ask) => Promise<boolean>>(async () => false)
export const useConfirm = () => useContext(ConfirmContext)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<(Ask & { done: (ok: boolean) => void }) | null>(null)
  const ask = useCallback((a: Ask) => new Promise<boolean>((done) => setPending({ ...a, done })), [])
  const close = (ok: boolean) => {
    pending?.done(ok)
    setPending(null)
  }
  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {pending && (
        <Sheet title={pending.message} onClose={() => close(false)}>
          <Button variant={pending.danger ? 'danger' : 'primary'} className="w-full" onClick={() => close(true)}>
            {pending.confirm}
          </Button>
          <Button className="w-full" onClick={() => close(false)}>Cancel</Button>
        </Sheet>
      )}
    </ConfirmContext.Provider>
  )
}
