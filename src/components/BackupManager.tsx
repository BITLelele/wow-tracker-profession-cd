
import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'

import {
  Database,
  Download,
  Upload,
  ShieldCheck,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  Users,
  Hammer,
  History,
  X,
} from 'lucide-react'

import { db } from '../data/db'
import { formatDate } from '../lib/cooldowns'

import {
  downloadBackup,
  readBackupFile,
  restoreBackup,
} from '../lib/backup'

import type {
  BackupData,
  ImportMode,
} from '../lib/backup'

import Modal from './Modal'

export default function BackupManager() {
  const fileInput = useRef<HTMLInputElement>(null)

  const characterCount = useLiveQuery(
    () => db.characters.count(),
    [],
    0
  )

  const craftCount = useLiveQuery(
    () => db.crafts.count(),
    [],
    0
  )

  const historyCount = useLiveQuery(
    () => db.history.count(),
    [],
    0
  )

  const [backup, setBackup] =
    useState<BackupData | null>(null)

  const [filename, setFilename] = useState('')
  const [mode, setMode] = useState<ImportMode>('merge')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleExport() {
    setBusy(true)
    setMessage('')
    setError('')

    try {
      const name = await downloadBackup()

      setMessage(`Backup download started: ${name}`)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to export backup.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleFile(file: File) {
    setBusy(true)
    setMessage('')
    setError('')
    setBackup(null)
    setConfirmed(false)
    setMode('merge')

    try {
      const parsed = await readBackupFile(file)

      setFilename(file.name)
      setBackup(parsed)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to read backup.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleImport() {
    if (!backup || busy) return

    if (mode === 'replace' && !confirmed) return

    setBusy(true)
    setMessage('')
    setError('')

    try {
      await restoreBackup(backup, mode)

      setBackup(null)
      setConfirmed(false)

      setMessage(
        mode === 'merge'
          ? 'Backup merged successfully.'
          : 'Backup restored successfully.'
      )

      // Reload to refresh settings and timer state.
      window.setTimeout(() => {
        window.location.reload()
      }, 1200)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to restore backup.'
      )
    } finally {
      setBusy(false)
    }
  }

  function closePreview() {
    if (busy) return

    setBackup(null)
    setConfirmed(false)
    setError('')
  }

  const stats = [
    {
      label: 'Characters',
      value: characterCount,
      icon: Users,
    },
    {
      label: 'Recipes',
      value: craftCount,
      icon: Hammer,
    },
    {
      label: 'History',
      value: historyCount,
      icon: History,
    },
  ]

  return (
    <>
      <section className="space-y-5 rounded-xl border border-wow-border bg-wow-card p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-wow-gold/10 p-3 text-wow-gold">
            <Database size={22} />
          </div>

          <div>
            <h3 className="text-lg font-semibold">
              Data & Backup
            </h3>

            <p className="text-xs text-wow-muted">
              Manage and protect your local data.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 border-t border-wow-border pt-5">
          {stats.map(item => {
            const Icon = item.icon

            return (
              <div
                key={item.label}
                className="rounded-lg border border-wow-border bg-wow-bg p-4"
              >
                <Icon
                  size={18}
                  className="mb-2 text-wow-gold"
                />

                <p className="text-xs text-wow-muted">
                  {item.label}
                </p>

                <p className="mt-1 text-2xl font-bold text-wow-gold">
                  {item.value}
                </p>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-lg border border-wow-border bg-wow-bg/50 p-5">
            <div className="flex items-center gap-2">
              <Download
                size={20}
                className="text-wow-gold"
              />

              <h4 className="font-semibold">
                Export Backup
              </h4>
            </div>

            <p className="text-sm leading-relaxed text-wow-muted">
              Save your characters, recipes, cooldowns,
              crafting history and application settings
              to a JSON backup file.
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={handleExport}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-wow-gold px-4 py-3 text-sm font-semibold text-wow-bg hover:bg-wow-gold-light disabled:opacity-50"
            >
              <Download size={18} />
              Export Backup (.json)
            </button>
          </div>

          <div className="space-y-4 rounded-lg border border-wow-border bg-wow-bg/50 p-5">
            <div className="flex items-center gap-2">
              <Upload
                size={20}
                className="text-wow-gold"
              />

              <h4 className="font-semibold">
                Import Backup
              </h4>
            </div>

            <p className="text-sm leading-relaxed text-wow-muted">
              Restore a previous backup or merge data
              from another installation of WoW Forever.
            </p>

            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={event => {
                const file = event.target.files?.[0]

                if (file) {
                  void handleFile(file)
                }

                event.target.value = ''
              }}
            />

            <button
              type="button"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-wow-gold/40 px-4 py-3 text-sm font-semibold text-wow-gold hover:bg-wow-gold/10 disabled:opacity-50"
            >
              <Upload size={18} />
              Choose Backup File
            </button>
          </div>
        </div>

        {message && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-green-500/20 bg-green-500/5 p-4 text-sm text-green-400"
          >
            <CheckCircle2
              size={18}
              className="shrink-0"
            />

            <span className="break-all">
              {message}
            </span>
          </div>
        )}

        {error && !backup && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400"
          >
            <AlertTriangle
              size={18}
              className="shrink-0"
            />

            {error}
          </div>
        )}

        <div className="flex items-start gap-3 border-t border-wow-border pt-5">
          <ShieldCheck
            size={20}
            className="shrink-0 text-green-400"
          />

          <p className="text-xs leading-relaxed text-wow-muted">
            Your data is stored locally on this device.
            Backups do not require an account or an
            internet connection. Export a backup regularly
            to protect against accidental data loss.
          </p>
        </div>
      </section>

      {backup && (
        <Modal
          title="Import Backup"
          description="Review your backup before restoring data."
          onClose={closePreview}
        >
          <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-lg border border-wow-border bg-wow-bg p-4">
              <FileJson
                size={28}
                className="shrink-0 text-wow-gold"
              />

              <div className="min-w-0">
                <p className="break-all text-sm font-semibold">
                  {filename}
                </p>

                <p className="mt-1 text-xs text-wow-muted">
                  Exported: {formatDate(backup.exportedAt)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: 'Characters',
                  count: backup.data.characters.length,
                },
                {
                  label: 'Recipes',
                  count: backup.data.crafts.length,
                },
                {
                  label: 'History',
                  count: backup.data.history.length,
                },
              ].map(item => (
                <div
                  key={item.label}
                  className="rounded-lg border border-wow-border bg-wow-bg p-3 text-center"
                >
                  <p className="text-xs text-wow-muted">
                    {item.label}
                  </p>

                  <p className="mt-1 text-xl font-bold text-wow-gold">
                    {item.count}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 text-sm text-green-400">
              <CheckCircle2 size={17} />
              Backup validation passed
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold">
                Import Mode
              </h4>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMode('merge')
                  setConfirmed(false)
                  setError('')
                }}
                className={`w-full rounded-lg border p-4 text-left ${
                  mode === 'merge'
                    ? 'border-wow-gold bg-wow-gold/5'
                    : 'border-wow-border bg-wow-bg'
                }`}
              >
                <p className="text-sm font-semibold">
                  Merge Data (Recommended)
                </p>

                <p className="mt-1 text-xs leading-relaxed text-wow-muted">
                  Keep existing records and settings.
                  Add new characters, recipes and history.
                  Matching IDs are skipped.
                </p>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMode('replace')
                  setConfirmed(false)
                  setError('')
                }}
                className={`w-full rounded-lg border p-4 text-left ${
                  mode === 'replace'
                    ? 'border-red-500/60 bg-red-500/5'
                    : 'border-wow-border bg-wow-bg'
                }`}
              >
                <p className="text-sm font-semibold">
                  Replace All Data
                </p>

                <p className="mt-1 text-xs leading-relaxed text-wow-muted">
                  Replace all local characters, recipes,
                  history and settings with this backup.
                </p>
              </button>
            </div>

            {mode === 'replace' && (
              <div className="space-y-3 rounded-lg border border-red-500/30 bg-red-500/5 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-red-400">
                  <AlertTriangle size={18} />
                  Data Replacement Warning
                </div>

                <p className="text-xs leading-relaxed text-wow-muted">
                  Existing data will be permanently
                  replaced. Export your current data
                  before continuing.
                </p>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleExport}
                  className="flex items-center gap-2 rounded-lg border border-wow-border px-3 py-2 text-xs text-wow-gold"
                >
                  <Download size={14} />
                  Export Current Data First
                </button>

                {message && (
                  <p className="break-all text-xs text-green-400">
                    {message}
                  </p>
                )}

                <label className="flex cursor-pointer items-start gap-3 text-xs">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    disabled={busy}
                    onChange={event =>
                      setConfirmed(event.target.checked)
                    }
                    className="mt-0.5 accent-red-500"
                  />

                  I understand that my existing data
                  will be replaced.
                </label>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-400"
              >
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 border-t border-wow-border pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={closePreview}
                className="flex items-center gap-2 rounded-lg border border-wow-border px-4 py-2.5 text-sm"
              >
                <X size={16} />
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  busy ||
                  (mode === 'replace' && !confirmed)
                }
                onClick={handleImport}
                className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-40 ${
                  mode === 'replace'
                    ? 'bg-red-600 text-white'
                    : 'bg-wow-gold text-wow-bg'
                }`}
              >
                <Upload size={16} />

                {busy
                  ? 'Processing...'
                  : mode === 'replace'
                    ? 'Replace All Data'
                    : 'Merge Backup'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
