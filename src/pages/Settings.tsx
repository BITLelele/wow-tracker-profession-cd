
import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import BackupManager from '../components/BackupManager'
import {
  Bell,
  Volume2,
  Clock,
  Monitor,
  CheckCircle2,
  Info,
  Globe,
} from 'lucide-react'

import { db, defaultSettings } from '../data/db'

import {
  getSettings,
  nextDailyReset,
  formatDate,
} from '../lib/cooldowns'

import {
  unlockAudio,
  playAlertSound,
  getNotificationPermission,
  requestDesktopPermission,
  showDesktopNotification,
} from '../lib/notifications'

import { useNow } from '../hooks/useNow'
import type { AppSettings } from '../types'

const inputClass =
  'w-full rounded-lg border border-wow-border bg-wow-bg px-4 py-3 text-sm'

function getTimeZones(): string[] {
  try {
    return [
      ...new Set([
        'UTC',
        defaultSettings.serverTimeZone,
        ...Intl.supportedValuesOf('timeZone'),
      ]),
    ].sort()
  } catch {
    return [
      'UTC',
      'Europe/Bucharest',
      'Europe/Paris',
      'Europe/London',
      'America/New_York',
      'America/Los_Angeles',
      defaultSettings.serverTimeZone,
    ]
  }
}

const timeZones = getTimeZones()

interface ToggleProps {
  title: string
  description: string
  checked: boolean
  onChange: (value: boolean) => void
}

function Toggle({
  title,
  description,
  checked,
  onChange,
}: ToggleProps) {
  return (
    <div className="flex items-center justify-between gap-5">
      <div>
        <p className="text-sm font-medium">{title}</p>

        <p className="mt-1 text-xs text-wow-muted">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-label={title}
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-wow-gold' : 'bg-wow-border'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
            checked ? 'left-0.5 translate-x-5' : 'left-0.5'
          }`}
        />
      </button>
    </div>
  )
}

function SettingsForm({
  initial,
}: {
  initial: AppSettings
}) {
  const [settings, setSettings] =
    useState<AppSettings>(initial)

  const [permission, setPermission] =
    useState(getNotificationPermission)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const now = useNow()
const currentMinute = Math.floor(now / 60_000)

const preview = useMemo(() => {
  try {
    const timestamp = nextDailyReset(
      currentMinute * 60_000,
      settings.dailyResetTime,
      settings.serverTimeZone
    )

    return formatDate(timestamp)
  } catch {
    return 'Invalid reset configuration'
  }
}, [
  currentMinute,
  settings.dailyResetTime,
  settings.serverTimeZone,
])
  async function update<K extends keyof AppSettings>(
  key: K,
  value: AppSettings[K]
) {
  setSettings(current => ({
    ...current,
    [key]: value,
  }))

  setMessage('')
  setError('')

  try {
    await db.transaction('rw', db.settings, async () => {
      const saved = await db.settings.get('main')

      const next = {
        ...defaultSettings,
        ...saved,
        [key]: value,
        id: 'main',
      }

      if (
        key === 'dailyResetTime' ||
        key === 'serverTimeZone'
      ) {
        nextDailyReset(
          Date.now(),
          next.dailyResetTime,
          next.serverTimeZone
        )
      }

      await db.settings.put(next)
    })

    setMessage('Settings saved automatically.')
  } catch {
    setError('Unable to save settings. Check the selected value.')
  }
}

  let serverTime = 'Invalid time zone'

  try {
    serverTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: settings.serverTimeZone,
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(now)
  } catch {
    // Display the fallback message.
  }

  async function enableDesktop() {
    setError('')
    setMessage('')

    try {
      const result = await requestDesktopPermission()

      setPermission(result)

      if (result === 'granted') {
        setMessage('Desktop notifications are allowed.')
      } else {
        setError(
          'Desktop notifications are not allowed by the browser.'
        )
      }
    } catch {
      setError('Unable to request notification permission.')
    }
  }


  async function testSound() {
    setMessage('')
    setError('')

    const unlocked = await unlockAudio()

    if (unlocked && playAlertSound()) {
      setMessage('Test sound played.')
    } else {
      setError('Audio playback is unavailable.')
    }
  }

  function testDesktop() {
    setMessage('')
    setError('')

    const success = showDesktopNotification(
      'WoW Forever – Test Notification',
      'Your desktop notifications are working!',
      'wow-test-notification'
    )

    if (success) {
      setMessage('Test notification sent.')
    } else {
      setError(
        'Allow desktop notifications in your browser first.'
      )
    }
  }

  return (
    <div className="animate-fade-in space-y-7">
      <div>
        <h2 className="text-3xl font-bold text-white">
          Settings
        </h2>

        <p className="mt-1 text-sm text-wow-muted">
          Customize your cooldown tracker.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <section className="space-y-5 rounded-xl border border-wow-border bg-wow-card p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-wow-gold/10 p-3 text-wow-gold">
              <Bell size={22} />
            </div>

            <div>
              <h3 className="text-lg font-semibold">
                Notifications
              </h3>

              <p className="text-xs text-wow-muted">
                Configure your crafting alerts.
              </p>
            </div>
          </div>

          <div className="space-y-5 border-t border-wow-border pt-5">
            <Toggle
              title="Enable Notifications"
              description="Receive in-app and allowed desktop alerts."
              checked={settings.notificationsEnabled}
              onChange={value =>
                update('notificationsEnabled', value)
              }
            />

            <Toggle
              title="Sound Alerts"
              description="Play a sound when a notification arrives."
              checked={settings.soundEnabled}
              onChange={value =>
                update('soundEnabled', value)
              }
            />

            <button
              onClick={testSound}
              className="flex items-center gap-2 rounded-lg border border-wow-border px-4 py-2.5 text-sm hover:border-wow-gold/50"
            >
              <Volume2 size={16} />
              Test Sound
            </button>
          </div>

          <div className="space-y-3 border-t border-wow-border pt-5">
            <label className="block text-sm font-medium">
              Default Reminder
            </label>

            <select
              className={inputClass}
              value={settings.defaultReminderMinutes}
              onChange={event =>
                update(
                  'defaultReminderMinutes',
                  Number(event.target.value)
                )
              }
            >
              <option value={0}>Disabled</option>

              {[5, 15, 30, 60].map(minutes => (
                <option key={minutes} value={minutes}>
                  {minutes} minutes before expiration
                </option>
              ))}
            </select>

            <p className="text-xs text-wow-muted">
              Default reminder for new recipes.
              Existing recipes keep their own reminder settings.
            </p>
          </div>

          <div className="space-y-4 border-t border-wow-border pt-5">
            <div className="flex items-center gap-2">
              <Monitor
                size={18}
                className="text-wow-gold"
              />

              <h4 className="text-sm font-semibold">
                Desktop Notifications
              </h4>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-wow-bg p-3 text-sm">
              <span className="text-wow-muted">
                Browser Permission
              </span>

              <span
                className={
                  permission === 'granted'
                    ? 'text-green-400'
                    : permission === 'denied'
                      ? 'text-red-400'
                      : 'text-wow-gold'
                }
              >
                {permission === 'granted'
                  ? 'Allowed'
                  : permission === 'denied'
                    ? 'Blocked'
                    : permission === 'unsupported'
                      ? 'Unsupported'
                      : 'Not Requested'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={enableDesktop}
                disabled={
                  permission === 'granted' ||
                  permission === 'unsupported'
                }
                className="rounded-lg bg-wow-gold px-4 py-2.5 text-sm font-semibold text-wow-bg disabled:opacity-40"
              >
                Allow Desktop Notifications
              </button>

              <button
                onClick={testDesktop}
                disabled={permission !== 'granted'}
                className="rounded-lg border border-wow-border px-4 py-2.5 text-sm disabled:opacity-40"
              >
                Test Notification
              </button>
            </div>

            {permission === 'denied' && (
              <p className="text-xs text-red-400">
                Notifications are blocked. Change the
                permission in your browser site settings.
              </p>
            )}
          </div>
        </section>

        <section className="space-y-5 rounded-xl border border-wow-border bg-wow-card p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-wow-gold/10 p-3 text-wow-gold">
              <Clock size={22} />
            </div>

            <div>
              <h3 className="text-lg font-semibold">
                Server & Daily Reset
              </h3>

              <p className="text-xs text-wow-muted">
                Configure server-based cooldowns.
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-wow-border pt-5">
            <label className="block text-sm font-medium">
              Server Time Zone
            </label>

            <select
              className={inputClass}
              value={settings.serverTimeZone}
              onChange={event =>
                update('serverTimeZone', event.target.value)
              }
            >
              {[
                ...new Set([
                  ...timeZones,
                  settings.serverTimeZone,
                ]),
              ].map(zone => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-wow-border bg-wow-bg p-4">
            <Globe
              size={22}
              className="text-wow-gold"
            />

            <div>
              <p className="text-xs text-wow-muted">
                Current Server Time
              </p>

              <p className="mt-1 text-lg font-semibold tabular-nums">
                {serverTime}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium">
              Daily Reset Time
            </label>

            <input
              type="time"
              required
              className={inputClass}
              value={settings.dailyResetTime}
              onChange={event =>
                update('dailyResetTime', event.target.value)
              }
            />

            <p className="text-xs text-wow-muted">
              Reset time in the selected server time zone.
            </p>
          </div>

          {preview && (
            <div className="rounded-lg border border-wow-gold/20 bg-wow-gold/5 p-4">
              <p className="text-xs text-wow-muted">
                Next Reset (Local Time)
              </p>

              <p className="mt-1 font-semibold text-wow-gold">
                {preview}
              </p>
            </div>
          )}

          <div className="flex items-start gap-3 rounded-lg bg-wow-bg p-4">
            <Info
              size={18}
              className="mt-0.5 shrink-0 text-wow-muted"
            />

            <p className="text-xs leading-relaxed text-wow-muted">
              Changing server settings affects future daily
              cooldown calculations. Existing cooldown timers
              are preserved. Fixed duration cooldowns are
              independent of server reset settings.
            </p>
          </div>
        </section>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-wow-border bg-wow-card p-5">
        <Info
          size={20}
          className="shrink-0 text-wow-gold"
        />

        <div>
          <h4 className="text-sm font-semibold">
            About Background Notifications
          </h4>

          <p className="mt-2 text-xs leading-relaxed text-wow-muted">
            Keep the application open to receive cooldown
            notifications. Your timers continue to track
            real time even when the application is closed,
            but alerts cannot be guaranteed while the
            browser is closed or suspended.
          </p>
        </div>
      </div>

      {message && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg border border-green-500/20 bg-green-500/5 p-4 text-sm text-green-400"
        >
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400"
        >
          {error}
        </div>
      )}

 <div className="flex flex-wrap items-center justify-between gap-3">
  <div className="flex items-center gap-2 text-sm text-wow-muted">
    <CheckCircle2 size={16} />
    Changes are saved automatically.
  </div>

  <button
    onClick={async () => {
      if (!window.confirm('Restore default settings?')) {
        return
      }

      try {
        await db.settings.put({
          ...defaultSettings,
          id: 'main',
        })

        setSettings({ ...defaultSettings })
        setMessage('Default settings restored.')
        setError('')
      } catch {
        setError('Unable to restore default settings.')
      }
    }}
    className="rounded-lg border border-wow-border px-5 py-3 text-sm"
  >
    Restore Defaults
  </button>
</div>
    </div>
  )
}

export default function Settings() {
  const settings = useLiveQuery(getSettings)

  if (!settings) {
    return (
      <p className="text-sm text-wow-muted">
        Loading settings...
      </p>
    )
  }

  return (
    <div className="space-y-7">
      <SettingsForm initial={settings} />

      <BackupManager />
    </div>
  )
}
