
import Dexie, { type Table } from 'dexie'

import type {
  Character,
  Craft,
  CraftHistory,
  AppSettings,
} from '../types'

export interface StoredSettings extends AppSettings {
  id: string
}

class WoWTrackerDatabase extends Dexie {
  characters!: Table<Character, string>
  crafts!: Table<Craft, string>
  history!: Table<CraftHistory, string>
  settings!: Table<StoredSettings, string>

  constructor() {
    super('WoWForeverTracker')

    this.version(1).stores({
      characters: 'id, name, class, faction, createdAt',
      crafts: 'id, characterId, profession, readyAt, sharedCooldownId',
      history: 'id, craftId, characterId, craftedAt',
      settings: 'id',
    })
  }
}

export const db = new WoWTrackerDatabase()

export const defaultSettings: AppSettings = {
  notificationsEnabled: false,
  soundEnabled: true,
  defaultReminderMinutes: 15,
  dailyResetTime: '00:00',
  serverTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
}
