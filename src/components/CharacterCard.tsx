
import { Pencil, Trash2, Hammer } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'

import { db } from '../data/db'

import CharacterRecipes from './CharacterRecipes'

import {
  CLASS_COLORS,
  CLASS_ICONS,
  PROFESSION_ICONS,
} from '../data/constants'

import type { Character } from '../types'

interface CharacterCardProps {
  character: Character
  onEdit: () => void
  onDelete: () => void
}

export default function CharacterCard({
  character,
  onEdit,
  onDelete,
}: CharacterCardProps) {
  const color = CLASS_COLORS[character.class]

  const craftCount = useLiveQuery(
    () =>
      db.crafts
        .where('characterId')
        .equals(character.id)
        .count(),
    [character.id],
    0
  )

  const factionColor =
    character.faction === 'Alliance'
      ? '#60a5fa'
      : '#ef4444'

  return (
    <article
      className="animate-fade-in overflow-hidden rounded-xl border border-wow-border bg-wow-card transition-colors hover:border-wow-gold/30"
    >
      <div
        className="h-1"
        style={{ backgroundColor: color }}
      />

      <div className="p-5">
        <div className="flex items-start gap-4">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border text-3xl"
            style={{
              backgroundColor: `${color}12`,
              borderColor: `${color}40`,
            }}
          >
            {CLASS_ICONS[character.class]}
          </div>

          <div className="min-w-0 flex-1">
            <h3
              className="break-all text-xl font-bold"
              style={{ color }}
            >
              {character.name}
            </h3>

            <p className="mt-1 text-sm text-wow-muted">
              {character.class}
            </p>

            <p
              className="mt-1 text-xs font-medium"
              style={{ color: factionColor }}
            >
              {character.faction === 'Alliance' ? '🦁' : '⚔️'}
              {' '}
              {character.faction}
            </p>
          </div>

          <div className="flex gap-1">
            <button
              onClick={onEdit}
              title="Edit character"
              aria-label="Edit character"
              className="rounded-lg p-2 text-wow-muted hover:bg-wow-gold/10 hover:text-wow-gold"
            >
              <Pencil size={17} />
            </button>

            <button
              onClick={onDelete}
              title="Delete character"
              aria-label="Delete character"
              className="rounded-lg p-2 text-wow-muted hover:bg-red-500/10 hover:text-red-400"
            >
              <Trash2 size={17} />
            </button>
          </div>
        </div>

        <div className="mt-5 border-t border-wow-border pt-4">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-wow-muted">
            Professions
          </p>

          {character.professions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {character.professions.map((profession) => (
                <span
                  key={profession}
                  className="flex items-center gap-2 rounded-lg border border-wow-border bg-wow-bg px-3 py-2 text-xs"
                >
                  {PROFESSION_ICONS[profession] ?? '⚒️'}
                  {profession}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-wow-muted">
              No professions assigned.
            </p>
          )}
        </div>
          <CharacterRecipes character={character} />
        <div className="mt-5 flex items-center justify-between border-t border-wow-border pt-4">
          <div className="flex items-center gap-2 text-sm text-wow-muted">
            <Hammer size={16} className="text-wow-gold" />
            Tracked Crafts
          </div>

          <span className="font-bold text-wow-gold">
            {craftCount}
          </span>
        </div>
      </div>
    </article>
  )
}
