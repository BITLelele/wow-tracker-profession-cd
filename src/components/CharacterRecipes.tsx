
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, ChevronDown, ChevronUp } from 'lucide-react'

import { db } from '../data/db'
import { PROFESSION_ICONS } from '../data/constants'
import { useNow } from '../hooks/useNow'
import {
  getStatus,
  getProgress,
  formatDuration,
} from '../lib/cooldowns'

import CraftForm from './CraftForm'

import type { Character, Craft } from '../types'

export default function CharacterRecipes({
  character,
}: {
  character: Character
}) {
  const now = useNow()

  const crafts = useLiveQuery(
    () => db.crafts
      .where('characterId')
      .equals(character.id)
      .toArray(),
    [character.id],
    []
  )

  const [expanded, setExpanded] = useState(true)
  const [selectedProfession, setSelectedProfession] =
    useState<string>()

  const [editing, setEditing] = useState<Craft>()

  return (
    <div className="mt-4 border-t border-wow-border pt-4">
      <button
        onClick={() => setExpanded(value => !value)}
        className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-widest text-wow-muted"
      >
        Recipes ({crafts.length})

        {expanded
          ? <ChevronUp size={16} />
          : <ChevronDown size={16} />}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4">
          {character.professions.map(profession => {
            const recipes = crafts
              .filter(craft => craft.profession === profession)
              .sort((a, b) => a.readyAt - b.readyAt)

            return (
              <div key={profession}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    {PROFESSION_ICONS[profession] ?? '⚒️'}
                    {' '}
                    {profession}
                  </span>

                  <button
                    onClick={() => {
                      setEditing(undefined)
                      setSelectedProfession(profession)
                    }}
                    className="flex items-center gap-1 text-xs text-wow-gold hover:text-wow-gold-light"
                  >
                    <Plus size={14} />
                    Add Recipe
                  </button>
                </div>

                {recipes.length === 0 && (
                  <p className="rounded-lg border border-dashed border-wow-border p-3 text-xs text-wow-muted">
                    No tracked recipes.
                  </p>
                )}

                <div className="space-y-2">
                  {recipes.map(craft => {
                    const status = getStatus(craft.readyAt, now)

                    const color = status === 'ready'
                      ? '#22c55e'
                      : status === 'ready-soon'
                        ? '#f59e0b'
                        : '#ef4444'

                    return (
                      <button
                        key={craft.id}
                        onClick={() => {
                          setEditing(craft)
                          setSelectedProfession(profession)
                        }}
                        className="w-full rounded-lg border border-wow-border bg-wow-bg p-3 text-left hover:border-wow-gold/30"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium">
                            {craft.name}
                          </span>

                          <span
                            className="text-xs font-semibold tabular-nums"
                            style={{ color }}
                          >
                            {status === 'ready'
                              ? 'READY'
                              : formatDuration(craft.readyAt - now)}
                          </span>
                        </div>

                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-wow-border">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              backgroundColor: color,
                              width: `${getProgress(craft, now)}%`,
                            }}
                          />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {selectedProfession && (
        <CraftForm
          craft={editing}
          initialCharacterId={character.id}
          initialProfession={selectedProfession}
          onClose={() => {
            setSelectedProfession(undefined)
            setEditing(undefined)
          }}
        />
      )}
    </div>
  )
}
