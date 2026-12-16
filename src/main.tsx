import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from '@/app/App'
import { LocalRepository } from '@/data/localRepository'
import { pickStorage } from '@/data/memoryStorage'
import { PlayerProvider } from '@/features/player/PlayerContext'

const { storage, persistent } = pickStorage()
const repository = new LocalRepository(storage)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {!persistent && (
      <p role="status" className="fixed inset-x-0 top-0 z-[90] bg-neon-orange px-3 py-1 text-center text-xs font-medium text-void">
        This browser blocks saving here, so your progress lasts only until you close the page.
      </p>
    )}
    <PlayerProvider repository={repository}>
      <App />
    </PlayerProvider>
  </StrictMode>,
)
