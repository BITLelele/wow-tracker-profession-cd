
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  History as HistoryIcon,
  Search,
  Hammer,
  CalendarDays,
  CalendarRange,
  Trash2,
} from 'lucide-react'

import { db } from '../data/db'
import { CLASS_COLORS, PROFESSION_ICONS } from '../data/constants'
import { DAY, formatDate } from '../lib/cooldowns'
import { useNow } from '../hooks/useNow'
import StatCard from '../components/StatCard'

export default function History() {
  const now = useNow()

  const history = useLiveQuery(
    () => db.history.orderBy('craftedAt').reverse().toArray(),
    [],
    []
  )

  const characters = useLiveQuery(
    () => db.characters.toArray(),
    [],
    []
  )

  const [search, setSearch] = useState('')
  const [characterFilter, setCharacterFilter] = useState('')
  const [professionFilter, setProfessionFilter] = useState('')
  const [period, setPeriod] = useState('all')
  const [limit, setLimit] = useState(50)
  const [error, setError] = useState('')

  const today = new Date(now)
  today.setHours(0, 0, 0, 0)

  const todayCount = history.filter(
    item => item.craftedAt >= today.getTime()
  ).length

  const weekCount = history.filter(
    item => item.craftedAt >= now - 7 * DAY
  ).length

  const characterOptions = [
    ...new Map(
      history.map(item => [
        item.characterId,
        item.characterName,
      ])
    ).entries(),
  ]

  const professions = [
    ...new Set(history.map(item => item.profession)),
  ].sort()

  const filtered = history.filter(item => {
    const query = search.trim().toLowerCase()

    const matchesSearch = [
      item.craftName,
      item.characterName,
      item.profession,
    ].some(value => value.toLowerCase().includes(query))

    const matchesPeriod =
      period === 'all' ||
      (period === 'today' &&
        item.craftedAt >= today.getTime()) ||
      (period === '7' &&
        item.craftedAt >= now - 7 * DAY) ||
      (period === '30' &&
        item.craftedAt >= now - 30 * DAY)

    return (
      matchesSearch &&
      matchesPeriod &&
      (!characterFilter ||
        item.characterId === characterFilter) &&
      (!professionFilter ||
        item.profession === professionFilter)
    )
  })

  async function deleteEntry(id: string) {
    if (!window.confirm('Delete this history entry?')) {
      return
    }

    try {
      await db.history.delete(id)
      setError('')
    } catch {
      setError('Unable to delete history entry.')
    }
  }

  async function clearHistory() {
    if (!window.confirm(
      'Delete all craft history? This cannot be undone. Active cooldowns will not be affected.'
    )) return

    try {
      await db.history.clear()
      setError('')
    } catch {
      setError('Unable to clear history.')
    }
  }

  const selectClass =
    'rounded-lg border border-wow-border bg-wow-card px-3 py-3 text-sm'

  return (
    <div className="animate-fade-in space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">
            Craft History
          </h2>

          <p className="mt-1 text-sm text-wow-muted">
            Review your crafting activity.
          </p>
        </div>

        <button
          disabled={history.length === 0}
          onClick={clearHistory}
          className="flex items-center gap-2 rounded-lg border border-red-500/30 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-40"
        >
          <Trash2 size={16} />
          Clear History
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Crafts"
          value={history.length}
          icon={Hammer}
          color="#c9a45c"
          description="All recorded crafts"
        />

        <StatCard
          title="Crafted Today"
          value={todayCount}
          icon={CalendarDays}
          color="#22c55e"
          description="Since local midnight"
        />

        <StatCard
          title="Last 7 Days"
          value={weekCount}
          icon={CalendarRange}
          color="#60a5fa"
          description="Recent crafting activity"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-wow-muted"
          />

          <input
            value={search}
            onChange={event => {
              setSearch(event.target.value)
              setLimit(50)
            }}
            placeholder="Search craft history..."
            className="w-full rounded-lg border border-wow-border bg-wow-card py-3 pl-10 pr-4 text-sm"
          />
        </div>

        <select
          aria-label="Character"
          className={selectClass}
          value={characterFilter}
          onChange={event => {
            setCharacterFilter(event.target.value)
            setLimit(50)
          }}
        >
          <option value="">All Characters</option>

          {characterOptions.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>

        <select
          aria-label="Profession"
          className={selectClass}
          value={professionFilter}
          onChange={event => {
            setProfessionFilter(event.target.value)
            setLimit(50)
          }}
        >
          <option value="">All Professions</option>

          {professions.map(item => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          aria-label="Period"
          className={selectClass}
          value={period}
          onChange={event => {
            setPeriod(event.target.value)
            setLimit(50)
          }}
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-wow-border bg-wow-card/50 p-12 text-center">
          <HistoryIcon
            size={40}
            className="mx-auto mb-4 text-wow-gold"
          />

          <h3 className="text-lg font-semibold">
            {history.length === 0
              ? 'No crafting history yet'
              : 'No matching history'}
          </h3>

          <p className="mt-2 text-sm text-wow-muted">
            {history.length === 0
              ? 'Craft a recipe to start recording your activity.'
              : 'Try changing your search or filters.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-wow-border bg-wow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-wow-border bg-wow-bg/50 text-xs uppercase tracking-wider text-wow-muted">
                <tr>
                  <th className="p-4">Recipe</th>
                  <th className="p-4">Character</th>
                  <th className="p-4">Profession</th>
                  <th className="p-4">Crafted At</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filtered.slice(0, limit).map(item => {
                  const character = characters.find(
                    entry => entry.id === item.characterId
                  )

                  return (
                    <tr
                      key={item.id}
                      className="border-b border-wow-border last:border-0 hover:bg-white/[0.02]"
                    >
                      <td className="p-4 font-medium text-wow-gold-light">
                        {item.craftName}
                      </td>

                      <td
                        className="p-4"
                        style={{
                          color: character
                            ? CLASS_COLORS[character.class]
                            : '#8b919e',
                        }}
                      >
                        {item.characterName}
                      </td>

                      <td className="p-4">
                        {PROFESSION_ICONS[item.profession] ?? '⚒️'}
                        {' '}
                        {item.profession}
                      </td>

                      <td className="whitespace-nowrap p-4 tabular-nums text-wow-muted">
                        {formatDate(item.craftedAt)}
                      </td>

                      <td className="p-4 text-right">
                        <button
                          title="Delete entry"
                          aria-label="Delete history entry"
                          onClick={() => deleteEntry(item.id)}
                          className="rounded-lg p-2 text-wow-muted hover:bg-red-500/10 hover:text-red-400"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-wow-border p-4 text-xs text-wow-muted">
            <span>
              Showing {Math.min(limit, filtered.length)}
              {' of '}
              {filtered.length} entries
            </span>

            {limit < filtered.length && (
              <button
                onClick={() => setLimit(value => value + 50)}
                className="rounded-lg border border-wow-border px-4 py-2 text-wow-gold"
              >
                Load More
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
