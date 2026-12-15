import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from '@/app/App'
import { LocalRepository } from '@/data/localRepository'
import { PlayerProvider } from '@/features/player/PlayerContext'

const repository = new LocalRepository(window.localStorage)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlayerProvider repository={repository}>
      <App />
    </PlayerProvider>
  </StrictMode>,
)
