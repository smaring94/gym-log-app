import { go } from './router'

const TABS = [
  { path: '', label: 'Routines' },
  { path: 'calendar', label: 'Calendar' },
  { path: 'progress', label: 'Progress' },
  { path: 'history', label: 'History' },
  { path: 'settings', label: 'Settings' },
]

export function TabBar({ current }: { current: string }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-800 bg-zinc-950 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-xl">
        {TABS.map((t) => (
          <button
            key={t.path}
            type="button"
            aria-current={current === t.path ? 'page' : undefined}
            className={`min-h-16 flex-1 text-sm font-semibold ${current === t.path ? 'text-lime-400' : 'text-zinc-400'}`}
            onClick={() => go(t.path)}
          >
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  )
}
