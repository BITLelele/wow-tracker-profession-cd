
import { db, defaultSettings } from '../data/db'
import type { Craft, CraftStatus } from '../types'

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

export function getRemaining(
  readyAt: number,
  now = Date.now()
): number {
  return Math.max(0, readyAt - now)
}

export function getStatus(
  readyAt: number,
  now = Date.now()
): CraftStatus {
  const remaining = getRemaining(readyAt, now)

  if (remaining === 0) return 'ready'
  if (remaining < HOUR) return 'ready-soon'

  return 'cooldown'
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))

  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60

  return [
    days > 0 ? `${days}d` : '',
    `${hours.toString().padStart(2, '0')}h`,
    `${minutes.toString().padStart(2, '0')}m`,
    `${seconds.toString().padStart(2, '0')}s`,
  ].filter(Boolean).join(' ')
}

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en-GB')
}

export function getProgress(
  craft: Craft,
  now = Date.now()
): number {
  const remaining = getRemaining(craft.readyAt, now)

  if (remaining === 0) return 100

  const duration = craft.cooldownType === 'daily'
    ? Math.max(
        MINUTE,
        craft.readyAt -
          (craft.lastCraftedAt ?? craft.readyAt - DAY)
      )
    : craft.durationMs

  return Math.max(
    0,
    Math.min(
      100,
      (1 - remaining / Math.max(1, duration)) * 100
    )
  )
}

export async function getSettings() {
  const saved = await db.settings.get('main')

  return {
    ...defaultSettings,
    ...saved,
  }
}

export function nextDailyReset(
  from: number,
  resetTime: string,
  timeZone: string
): number {
  const [hours, minutes] = resetTime.split(':').map(Number)

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error('Invalid server reset time.')
  }

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })

  const firstMinute =
    Math.floor(from / MINUTE) * MINUTE + MINUTE

  for (let i = 0; i < 2880; i++) {
    const candidate = firstMinute + i * MINUTE

    const parts = formatter.formatToParts(candidate)

    const hour = Number(
      parts.find(part => part.type === 'hour')?.value
    )

    const minute = Number(
      parts.find(part => part.type === 'minute')?.value
    )

    if (hour === hours && minute === minutes) {
      return candidate
    }
  }

  throw new Error('Unable to calculate next server reset.')
}

export async function calculateReadyAt(
  craft: Pick<Craft, 'cooldownType' | 'durationMs'>,
  from: number
): Promise<number> {
  if (craft.cooldownType === 'fixed') {
    return from + craft.durationMs
  }

  const settings = await getSettings()

  return nextDailyReset(
    from,
    settings.dailyResetTime,
    settings.serverTimeZone
  )
}

export interface UndoAction {
  before: Craft[]
  after: Craft[]
  historyId?: string
}

async function getAffectedCrafts(
  craft: Craft
): Promise<Craft[]> {
  if (!craft.sharedCooldownId) {
    return [craft]
  }

  return db.crafts
    .where('characterId')
    .equals(craft.characterId)
    .filter(item =>
      item.sharedCooldownId === craft.sharedCooldownId
    )
    .toArray()
}

export async function updateTimer(
  craftId: string,
  action: 'crafted' | 'ready' | 'edit',
  remainingMs = 0
): Promise<UndoAction> {
  return db.transaction(
    'rw',
    db.crafts,
    db.characters,
    db.history,
    db.settings,
    async () => {
      const craft = await db.crafts.get(craftId)

      if (!craft) {
        throw new Error('Recipe not found.')
      }

      const now = Date.now()
      const before = await getAffectedCrafts(craft)

      let readyAt = now

      if (action === 'crafted') {
        readyAt = await calculateReadyAt(craft, now)
      }

      if (action === 'edit') {
        if (
          !Number.isFinite(remainingMs) ||
          remainingMs < 0
        ) {
          throw new Error('Invalid remaining time.')
        }

        readyAt = now + remainingMs
      }

      const after = before.map(item => ({
        ...item,
        readyAt,
        lastCraftedAt:
          action === 'crafted'
            ? now
            : item.lastCraftedAt,
      }))

      await db.crafts.bulkPut(after)

      let historyId: string | undefined

      if (action === 'crafted') {
        const character = await db.characters.get(
          craft.characterId
        )

        historyId = crypto.randomUUID()

        await db.history.add({
          id: historyId,
          craftId: craft.id,
          characterId: craft.characterId,
          characterName: character?.name ?? 'Unknown',
          craftName: craft.name,
          profession: craft.profession,
          craftedAt: now,
        })
      }

      return {
        before,
        after,
        historyId,
      }
    }
  )
}

export async function undoTimer(
  action: UndoAction
): Promise<void> {
  await db.transaction(
    'rw',
    db.crafts,
    db.history,
    async () => {
      for (const expected of action.after) {
        const current = await db.crafts.get(expected.id)

        if (
          !current ||
          JSON.stringify(current) !== JSON.stringify(expected)
        ) {
          throw new Error(
            'This recipe has changed. Undo is no longer available.'
          )
        }
      }

      await db.crafts.bulkPut(action.before)

      if (action.historyId) {
        await db.history.delete(action.historyId)
      }
    }
  )
}
