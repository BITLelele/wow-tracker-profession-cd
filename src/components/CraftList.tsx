import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Search, Plus, Hammer } from 'lucide-react'

import { db } from '../data/db'
import { useNow } from '../hooks/useNow'
import { getStatus } from '../lib/cooldowns'

import CraftCard from './CraftCard'
import CraftForm from './CraftForm'

import type { Craft } from '../types'

export default function CraftList() {
  const now = useNow()
  const [compact, setCompact] = useState(() => localStorage.getItem('wow-view') === 'compact')
  function changeView(value: boolean) {
    setCompact(value)
    localStorage.setItem('wow-view', value ? 'compact' : 'cards')
  }

  const characters = useLiveQuery(
    () => db.characters.toArray(),
    [],
    []
  )

  const crafts = useLiveQuery(
    () => db.crafts.toArray(),
    [],
    []
  )

  const [search, setSearch] = useState('')
  const [characterFilter, setCharacterFilter] = useState('')
  const [professionFilter, setProfessionFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Craft>()

  const professions = [
    ...new Set(characters.flatMap(item => item.professions)),
  ].sort()

  const filtered = crafts
    .filter(craft => {
      const character = characters.find(
        item => item.id === craft.characterId
      )

      if (!character) return false

      const query = search.trim().toLowerCase()

      const matchesSearch = [
        craft.name,
        craft.profession,
        character.name,
        craft.notes,
      ].some(value => value.toLowerCase().includes(query))

      return (
        matchesSearch &&
        (!characterFilter || craft.characterId === characterFilter) &&
        (!professionFilter || craft.profession === professionFilter) &&
        (!statusFilter || getStatus(craft.readyAt, now) === statusFilter)
      )
    })
    .sort((a, b) => {
      const remainingA = Math.max(0, a.readyAt - now)
      const remainingB = Math.max(0, b.readyAt - now)

      return remainingA - remainingB ||
        a.name.localeCompare(b.name)
    })

  const selectClass =
    'rounded-lg border border-wow-border bg-wow-card px-3 py-3 text-sm'

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-semibold">
          Crafting Cooldowns
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-wow-border p-1">
            {[false, true].map(value => <button key={String(value)} type="button" aria-pressed={compact === value} onClick={() => changeView(value)} className={`rounded px-3 py-2 text-xs ${compact === value ? 'bg-wow-gold text-wow-bg' : 'text-wow-muted'}`}>{value ? 'Compact' : 'Cards'}</button>)}
          </div>
        <button
          disabled={characters.length === 0}
          onClick={() => {
            setEditing(undefined)
            setFormOpen(true)
          }}
          className="flex items-center gap-2 rounded-lg bg-wow-gold px-4 py-2.5 text-sm font-semibold text-wow-bg hover:bg-wow-gold-light"
        >
          <Plus size={18} />
          Add Recipe
        </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-wow-muted"
          />

          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search recipes..."
            className="w-full rounded-lg border border-wow-border bg-wow-card py-3 pl-10 pr-4 text-sm"
          />
        </div>

        <select
          aria-label="Filter by character"
          value={characterFilter}
          onChange={event => setCharacterFilter(event.target.value)}
          className={selectClass}
        >
          <option value="">All Characters</option>

          {characters.map(item => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by profession"
          value={professionFilter}
          onChange={event => setProfessionFilter(event.target.value)}
          className={selectClass}
        >
          <option value="">All Professions</option>

          {professions.map(item => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={event => setStatusFilter(event.target.value)}
          className={selectClass}
        >
          <option value="">All Statuses</option>
          <option value="ready">Ready to Craft</option>
          <option value="ready-soon">Ready Soon</option>
          <option value="cooldown">On Cooldown</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-wow-border bg-wow-card/50 p-12 text-center">
          <Hammer
            size={36}
            className="mx-auto mb-4 text-wow-gold"
          />

          <h4 className="text-lg font-semibold">
            {crafts.length === 0
              ? 'No tracked recipes yet'
              : 'No matching recipes'}
          </h4>

          <p className="mt-2 text-sm text-wow-muted">
            {characters.length === 0
              ? 'Create a character with professions first.'
              : crafts.length === 0
                ? 'Add your first recipe to start tracking cooldowns.'
                : 'Try changing your search or filters.'}
          </p>
        </div>
      ) : (
        <div className={compact ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-1 gap-4 xl:grid-cols-2'}>
          {filtered.map(craft => {
            const character = characters.find(
              item => item.id === craft.characterId
            )

            if (!character) return null

            return (
              <CraftCard
                key={craft.id}
                craft={craft}
                character={character}
                characters={characters}
                now={now}
                compact={compact}
                onEdit={() => {
                  setEditing(craft)
                  setFormOpen(true)
                }}
              />
            )
          })}
        </div>
      )}

      {formOpen && (
        <CraftForm
          craft={editing}
          initialCharacterId={characterFilter || characters[0]?.id}
          initialProfession={professionFilter || undefined}
          onClose={() => {
            setFormOpen(false)
            setEditing(undefined)
          }}
        />
      )}
    </section>
  )
}
