import { useState } from 'react'
import { discardDraft, finishWorkout, saveDraft } from '../data/repo'
import type { Draft } from '../data/types'
import { Button, Page, useConfirm } from '../ui/components'
import { go } from '../ui/router'
import type { Data } from '../ui/useData'
import { useWakeLock } from '../ui/useWakeLock'
import { WorkoutEditor } from './WorkoutEditor'

export function ActiveWorkout({ data }: { data: Data }) {
  if (!data.draft) {
    return (
      <Page title="Workout" back="">
        <p className="text-zinc-400">No workout in progress.</p>
      </Page>
    )
  }
  return <Active data={data} initial={data.draft} />
}

function Active({ data, initial }: { data: Data; initial: Draft }) {
  const confirm = useConfirm()
  const awake = useWakeLock()
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')

  const save = async () => {
    try {
      await finishWorkout()
      go('', { replace: true })
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <Page title={draft.routineName} back="">
      <p className="text-xs text-zinc-500">
        Autosaved as you go.{awake ? ' Screen stays on.' : ' This browser can’t keep the screen on.'}
      </p>
      <WorkoutEditor
        data={data}
        form={draft}
        showLast
        onChange={(form) => {
          // Every change is written to the phone right away.
          const next: Draft = { ...form, id: 'active' }
          setDraft(next)
          setError('')
          void saveDraft(next)
        }}
      />
      <textarea
        className="w-full py-2"
        rows={2}
        aria-label="Workout notes"
        placeholder="Notes (optional)"
        value={draft.notes}
        onChange={(e) => {
          const next = { ...draft, notes: e.target.value }
          setDraft(next)
          void saveDraft(next)
        }}
      />
      {error && <p role="alert" className="text-red-400">{error}</p>}
      <Button variant="primary" className="min-h-14 w-full text-lg" onClick={save}>Save workout</Button>
      <Button
        variant="danger"
        className="w-full"
        onClick={async () => {
          const ok = await confirm({ message: 'Discard this workout? Nothing will be saved.', confirm: 'Discard workout', danger: true })
          if (!ok) return
          await discardDraft()
          go('', { replace: true })
        }}
      >
        Discard workout
      </Button>
    </Page>
  )
}
