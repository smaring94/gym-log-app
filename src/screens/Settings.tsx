import { useEffect, useRef, useState } from 'react'
import { exportBackup, importBackup, parseBackup } from '../data/backup'
import { formatDate } from '../data/logic'
import { Button, Card, Page, useConfirm } from '../ui/components'

async function backupFile() {
  const backup = await exportBackup()
  const name = `gym-log-backup-${backup.exportedAt.slice(0, 10)}.json`
  return new File([JSON.stringify(backup, null, 2)], name, { type: 'application/json' })
}

export function Settings() {
  const confirm = useConfirm()
  const input = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [persisted, setPersisted] = useState<boolean>()
  const canShare = !!navigator.canShare?.({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] })

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted)
  }, [])

  const download = async () => {
    const file = await backupFile()
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    setMessage(`Saved ${file.name} to your downloads.`)
  }

  const restore = async (file: File) => {
    try {
      const backup = parseBackup(await file.text())
      const workouts = backup.sessions.filter((s) => !s.deletedAt).length
      const ok = await confirm({
        message: `Replace everything on this phone with the backup from ${formatDate(backup.exportedAt)} (${workouts} workouts)? Any workout in progress is discarded.`,
        confirm: 'Replace my data',
        danger: true,
      })
      if (!ok) return
      await importBackup(backup)
      setMessage('Backup restored.')
    } catch (e) {
      setMessage((e as Error).message)
    }
  }

  return (
    <Page title="Settings">
      <Card className="space-y-2">
        <h2 className="font-bold">Backup</h2>
        <p className="text-sm text-zinc-400">Your data lives only on this phone. Export it now and then, and keep the file somewhere safe.</p>
        <Button variant="primary" className="w-full" onClick={download}>Export to file</Button>
        {canShare && (
          <Button className="w-full" onClick={async () => {
            try {
              await navigator.share({ files: [await backupFile()] })
            } catch {
              // Closing the share menu is not an error worth showing.
            }
          }}>
            Share backup
          </Button>
        )}
        <Button className="w-full" onClick={() => input.current?.click()}>Import from file</Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Backup file"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void restore(file)
          }}
        />
        {message && <p role="status" className="text-sm text-lime-400">{message}</p>}
      </Card>
      <p className="text-sm text-zinc-500">
        {persisted ? 'Storage is protected: the browser will not clear it on its own.' : 'The browser has not guaranteed storage yet. Installing the app to your home screen helps.'}
      </p>
    </Page>
  )
}
