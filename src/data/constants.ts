import type { CharacterClass } from '../types'

export const CHARACTER_CLASSES: CharacterClass[] = [
  'Warrior',
  'Paladin',
  'Hunter',
  'Rogue',
  'Priest',
  'Shaman',
  'Mage',
  'Warlock',
  'Druid',
]

export const CLASS_COLORS: Record<CharacterClass, string> = {
  Warrior: '#C79C6E',
  Paladin: '#F58CBA',
  Hunter: '#ABD473',
  Rogue: '#FFF569',
  Priest: '#FFFFFF',
  Shaman: '#0070DE',
  Mage: '#69CCF0',
  Warlock: '#9482C9',
  Druid: '#FF7D0A',
}

export const CLASS_ICONS: Record<CharacterClass, string> = {
  Warrior: '⚔️',
  Paladin: '🛡️',
  Hunter: '🏹',
  Rogue: '🗡️',
  Priest: '✨',
  Shaman: '⚡',
  Mage: '❄️',
  Warlock: '🔥',
  Druid: '🌿',
}

export const PROFESSIONS = [
  'Alchemy',
  'Blacksmithing',
  'Enchanting',
  'Engineering',
  'Herbalism',
  'Inscription',
  'Jewelcrafting',
  'Leatherworking',
  'Mining',
  'Skinning',
  'Tailoring',
  'Cooking',
  'Fishing',
  'First Aid',
  'Archaeology',
]

export const PROFESSION_ICONS: Record<string, string> = {
  Alchemy: '⚗️',
  Blacksmithing: '⚒️',
  Enchanting: '✨',
  Engineering: '⚙️',
  Herbalism: '🌿',
  Inscription: '📜',
  Jewelcrafting: '💎',
  Leatherworking: '🪡',
  Mining: '⛏️',
  Skinning: '🔪',
  Tailoring: '🧵',
  Cooking: '🍳',
  Fishing: '🎣',
  'First Aid': '🩹',
  Archaeology: '🏺',
}
