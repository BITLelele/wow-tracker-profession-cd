
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, X, Save, Check } from 'lucide-react'

import Modal from './Modal'
import { db } from '../data/db'

import {
  CHARACTER_CLASSES,
  CLASS_COLORS,
  PROFESSIONS,
  PROFESSION_ICONS,
} from '../data/constants'

import type {
  Character,
  CharacterClass,
  Faction,
} from '../types'

interface CharacterFormProps {
  character?: Character
  onClose: () => void
}

const inputClass =
  'w-full rounded-lg border border-wow-border bg-wow-bg px-4 py-3 text-sm text-white placeholder:text-wow-muted focus:border-wow-gold'

export default function CharacterForm({
  character,
  onClose,
}: CharacterFormProps) {
  const [name, setName] = useState(character?.name ?? '')
  const [characterClass, setCharacterClass] =
    useState<CharacterClass>(character?.class ?? 'Warrior')

  const [faction, setFaction] =
    useState<Faction>(character?.faction ?? 'Alliance')

  const [professions, setProfessions] =
    useState<string[]>(character?.professions ?? [])

  const [customProfession, setCustomProfession] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function toggleProfession(profession: string) {
    setProfessions((previous) =>
      previous.includes(profession)
        ? previous.filter((item) => item !== profession)
        : [...previous, profession]
    )
  }

  function addCustomProfession() {
    const value = customProfession.trim()

    if (!value) return

    if (
      !professions.some(
        (item) => item.toLowerCase() === value.toLowerCase()
      )
    ) {
      setProfessions((previous) => [...previous, value])
    }

    setCustomProfession('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!name.trim()) {
      setError('Please enter a character name.')
      return
    }

    setSaving(true)

    try {
      await db.transaction(
        'rw',
        db.characters,
        db.crafts,
        async () => {
          if (character) {
            const crafts = await db.crafts
              .where('characterId')
              .equals(character.id)
              .toArray()

            const removedProfession = crafts.find(
              (craft) => !professions.includes(craft.profession)
            )

            if (removedProfession) {
              throw new Error(
                `Cannot remove ${removedProfession.profession} while it has tracked crafts.`
              )
            }
          }

          const data: Character = {
            id: character?.id ?? crypto.randomUUID(),
            name: name.trim(),
            class: characterClass,
            faction,
            professions,
            createdAt: character?.createdAt ?? Date.now(),
          }

          await db.characters.put(data)
        }
      )

      onClose()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save character.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={character ? 'Edit Character' : 'Add Character'}
      description="Configure your character and professions."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="character-name"
            className="mb-2 block text-sm font-medium"
          >
            Character Name
          </label>

          <input
            id="character-name"
            className={inputClass}
            placeholder="e.g. Thunderbolt"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={50}
            autoFocus
            required
          />
        </div>

        <div>
          <label
            htmlFor="character-class"
            className="mb-2 block text-sm font-medium"
          >
            Character Class
          </label>

          <select
            id="character-class"
            className={inputClass}
            style={{ color: CLASS_COLORS[characterClass] }}
            value={characterClass}
            onChange={(event) =>
              setCharacterClass(event.target.value as CharacterClass)
            }
          >
            {CHARACTER_CLASSES.map((item) => (
              <option
                key={item}
                value={item}
                style={{ color: CLASS_COLORS[item] }}
              >
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Faction</p>

          <div className="grid grid-cols-2 gap-3">
            {(['Alliance', 'Horde'] as const).map((item) => {
              const selected = faction === item
              const color =
                item === 'Alliance' ? '#60a5fa' : '#ef4444'

              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFaction(item)}
                  className="flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold"
                  style={{
                    color,
                    borderColor: selected ? color : '#292d36',
                    backgroundColor: selected
                      ? `${color}15`
                      : '#0c0e12',
                  }}
                >
                  <span>{item === 'Alliance' ? '🦁' : '⚔️'}</span>
                  {item}
                  {selected && <Check size={16} />}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="mb-1 text-sm font-medium">
            Professions
          </p>

          <p className="mb-3 text-xs text-wow-muted">
            Select as many professions as you need.
          </p>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PROFESSIONS.map((profession) => {
              const selected = professions.includes(profession)

              return (
                <button
                  key={profession}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleProfession(profession)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs ${
                    selected
                      ? 'border-wow-gold/50 bg-wow-gold/10 text-wow-gold'
                      : 'border-wow-border bg-wow-bg text-wow-muted hover:text-white'
                  }`}
                >
                  <span>{PROFESSION_ICONS[profession]}</span>
                  <span className="flex-1">{profession}</span>
                  {selected && <Check size={13} />}
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex gap-2">
            <input
              className={inputClass}
              aria-label="Custom profession"
              placeholder="Custom profession..."
              value={customProfession}
              onChange={(event) =>
                setCustomProfession(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addCustomProfession()
                }
              }}
            />

            <button
              type="button"
              onClick={addCustomProfession}
              className="rounded-lg border border-wow-gold/30 bg-wow-gold/10 px-4 text-wow-gold hover:bg-wow-gold/20"
              aria-label="Add custom profession"
            >
              <Plus size={20} />
            </button>
          </div>

          {professions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {professions.map((profession) => (
                <span
                  key={profession}
                  className="flex items-center gap-2 rounded-full border border-wow-gold/20 bg-wow-gold/10 px-3 py-1.5 text-xs text-wow-gold"
                >
                  {PROFESSION_ICONS[profession] ?? '⚒️'}
                  {profession}

                  <button
                    type="button"
                    aria-label={`Remove ${profession}`}
                    onClick={() => toggleProfession(profession)}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 border-t border-wow-border pt-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-wow-border px-5 py-3 text-sm text-wow-muted hover:text-white"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-wow-gold px-5 py-3 text-sm font-semibold text-wow-bg hover:bg-wow-gold-light"
          >
            <Save size={17} />
            {saving ? 'Saving...' : 'Save Character'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
