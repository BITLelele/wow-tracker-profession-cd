
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Plus,
  Users,
  Search,
  Trash2,
  AlertTriangle,
} from 'lucide-react'

import { db } from '../data/db'
import CharacterCard from '../components/CharacterCard'
import CharacterForm from '../components/CharacterForm'
import Modal from '../components/Modal'

import type { Character } from '../types'

export default function Characters() {
  const characters = useLiveQuery(
    () => db.characters.orderBy('createdAt').toArray(),
    [],
    []
  )

  const [search, setSearch] = useState('')
  const [factionFilter, setFactionFilter] = useState('All')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Character>()
  const [deleting, setDeleting] = useState<Character>()
  const [deleteError, setDeleteError] = useState('')
  const [deleteBusy, setDeleteBusy] = useState(false)

  const filteredCharacters = characters.filter((character) => {
    const query = search.trim().toLowerCase()

    const matchesSearch = [
      character.name,
      character.class,
      character.faction,
      ...character.professions,
    ].some((value) =>
      value.toLowerCase().includes(query)
    )

    const matchesFaction =
      factionFilter === 'All' ||
      character.faction === factionFilter

    return matchesSearch && matchesFaction
  })

  function openCreateForm() {
    setEditing(undefined)
    setFormOpen(true)
  }

  function openEditForm(character: Character) {
    setEditing(character)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(undefined)
  }

  async function deleteCharacter() {
    if (!deleting) return

    setDeleteBusy(true)
    setDeleteError('')

    try {
      await db.transaction(
        'rw',
        db.characters,
        db.crafts,
        async () => {
          await db.crafts
            .where('characterId')
            .equals(deleting.id)
            .delete()

          await db.characters.delete(deleting.id)
        }
      )

      setDeleting(undefined)
    } catch {
      setDeleteError('Unable to delete character. Please try again.')
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">
            Characters
          </h2>

          <p className="mt-1 text-sm text-wow-muted">
            Manage your characters and their professions.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="flex items-center gap-2 rounded-lg bg-wow-gold px-4 py-2.5 text-sm font-semibold text-wow-bg hover:bg-wow-gold-light"
        >
          <Plus size={18} />
          Add Character
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          {
            label: 'Total Characters',
            value: characters.length,
            color: '#c9a45c',
          },
          {
            label: 'Alliance',
            value: characters.filter(
              (character) => character.faction === 'Alliance'
            ).length,
            color: '#60a5fa',
          },
          {
            label: 'Horde',
            value: characters.filter(
              (character) => character.faction === 'Horde'
            ).length,
            color: '#ef4444',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-wow-border bg-wow-card p-4"
          >
            <p className="text-xs text-wow-muted">
              {stat.label}
            </p>

            <p
              className="mt-2 text-2xl font-bold"
              style={{ color: stat.color }}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-wow-muted"
          />

          <input
            className="w-full rounded-lg border border-wow-border bg-wow-card py-3 pl-10 pr-4 text-sm placeholder:text-wow-muted"
            placeholder="Search characters, classes, professions..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          aria-label="Filter by faction"
          value={factionFilter}
          onChange={(event) =>
            setFactionFilter(event.target.value)
          }
          className="rounded-lg border border-wow-border bg-wow-card px-4 py-3 text-sm"
        >
          <option value="All">All Factions</option>
          <option value="Alliance">Alliance</option>
          <option value="Horde">Horde</option>
        </select>
      </div>

      {characters.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-wow-border bg-wow-card/50 px-6 py-16 text-center">
          <div className="mb-5 rounded-2xl bg-wow-gold/10 p-5 text-wow-gold">
            <Users size={36} />
          </div>

          <h3 className="text-xl font-semibold">
            No characters yet
          </h3>

          <p className="mt-2 text-sm text-wow-muted">
            Add your first character to begin tracking crafts.
          </p>

          <button
            onClick={openCreateForm}
            className="mt-6 flex items-center gap-2 rounded-lg bg-wow-gold px-5 py-3 text-sm font-semibold text-wow-bg"
          >
            <Plus size={18} />
            Add Character
          </button>
        </div>
      ) : filteredCharacters.length === 0 ? (
        <div className="rounded-xl border border-wow-border bg-wow-card p-10 text-center text-sm text-wow-muted">
          No characters match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {filteredCharacters.map((character) => (
            <CharacterCard
              key={character.id}
              character={character}
              onEdit={() => openEditForm(character)}
              onDelete={() => {
                setDeleteError('')
                setDeleting(character)
              }}
            />
          ))}
        </div>
      )}

      {formOpen && (
        <CharacterForm
          character={editing}
          onClose={closeForm}
        />
      )}

      {deleting && (
        <Modal
          title="Delete Character"
          onClose={() => {
            if (!deleteBusy) setDeleting(undefined)
          }}
        >
          <div className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4">
            <AlertTriangle
              className="shrink-0 text-red-400"
              size={24}
            />

            <div className="text-sm leading-relaxed text-wow-muted">
              Are you sure you want to delete{' '}
              <strong className="text-white">
                {deleting.name}
              </strong>
              ?

              <p className="mt-2">
                All tracked crafts for this character will
                also be deleted. Craft history will be preserved.
                This action cannot be undone.
              </p>
            </div>
          </div>

          {deleteError && (
            <p role="alert" className="mt-3 text-sm text-red-400">
              {deleteError}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button
              disabled={deleteBusy}
              onClick={() => setDeleting(undefined)}
              className="rounded-lg border border-wow-border px-4 py-2.5 text-sm"
            >
              Cancel
            </button>

            <button
              disabled={deleteBusy}
              onClick={deleteCharacter}
              className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500"
            >
              <Trash2 size={16} />
              {deleteBusy ? 'Deleting...' : 'Delete Character'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
