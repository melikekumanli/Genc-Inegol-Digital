import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ensureAssignmentBackfill, ensureSeed, ensureSeedDelta } from './services/seedInit'
import { ensureTeamMembersBackfill } from './services/teamMembersInit'

ensureSeed()
ensureSeedDelta()
ensureAssignmentBackfill()
ensureTeamMembersBackfill()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
