
import CraftList from '../components/CraftList'

export default function Crafts() {
  return (
    <div className="animate-fade-in space-y-7">
      <div>
        <h2 className="text-3xl font-bold text-white">
          Tracked Crafts
        </h2>

        <p className="mt-1 text-sm text-wow-muted">
          Manage your recipes and crafting cooldowns.
        </p>
      </div>

      <CraftList />
    </div>
  )
}
