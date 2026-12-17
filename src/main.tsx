import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from '@/app/App'
import { LocalRepository } from '@/data/localRepository'
import { pickStorage } from '@/data/memoryStorage'
import { AccountProvider } from '@/features/account/AccountContext'
import { SaveBoot } from '@/features/account/SaveBoot'
import { RootErrorBoundary } from '@/features/errors/ErrorScreens'
import '@/features/pwa/pwaStore' // listens for the browser's install prompt from the first moment
import { PwaToasts } from '@/features/pwa/PwaToasts'
import { registerServiceWorker } from '@/features/pwa/register'

const { storage, persistent } = pickStorage()
// The guest save on this device. Signed-in learners use their account save instead (see AccountProvider).
const deviceSave = new LocalRepository(storage)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {!persistent && (
      <p role="status" className="fixed inset-x-0 top-0 z-[90] bg-neon-orange px-3 py-1 text-center text-xs font-medium text-void">
        This browser blocks saving here, so your progress lasts only until you close the page.
      </p>
    )}
    <RootErrorBoundary>
      <AccountProvider deviceSave={deviceSave}>
        <SaveBoot>
          <App />
        </SaveBoot>
      </AccountProvider>
    </RootErrorBoundary>
    <PwaToasts />
  </StrictMode>,
)

void registerServiceWorker()
