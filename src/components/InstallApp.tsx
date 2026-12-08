import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'

interface InstallPrompt extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches)
  useEffect(() => {
    function onPrompt(event: Event) {
      event.preventDefault()
      setPrompt(event as InstallPrompt)
    }
    function onInstalled() { setInstalled(true); setPrompt(null) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  if (installed || !prompt) return null
  return (
    <button type="button" className="flex items-center gap-2 rounded-lg border border-wow-gold/40 px-3 py-2 text-xs font-semibold text-wow-gold hover:bg-wow-gold/10" onClick={async () => {
      try { await prompt.prompt(); const choice = await prompt.userChoice; if (choice.outcome === 'accepted') setInstalled(true) }
      catch (error) { console.warn('Install prompt unavailable', error) }
      finally { setPrompt(null) }
    }}><Download size={16} /> Install App</button>
  )
}
