import {
  Users,
  Hammer,
  CheckCircle2,
  Clock,
  Hourglass,
  Plus,
} from 'lucide-react'

import { useLiveQuery } from 'dexie-react-hooks'

import StatCard from '../components/StatCard'
import CraftList from '../components/CraftList'
import { db } from '../data/db'
import { useNow } from '../hooks/useNow'
import { formatDuration, formatDate } from '../lib/cooldowns'

import type { Page } from '../types'

interface DashboardProps {
  onNavigate: (page: Page) => void
}

export default function Dashboard({
  onNavigate,
}: DashboardProps) {
  const now = useNow()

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

  const ready = crafts.filter(
    craft => craft.readyAt <= now
  )

  const cooldowns = crafts.filter(
    craft => craft.readyAt > now
  )

  const nextCraft = [...cooldowns].sort(
    (a, b) => a.readyAt - b.readyAt
  )[0]

  const nextCharacter = characters.find(
    item => item.id === nextCraft?.characterId
  )

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">
            Dashboard
          </h2>

          <p className="mt-1 text-sm text-wow-muted">
            Manage your professions and crafting cooldowns.
          </p>
        </div>

        <button
          onClick={() => onNavigate('characters')}
          className="flex items-center gap-2 rounded-lg bg-wow-gold px-4 py-2.5 text-sm font-semibold text-wow-bg hover:bg-wow-gold-light"
        >
          <Plus size={18} />
          Add Character
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          title="Total Characters"
          value={characters.length}
          icon={Users}
          description="Registered characters"
        />

        <StatCard
          title="Total Tracked Crafts"
          value={crafts.length}
          icon={Hammer}
          description="Tracked recipes"
        />

        <StatCard
          title="Ready to Craft"
          value={ready.length}
          icon={CheckCircle2}
          color="#22c55e"
          description="Available right now"
        />

        <StatCard
          title="On Cooldown"
          value={cooldowns.length}
          icon={Clock}
          color="#ef4444"
          description="Waiting for cooldown"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-wow-gold/20 bg-wow-card p-4">
        <div className="rounded-xl bg-wow-gold/10 p-4 text-wow-gold">
          <Hourglass size={26} />
        </div>

        <div className="flex-1">
          <p className="text-sm text-wow-muted">
            Next Available Craft
          </p>

          <p className="mt-1 text-lg font-semibold text-wow-gold">
            {nextCraft
              ? nextCraft.name
              : 'No active cooldowns'}
          </p>

          {nextCraft && (
            <p className="mt-1 text-xs text-wow-muted">
              {nextCharacter?.name} · {nextCraft.profession}
              {' · '}
              {formatDate(nextCraft.readyAt)}
            </p>
          )}
        </div>

        {nextCraft && (
          <p className="text-xl font-bold tabular-nums text-wow-gold">
            {formatDuration(nextCraft.readyAt - now)}
          </p>
        )}
      </div>

      <CraftList />
    </div>
  )
}
