let audioContext: AudioContext | null = null

export async function unlockAudio(): Promise<boolean> {
  try {
    audioContext ??= new AudioContext()

    if (audioContext.state === 'suspended') {
      await audioContext.resume()
    }

    return audioContext.state === 'running'
  } catch {
    return false
  }
}

export function playAlertSound(): boolean {
  if (!audioContext || audioContext.state !== 'running') {
    return false
  }

  const context = audioContext
  const start = context.currentTime

  const notes = [523.25, 659.25, 783.99]

  notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()

    const time = start + index * 0.18

    oscillator.type = 'sine'
    oscillator.frequency.value = frequency

    gain.gain.setValueAtTime(0.001, time)
    gain.gain.exponentialRampToValueAtTime(
      0.12,
      time + 0.03
    )
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      time + 0.45
    )

    oscillator.connect(gain)
    gain.connect(context.destination)

    oscillator.start(time)
    oscillator.stop(time + 0.46)
  })

  return true
}

export function getNotificationPermission():
  NotificationPermission | 'unsupported' {
  if (!('Notification' in window)) {
    return 'unsupported'
  }

  return Notification.permission
}

export async function requestDesktopPermission():
  Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) {
    return 'unsupported'
  }

  return Notification.requestPermission()
}

export function showDesktopNotification(
  title: string,
  body: string,
  tag: string
): boolean {
  if (getNotificationPermission() !== 'granted') {
    return false
  }

  try {
    const notification = new Notification(title, {
      body,
      tag,
      silent: true,
    })

    notification.onclick = () => {
      window.focus()
      notification.close()
    }

    return true
  } catch {
    return false
  }
}

export interface AppNotification {
  id: string
  title: string
  message: string
  kind: 'ready' | 'reminder' | 'crafted' | 'edit' | 'undo' | 'manual-ready'
}

const STORAGE_KEY = 'wow-forever-notification-ledger'

interface NotificationLedger {
  [key: string]: number
}

function readLedger(): NotificationLedger {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)

    if (!raw) return {}

    const parsed = JSON.parse(raw)

    if (!parsed || typeof parsed !== 'object') {
      return {}
    }

    return parsed as NotificationLedger
  } catch {
    return {}
  }
}

const sessionLedger = new Set<string>()

export function claimNotification(key: string): boolean {
  if (sessionLedger.has(key)) return false

  const ledger = readLedger()
  const now = Date.now()

  if (Object.prototype.hasOwnProperty.call(ledger, key)) {
    return false
  }

  sessionLedger.add(key)

  ledger[key] = now

  // Keep the latest 5000 notification records.
  const entries = Object.entries(ledger)
    .filter(([, value]) => Number.isFinite(value))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5000)

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(Object.fromEntries(entries))
    )
  } catch {
    // Session-level protection remains available.
  }

  return true
}

const actionListeners = new Set<(notification: AppNotification) => void>()

export function subscribeActionNotifications(listener: (notification: AppNotification) => void) {
  actionListeners.add(listener)
  return () => { actionListeners.delete(listener) }
}

export function publishActionNotification(
  action: 'crafted' | 'ready' | 'edit' | 'undo',
  title: string,
  message: string,
) {
  const notification: AppNotification = {
    id: crypto.randomUUID(), title, message,
    kind: action === 'ready' ? 'manual-ready' : action,
  }
  for (const listener of actionListeners) listener(notification)
}
