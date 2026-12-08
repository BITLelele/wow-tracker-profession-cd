import { useState } from 'react'
import {
  Hammer,
  Clock,
  Pencil,
  Trash2,
  Copy,
  Undo2,
  CheckCircle2,
  Link2,
} from 'lucide-react'

import Modal from './Modal'
import { publishActionNotification } from '../lib/notifications'
import { db } from '../data/db'
import { CLASS_COLORS, PROFESSION_ICONS } from '../data/constants'

import {
  DAY,
  HOUR,
  MINUTE,
  getStatus,
  getRemaining,
  getProgress,
  formatDuration,
  formatDate,
  updateTimer,
  undoTimer,
} from '../lib/cooldowns'

import type { UndoAction } from '../lib/cooldowns'
import type { Craft, Character } from '../types'

interface CraftCardProps {
  craft: Craft
  character: Character
  characters: Character[]
  now: number
  compact?: boolean
  onEdit: () => void
}

const statusColors = {
  ready: '#22c55e',
  'ready-soon': '#f59e0b',
  cooldown: '#ef4444',
}

const statusLabels = {
  ready: 'READY TO CRAFT',
  'ready-soon': 'READY SOON',
  cooldown: 'ON COOLDOWN',
}

const actionClass =
  'flex items-center justify-center gap-2 rounded-lg border border-wow-border px-3 py-2 text-xs font-medium hover:border-wow-gold/50 hover:text-wow-gold'

export default function CraftCard({
  craft,
  character,
  characters,
  now,
  compact = false,
  onEdit,
}: CraftCardProps) {
  const status = getStatus(craft.readyAt, now)
  const color = statusColors[status]
  const remaining = getRemaining(craft.readyAt, now)
  const progress = getProgress(craft, now)

  const [expanded, setExpanded] = useState(false)
  const [undo, setUndo] = useState<UndoAction>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const [dialog, setDialog] = useState<
    'timer' | 'delete' | 'duplicate' | 'restart' | null
  >(null)

  const [days, setDays] = useState(0)
  const [hours, setHours] = useState(0)
  const [minutes, setMinutes] = useState(0)
  const [targetId, setTargetId] = useState('')

  const [iconFailed, setIconFailed] = useState(false)

  async function runAction(action: () => Promise<void>) {
    setBusy(true)
    setError('')

    try {
      await action()
      setDialog(null)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Action failed.'
      )
    } finally {
      setBusy(false)
    }
  }

  function changeTimer(
    action: 'crafted' | 'ready' | 'edit',
    ms = 0
  ) {
    void runAction(async () => {
      const result = await updateTimer(craft.id, action, ms)
      setUndo(result)
      const feedback = {
        crafted: ['Craft Recorded', `${craft.name} cooldown has started.`],
        ready: ['Marked as Ready', `${craft.name} is now available.`],
        edit: ['Timer Updated', `${craft.name} cooldown was updated.`],
      } as const
      const [title, message] = feedback[action]
      publishActionNotification(action, title, message)
    })
  }

  function openTimer() {
    const rounded = Math.ceil(remaining / MINUTE) * MINUTE

    setDays(Math.floor(rounded / DAY))
    setHours(Math.floor((rounded % DAY) / HOUR))
    setMinutes(Math.floor((rounded % HOUR) / MINUTE))

    setDialog('timer')
  }

  const targets = characters.filter(item =>
    item.id !== character.id &&
    item.professions.includes(craft.profession)
  )

  const fallbackIcon =
    PROFESSION_ICONS[craft.profession] ?? '⚒️'

  const isImage = /^(https?:\/\/|data:image\/|\/)/i.test(
    craft.icon ?? ''
  )

  return (
    <article
      className={`animate-fade-in rounded-xl border bg-wow-card ${compact ? 'p-3' : 'p-5'}`}
      style={{ borderColor: `${color}35` }}
    >
      <div className="flex flex-wrap items-start gap-3">
        <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-wow-border bg-wow-bg ${compact ? 'h-10 w-10 text-xl' : 'h-13 w-13 text-2xl'}`}>
          {isImage && !iconFailed ? (
            <img
              src={craft.icon}
              alt=""
              className="h-full w-full object-cover"
              onError={() => setIconFailed(true)}
            />
          ) : (
            isImage ? fallbackIcon : craft.icon || fallbackIcon
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="break-words text-lg font-bold text-wow-gold-light">
            {craft.name}
          </h3>

          <p className="mt-1 text-sm text-wow-muted">
            <span style={{ color: CLASS_COLORS[character.class] }}>
              {character.name}
            </span>
            {' · '}
            {craft.profession}
          </p>

          {craft.sharedCooldownId && (
            <p className="mt-1 flex items-center gap-1 text-xs text-wow-muted">
              <Link2 size={12} />
              {craft.sharedCooldownId}
            </p>
          )}
        </div>

        <span
          className="rounded-md px-2.5 py-1.5 text-[10px] font-bold"
          style={{
            color,
            backgroundColor: `${color}15`,
          }}
        >
          {statusLabels[status]}
        </span>
      </div>

      <div className={compact ? 'mt-2' : 'mt-5'}>
        {!compact && <p className="text-xs text-wow-muted">Time Remaining</p>}

        <p
          className={`mt-1 font-bold tabular-nums ${compact ? 'text-base' : 'text-2xl'}`}
          style={{ color }}
        >
          {remaining === 0
            ? 'Ready to craft'
            : formatDuration(remaining)}
        </p>

        <div className={`overflow-hidden rounded-full bg-wow-border ${compact ? 'mt-2 h-1' : 'mt-3 h-2'}`}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              backgroundColor: color,
              width: `${progress}%`,
            }}
          />
        </div>

        <div className="mt-2 flex justify-between text-xs text-wow-muted">
          <span>Cooldown progress</span>
          <span>{Math.floor(progress)}%</span>
        </div>
      </div>

      {(!compact || expanded) && <>
      <div className="mt-4 space-y-2 border-t border-wow-border pt-4 text-xs">
        <div className="flex justify-between gap-2">
          <span className="text-wow-muted">Available At</span>
          <span>{formatDate(craft.readyAt)}</span>
        </div>

        <div className="flex justify-between gap-2">
          <span className="text-wow-muted">Last Crafted</span>
          <span>
            {craft.lastCraftedAt
              ? formatDate(craft.lastCraftedAt)
              : 'Never'}
          </span>
        </div>

        <div className="flex justify-between gap-2">
          <span className="text-wow-muted">Cooldown</span>

          <span>
            {craft.cooldownType === 'daily'
              ? 'Daily Reset'
              : formatDuration(craft.durationMs)}
          </span>
        </div>
      </div>

      {craft.notes && (
        <p className="mt-4 whitespace-pre-wrap break-words rounded-lg bg-wow-bg p-3 text-xs text-wow-muted">
          {craft.notes}
        </p>
      )}

      </>}
      <div className={compact ? 'mt-2 flex flex-wrap gap-2' : 'mt-5 flex flex-wrap gap-2'}>
        <button
          disabled={busy}
          onClick={() => {
            if (remaining > 0) {
              setError('')
              setDialog('restart')
              return
            }

            changeTimer('crafted')
          }}
          className="flex items-center gap-2 rounded-lg bg-wow-gold px-3 py-2 text-xs font-bold text-wow-bg hover:bg-wow-gold-light"
        >
          <Hammer size={15} />
          CRAFTED
        </button>

        <button
          disabled={busy}
          className={actionClass}
          onClick={openTimer}
        >
          <Clock size={15} />
          EDIT TIMER
        </button>

        <button
          disabled={busy || remaining === 0}
          className={actionClass}
          onClick={() => changeTimer('ready')}
        >
          <CheckCircle2 size={15} />
          MARK AS READY
        </button>

        <button
          disabled={busy || !undo}
          className={actionClass}
          onClick={() => {
            if (!undo) return

            void runAction(async () => {
              await undoTimer(undo)
              setUndo(undefined)
              publishActionNotification('undo', 'Action Undone', `${craft.name} previous cooldown restored.`)
            })
          }}
        >
          <Undo2 size={15} />
          UNDO
        </button>
      </div>

      {compact && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(v => !v)} className="mt-2 text-xs text-wow-gold">{expanded ? 'Hide details' : 'Show details & recipe actions'}</button>}
      {(!compact || expanded) && <div className="mt-4 flex justify-end gap-2 border-t border-wow-border pt-3">
        <button
          disabled={busy}
          onClick={onEdit}
          className={actionClass}
          title="Edit recipe"
        >
          <Pencil size={14} />
          Edit
        </button>

        <button
          disabled={busy}
          onClick={() => {
            setTargetId('')
            setDialog('duplicate')
          }}
          className={actionClass}
        >
          <Copy size={14} />
          Duplicate
        </button>

        <button
          disabled={busy}
          onClick={() => setDialog('delete')}
          className={`${actionClass} hover:text-red-400`}
        >
          <Trash2 size={14} />
          Delete
        </button>
      </div>

      }
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {dialog && (
        <Modal
          title={
            dialog === 'restart' ? 'Restart Cooldown?' :
            dialog === 'timer' ? 'Edit Timer' :
            dialog === 'delete' ? 'Delete Recipe' :
            'Duplicate Recipe'
          }
          onClose={() => {
            if (!busy) setDialog(null)
          }}
        >
          {dialog === 'restart' && (
            <div className="space-y-5">
              <p className="text-sm text-wow-muted">
                {craft.name} on {character.name} is currently on cooldown.
                Crafting again will restart its timer.
              </p>
              <div className="flex justify-between rounded-lg bg-wow-bg p-3 text-sm">
                <span>New Cooldown</span>
                <span className="text-wow-gold">
                  {craft.cooldownType === 'daily' ? 'Next Daily Reset' : formatDuration(craft.durationMs)}
                </span>
              </div>
              <div className="flex justify-end gap-3">
                <button disabled={busy} onClick={() => setDialog(null)} className={actionClass}>Cancel</button>
                <button disabled={busy} onClick={() => changeTimer('crafted')} className="rounded-lg bg-wow-gold px-4 py-2 text-sm font-bold text-wow-bg disabled:opacity-50">Confirm Craft</button>
              </div>
            </div>
          )}

          {dialog === 'timer' && (
            <form
              className="space-y-5"
              onSubmit={event => {
                event.preventDefault()

                changeTimer(
                  'edit',
                  days * DAY + hours * HOUR + minutes * MINUTE
                )
              }}
            >
              <p className="text-sm text-wow-muted">
                Set the remaining cooldown time for {craft.name}.
                Shared recipes will also be updated.
              </p>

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
                      value={field.value}
                      onChange={event =>
                        field.setter(Number(event.target.value))
                      }
                      className="w-full rounded-lg border border-wow-border bg-wow-bg p-3"
                    />
                  </label>
                ))}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-wow-gold p-3 font-semibold text-wow-bg"
              >
                Save Timer
              </button>
            </form>
          )}

          {dialog === 'delete' && (
            <div className="space-y-5">
              <p className="text-sm text-wow-muted">
                Delete {craft.name}? Craft history will be preserved.
              </p>

              <button
                disabled={busy}
                onClick={() => {
                  void runAction(async () => {
                    await db.crafts.delete(craft.id)
                  })
                }}
                className="w-full rounded-lg bg-red-600 p-3 font-semibold"
              >
                Delete Recipe
              </button>
            </div>
          )}

          {dialog === 'duplicate' && (
            <div className="space-y-5">
              <p className="text-sm text-wow-muted">
                Copy this recipe to another character.
                The new recipe starts ready with an independent timer.
              </p>

              <select
                value={targetId}
                onChange={event => setTargetId(event.target.value)}
                className="w-full rounded-lg border border-wow-border bg-wow-bg p-3"
              >
                <option value="">Select character</option>

                {targets.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>

              {targets.length === 0 && (
                <p className="text-sm text-wow-muted">
                  No other characters have this profession.
                </p>
              )}

              <button
                disabled={busy || !targetId}
                onClick={() => {
                  void runAction(async () => {
                    await db.transaction(
                      'rw',
                      db.characters,
                      db.crafts,
                      async () => {
                        const target = await db.characters.get(targetId)

                        if (!target?.professions.includes(craft.profession)) {
                          throw new Error('Invalid target character.')
                        }

                        await db.crafts.add({
                          ...craft,
                          id: crypto.randomUUID(),
                          characterId: targetId,
                          readyAt: Date.now(),
                          lastCraftedAt: null,
                          sharedCooldownId: undefined,
                          createdAt: Date.now(),
                        })
                      }
                    )
                  })
                }}
                className="w-full rounded-lg bg-wow-gold p-3 font-semibold text-wow-bg"
              >
                Duplicate Recipe
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-400">
              {error}
            </p>
          )}
        </Modal>
      )}
    </article>
  )
}
