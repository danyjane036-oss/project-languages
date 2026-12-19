import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { dropLegacyDb } from './lib/legacy-db'
import { startSync } from './lib/sync'

// Không để bước dọn database chặn việc mở app quá 1,5 giây
Promise.race([dropLegacyDb(), new Promise((r) => setTimeout(r, 1500))])
  .catch(() => undefined)
  .then(() => {
    startSync()
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
