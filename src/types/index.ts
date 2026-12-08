
export type Faction = 'Alliance' | 'Horde'

export type CharacterClass =
  | 'Warrior'
  | 'Paladin'
  | 'Hunter'
  | 'Rogue'
  | 'Priest'
  | 'Shaman'
  | 'Mage'
  | 'Warlock'
  | 'Druid'
  | 'Death Knight'
  | 'Monk'
  | 'Demon Hunter'
  | 'Evoker'

export type CooldownType = 'fixed' | 'daily'

export type CraftStatus =
  | 'ready'
  | 'ready-soon'
  | 'cooldown'

export interface Character {
  id: string
  name: string
  class: CharacterClass
  faction: Faction
  professions: string[]
  createdAt: number
}

export interface Craft {
  id: string
  characterId: string
  name: string
  profession: string
  icon?: string
  notes: string
  cooldownType: CooldownType
  durationMs: number
  lastCraftedAt: number | null
  readyAt: number
  sharedCooldownId?: string
  reminderMinutes: number
  createdAt: number
}

export interface CraftHistory {
  id: string
  craftId: string
  characterId: string
  characterName: string
  craftName: string
  profession: string
  craftedAt: number
}

export interface AppSettings {
  notificationsEnabled: boolean
  soundEnabled: boolean
  defaultReminderMinutes: number
  dailyResetTime: string
  serverTimeZone: string
}

export type Page =
  | 'dashboard'
  | 'characters'
  | 'crafts'
  | 'history'
  | 'settings'
