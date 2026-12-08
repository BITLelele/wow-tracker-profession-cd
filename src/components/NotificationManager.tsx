import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Bell, CheckCircle2, X, Hammer, Clock, Undo2 } from 'lucide-react'

import { db } from '../data/db'
import { getSettings, MINUTE } from '../lib/cooldowns'
import { useNow } from '../hooks/useNow'

import {
  unlockAudio,
  playAlertSound,
  showDesktopNotification,
  claimNotification,
  subscribeActionNotifications,
} from '../lib/notifications'

import type { AppNotification } from '../lib/notifications'

export default function NotificationManager() {
  const now = useNow()

  const crafts = useLiveQuery(
    () => db.crafts.toArray(),
    []
  )

  const characters = useLiveQuery(
    () => db.characters.toArray(),
    []
  )

  const settings = useLiveQuery(getSettings)

  const [notifications, setNotifications] =
    useState<AppNotification[]>([])

  useEffect(() => subscribeActionNotifications(notification => {
    setNotifications(current => [...current, notification].slice(-4))
  }), [])

  const observedTimers = useRef(new Map<string, number>())
  const initialized = useRef(false)

  useEffect(() => {
    function activateAudio() {
      void unlockAudio().then(success => {
        if (success) {
          window.removeEventListener(
            'pointerdown',
            activateAudio
          )

          window.removeEventListener(
            'keydown',
            activateAudio
          )
        }
      })
    }

    window.addEventListener('pointerdown', activateAudio)
    window.addEventListener('keydown', activateAudio)

    return () => {
      window.removeEventListener('pointerdown', activateAudio)
      window.removeEventListener('keydown', activateAudio)
    }
  }, [])

  useEffect(() => {
    if (!crafts || !characters || !settings) return

    const previous = observedTimers.current
    const next = new Map(
      crafts.map(craft => [craft.id, craft.readyAt])
    )

    const firstRun = !initialized.current

    observedTimers.current = next
    initialized.current = true

    if (!settings.notificationsEnabled) return

    const pending: AppNotification[] = []

    for (const craft of crafts) {
      const remaining = craft.readyAt - Date.now()
      const previousReadyAt = previous.get(craft.id)

      const character = characters.find(
        item => item.id === craft.characterId
      )

      const owner = character?.name ?? 'Unknown character'

      // Shared cooldowns produce a single alert per group.
      const identity = craft.sharedCooldownId
        ? JSON.stringify([
            craft.characterId,
            craft.sharedCooldownId,
          ])
        : craft.id

      const baseKey = `${identity}:${craft.readyAt}`

      if (remaining <= 0) {
        const unchangedTimer =
          previousReadyAt === craft.readyAt

        const recentlyExpired =
          remaining >= -10 * MINUTE

        // Ignore newly created ready recipes and manual
        // changes that mark a recipe as ready.
        if (
          !craft.lastCraftedAt ||
          craft.readyAt <= craft.lastCraftedAt ||
          (!firstRun && !unchangedTimer) ||
          (firstRun && !recentlyExpired)
        ) {
          claimNotification(`${baseKey}:ready`)
          continue
        }

        const key = `${baseKey}:ready`

        if (!claimNotification(key)) continue

        pending.push({
          id: key,
          title: 'Ready to Craft!',
          message: `${craft.name} is ready on ${owner}.`,
          kind: 'ready',
        })

        continue
      }

      if (
        craft.reminderMinutes > 0 &&
        remaining <= craft.reminderMinutes * MINUTE
      ) {
        const key = `${baseKey}:reminder`

        if (!claimNotification(key)) continue

        const minutes = Math.ceil(remaining / MINUTE)

        pending.push({
          id: key,
          title: 'Cooldown Almost Ready',
          message:
            `${craft.name} on ${owner} will be ready in approximately ${minutes} min.`,
          kind: 'reminder',
        })
      }
    }

    if (pending.length === 0) return

    for (const notification of pending) {
      showDesktopNotification(
        notification.title,
        notification.message,
        notification.id
      )
    }

    if (settings.soundEnabled) {
      playAlertSound()
    }

    // Defer the UI update until after the effect.
    queueMicrotask(() => {
  setNotifications(current => {
    const existingIds = new Set(
      current.map(item => item.id)
    )

    const fresh = pending.filter(
      item => !existingIds.has(item.id)
    )

    return [...current, ...fresh].slice(-4)
  })
})
  }, [now, crafts, characters, settings])

  useEffect(() => {
    if (notifications.length === 0) return

    const timer = window.setTimeout(() => {
      setNotifications(current => current.slice(1))
    }, 10_000)

    return () => window.clearTimeout(timer)
  }, [notifications])

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[360px] max-w-[calc(100vw-2.5rem)] flex-col gap-3"
    >
      {notifications.slice(-4).map(notification => {
        const styles = {
          ready: { color: '#22c55e', Icon: CheckCircle2 },
          reminder: { color: '#f59e0b', Icon: Bell },
          crafted: { color: '#c9a45c', Icon: Hammer },
          edit: { color: '#60a5fa', Icon: Clock },
          undo: { color: '#8b919e', Icon: Undo2 },
          'manual-ready': { color: '#22c55e', Icon: CheckCircle2 },
        }
        const { color, Icon } = styles[notification.kind]

        return (
          <div
            key={notification.id}
            className="pointer-events-auto animate-fade-in rounded-xl border bg-wow-card p-4 shadow-2xl"
            style={{
  borderColor: `${color}90`,
  borderLeft: `4px solid ${color}`,
  background: `linear-gradient(
    110deg,
    ${color}12,
    #171a21 65%
  )`,
}}
          >
            <div className="flex items-start gap-3">
              <div
                className="rounded-lg p-2"
                style={{
                  color,
                  backgroundColor: `${color}15`,
                }}
              >
                <Icon size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <h4
                  className="text-sm font-bold"
                  style={{ color }}
                >
                  {notification.title}
                </h4>

                <p className="mt-1 text-xs leading-relaxed text-wow-muted">
                  {notification.message}
                </p>
              </div>

              <button
                aria-label="Dismiss notification"
                onClick={() =>
                  setNotifications(current =>
                    current.filter(
                      item => item.id !== notification.id
                    )
                  )
                }
                className="text-wow-muted hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
