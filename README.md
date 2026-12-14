# Gym Log

A workout log for two people. Installable web app; all data stays on the device.

## Run it on a computer

```powershell
npm.cmd install
```

```powershell
npm.cmd run dev
```

## Publishing

GitHub Pages builds and publishes the app on every push to `main`
(see `.github/workflows/deploy.yml`):

```powershell
git push
```

## Add to your home screen

Open the published address while online.

- **Chrome:** tap the menu, then **Install app** or **Add to Home screen**.
- **Safari:** tap **Share**, then **Add to Home Screen**.

Then open it once from the new icon. After that it works without signal.

## Backups

Settings → **Export to file** saves everything. **Import from file** replaces everything on
that device with the file. It is a one-way copy, not a sync.

## For developers

```powershell
npm.cmd test
```

- The app icon is drawn in `public/icon.svg`. The PNG icons next to it (`icon-192.png`,
  `icon-512.png`, `apple-touch-icon.png`) are pictures rendered from that file at 192, 512 and
  180 pixels. Render them again after changing the drawing.
- `src/data/` holds all data code. Screens only use `repo.ts` and `backup.ts`, which is where
  cloud sync would go.
- Records have string IDs, `updatedAt` and `deletedAt` (deleting only marks them).
- Workout history is never stored in the code.
