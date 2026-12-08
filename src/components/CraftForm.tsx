
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Save } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'

import Modal from './Modal'
import { db } from '../data/db'
import {
  DAY,
  HOUR,
  MINUTE,
  calculateReadyAt,
  getSettings,
} from '../lib/cooldowns'

import type { Craft, CooldownType } from '../types'

interface CraftFormProps {
  craft?: Craft
  initialCharacterId?: string
  initialProfession?: string
  onClose: () => void
}

const inputClass =
  'w-full rounded-lg border border-wow-border bg-wow-bg px-3 py-3 text-sm text-white'

function localDateTime(timestamp: number) {
  const date = new Date(timestamp)

  return new Date(
    timestamp - date.getTimezoneOffset() * MINUTE
  ).toISOString().slice(0, 16)
}

export default function CraftForm({
  craft,
  initialCharacterId,
  initialProfession,
  onClose,
}: CraftFormProps) {
  const characters = useLiveQuery(
    () => db.characters.toArray(),
    [],
    []
  )

  const settings = useLiveQuery(getSettings)

  const [characterId, setCharacterId] = useState(
    craft?.characterId ?? initialCharacterId ?? ''
  )

  const [profession, setProfession] = useState(
    craft?.profession ?? initialProfession ?? ''
  )

  const [name, setName] = useState(craft?.name ?? '')
  const [icon, setIcon] = useState(craft?.icon ?? '')
  const [notes, setNotes] = useState(craft?.notes ?? '')

  const [cooldownType, setCooldownType] =
    useState<CooldownType>(craft?.cooldownType ?? 'fixed')

  const duration = craft?.durationMs ?? 0

  const [days, setDays] = useState(Math.floor(duration / DAY))
  const [hours, setHours] = useState(
    Math.floor((duration % DAY) / HOUR)
  )
  const [minutes, setMinutes] = useState(
    Math.floor((duration % HOUR) / MINUTE)
  )

  const [lastCrafted, setLastCrafted] = useState(() =>
  craft?.lastCraftedAt
    ? localDateTime(craft.lastCraftedAt)
    : localDateTime(Date.now())
)

  const [startReady, setStartReady] = useState(true)
  const [recalculate, setRecalculate] = useState(false)

  const [sharedGroup, setSharedGroup] = useState(
    craft?.sharedCooldownId ?? ''
  )

  const [reminder, setReminder] = useState(
    String(craft?.reminderMinutes ?? 'default')
  )

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const character = characters.find(
    item => item.id === characterId
  )

  const durationMs =
    days * DAY + hours * HOUR + minutes * MINUTE

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!character || !character.professions.includes(profession)) {
      setError('Select a character and profession.')
      return
    }

    if (!name.trim()) {
      setError('Enter a recipe name.')
      return
    }

    if (
      cooldownType === 'fixed' &&
      (
        !Number.isSafeInteger(durationMs) ||
        durationMs <= 0 ||
        [days, hours, minutes].some(
          value => !Number.isInteger(value) || value < 0
        )
      )
    ) {
      setError('Enter a valid cooldown duration.')
      return
    }

    setSaving(true)

    try {
      await db.transaction(
        'rw',
        db.characters,
        db.crafts,
        db.settings,
        async () => {
          const now = Date.now()

          const existing = craft
            ? await db.crafts.get(craft.id)
            : undefined

          if (craft && !existing) {
            throw new Error('Recipe no longer exists.')
          }

          const owner = await db.characters.get(characterId)

          if (!owner?.professions.includes(profession)) {
            throw new Error('Profession is no longer available.')
          }

          const data: Craft = {
            id: craft?.id ?? crypto.randomUUID(),
            characterId,
            profession,
            name: name.trim(),
            icon: icon.trim() || undefined,
            notes: notes.trim(),
            cooldownType,
            durationMs: cooldownType === 'daily'
              ? DAY
              : durationMs,
            lastCraftedAt: existing?.lastCraftedAt ?? null,
            readyAt: existing?.readyAt ?? now,
            sharedCooldownId:
              sharedGroup.trim().toLowerCase() || undefined,
            reminderMinutes: reminder === 'default'
              ? (await getSettings()).defaultReminderMinutes
              : Number(reminder),
            createdAt: craft?.createdAt ?? now,
          }

          if (!craft || recalculate) {
            if (startReady) {
              data.readyAt = now
            } else {
              const craftedAt = new Date(lastCrafted).getTime()

              if (!Number.isFinite(craftedAt) || craftedAt > now) {
                throw new Error('Enter a valid past crafting date.')
              }

              data.lastCraftedAt = craftedAt
              data.readyAt = await calculateReadyAt(
                data,
                craftedAt
              )
            }
          }

          if (data.sharedCooldownId) {
            const members = await db.crafts
              .where('characterId')
              .equals(characterId)
              .filter(item =>
                item.id !== data.id &&
                item.sharedCooldownId === data.sharedCooldownId
              )
              .toArray()

            if (members.some(item =>
              item.cooldownType !== data.cooldownType ||
              item.durationMs !== data.durationMs
            )) {
              throw new Error(
                'Shared recipes must use the same cooldown type and duration.'
              )
            }

            if (members.length > 0) {
              const latest = members.reduce((a, b) =>
                a.readyAt >= b.readyAt ? a : b
              )

              data.readyAt = latest.readyAt
              data.lastCraftedAt = latest.lastCraftedAt
            }
          }

          await db.crafts.put(data)
        }
      )

      onClose()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save recipe.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={craft ? 'Edit Recipe' : 'Add Recipe'}
      description="Configure your crafting cooldown."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="block space-y-2 text-sm">
          <span>Character</span>

          <select
            className={inputClass}
            value={characterId}
            onChange={event => {
              setCharacterId(event.target.value)
              setProfession('')
            }}
            required
          >
            <option value="">Select character</option>

            {characters.map(item => (
              <option key={item.id} value={item.id}>
                {item.name} – {item.class}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-2 text-sm">
          <span>Profession</span>

          <select
            className={inputClass}
            value={profession}
            onChange={event => setProfession(event.target.value)}
            required
          >
            <option value="">Select profession</option>

            {character?.professions.map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-2 text-sm">
          <span>Recipe / Item Name</span>

          <input
            className={inputClass}
            value={name}
            onChange={event => setName(event.target.value)}
            placeholder="e.g. Mooncloth"
            required
          />
        </label>

        <label className="block space-y-2 text-sm">
          <span>Cooldown Type</span>

          <select
            className={inputClass}
            value={cooldownType}
            onChange={event =>
              setCooldownType(event.target.value as CooldownType)
            }
          >
            <option value="fixed">Fixed Duration</option>
            <option value="daily">Daily Server Reset</option>
          </select>
        </label>

        {cooldownType === 'fixed' ? (
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Days', value: days, setter: setDays },
              { label: 'Hours', value: hours, setter: setHours },
              { label: 'Minutes', value: minutes, setter: setMinutes },
            ].map(field => (
              <label key={field.label} className="space-y-2 text-sm">
                <span>{field.label}</span>

                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  className={inputClass}
                  value={field.value}
                  onChange={event =>
                    field.setter(Number(event.target.value))
                  }
                />
              </label>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-wow-gold/20 bg-wow-gold/5 p-4 text-sm">
            <p className="text-wow-gold">
              Server Reset: {settings?.dailyResetTime ?? '00:00'}
            </p>

            <p className="mt-1 text-xs text-wow-muted">
              Time zone: {settings?.serverTimeZone}
            </p>
          </div>
        )}

        {craft && (
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="accent-wow-gold"
              checked={recalculate}
              onChange={event =>
                setRecalculate(event.target.checked)
              }
            />
            Recalculate current timer
          </label>
        )}

        {(!craft || recalculate) && (
          <div className="space-y-3 rounded-lg border border-wow-border p-4">
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="accent-wow-gold"
                checked={startReady}
                onChange={event =>
                  setStartReady(event.target.checked)
                }
              />
              Start as Ready to Craft
            </label>

            {!startReady && (
              <label className="block space-y-2 text-sm">
                <span>Last Crafted At</span>

                <input
                  type="datetime-local"
                  className={inputClass}
                  value={lastCrafted}
                  onChange={event =>
                    setLastCrafted(event.target.value)
                  }
                  required
                />
              </label>
            )}
          </div>
        )}

        <label className="block space-y-2 text-sm">
          <span>Shared Cooldown Group (optional)</span>

          <input
            className={inputClass}
            value={sharedGroup}
            onChange={event => setSharedGroup(event.target.value)}
            placeholder="e.g. tailoring-cloth"
          />

          <p className="text-xs text-wow-muted">
            Recipes with the same group on this character
            share a cooldown. Existing groups retain their timer.
          </p>
        </label>

        <label className="block space-y-2 text-sm">
          <span>Notify Before Expiration</span>

          <select
            className={inputClass}
            value={reminder}
            onChange={event => setReminder(event.target.value)}
          >
            <option value="default">Default setting</option>
            <option value="0">Disabled</option>

            {[5, 15, 30, 60].map(value => (
              <option key={value} value={value}>
                {value} minutes
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-2 text-sm">
          <span>Item Icon (optional)</span>

          <input
            className={inputClass}
            value={icon}
            onChange={event => setIcon(event.target.value)}
            placeholder="Emoji or image URL"
          />
        </label>

        <label className="block space-y-2 text-sm">
          <span>Notes</span>

          <textarea
            className={inputClass}
            rows={3}
            value={notes}
            onChange={event => setNotes(event.target.value)}
            placeholder="Materials, locations, personal notes..."
          />
        </label>

        {error && (
          <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 border-t border-wow-border pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-wow-border px-4 py-3 text-sm"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-wow-gold px-5 py-3 text-sm font-semibold text-wow-bg hover:bg-wow-gold-light"
          >
            <Save size={17} />
            {saving ? 'Saving...' : 'Save Recipe'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
