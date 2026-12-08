
import { db, defaultSettings } from '../data/db'

import type {
  Character,
  Craft,
  CraftHistory,
  AppSettings,
} from '../types'

import { CHARACTER_CLASSES } from '../data/constants'

export type ImportMode = 'merge' | 'replace'

export interface BackupData {
  app: 'WoWForeverTracker'
  version: 1
  exportedAt: number
  data: {
    characters: Character[]
    crafts: Craft[]
    history: CraftHistory[]
    settings: AppSettings
  }
}

function isObject(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  )
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isNonEmptyString(
  value: unknown
): value is string {
  return isString(value) && value.trim().length > 0
}

function isNumber(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0
  )
}

function isTimestamp(value: unknown): value is number {
  return (
    isNumber(value) &&
    Number.isInteger(value) &&
    value <= 8_640_000_000_000_000
  )
}

function isCharacter(value: unknown): value is Character {
  if (!isObject(value)) return false

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    CHARACTER_CLASSES.some(item => item === value.class) &&
    (value.faction === 'Alliance' ||
      value.faction === 'Horde') &&
    Array.isArray(value.professions) &&
    value.professions.every(isNonEmptyString) &&
    isTimestamp(value.createdAt)
  )
}

function isCraft(value: unknown): value is Craft {
  if (!isObject(value)) return false

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.characterId) &&
    isNonEmptyString(value.name) &&
    isNonEmptyString(value.profession) &&
    isString(value.notes) &&
    (
      value.icon === undefined ||
      isString(value.icon)
    ) &&
    (
      value.cooldownType === 'fixed' ||
      value.cooldownType === 'daily'
    ) &&
    isNumber(value.durationMs) &&
    (
      value.cooldownType === 'daily' ||
      value.durationMs > 0
    ) &&
    (
      value.lastCraftedAt === null ||
      isTimestamp(value.lastCraftedAt)
    ) &&
    isTimestamp(value.readyAt) &&
    (
      value.sharedCooldownId === undefined ||
      isString(value.sharedCooldownId)
    ) &&
    isNumber(value.reminderMinutes) &&
    value.reminderMinutes <= 60 &&
    isTimestamp(value.createdAt)
  )
}

function isHistory(
  value: unknown
): value is CraftHistory {
  if (!isObject(value)) return false

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.craftId) &&
    isNonEmptyString(value.characterId) &&
    isString(value.characterName) &&
    isString(value.craftName) &&
    isString(value.profession) &&
    isTimestamp(value.craftedAt)
  )
}

function isSettings(
  value: unknown
): value is AppSettings {
  if (!isObject(value)) return false

  if (
    typeof value.notificationsEnabled !== 'boolean' ||
    typeof value.soundEnabled !== 'boolean' ||
    !isNumber(value.defaultReminderMinutes) ||
    ![0, 5, 15, 30, 60].includes(
      value.defaultReminderMinutes
    ) ||
    !isString(value.dailyResetTime) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(
      value.dailyResetTime
    ) ||
    !isNonEmptyString(value.serverTimeZone)
  ) {
    return false
  }

  try {
    new Intl.DateTimeFormat('en-GB', {
      timeZone: value.serverTimeZone,
    })

    return true
  } catch {
    return false
  }
}

function checkUniqueIds(
  items: { id: string }[],
  label: string
) {
  const ids = new Set(items.map(item => item.id))

  if (ids.size !== items.length) {
    throw new Error(
      `Duplicate IDs found in ${label}.`
    )
  }
}

export function validateBackup(
  value: unknown
): BackupData {
  if (!isObject(value)) {
    throw new Error('Invalid backup file.')
  }

  if (value.app !== 'WoWForeverTracker') {
    throw new Error(
      'This file is not a WoW Forever backup.'
    )
  }

  if (value.version !== 1) {
    throw new Error(
      'Unsupported backup version.'
    )
  }

  if (!isTimestamp(value.exportedAt)) {
    throw new Error('Invalid backup date.')
  }

  if (!isObject(value.data)) {
    throw new Error('Backup data is missing.')
  }

  const data = value.data

  if (
    !Array.isArray(data.characters) ||
    !data.characters.every(isCharacter)
  ) {
    throw new Error('Invalid character data.')
  }

  if (
    !Array.isArray(data.crafts) ||
    !data.crafts.every(isCraft)
  ) {
    throw new Error('Invalid recipe data.')
  }

  if (
    !Array.isArray(data.history) ||
    !data.history.every(isHistory)
  ) {
    throw new Error('Invalid craft history.')
  }

  if (!isSettings(data.settings)) {
    throw new Error('Invalid application settings.')
  }

  checkUniqueIds(data.characters, 'characters')
  checkUniqueIds(data.crafts, 'recipes')
  checkUniqueIds(data.history, 'history')

  const characters = new Map(
    data.characters.map(item => [item.id, item])
  )

  for (const craft of data.crafts) {
    const character = characters.get(craft.characterId)

    if (!character) {
      throw new Error(
        `Recipe "${craft.name}" has no valid character.`
      )
    }

    if (!character.professions.includes(craft.profession)) {
      throw new Error(
        `Recipe "${craft.name}" has an invalid profession.`
      )
    }
  }

  return {
    app: 'WoWForeverTracker',
    version: 1,
    exportedAt: value.exportedAt,
    data: {
      characters: data.characters,
      crafts: data.crafts,
      history: data.history,
      settings: data.settings,
    },
  }
}

export async function createBackup():
  Promise<BackupData> {
  return db.transaction(
    'r',
    db.characters,
    db.crafts,
    db.history,
    db.settings,
    async () => {
      const [
        characters,
        crafts,
        history,
        saved,
      ] = await Promise.all([
        db.characters.toArray(),
        db.crafts.toArray(),
        db.history.toArray(),
        db.settings.get('main'),
      ])

      const settings: AppSettings = {
        notificationsEnabled:
          saved?.notificationsEnabled ??
          defaultSettings.notificationsEnabled,

        soundEnabled:
          saved?.soundEnabled ??
          defaultSettings.soundEnabled,

        defaultReminderMinutes:
          saved?.defaultReminderMinutes ??
          defaultSettings.defaultReminderMinutes,

        dailyResetTime:
          saved?.dailyResetTime ??
          defaultSettings.dailyResetTime,

        serverTimeZone:
          saved?.serverTimeZone ??
          defaultSettings.serverTimeZone,
      }

      return {
        app: 'WoWForeverTracker',
        version: 1,
        exportedAt: Date.now(),
        data: {
          characters,
          crafts,
          history,
          settings,
        },
      }
    }
  )
}

export async function downloadBackup():
  Promise<string> {
  const backup = await createBackup()

  const json = JSON.stringify(backup, null, 2)

  const blob = new Blob([json], {
    type: 'application/json',
  })

  const date = new Date(backup.exportedAt)
    .toISOString()
    .replace(/[:.]/g, '-')

  const filename = `wow-forever-backup-${date}.json`

  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')

  link.href = url
  link.download = filename

  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)

  return filename
}

export async function readBackupFile(
  file: File
): Promise<BackupData> {
  if (file.size > 50 * 1024 * 1024) {
    throw new Error(
      'Backup file exceeds the 50 MB limit.'
    )
  }

  let parsed: unknown

  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new Error(
      'Unable to read the JSON backup file.'
    )
  }

  return validateBackup(parsed)
}

export async function restoreBackup(
  backup: BackupData,
  mode: ImportMode
): Promise<void> {
  const validated = validateBackup(backup)

  const data = validated.data

  await db.transaction(
    'rw',
    db.characters,
    db.crafts,
    db.history,
    db.settings,
    async () => {
      if (mode === 'replace') {
        await db.history.clear()
        await db.crafts.clear()
        await db.characters.clear()
        await db.settings.clear()

        await db.characters.bulkPut(data.characters)
        await db.crafts.bulkPut(data.crafts)
        await db.history.bulkPut(data.history)

        await db.settings.put({
          ...data.settings,
          id: 'main',
        })

        return
      }

      const existingCharacters =
        await db.characters.toArray()

      const existingCrafts =
        await db.crafts.toArray()

      const existingHistory =
        await db.history.toArray()

      const characterIds = new Set(
        existingCharacters.map(item => item.id)
      )

      const craftIds = new Set(
        existingCrafts.map(item => item.id)
      )

      const historyIds = new Set(
        existingHistory.map(item => item.id)
      )

      const newCharacters = data.characters.filter(
        item => !characterIds.has(item.id)
      )

      const newCrafts = data.crafts.filter(
        item => !craftIds.has(item.id)
      )

      const newHistory = data.history.filter(
        item => !historyIds.has(item.id)
      )

      const mergedCharacters = new Map(
        [...existingCharacters, ...newCharacters]
          .map(item => [item.id, item])
      )

      for (const craft of newCrafts) {
        const character = mergedCharacters.get(
          craft.characterId
        )

        if (
          !character ||
          !character.professions.includes(craft.profession)
        ) {
          throw new Error(
            `Merge conflict for recipe "${craft.name}".`
          )
        }
      }

      await db.characters.bulkAdd(newCharacters)
      await db.crafts.bulkAdd(newCrafts)
      await db.history.bulkAdd(newHistory)

      // Merge mode preserves current settings.
    }
  )
}
