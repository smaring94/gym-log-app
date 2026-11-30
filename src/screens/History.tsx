import { useState } from 'react'
import { daysAgo, formatDate, formatSets, sessionToForm } from '../data/logic'
import { deleteSession, updateSession } from '../data/repo'
import type { WorkoutForm, WorkoutSession } from '../data/types'
import { Button, Card, Page, useConfirm } from '../ui/components'
import { go } from '../ui/router'
import type { Data } from '../ui/useData'
import { WorkoutEditor } from './WorkoutEditor'

export function History({ data }: { data: Data }) {
  return (
    <Page title="History">
      {data.sessions.map((s) => (
        <button key={s.id} type="button" className="block w-full rounded-2xl bg-zinc-900 p-4 text-left active:bg-zinc-800" onClick={() => go(`history/${s.id}`)}>
          <div className="font-bold">{s.routineName}</div>
          <div className="text-sm text-zinc-400">
            {formatDate(s.date)} · {daysAgo(s.date)} ·{' '}
            {data.people.filter((p) => s.entries.some((e) => e.personId === p.id)).map((p) => p.name).join(' & ')}
          </div>
        </button>
      ))}
      {!data.sessions.length && <p className="text-zinc-400">No workouts saved yet.</p>}
    </Page>
  )
}

export function SessionDetail({ data, id }: { data: Data; id: string }) {
  const confirm = useConfirm()
  const [form, setForm] = useState<WorkoutForm | null>(null)
  const [error, setError] = useState('')
  const session = data.sessions.find((s) => s.id === id)
  if (!session) return <Page title="Workout not found" back="history">{null}</Page>

  if (form) {
    const date = new Date(form.date)
    const pad = (n: number) => String(n).padStart(2, '0')
    return (
      <Page title={`Edit ${session.routineName}`}>
        <label className="block text-sm text-zinc-400">
          Date
          <input
            type="date"
            className="block w-full"
            value={`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`}
            onChange={(e) => {
              if (!e.target.value) return
              const [y, m, d] = e.target.value.split('-').map(Number)
              const next = new Date(date)
              next.setFullYear(y, m - 1, d)
              setForm({ ...form, date: next.toISOString() })
            }}
          />
        </label>
        <WorkoutEditor data={data} form={form} showLast={false} onChange={setForm} />
        <textarea className="w-full py-2" rows={2} aria-label="Workout notes" placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        {error && <p role="alert" className="text-red-400">{error}</p>}
        <Button
          variant="primary"
          className="min-h-14 w-full text-lg"
          onClick={async () => {
            try {
              await updateSession(id, form)
              setForm(null)
              setError('')
            } catch (e) {
              setError((e as Error).message)
            }
          }}
        >
          Save changes
        </Button>
        <Button
          className="w-full"
          onClick={() => {
            setForm(null)
            setError('')
          }}
        >
          Cancel
        </Button>
      </Page>
    )
  }

  return (
    <View
      data={data}
      session={session}
      onEdit={() => setForm(sessionToForm(session, data.people))}
      onDelete={async () => {
        const ok = await confirm({ message: `Delete the ${session.routineName} workout from ${formatDate(session.date)}?`, confirm: 'Delete workout', danger: true })
        if (!ok) return
        await deleteSession(id)
        go('history', { replace: true })
      }}
    />
  )
}

function View({
  data, session, onEdit, onDelete,
}: { data: Data; session: WorkoutSession; onEdit: () => void; onDelete: () => void }) {
  const exerciseIds = [...new Set(session.entries.map((e) => e.exerciseId))]
  return (
    <Page title={session.routineName} back="history" action={<Button onClick={onEdit}>Edit</Button>}>
      <p className="text-zinc-400">{formatDate(session.date)}</p>
      {session.notes && <p className="text-sm whitespace-pre-wrap">{session.notes}</p>}
      {exerciseIds.map((exerciseId) => {
        const exercise = data.exercises.get(exerciseId)
        return (
          <Card key={exerciseId}>
            <h2 className="font-bold">{exercise?.name}</h2>
            <dl className="mt-1 space-y-1">
              {data.people.map((p) => {
                const sets = session.entries.filter((e) => e.exerciseId === exerciseId && e.personId === p.id).flatMap((e) => e.sets)
                return (
                  <div key={p.id} className="flex gap-2 text-sm">
                    <dt className="w-14 shrink-0 text-zinc-400">{p.name}</dt>
                    <dd>{formatSets(sets, exercise)}</dd>
                  </div>
                )
              })}
            </dl>
          </Card>
        )
      })}
      <Button variant="danger" className="w-full" onClick={onDelete}>Delete workout</Button>
    </Page>
  )
}
